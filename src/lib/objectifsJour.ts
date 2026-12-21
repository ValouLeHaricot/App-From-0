import { listWeighings } from '../data/body';
import { loadProgram } from '../offline/cache';
import { objectifs, profilDepuis, type Objectifs, type ProfilNutrition, type Macros } from '../domain/nutrition';
import type { Profile } from './types';

export function manuelDe(p: Profile | null): Partial<Macros> {
  const m: Partial<Macros> = {};
  if (p?.kcal_obj != null) m.kcal = p.kcal_obj;
  if (p?.proteines_obj != null) m.proteines = p.proteines_obj;
  if (p?.glucides_obj != null) m.glucides = p.glucides_obj;
  if (p?.lipides_obj != null) m.lipides = p.lipides_obj;
  return m;
}

/** Objectifs du jour : dernière pesée + semaine type + profil. null tant que l'âge ou la taille manque. */
export async function chargerObjectifs(p: Profile | null): Promise<{ profil: ProfilNutrition | null; obj: Objectifs | null }> {
  if (!p) return { profil: null, obj: null };
  const [pesees, semaine] = await Promise.all([listWeighings().catch(() => []), loadProgram().catch(() => [])]);
  const dernier = [...pesees].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? p.poids_depart ?? null;
  const profil = profilDepuis(p, dernier, semaine);
  return { profil, obj: profil ? objectifs(profil, manuelDe(p)) : null };
}
