import { supabase, must, myId } from '../lib/supabase';
import { PREFIXE_ACTIVITE } from '../domain/plan';
import type { WeekProgram } from '../lib/types';

// Un jour du planning : séance (modele_id) ou activité (activite, ex. « natation »). Côté app : id du modèle ou « act:natation ».
type Ligne = { modele_id: string | null; activite?: string | null };
const valeur = (r: Ligne) => r.modele_id ?? (r.activite ? PREFIXE_ACTIVITE + r.activite : null);
const ligne = (v: string | null): Ligne => (v?.startsWith(PREFIXE_ACTIVITE)
  ? { modele_id: null, activite: v.slice(PREFIXE_ACTIVITE.length) } : { modele_id: v, activite: null });

/** Lit une table du planning ; sans la colonne activite (migration 0016 pas encore lancée), on lit l'ancien format. */
async function lire<T>(table: string, cols: string): Promise<T[]> {
  const r = await supabase.from(table).select(`${cols}, activite`);
  if (!r.error) return r.data as T[];
  return must(await supabase.from(table).select(cols)) as T[];
}

export async function getProgram(): Promise<WeekProgram> {
  const rows = await lire<Ligne & { jour: number }>('programme', 'jour, modele_id');
  const p: WeekProgram = Array(7).fill(null);
  for (const r of rows) p[r.jour] = valeur(r);
  return p;
}

export async function setProgramDay(jour: number, v: string | null): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme').upsert({ user_id, jour, ...ligne(v) }));
}

/** Exceptions du programme (date → séance, activité, ou null pour un repos). Vide si la base n'est pas à jour (migration 0010). */
export async function getProgramDates(): Promise<Map<string, string | null>> {
  try {
    const rows = await lire<Ligne & { date: string }>('programme_dates', 'date, modele_id');
    return new Map(rows.map((x) => [x.date, valeur(x)]));
  } catch { return new Map(); }
}

export async function setProgramDate(date: string, v: string | null): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme_dates').upsert({ user_id, date, ...ligne(v), serie: null }));
}

export async function clearProgramDate(date: string): Promise<void> {
  must(await supabase.from('programme_dates').delete().eq('date', date));
}

/** Jours créés par une récurrence : date → identifiant de la récurrence. */
export async function getProgramSeries(): Promise<Map<string, string>> {
  const r = await supabase.from('programme_dates').select('date, serie').not('serie', 'is', null);
  if (r.error) return new Map();
  return new Map((r.data as { date: string; serie: string }[]).map((x) => [x.date, x.serie]));
}

export async function setProgramSeries(dates: string[], v: string | null, serie: string): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme_dates').upsert(dates.map((date) => ({ user_id, date, ...ligne(v), serie }))));
}

export async function deleteProgramSeries(serie: string): Promise<void> {
  must(await supabase.from('programme_dates').delete().eq('serie', serie));
}
