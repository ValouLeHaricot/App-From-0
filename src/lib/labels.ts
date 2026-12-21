import type { Exercise } from './types';

export const MUSCLES_FR = ['Pectoraux', 'Épaules', 'Triceps', 'Biceps', 'Grand dorsal', 'Milieu du dos', 'Lombaires', 'Trapèzes',
  'Abdos', 'Quadriceps', 'Ischios', 'Fessiers', 'Mollets', 'Adducteurs', 'Abducteurs', 'Avant-bras', 'Cou'];

export const TYPES_LABEL: Record<Exercise['type'], string> = {
  reps_poids: 'Répétitions × poids', poids_du_corps: 'Poids du corps', duree: 'Durée', distance_duree: 'Distance + durée',
};


/** Emojis proposés pour reconnaître une séance (affichés dans le calendrier). */
export const EMOJIS = ['🏋️', '💪', '🦵', '🍑', '🔥', '🏃', '🚴', '🏊', '🧘', '🥊', '⚡', '❤️'];
