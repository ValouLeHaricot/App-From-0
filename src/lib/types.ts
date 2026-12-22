export type ExerciseType = 'reps_poids' | 'poids_du_corps' | 'duree' | 'distance_duree';
export type Theme = 'volcan' | 'crepuscule' | 'ocean' | 'lilas' | 'neon' | 'foret' | 'peche' | 'bonbon';
export type Sexe = 'femme' | 'homme' | 'autre';
export interface Profile {
  id: string; prenom: string; sexe: Sexe; est_coach: boolean; coach_demande?: boolean; coach_certifie?: boolean; theme: Theme;
  photo_url: string | null; poids_depart: number | null; poids_objectif: number | null;
  date_naissance?: string | null; taille_cm?: number | null; objectif_nutrition?: 'perdre' | 'maintenir' | 'prendre';
  kcal_obj?: number | null; proteines_obj?: number | null; glucides_obj?: number | null; lipides_obj?: number | null;
  ajust_kcal?: number; ajust_proteines?: number; ajust_glucides?: number; ajust_lipides?: number;
  repas_plan?: { moment: string; pct: number }[];
}
/** Aliment de la bibliothèque, valeurs pour 100 g. */
export interface Aliment {
  id: string; nom: string; marque: string | null; code: string | null; source: 'ciqual' | 'perso' | 'off';
  kcal: number; proteines: number; glucides: number; lipides: number; createur: string | null;
}
/** Un aliment de ma liste (créé, scanné ou mis en favori). */
export interface MonAliment extends Aliment { favori: boolean; }
/** Une ligne du journal : un aliment mangé à un repas (valeurs déjà calculées pour la quantité). */
export interface EntreeRepas {
  id: string; jour: string; moment: 'petit_dejeuner' | 'collation_matin' | 'dejeuner' | 'collation' | 'diner';
  aliment_id: string | null; nom: string; grammes: number; kcal: number; proteines: number; glucides: number; lipides: number;
}
export interface Exercise {
  id: string; nom: string; description: string; type: ExerciseType;
  muscles: string[]; materiel: string | null; image_url: string | null; createur: string | null;
}
/** Objectif d'une série. `reps_max` : haut d'une fourchette de reps (« 8-12 »). */
export interface SetTarget { reps: number | null; reps_max?: number | null; poids: number | null; duree_s: number | null; distance_m: number | null; }
/** `lie` : en superset avec l'exercice suivant. */
export interface TemplateExercise { exercice_id: string; ordre: number; repos_s: number; series: SetTarget[]; lie?: boolean; exercice?: Exercise; }
/** coach : séance de mon coach (je suis client). pour : séance que j'ai faite pour un de mes clients (je suis coach). */
export interface Template { id: string; nom: string; emoji?: string | null; exercices: TemplateExercise[]; coach?: boolean; pour?: string | null; }
/** 7 cases, index 0 = lundi, valeur = id de séance modèle ou null (Repos) */
export type WeekProgram = (string | null)[];
export interface DoneSet {
  exercice_id: string; numero: number; reps: number | null; poids: number | null;
  duree_s: number | null; distance_m: number | null; note: string | null;
  denivele_m?: number | null; // randonnée, ski
}
export interface DoneSession {
  id: string; user_id: string; template_id: string | null; nom: string;
  debut: string; fin: string | null; partagee: boolean; series: DoneSet[];
  records_battus?: number; importee?: boolean; medias_partages?: boolean;
}
export interface Weighing { id: string; date: string; kg: number; }
export type Zone = 'taille' | 'poitrine' | 'epaules' | 'fesses' | 'cuisse_g' | 'cuisse_d' | 'bras_g' | 'bras_d';
export const ZONES: { key: Zone; label: string }[] = [
  { key: 'taille', label: 'Taille' }, { key: 'poitrine', label: 'Poitrine' }, { key: 'epaules', label: 'Épaules' },
  { key: 'fesses', label: 'Fesses' }, { key: 'cuisse_g', label: 'Cuisse G' }, { key: 'cuisse_d', label: 'Cuisse D' },
  { key: 'bras_g', label: 'Bras G' }, { key: 'bras_d', label: 'Bras D' },
];
export interface Measurement { id: string; date: string; valeurs: Partial<Record<Zone, number>>; }
export interface Period { id: string; debut: string; fin: string | null; }
export type Flux = 'spotting' | 'leger' | 'moyen' | 'abondant';
export type Douleur = 'legere' | 'moyenne' | 'forte';
export interface CycleDay { jour: string; flux: Flux | null; douleur: Douleur | null; symptomes: string[]; }
/** Ingrédient d'une recette (valeurs déjà calculées pour la quantité). */
export interface Ingredient { aliment_id: string | null; nom: string; grammes: number; kcal: number; proteines: number; glucides: number; lipides: number; }
export interface Recette {
  id: string; user_id: string; nom: string; photo_url: string | null; portions: number; temps_min: number | null;
  etapes: string; partagee: boolean; cree_le: string; ingredients: Ingredient[];
}
