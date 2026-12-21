import type { ExerciseType, SetTarget } from '../lib/types';
import { fmtNum, fmtReps } from '../lib/num';
import { paceSecPerKm, formatPace, formatChrono, formatDistance, formatDuree } from './pace';

type S = Pick<SetTarget, 'reps' | 'reps_max' | 'poids' | 'duree_s' | 'distance_m'> & { denivele_m?: number | null };

export function formatSet(type: ExerciseType, s: S): string {
  switch (type) {
    case 'reps_poids':
      if (s.reps == null && s.poids == null) return '—';
      return `${s.reps != null ? fmtReps(s) : '?'} × ${s.poids != null ? fmtNum(s.poids) + ' kg' : '?'}`;
    case 'poids_du_corps':
      if (s.reps == null) return '—';
      return `${fmtReps(s)} reps${s.poids ? ` +${fmtNum(s.poids)} kg` : ''}`;
    case 'duree':
      return s.duree_s ? formatChrono(s.duree_s) : '—';
    case 'distance_duree': {
      if (!s.distance_m && !s.duree_s) return '—';
      const p = s.distance_m && s.duree_s ? paceSecPerKm(s.distance_m, s.duree_s) : null;
      return [s.distance_m ? formatDistance(s.distance_m) : null, s.duree_s ? `en ${s.duree_s >= 3600 ? formatDuree(s.duree_s) : formatChrono(s.duree_s)}` : null]
        .filter(Boolean).join(' ') + (s.denivele_m ? ` · D+ ${s.denivele_m} m` : p ? ` (${formatPace(p)})` : '');
    }
  }
}

/** Résumé d'un exercice sur une ligne : "10/10/9/8 à 60 kg" si le poids est identique. */
export function formatSetsLine(type: ExerciseType, sets: S[]): string {
  if (!sets.length) return '';
  if (type === 'reps_poids' && sets.every((s) => s.poids != null && s.poids === sets[0].poids && s.reps != null))
    return `${sets.map((s) => s.reps).join('/')} à ${fmtNum(sets[0].poids)} kg`;
  return sets.map((s) => formatSet(type, s)).join(', ');
}

/** Objectif d'un exercice : "4 × 10 à 60 kg" si toutes les séries sont identiques. */
export function formatTarget(type: ExerciseType, sets: S[]): string {
  if (!sets.length) return '';
  const same = sets.every((s) => s.reps === sets[0].reps && (s.reps_max ?? null) === (sets[0].reps_max ?? null) && s.poids === sets[0].poids && s.duree_s === sets[0].duree_s && s.distance_m === sets[0].distance_m);
  if (!same || sets.length === 1) return sets.map((s) => formatSet(type, s)).join(', ');
  const f = sets[0];
  if (type === 'reps_poids' && f.reps != null && f.poids != null) return `${sets.length} × ${fmtReps(f)} à ${fmtNum(f.poids)} kg`;
  return `${sets.length} × ${formatSet(type, f)}`;
}

/** Poids total soulevé (reps × kg) sur les séries avec charge. */
export function volumeKg(sets: Pick<SetTarget, 'reps' | 'poids'>[]): number {
  return sets.reduce((t, s) => t + ((s.reps ?? 0) > 0 && (s.poids ?? 0) > 0 ? s.reps! * s.poids! : 0), 0);
}

/** « 1 100 kg », puis en tonnes au-delà de 10 t. */
export function formatKg(kg: number): string {
  if (kg >= 10_000) return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(kg / 1000)} t`;
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(kg)} kg`;
}
