import { get, update, del } from 'idb-keyval';
import { supabase } from '../lib/supabase';

/** File d'envois vers la base, gardée dans l'appareil (IndexedDB) pour survivre aux coupures. */
export type Op =
  | { kind: 'upsertSession'; payload: Record<string, unknown> }
  | { kind: 'upsertSet'; payload: { seance_id: string; exercice_id: string; numero: number } & Record<string, unknown> }
  | { kind: 'setShared'; payload: { id: string; partagee: boolean } }
  | { kind: 'deleteSession'; payload: { id: string } }
  | { kind: 'uploadMedia'; payload: { id: string; seance_id: string; exercice_id: string; type: 'image' | 'video'; chemin: string } }
  | { kind: 'deleteMedia'; payload: { id: string; chemin: string } }
  | { kind: 'upsertNote'; payload: { seance_id: string; exercice_id: string; commentaire: string } };

const KEY = 'file-synchro';
const REJ = 'file-rejetee';
const setKey = (p: { seance_id: string; exercice_id: string; numero: number }) => `${p.seance_id}|${p.exercice_id}|${p.numero}`;

/** Ajoute une opération. Une série déjà en attente est remplacée sur place (la dernière valeur gagne). */
export async function enqueue(op: Op): Promise<void> {
  await update<Op[]>(KEY, (q = []) => {
    if (op.kind === 'upsertSet') {
      const i = q.findIndex((o) => o.kind === 'upsertSet' && setKey(o.payload) === setKey(op.payload));
      if (i >= 0) { const c = [...q]; c[i] = op; return c; }
    }
    if (op.kind === 'upsertNote') {
      const i = q.findIndex((o) => o.kind === 'upsertNote' && o.payload.seance_id === op.payload.seance_id && o.payload.exercice_id === op.payload.exercice_id);
      if (i >= 0) { const c = [...q]; c[i] = op; return c; }
    }
    return [...q, op];
  });
}

/** Retire de la file les opérations encore en attente qui correspondent ; vrai si au moins une a été retirée. */
export async function dropPending(match: (o: Op) => boolean): Promise<boolean> {
  let n = 0;
  await update<Op[]>(KEY, (q = []) => { const r = q.filter((o) => !match(o)); n = q.length - r.length; return r; });
  return n > 0;
}

export async function pending(): Promise<number> {
  return ((await get<Op[]>(KEY)) ?? []).length;
}

/** Erreur passagère (réseau coupé, base en pause, serveur indisponible) : on garde l'opération pour réessayer. */
export function isTransient(e: unknown): boolean {
  if (e instanceof TypeError) return true;
  const x = e as { status?: number; code?: string; message?: string } | null;
  if (!x) return true;
  if (typeof x.status === 'number') return x.status === 0 || x.status === 408 || x.status === 429 || x.status >= 500;
  if (typeof x.code === 'string' && /^[0-9A-Z]{5}$/.test(x.code)) return false; // erreur Postgres : définitive
  return /fetch|network|load failed|timeout/i.test(x.message ?? '');
}

/** Nombre d'opérations refusées par la base (jamais envoyées). */
export async function rejected(): Promise<number> {
  return ((await get<Op[]>(REJ)) ?? []).length;
}
export async function clearRejected(): Promise<void> {
  await update<Op[]>(REJ, () => []);
}

async function sendMedia(op: Extract<Op, { kind: 'uploadMedia' | 'deleteMedia' }>): Promise<void> {
  const st = supabase.storage.from('medias');
  const fail = (r: { error: unknown }) => { if (r.error) throw r.error; };
  if (op.kind === 'deleteMedia') {
    fail(await supabase.from('medias').delete().eq('id', op.payload.id));
    fail(await st.remove([op.payload.chemin]));
    return;
  }
  const blob = await get<Blob>(`media:${op.payload.id}`);
  if (!blob) return; // retiré entre-temps
  fail(await st.upload(op.payload.chemin, blob, { upsert: true, contentType: blob.type || undefined }));
  const { id, seance_id, exercice_id, type, chemin } = op.payload;
  fail(await supabase.from('medias').upsert({ id, seance_id, exercice_id, type, chemin }));
  await del(`media:${id}`);
}

async function send(op: Op): Promise<void> {
  if (op.kind === 'uploadMedia' || op.kind === 'deleteMedia') return sendMedia(op);
  const t = op.kind === 'upsertSet' ? 'series_faites' : op.kind === 'upsertNote' ? 'exos_notes' : 'seances_faites';
  let res: { error: unknown; status?: number };
  switch (op.kind) {
    case 'upsertNote': res = await supabase.from(t).upsert(op.payload, { onConflict: 'seance_id,exercice_id' }); break;
    case 'upsertSession': res = await supabase.from(t).upsert(op.payload); break;
    case 'upsertSet': res = await supabase.from(t).upsert(op.payload, { onConflict: 'seance_id,exercice_id,numero' }); break;
    case 'setShared': res = await supabase.from(t).update({ partagee: op.payload.partagee }).eq('id', op.payload.id); break;
    case 'deleteSession': res = await supabase.from(t).delete().eq('id', op.payload.id); break;
  }
  if (res.error) throw Object.assign(res.error as object, res.status ? { status: res.status } : {});
}

let running: Promise<{ sent: number; left: number }> | null = null;

async function run(): Promise<{ sent: number; left: number }> {
  let sent = 0;
  for (;;) {
    const q = (await get<Op[]>(KEY)) ?? [];
    if (!q.length) return { sent, left: 0 };
    const op = q[0];
    try { await send(op); sent++; }
    catch (e) {
      if (isTransient(e)) return { sent, left: q.length };
      // Refus définitif (valeur hors limites, exercice supprimé…) : on met l'opération de côté pour ne pas bloquer la file.
      await update<Op[]>(REJ, (r = []) => [...r, op]);
    }
    // Retire l'opération envoyée, sauf si elle a été remplacée entre-temps par une version plus récente.
    await update<Op[]>(KEY, (cur = []) => (cur[0] === op || JSON.stringify(cur[0]) === JSON.stringify(op) ? cur.slice(1) : cur));
  }
}

/** Envoie les opérations dans l'ordre et s'arrête à la première erreur (réseau coupé, base en pause). */
export async function flush(): Promise<{ sent: number; left: number }> {
  while (running) await running.catch(() => undefined);
  running = run();
  try { return await running; } finally { running = null; }
}

/** Relance l'envoi au retour du réseau et au démarrage. */
let auto = false;
export function startAutoFlush(): void {
  if (!auto) { auto = true; window.addEventListener('online', () => void flush()); }
  void flush();
}
