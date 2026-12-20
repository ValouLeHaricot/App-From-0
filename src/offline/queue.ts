import { get, update } from 'idb-keyval';
import { supabase } from '../lib/supabase';

/** File d'envois vers la base, gardée dans l'appareil (IndexedDB) pour survivre aux coupures. */
export type Op =
  | { kind: 'upsertSession'; payload: Record<string, unknown> }
  | { kind: 'upsertSet'; payload: { seance_id: string; exercice_id: string; numero: number } & Record<string, unknown> }
  | { kind: 'setShared'; payload: { id: string; partagee: boolean } }
  | { kind: 'deleteSession'; payload: { id: string } };

const KEY = 'file-synchro';
const setKey = (p: { seance_id: string; exercice_id: string; numero: number }) => `${p.seance_id}|${p.exercice_id}|${p.numero}`;

/** Ajoute une opération. Une série déjà en attente est remplacée sur place (la dernière valeur gagne). */
export async function enqueue(op: Op): Promise<void> {
  await update<Op[]>(KEY, (q = []) => {
    if (op.kind === 'upsertSet') {
      const i = q.findIndex((o) => o.kind === 'upsertSet' && setKey(o.payload) === setKey(op.payload));
      if (i >= 0) { const c = [...q]; c[i] = op; return c; }
    }
    return [...q, op];
  });
}

export async function pending(): Promise<number> {
  return ((await get<Op[]>(KEY)) ?? []).length;
}

async function send(op: Op): Promise<void> {
  const t = op.kind === 'upsertSet' ? 'series_faites' : 'seances_faites';
  let res: { error: unknown };
  switch (op.kind) {
    case 'upsertSession': res = await supabase.from(t).upsert(op.payload); break;
    case 'upsertSet': res = await supabase.from(t).upsert(op.payload, { onConflict: 'seance_id,exercice_id,numero' }); break;
    case 'setShared': res = await supabase.from(t).update({ partagee: op.payload.partagee }).eq('id', op.payload.id); break;
    case 'deleteSession': res = await supabase.from(t).delete().eq('id', op.payload.id); break;
  }
  if (res.error) throw res.error;
}

let running: Promise<{ sent: number; left: number }> | null = null;

async function run(): Promise<{ sent: number; left: number }> {
  let sent = 0;
  for (;;) {
    const q = (await get<Op[]>(KEY)) ?? [];
    if (!q.length) return { sent, left: 0 };
    const op = q[0];
    try { await send(op); } catch { return { sent, left: q.length }; }
    sent++;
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
