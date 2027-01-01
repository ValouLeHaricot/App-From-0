import type { ExerciseType, SetTarget, TemplateExercise } from '../lib/types';

function typeDevine(series: SetTarget[]): ExerciseType {
  if (series.some((s) => s.distance_m != null)) return 'distance_duree';
  if (series.some((s) => s.duree_s != null)) return 'duree';
  return 'reps_poids';
}

/**
 * La base rend un exercice vide quand je n'ai pas le droit de le lire (exercice créé par mon coach).
 * On met une fiche de remplacement : la séance doit s'ouvrir quand même.
 */
export function completerExos<T extends { exercices: (Omit<TemplateExercise, 'exercice'> & { exercice?: TemplateExercise['exercice'] | null })[] }>(t: T) {
  return { ...t, exercices: t.exercices.map((e): TemplateExercise => ({ ...e, exercice: e.exercice ?? {
    id: e.exercice_id, nom: 'Exercice du coach', description: '', type: typeDevine(e.series), muscles: [], materiel: null, image_url: null, createur: null,
  } })) };
}
