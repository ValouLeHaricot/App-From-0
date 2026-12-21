// Planning du mois : un jour porte une séance (id du modèle), une activité (« act:natation ») ou rien (repos).
import { ajouterJours } from './cycle';
import { sportDeCle, type Sport } from './sports';

export const PREFIXE_ACTIVITE = 'act:';

export function activiteDuPlan(v: string | null | undefined): Sport | null {
  return v?.startsWith(PREFIXE_ACTIVITE) ? sportDeCle(v.slice(PREFIXE_ACTIVITE.length)) : null;
}

/** Dates d'une récurrence entre deux jours inclus (au plus un an de dates). */
export function datesRecurrence(du: string, au: string, pas: 'jour' | 'semaine'): string[] {
  const out: string[] = [];
  for (let d = du; d <= au && out.length < 366; d = ajouterJours(d, pas === 'jour' ? 1 : 7)) out.push(d);
  return out;
}
