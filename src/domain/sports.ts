// Activités saisies à la main (sans GPS) : chacune est un exercice de la base commune.
export type CleSport = 'course' | 'natation' | 'randonnee' | 'equitation' | 'ski' | 'hyrox' | 'autre';

export interface Sport {
  cle: CleSport;
  nom: string;
  emoji: string;
  source: string; // source_id de l'exercice dans la base
  distance: 'km' | 'm' | 'km-facultatif';
  denivele: boolean;
  allure: 'km' | '100m' | null;
  libre?: boolean; // le nom est tapé par le membre
}

export const SPORTS: Sport[] = [
  { cle: 'course', nom: 'Course à pied', emoji: '🏃', source: 'fr-course', distance: 'km', denivele: false, allure: 'km' },
  { cle: 'natation', nom: 'Natation', emoji: '🏊', source: 'fr-natation', distance: 'm', denivele: false, allure: '100m' },
  { cle: 'randonnee', nom: 'Randonnée', emoji: '🥾', source: 'fr-randonnee', distance: 'km', denivele: true, allure: null },
  { cle: 'equitation', nom: 'Équitation', emoji: '🐎', source: 'fr-equitation', distance: 'km-facultatif', denivele: false, allure: null },
  { cle: 'ski', nom: 'Ski', emoji: '⛷️', source: 'fr-ski', distance: 'km-facultatif', denivele: true, allure: null },
  { cle: 'hyrox', nom: 'Hyrox', emoji: '🏁', source: 'fr-hyrox', distance: 'km-facultatif', denivele: false, allure: null },
  { cle: 'autre', nom: 'Autre activité', emoji: '🏅', source: 'fr-autre', distance: 'km-facultatif', denivele: false, allure: null, libre: true },
];

export function sportDuNom(nom: string): Sport | null {
  return SPORTS.find((s) => s.nom === nom) ?? null;
}

/** Allure de nage : temps pour 100 m. */
export function formatPace100(distance_m: number, duree_s: number): string {
  const t = Math.round(duree_s / (distance_m / 100));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} /100 m`;
}

export const sportDeCle = (cle: string): Sport | null => SPORTS.find((s) => s.cle === cle) ?? null;

/** « 1:05:09 » : chrono d'une activité. */
export function chronoLong(s: number): string {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/** Date ISO → valeur d'un champ « datetime-local » (heure du téléphone). */
export function versLocal(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
