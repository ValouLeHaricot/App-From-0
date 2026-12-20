import type { DoneSet, ExerciseType } from '../lib/types';
import { paceSecPerKm } from './pace';

export type DatedSet = DoneSet & { date: string; seance_id?: string };

export interface Records {
  poidsMax?: { poids: number; reps: number; date: string };
  rm1?: { valeur: number; date: string };
  repsMax?: { reps: number; date: string };
  dureeMax?: { duree_s: number; date: string };
  distanceMax?: { distance_m: number; date: string };
  meilleureAllure?: { s_par_km: number; date: string };
}

/** 1RM estimé (formule d'Epley), arrondi à 0,1. */
export function epley(poids: number, reps: number): number {
  return Math.round(poids * (1 + reps / 30) * 10) / 10;
}

const pos = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Meilleures performances d'un exercice selon son type. À égalité, la plus ancienne date garde le record. */
export function records(type: ExerciseType, sets: DatedSet[]): Records {
  const r: Records = {};
  for (const s of sets) {
    if (type === 'reps_poids') {
      if (!pos(s.reps) || !pos(s.poids)) continue;
      if (!r.poidsMax || s.poids > r.poidsMax.poids || (s.poids === r.poidsMax.poids && s.reps > r.poidsMax.reps))
        r.poidsMax = { poids: s.poids, reps: s.reps, date: s.date };
      const v = epley(s.poids, s.reps);
      if (!r.rm1 || v > r.rm1.valeur) r.rm1 = { valeur: v, date: s.date };
    } else if (type === 'poids_du_corps') {
      if (!pos(s.reps)) continue;
      if (!r.repsMax || s.reps > r.repsMax.reps) r.repsMax = { reps: s.reps, date: s.date };
    } else if (type === 'duree') {
      if (!pos(s.duree_s)) continue;
      if (!r.dureeMax || s.duree_s > r.dureeMax.duree_s) r.dureeMax = { duree_s: s.duree_s, date: s.date };
    } else {
      if (!pos(s.distance_m)) continue;
      if (!r.distanceMax || s.distance_m > r.distanceMax.distance_m) r.distanceMax = { distance_m: s.distance_m, date: s.date };
      const p = pos(s.duree_s) ? paceSecPerKm(s.distance_m, s.duree_s) : null;
      if (p != null && (!r.meilleureAllure || p < r.meilleureAllure.s_par_km)) r.meilleureAllure = { s_par_km: p, date: s.date };
    }
  }
  return r;
}

/** Nombre de records battus par `after` par rapport à `before` (records existants seulement). */
export function countBeaten(before: Records, after: Records): number {
  let n = 0;
  if (before.poidsMax && after.poidsMax && after.poidsMax.poids > before.poidsMax.poids) n++;
  if (before.rm1 && after.rm1 && after.rm1.valeur > before.rm1.valeur) n++;
  if (before.repsMax && after.repsMax && after.repsMax.reps > before.repsMax.reps) n++;
  if (before.dureeMax && after.dureeMax && after.dureeMax.duree_s > before.dureeMax.duree_s) n++;
  if (before.distanceMax && after.distanceMax && after.distanceMax.distance_m > before.distanceMax.distance_m) n++;
  if (before.meilleureAllure && after.meilleureAllure && after.meilleureAllure.s_par_km < before.meilleureAllure.s_par_km) n++;
  return n;
}
