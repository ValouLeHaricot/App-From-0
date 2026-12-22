import { listWeighings } from '../data/body';
import { loadProgram, loadProgramDates } from '../offline/cache';
import { MOMENTS, objectifs, profilDepuis, seancesSemaine, type Objectifs, type ProfilNutrition, type Macros, type PlanRepas } from '../domain/nutrition';
import type { Profile } from './types';
import { getObjectifCoach, type ObjectifCoach } from '../data/coaching';
import { getProgram, getProgramDates } from '../data/program';
import { parseNum } from './num';

/** Ajustements (+ ou −) enregistrés dans le profil. */
export function ajustDe(p: Pick<Profile, 'ajust_kcal' | 'ajust_proteines' | 'ajust_glucides' | 'ajust_lipides'> | null): Partial<Macros> {
  return { kcal: p?.ajust_kcal ?? 0, proteines: p?.ajust_proteines ?? 0, glucides: p?.ajust_glucides ?? 0, lipides: p?.ajust_lipides ?? 0 };
}

/** Repas prévus, dans l'ordre de la journée. Vide si rien n'est réglé. */
export function planDe(p: Pick<Profile, 'repas_plan'> | null): PlanRepas {
  const plan = (p?.repas_plan ?? []).filter((r) => r.pct > 0);
  return MOMENTS.flatMap((m) => plan.filter((r) => r.moment === m.cle).slice(0, 1).map((r) => ({ moment: m.cle, pct: r.pct })));
}

/** Séances prévues cette semaine (semaine type + calendrier). */
export async function chargerSeances(maintenant = new Date()): Promise<number> {
  const [prog, ex] = await Promise.all([loadProgram().catch(() => []), loadProgramDates().catch(() => new Map<string, string | null>())]);
  return seancesSemaine(prog, ex, maintenant);
}

/** Ajustements réglés par le coach. */
export function ajustCoach(c: ObjectifCoach): Partial<Macros> {
  return { kcal: c.ajust_kcal ?? 0, proteines: c.ajust_proteines ?? 0, glucides: c.ajust_glucides ?? 0, lipides: c.ajust_lipides ?? 0 };
}

/** Champ « +200 » / « -15 » → nombre entier (0 si vide). */
export const nombreSigne = (v: string) => { const n = parseNum(v.replace('+', '')); return n == null ? 0 : Math.round(n); };
/** Écriture d'un ajustement dans un champ : « +200 », « -15 », ou vide pour 0. */
export const signe = (n: number) => (n ? (n > 0 ? `+${n}` : String(n)) : '');

/** Séances prévues cette semaine pour un client (coach). */
export async function chargerSeancesDe(membre: string, maintenant = new Date()): Promise<number> {
  const [prog, ex] = await Promise.all([getProgram(membre).catch(() => []), getProgramDates(membre).catch(() => new Map<string, string | null>())]);
  return seancesSemaine(prog, ex, maintenant);
}

/** Objectifs du jour : dernière pesée + séances prévues + profil. null tant que l'âge ou la taille manque. */
export async function chargerObjectifs(p: Profile | null): Promise<{ profil: ProfilNutrition | null; obj: Objectifs | null; plan: PlanRepas }> {
  if (!p) return { profil: null, obj: null, plan: [] };
  const [pesees, seances, coach] = await Promise.all([listWeighings().catch(() => []), chargerSeances(), getObjectifCoach().catch(() => null)]);
  const dernier = [...pesees].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? p.poids_depart ?? null;
  const profil = profilDepuis(p, dernier, seances);
  if (coach && coach.kcal != null) // anciennes macros brutes
    return { profil, plan: planDe(p), obj: { kcal: coach.kcal, proteines: coach.proteines ?? 0, glucides: coach.glucides ?? 0, lipides: coach.lipides ?? 0, auto: false, coach: true } };
  if (coach) {
    // Même calcul, réglé par le coach : son objectif, ses ajustements, ses repas.
    const pc = profil && coach.objectif_nutrition ? { ...profil, objectif: coach.objectif_nutrition } : profil;
    const plan = planDe(coach).length ? planDe(coach) : planDe(p);
    return { profil: pc, plan, obj: pc ? { ...objectifs(pc, ajustCoach(coach)), coach: true } : null };
  }
  return { profil, plan: planDe(p), obj: profil ? objectifs(profil, ajustDe(p)) : null };
}
