import { supabase, must, myId } from '../lib/supabase';
import type { WeekProgram } from '../lib/types';

export async function getProgram(): Promise<WeekProgram> {
  const rows = must(await supabase.from('programme').select('jour, modele_id')) as { jour: number; modele_id: string | null }[];
  const p: WeekProgram = Array(7).fill(null);
  for (const r of rows) p[r.jour] = r.modele_id;
  return p;
}

export async function setProgramDay(jour: number, modeleId: string | null): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme').upsert({ user_id, jour, modele_id: modeleId }));
}

/** Exceptions du programme (date → séance, ou null pour un repos). Vide si la base n'est pas à jour (migration 0010). */
export async function getProgramDates(): Promise<Map<string, string | null>> {
  const r = await supabase.from('programme_dates').select('date, modele_id');
  if (r.error) return new Map();
  return new Map((r.data as { date: string; modele_id: string | null }[]).map((x) => [x.date, x.modele_id]));
}

export async function setProgramDate(date: string, modeleId: string | null): Promise<void> {
  const user_id = await myId();
  must(await supabase.from('programme_dates').upsert({ user_id, date, modele_id: modeleId }));
}

export async function clearProgramDate(date: string): Promise<void> {
  must(await supabase.from('programme_dates').delete().eq('date', date));
}
