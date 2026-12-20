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
