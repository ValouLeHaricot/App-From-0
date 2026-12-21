// Activités saisies à la main (sans GPS) : chacune est un exercice de la base commune.
export type CleSport = 'course' | 'natation' | 'randonnee' | 'equitation' | 'ski';

export interface Sport {
  cle: CleSport;
  nom: string;
  emoji: string;
  source: string; // source_id de l'exercice dans la base
  distance: 'km' | 'm' | 'km-facultatif';
  denivele: boolean;
  allure: 'km' | '100m' | null;
}

export const SPORTS: Sport[] = [
  { cle: 'course', nom: 'Course à pied', emoji: '🏃', source: 'fr-course', distance: 'km', denivele: false, allure: 'km' },
  { cle: 'natation', nom: 'Natation', emoji: '🏊', source: 'fr-natation', distance: 'm', denivele: false, allure: '100m' },
  { cle: 'randonnee', nom: 'Randonnée', emoji: '🥾', source: 'fr-randonnee', distance: 'km', denivele: true, allure: null },
  { cle: 'equitation', nom: 'Équitation', emoji: '🐎', source: 'fr-equitation', distance: 'km-facultatif', denivele: false, allure: null },
  { cle: 'ski', nom: 'Ski', emoji: '⛷️', source: 'fr-ski', distance: 'km-facultatif', denivele: true, allure: null },
];

export function sportDuNom(nom: string): Sport | null {
  return SPORTS.find((s) => s.nom === nom) ?? null;
}

/** Allure de nage : temps pour 100 m. */
export function formatPace100(distance_m: number, duree_s: number): string {
  const t = Math.round(duree_s / (distance_m / 100));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} /100 m`;
}
