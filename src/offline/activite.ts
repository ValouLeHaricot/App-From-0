import { get, set, del } from 'idb-keyval';
import type { CleSport } from '../domain/sports';

/** Activité en cours (course, natation…) : gardée dans le téléphone pour survivre à la fermeture de l'app. */
export interface ActiviteActive { cle: CleSport; debut: string }

const KEY = 'activite-active';

export const getActivite = async (): Promise<ActiviteActive | null> => (await get<ActiviteActive>(KEY)) ?? null;
export async function demarrerActivite(cle: CleSport): Promise<ActiviteActive> {
  const a = { cle, debut: new Date().toISOString() };
  await set(KEY, a);
  return a;
}
export const effacerActivite = () => del(KEY);
