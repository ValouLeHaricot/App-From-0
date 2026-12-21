import { get, set } from 'idb-keyval';
import { listTemplates } from '../data/templates';
import { getProgram, getProgramDates } from '../data/program';
import { exerciseHistory } from '../data/exercises';
import type { DatedSet } from '../domain/records';
import type { Template, WeekProgram } from '../lib/types';

/** Copie locale de ce qu'il faut pour faire une séance sans réseau. */
export async function cached<T>(key: string): Promise<T | null> {
  return (await get<T>(`cache:${key}`)) ?? null;
}
const put = (key: string, v: unknown) => set(`cache:${key}`, JSON.parse(JSON.stringify(v)));

async function netOrCache<T>(key: string, load: () => Promise<T>): Promise<T> {
  try { const v = await load(); await put(key, v); return v; }
  catch (e) { const c = await cached<T>(key); if (c != null) return c; throw e; }
}

export const loadTemplates = () => netOrCache<Template[]>('modeles', listTemplates);
export const loadProgram = () => netOrCache<WeekProgram>('programme', getProgram);
/** Exceptions du programme (copie locale gardée sous forme de liste). */
export const loadProgramDates = async (): Promise<Map<string, string | null>> =>
  new Map(await netOrCache<[string, string | null][]>('programme-dates', async () => [...(await getProgramDates())]).catch(() => []));

/** Historique de mes séries pour un exercice (réseau, sinon copie locale, sinon vide). */
export async function history(exId: string): Promise<DatedSet[]> {
  try { return await netOrCache<DatedSet[]>(`hist:${exId}`, () => exerciseHistory(exId)); }
  catch { return []; }
}

/** Séries de la dernière séance faite avec cet exercice (hors séance en cours). */
export async function lastPerf(exId: string, excludeSeance?: string): Promise<DatedSet[]> {
  const h = (await history(exId)).filter((s) => !excludeSeance || s.seance_id !== excludeSeance);
  const last = h.at(-1)?.date;
  return last ? h.filter((s) => s.date === last) : [];
}

/** À appeler au démarrage quand le réseau est là. */
export async function cacheForOffline(): Promise<void> {
  const [tpls] = await Promise.all([loadTemplates(), loadProgram()]);
  const ids = [...new Set(tpls.flatMap((t) => t.exercices.map((e) => e.exercice_id)))];
  await Promise.all(ids.map((id) => history(id)));
}
