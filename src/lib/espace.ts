/** Espace perso ou espace coach : il suit la page affichée (les pages du coach commencent par « coach »). */
export type Espace = 'perso' | 'coach';

export const espaceDe = (route: string): Espace => (route.startsWith('coach') ? 'coach' : 'perso');
export const accueilDe = (e: Espace): string => (e === 'coach' ? '#/coach' : '#/');
export const autre = (e: Espace): Espace => (e === 'coach' ? 'perso' : 'coach');
export const NOM_ESPACE: Record<Espace, string> = { perso: 'Mon espace', coach: 'Espace coach' };

/** Après un glissé : on change d'espace si la page est montée d'un bon quart, ou d'un coup rapide vers le haut. */
export function doitBasculer(dy: number, vitesse: number, hauteur: number): boolean {
  if (dy >= 0) return false;
  return -dy > hauteur * 0.28 || (vitesse < -0.6 && -dy > 40);
}
