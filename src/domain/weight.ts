import type { Profile, Weighing } from '../lib/types';

export interface WeightSummary { depart: number | null; actuel: number | null; objectif: number | null; reste: number | null }

/** Départ = celui du profil sinon la première pesée ; reste = actuel − objectif (jamais négatif). */
export function weightSummary(p: Pick<Profile, 'poids_depart' | 'poids_objectif'> | null, w: Weighing[]): WeightSummary {
  const tri = [...w].sort((a, b) => a.date.localeCompare(b.date));
  const depart = p?.poids_depart ?? tri[0]?.kg ?? null;
  const actuel = tri.at(-1)?.kg ?? null;
  const objectif = p?.poids_objectif ?? null;
  const reste = actuel != null && objectif != null ? Math.round(Math.abs(actuel - objectif) * 10) / 10 : null;
  return { depart, actuel, objectif, reste };
}
