import { supabase, must } from '../lib/supabase';
import type { Exercise } from '../lib/types';

const COLS = 'id, nom, description, type, muscles, materiel, image_url, createur';

/** Ids de mes exercices favoris (la base ne rend que les miens). */
export async function listFavoriteIds(): Promise<Set<string>> {
  const rows = must(await supabase.from('favoris').select('exercice_id')) as { exercice_id: string }[];
  return new Set(rows.map((r) => r.exercice_id));
}

/** Mes exercices favoris, du plus récent au plus ancien. */
export async function listFavorites(): Promise<Exercise[]> {
  const rows = must(await supabase.from('favoris').select(`exercices(${COLS})`).order('cree_le', { ascending: false })) as unknown as
    { exercices: Exercise | null }[];
  return rows.map((r) => r.exercices).filter((e): e is Exercise => !!e);
}

export async function setFavorite(exerciceId: string, on: boolean): Promise<void> {
  if (on) must(await supabase.from('favoris').upsert({ exercice_id: exerciceId }, { onConflict: 'user_id,exercice_id', ignoreDuplicates: true }));
  else must(await supabase.from('favoris').delete().eq('exercice_id', exerciceId));
}
