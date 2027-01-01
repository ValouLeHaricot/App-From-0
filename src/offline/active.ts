import { get, set, del } from 'idb-keyval';
import { myId } from '../lib/supabase';
import { enqueue, flush, dropPending, type Op } from './queue';
import { fusionnerDoublons } from '../domain/doublons';
import { completerExos } from '../domain/exoManquant';
import type { DoneSession, DoneSet, Exercise, SetTarget, Template } from '../lib/types';

/** Photo ou vidéo prise pendant la séance (le fichier attend dans l'appareil sous `media:<id>` jusqu'à l'envoi). */
export interface MediaLocal { id: string; exercice_id: string; type: 'image' | 'video'; chemin: string }

/** La séance en cours : gardée dans l'appareil à chaque série validée. */
export type ActiveSession = DoneSession & {
  template: Template; exerciceCourant: string | null; finRepos?: number | null;
  medias?: MediaLocal[]; notes?: Record<string, string>; medias_partages?: boolean;
};

const KEY = 'seance-active';

const aDesExtras = (a: ActiveSession) => !!(a.medias?.length || Object.values(a.notes ?? {}).some((t) => t.trim()));

// `medias_partages` n'est envoyé que s'il y a des photos ou commentaires (les séances sans médias marchent même avant la migration 0008).
const header = (a: ActiveSession) => ({
  id: a.id, user_id: a.user_id, modele_id: a.template_id, nom: a.nom, debut: a.debut, fin: a.fin,
  partagee: a.partagee, records_battus: a.records_battus ?? 0,
  ...(aDesExtras(a) ? { medias_partages: !!a.medias_partages } : {}),
});

async function save(a: ActiveSession): Promise<ActiveSession> {
  await set(KEY, JSON.parse(JSON.stringify(a)));
  return a;
}

function uuid(): string {
  return crypto.randomUUID ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
}

export async function getActive(): Promise<ActiveSession | null> {
  const a = await get<ActiveSession>(KEY);
  if (!a) return null;
  const template = completerExos(a.template);
  return { ...a, template: { ...template, exercices: fusionnerDoublons(template.exercices) } };
}

export async function startSession(t: Template): Promise<ActiveSession> {
  const a: ActiveSession = {
    id: uuid(), user_id: await myId(), template_id: t.id || null, nom: t.nom, debut: new Date().toISOString(),
    fin: null, partagee: false, series: [], template: JSON.parse(JSON.stringify(t)), exerciceCourant: null, records_battus: 0,
  };
  await save(a);
  await enqueue({ kind: 'upsertSession', payload: header(a) });
  void flush();
  return a;
}

async function current(): Promise<ActiveSession> {
  const a = await getActive();
  if (!a) throw new Error('Aucune séance en cours');
  return a;
}

export async function setCurrent(exId: string | null): Promise<void> {
  const a = await current();
  a.exerciceCourant = exId;
  await save(a);
}

/** Valide (ou corrige) une série : gardée tout de suite dans l'appareil, envoyée dès que possible. */
export async function validateSet(s: DoneSet): Promise<ActiveSession> {
  const a = await current();
  const i = a.series.findIndex((x) => x.exercice_id === s.exercice_id && x.numero === s.numero);
  if (i >= 0) a.series[i] = { ...s }; else a.series.push({ ...s });
  await save(a);
  await enqueue({ kind: 'upsertSet', payload: { seance_id: a.id, ...s } });
  void flush();
  return a;
}

export const editSet = validateSet;

/** Ajoute une série à l'objectif de l'exercice (copie de la dernière). */
export async function addSet(exId: string): Promise<ActiveSession> {
  const a = await current();
  const e = a.template.exercices.find((x) => x.exercice_id === exId);
  if (e) e.series.push({ ...(e.series.at(-1) ?? { reps: null, poids: null, duree_s: null, distance_m: null }) });
  return save(a);
}

const vide = (): SetTarget => ({ reps: null, poids: null, duree_s: null, distance_m: null });

/** Ajoute un exercice à la séance en cours (3 séries à remplir). Rien si l'exercice y est déjà. */
export async function ajouterExo(e: Exercise): Promise<ActiveSession> {
  const a = await current();
  const exos = a.template.exercices;
  if (exos.some((x) => x.exercice_id === e.id)) return a;
  // Le dernier exercice ne doit pas rester « lié » au nouveau.
  exos.push({ exercice_id: e.id, ordre: exos.length, repos_s: exos.at(-1)?.repos_s ?? 90, series: [vide(), vide(), vide()], exercice: e, lie: false });
  return save(a);
}

