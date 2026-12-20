import { get, set, del } from 'idb-keyval';
import { myId } from '../lib/supabase';
import { enqueue, flush } from './queue';
import type { DoneSession, DoneSet, Template } from '../lib/types';

/** La séance en cours : gardée dans l'appareil à chaque série validée. */
export type ActiveSession = DoneSession & { template: Template; exerciceCourant: string | null; finRepos?: number | null };

const KEY = 'seance-active';

const header = (a: ActiveSession) => ({
  id: a.id, user_id: a.user_id, modele_id: a.template_id, nom: a.nom, debut: a.debut, fin: a.fin,
  partagee: a.partagee, records_battus: a.records_battus ?? 0,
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
  return (await get<ActiveSession>(KEY)) ?? null;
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

/** Garde l'heure de fin du repos en cours (pour la retrouver si l'app est fermée). */
export async function setRest(endAt: number | null): Promise<void> {
  const a = await current();
  a.finRepos = endAt;
  await save(a);
}

export async function finishSession(recordsBattus = 0, partagee = false): Promise<DoneSession> {
  const a = await current();
  a.fin = new Date().toISOString();
  a.records_battus = recordsBattus;
  a.partagee = partagee;
  // Toutes les séries repartent (envoi idempotent) au cas où l'app aurait été fermée avant leur mise en file.
  await enqueue({ kind: 'upsertSession', payload: header(a) });
  for (const s of a.series) await enqueue({ kind: 'upsertSet', payload: { seance_id: a.id, ...s } });
  await del(KEY);
  void flush();
  const { template: _t, exerciceCourant: _e, finRepos: _r, ...done } = a;
  return done;
}

export async function discardSession(): Promise<void> {
  const a = await getActive();
  if (!a) return;
  await enqueue({ kind: 'deleteSession', payload: { id: a.id } });
  await del(KEY);
  void flush();
}
