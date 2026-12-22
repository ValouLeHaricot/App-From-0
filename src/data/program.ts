import { supabase, must, myId } from '../lib/supabase';
import { PREFIXE_ACTIVITE } from '../domain/plan';
import type { WeekProgram } from '../lib/types';

// Un jour du planning : séance (modele_id) ou activité (activite, ex. « natation »). Côté app : id du modèle ou « act:natation ».
type Ligne = { modele_id: string | null; activite?: string | null };
const valeur = (r: Ligne) => r.modele_id ?? (r.activite ? PREFIXE_ACTIVITE + r.activite : null);
const ligne = (v: string | null): Ligne => (v?.startsWith(PREFIXE_ACTIVITE)
  ? { modele_id: null, activite: v.slice(PREFIXE_ACTIVITE.length) } : { modele_id: v, activite: null });

/** Lit une table du planning ; sans la colonne activite (migration 0016 pas encore lancée), on lit l'ancien format. */
async function lire<T>(table: string, cols: string, membre?: string): Promise<T[]> {
  const uid = membre ?? await myId();
  const r = await supabase.from(table).select(`${cols}, activite`).eq('user_id', uid);
  if (!r.error) return r.data as T[];
  return must(await supabase.from(table).select(cols).eq('user_id', uid)) as T[];
}

/** Programme de la semaine (le mien, ou celui d'un client pour son coach). */
export async function getProgram(membre?: string): Promise<WeekProgram> {
  const rows = await lire<Ligne & { jour: number }>('programme', 'jour, modele_id', membre);
  const p: WeekProgram = Array(7).fill(null);
  for (const r of rows) p[r.jour] = valeur(r);
  return p;
}

export async function setProgramDay(jour: number, v: string | null): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme').upsert({ user_id, jour, ...ligne(v) }));
}

/** Exceptions du programme (date → séance, activité, ou null pour un repos). Vide si la base n'est pas à jour (migration 0010). */
export async function getProgramDates(membre?: string): Promise<Map<string, string | null>> {
  try {
    const rows = await lire<Ligne & { date: string }>('programme_dates', 'date, modele_id', membre);
    return new Map(rows.map((x) => [x.date, valeur(x)]));
  } catch { return new Map(); }
}

/** Détail d'un jour du planning : indisponible, ou posé par le coach. */
export interface JourPlan { valeur: string | null; indispo: boolean; coach_id: string | null }

/** Jours du planning avec leur détail. Vide si la base n'est pas à jour (migration 0029). */
export async function getProgramDetails(membre?: string): Promise<Map<string, JourPlan>> {
  const uid = membre ?? await myId();
  const r = await supabase.from('programme_dates').select('date, modele_id, activite, indispo, coach_id').eq('user_id', uid);
  if (r.error) return new Map();
  return new Map((r.data as (Ligne & { date: string; indispo: boolean; coach_id: string | null })[])
    .map((x) => [x.date, { valeur: x.indispo ? null : valeur(x), indispo: !!x.indispo, coach_id: x.coach_id ?? null }]));
}

/** Je marque un jour où je ne suis pas disponible. */
export async function setIndispo(date: string): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme_dates').upsert({ user_id, date, modele_id: null, activite: null, serie: null, indispo: true, coach_id: null }));
}

/** Le coach pose une séance ou une activité sur un jour libre de son client. */
export async function poserChezClient(client: string, date: string, v: string): Promise<void> {
  const coach_id = await myId();
  must(await supabase.from('programme_dates').upsert({ user_id: client, date, ...ligne(v), serie: null, indispo: false, coach_id }));
}

/** Le coach retire ce qu'il a posé. */
export async function retirerChezClient(client: string, date: string): Promise<void> {
  const coach_id = await myId();
  must(await supabase.from('programme_dates').delete().eq('user_id', client).eq('date', date).eq('coach_id', coach_id));
}

export async function setProgramDate(date: string, v: string | null): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme_dates').upsert({ user_id, date, ...ligne(v), serie: null, ...(await sansCoach()) }));
}

// Ce que je change devient à moi (plus « par ton coach », plus indisponible). Rien si la base n'a pas encore ces colonnes (migration 0029).
let colonnes0029: boolean | null = null;
async function sansCoach(): Promise<Record<string, unknown>> {
  if (colonnes0029 === null) colonnes0029 = !(await supabase.from('programme_dates').select('indispo').limit(1)).error;
  return colonnes0029 ? { indispo: false, coach_id: null } : {};
}

export async function clearProgramDate(date: string): Promise<void> {
  must(await supabase.from('programme_dates').delete().eq('user_id', await myId()).eq('date', date));
}

/** Jours créés par une récurrence : date → identifiant de la récurrence. */
export async function getProgramSeries(): Promise<Map<string, string>> {
  const r = await supabase.from('programme_dates').select('date, serie').eq('user_id', await myId()).not('serie', 'is', null);
  if (r.error) return new Map();
  return new Map((r.data as { date: string; serie: string }[]).map((x) => [x.date, x.serie]));
}

export async function setProgramSeries(dates: string[], v: string | null, serie: string): Promise<void> {
  const user_id = await myId();
  const extra = await sansCoach();
  must(await supabase.from('programme_dates').upsert(dates.map((date) => ({ user_id, date, ...ligne(v), serie, ...extra }))));
}

export async function deleteProgramSeries(serie: string): Promise<void> {
  must(await supabase.from('programme_dates').delete().eq('user_id', await myId()).eq('serie', serie));
}
