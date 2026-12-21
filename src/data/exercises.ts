import { supabase, must, myId } from '../lib/supabase';
import type { DatedSet } from '../domain/records';
import type { Exercise } from '../lib/types';
export { MUSCLES_FR, TYPES_LABEL } from '../lib/labels';
import { isoDay } from '../domain/week';

const COLS = 'id, nom, description, type, muscles, materiel, image_url, createur';

/** Exercices communs + les miens. Les exercices traduits (nom ≠ nom anglais) passent en premier. */
export async function searchExercises(q: string, muscle?: string): Promise<Exercise[]> {
  // Les exercices archivés (base simplifiée) restent lisibles dans les séances, mais ne sont plus proposés.
  let req = supabase.from('exercices').select(COLS + ', nom_en').eq('archive', false).limit(50);
  const t = q.trim().replace(/[%,()]/g, ' ');
  if (t) req = req.or(`nom.ilike.%${t}%,nom_en.ilike.%${t}%`);
  if (muscle) req = req.contains('muscles', [muscle]);
  const rows = must(await req.order('nom')) as unknown as (Exercise & { nom_en: string | null })[];
  const score = (e: Exercise & { nom_en: string | null }) => (e.createur ? 0 : e.nom !== e.nom_en ? 1 : 2);
  return rows.sort((a, b) => score(a) - score(b)).map(({ nom_en: _n, ...e }) => e);
}

export async function createExercise(e: Omit<Exercise, 'id' | 'createur' | 'image_url'>): Promise<Exercise> {
  const createur = await myId();
  return must(await supabase.from('exercices').insert({ ...e, createur }).select(COLS).single()) as Exercise;
}

export async function getExercise(id: string): Promise<Exercise> {
  return must(await supabase.from('exercices').select(COLS).eq('id', id).single()) as Exercise;
}

/** Toutes mes séries sur cet exercice, datées, de la plus ancienne à la plus récente. */
export async function exerciseHistory(id: string): Promise<DatedSet[]> {
  const uid = await myId();
  const rows = must(await supabase.from('series_faites')
    .select('exercice_id, numero, reps, poids, duree_s, distance_m, denivele_m, note, seances_faites!inner(id, debut, user_id)')
    .eq('exercice_id', id).eq('seances_faites.user_id', uid).not('seances_faites.fin', 'is', null)) as unknown as
    (Omit<DatedSet, 'date'> & { seances_faites: { id: string; debut: string } })[];
  return rows
    .map(({ seances_faites, ...s }) => ({ ...s, poids: s.poids == null ? null : Number(s.poids), date: isoDay(new Date(seances_faites.debut)), seance_id: seances_faites.id }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.numero - b.numero);
}

export async function getExerciseBySource(sourceId: string): Promise<Exercise> {
  return must(await supabase.from('exercices').select(COLS).eq('source_id', sourceId).single()) as Exercise;
}

/** Exercices de la base commune par source_id. */
export async function exercisesBySource(ids: string[]): Promise<Map<string, Exercise>> {
  if (!ids.length) return new Map();
  const rows = must(await supabase.from('exercices').select(COLS + ', source_id').in('source_id', ids)) as unknown as (Exercise & { source_id: string })[];
  return new Map(rows.map(({ source_id, ...e }) => [source_id, e]));
}

/** Muscles de chaque exercice (pour le mannequin de la semaine). */
export async function exerciseMuscles(ids: string[]): Promise<Map<string, string[]>> {
  const uniques = [...new Set(ids)];
  if (!uniques.length) return new Map();
  const rows = must(await supabase.from('exercices').select('id, muscles').in('id', uniques)) as { id: string; muscles: string[] }[];
  return new Map(rows.map((r) => [r.id, r.muscles ?? []]));
}
