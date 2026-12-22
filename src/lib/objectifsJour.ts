import { listWeighings } from '../data/body';
import { loadProgram, loadProgramDates } from '../offline/cache';
import { MOMENTS, objectifs, profilDepuis, seancesSemaine, type Objectifs, type ProfilNutrition, type Macros, type PlanRepas } from '../domain/nutrition';
import type { Profile } from './types';
import { getObjectifCoach } from '../data/coaching';

/** Ajustements (+ ou −) enregistrés dans le profil. */
export function ajustDe(p: Profile | null): Partial<Macros> {
  return { kcal: p?.ajust_kcal ?? 0, proteines: p?.ajust_proteines ?? 0, glucides: p?.ajust_glucides ?? 0, lipides: p?.ajust_lipides ?? 0 };
}

/** Repas prévus, dans l'ordre de la journée. Vide si rien n'est réglé. */
export function planDe(p: Profile | null): PlanRepas {
  const plan = (p?.repas_plan ?? []).filter((r) => r.pct > 0);
  return MOMENTS.flatMap((m) => plan.filter((r) => r.moment === m.cle).slice(0, 1).map((r) => ({ moment: m.cle, pct: r.pct })));
}

/** Séances prévues cette semaine (semaine type + calendrier). */
export async function chargerSeances(maintenant = new Date()): Promise<number> {
  const [prog, ex] = await Promise.all([loadProgram().catch(() => []), loadProgramDates().catch(() => new Map<string, string | null>())]);
  return seancesSemaine(prog, ex, maintenant);
}

/** Objectifs du jour : dernière pesée + séances prévues + profil. null tant que l'âge ou la taille manque. */
export async function chargerObjectifs(p: Profile | null): Promise<{ profil: ProfilNutrition | null; obj: Objectifs | null }> {
  if (!p) return { profil: null, obj: null };
  const [pesees, seances, coach] = await Promise.all([listWeighings().catch(() => []), chargerSeances(), getObjectifCoach().catch(() => null)]);
  const dernier = [...pesees].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? p.poids_depart ?? null;
  const profil = profilDepuis(p, dernier, seances);
  if (coach) return { profil, obj: { kcal: coach.kcal, proteines: coach.proteines, glucides: coach.glucides, lipides: coach.lipides, auto: false, coach: true } };
  return { profil, obj: profil ? objectifs(profil, ajustDe(p)) : null };
}