/** Remplace un exercice pas encore commencé par un autre (machine prise, variante…). Les séries prévues restent si le type est le même. */
export async function remplacerExo(ancien: string, e: Exercise): Promise<ActiveSession> {
  const a = await current();
  if (a.series.some((s) => s.exercice_id === ancien)) throw new Error('Cet exercice est déjà commencé.');
  const i = a.template.exercices.findIndex((x) => x.exercice_id === ancien);
  if (i < 0 || a.template.exercices.some((x) => x.exercice_id === e.id)) return a;
  const avant = a.template.exercices[i];
  const memeType = avant.exercice?.type === e.type;
  a.template.exercices[i] = { ...avant, exercice_id: e.id, exercice: e, series: memeType ? avant.series : avant.series.map(vide) };
  if (a.exerciceCourant === ancien) a.exerciceCourant = e.id;
  return save(a);
}

/** Garde l'heure de fin du repos en cours (pour la retrouver si l'app est fermée). */
export async function setRest(endAt: number | null): Promise<void> {
  const a = await current();
  a.finRepos = endAt;
  await save(a);
}

/** Ajoute une photo ou une vidéo à un exercice : gardée dans l'appareil, envoyée dès que possible. */
export async function addMedia(exId: string, blob: Blob, type: 'image' | 'video'): Promise<MediaLocal> {
  const a = await current();
  const id = uuid();
  const ext = type === 'image' ? 'jpg' : (blob.type.split('/')[1] || 'mp4').replace('quicktime', 'mov');
  const m: MediaLocal = { id, exercice_id: exId, type, chemin: `${a.user_id}/${a.id}/${id}.${ext}` };
  await set(`media:${id}`, blob);
  a.medias = [...(a.medias ?? []), m];
  await save(a);
  await enqueue({ kind: 'uploadMedia', payload: { ...m, seance_id: a.id } });
  void flush();
  return m;
}

export async function removeMedia(id: string): Promise<void> {
  const a = await current();
  const m = a.medias?.find((x) => x.id === id);
  if (!m) return;
  a.medias = (a.medias ?? []).filter((x) => x.id !== id);
  await save(a);
  await del(`media:${id}`);
  // Pas encore envoyé : on l'enlève simplement de la file. Sinon, on le supprime côté serveur.
  const retire = await dropPending((o: Op) => o.kind === 'uploadMedia' && o.payload.id === id);
  if (!retire) { await enqueue({ kind: 'deleteMedia', payload: { id, chemin: m.chemin } }); void flush(); }
}

/** Commentaire d'un exercice (la dernière version gagne). */
export async function setNote(exId: string, commentaire: string): Promise<void> {
  const a = await current();
  a.notes = { ...(a.notes ?? {}), [exId]: commentaire.slice(0, 1000) };
  await save(a);
  await enqueue({ kind: 'upsertNote', payload: { seance_id: a.id, exercice_id: exId, commentaire: a.notes[exId] } });
  void flush();
}

export async function finishSession(recordsBattus = 0, partagee = false, mediasPartages = false): Promise<DoneSession> {
  const a = await current();
  a.fin = new Date().toISOString();
  a.records_battus = recordsBattus;
  a.partagee = partagee;
  a.medias_partages = partagee && mediasPartages;
  // Toutes les séries repartent (envoi idempotent) au cas où l'app aurait été fermée avant leur mise en file.
  await enqueue({ kind: 'upsertSession', payload: header(a) });
  for (const s of a.series) await enqueue({ kind: 'upsertSet', payload: { seance_id: a.id, ...s } });
  await del(KEY);
  void flush();
  const { template: _t, exerciceCourant: _e, finRepos: _r, medias: _m, notes: _n, medias_partages: _p, ...done } = a;
  return done;
}

export async function discardSession(): Promise<void> {
  const a = await getActive();
  if (!a) return;
  // Photos et commentaires pas encore envoyés : inutile de les envoyer pour une séance abandonnée.
  await dropPending((o: Op) => (o.kind === 'uploadMedia' || o.kind === 'upsertNote') && o.payload.seance_id === a.id);
  for (const m of a.medias ?? []) await del(`media:${m.id}`);
  for (const m of a.medias ?? []) await enqueue({ kind: 'deleteMedia', payload: { id: m.id, chemin: m.chemin } });
  await enqueue({ kind: 'deleteSession', payload: { id: a.id } });
  await del(KEY);
  void flush();
}
