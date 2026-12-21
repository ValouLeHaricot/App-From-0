import type { ExerciseType, SetTarget } from '../lib/types';
import type { Records } from './records';
import { fmtNum } from '../lib/num';
import { formatChrono, formatDistance, formatPace } from './pace';

/** Résultat d'une série par rapport à ce qui était prévu : vert, jaune, orange, rouge. */
export type Verdict = 'pile' | 'mieux' | 'moins' | 'zero';

type S = Pick<SetTarget, 'reps' | 'reps_max' | 'poids' | 'duree_s' | 'distance_m'>;
const n = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const sign = (d: number): Verdict => (d > 0 ? 'mieux' : d < 0 ? 'moins' : 'pile');

/** Compare deux grandeurs : toutes ≥ → mieux (ou pile), toutes ≤ → moins, sinon on tranche avec `arbitre`. */
function compareParts(parts: [number, number][], arbitre: number): Verdict {
  const up = parts.some(([c, f]) => f > c), down = parts.some(([c, f]) => f < c);
  if (up && !down) return 'mieux';
  if (down && !up) return 'moins';
  if (!up && !down) return 'pile';
  return sign(arbitre);
}

export function compareSet(type: ExerciseType, cible: S, fait: S): Verdict {
  if (type === 'reps_poids' || type === 'poids_du_corps') {
    if (n(fait.reps) <= 0) return 'zero';
    if (n(cible.reps) <= 0 && n(cible.poids) <= 0) return 'pile';
    // Fourchette « 8-12 » : toute valeur dedans compte comme l'objectif.
    if (n(cible.reps_max) > n(cible.reps)) cible = { ...cible, reps: Math.min(n(cible.reps_max), Math.max(n(cible.reps), n(fait.reps))) };
    const vol = (x: S) => n(x.reps) * Math.max(n(x.poids), 1);
    return compareParts([[n(cible.reps), n(fait.reps)], [n(cible.poids), n(fait.poids)]], vol(fait) - vol(cible));
  }
  if (type === 'duree') {
    if (n(fait.duree_s) <= 0) return 'zero';
    if (n(cible.duree_s) <= 0) return 'pile';
    return sign(n(fait.duree_s) - n(cible.duree_s));
  }
  if (n(fait.distance_m) <= 0) return 'zero';
  if (n(cible.distance_m) <= 0) return 'pile';
  const d = n(fait.distance_m) - n(cible.distance_m);
  if (d !== 0 || n(cible.duree_s) <= 0 || n(fait.duree_s) <= 0) return sign(d);
  return sign(n(cible.duree_s) - n(fait.duree_s)); // même distance : plus vite = mieux
}

/** Libellés des records existants battus (pour le pop-up « Nouveau PR »). */
export function beatenLabels(avant: Records, apres: Records): string[] {
  const l: string[] = [];
  if (avant.poidsMax && apres.poidsMax && apres.poidsMax.poids > avant.poidsMax.poids) l.push(`Charge max : ${fmtNum(apres.poidsMax.poids)} kg`);
  if (avant.rm1 && apres.rm1 && apres.rm1.valeur > avant.rm1.valeur) l.push(`1RM estimé : ${fmtNum(apres.rm1.valeur)} kg`);
  if (avant.repsMax && apres.repsMax && apres.repsMax.reps > avant.repsMax.reps) l.push(`Reps max : ${apres.repsMax.reps}`);
  if (avant.dureeMax && apres.dureeMax && apres.dureeMax.duree_s > avant.dureeMax.duree_s) l.push(`Durée max : ${formatChrono(apres.dureeMax.duree_s)}`);
  if (avant.distanceMax && apres.distanceMax && apres.distanceMax.distance_m > avant.distanceMax.distance_m) l.push(`Distance max : ${formatDistance(apres.distanceMax.distance_m)}`);
  if (avant.meilleureAllure && apres.meilleureAllure && apres.meilleureAllure.s_par_km < avant.meilleureAllure.s_par_km) l.push(`Meilleure allure : ${formatPace(apres.meilleureAllure.s_par_km)}`);
  return l;
}
