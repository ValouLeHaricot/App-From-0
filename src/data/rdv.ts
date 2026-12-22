import { supabase, must, myId } from '../lib/supabase';
import { isoDay } from '../domain/week';

export type GenreRdv = 'seance' | 'accompagnement';
export interface RendezVous {
  id: string; coach_id: string; client_id: string; debut: string; duree_min: number;
  genre: GenreRdv; modele_id: string | null; note: string | null;
}
export type NouveauRdv = Omit<RendezVous, 'id' | 'coach_id'>;
const SEL = 'id, coach_id, client_id, debut, duree_min, genre, modele_id, note';

/** Mes rendez-vous de coach entre deux instants (ISO), dans l'ordre. */
export async function listRdvCoach(du: string, au: string): Promise<RendezVous[]> {
  return must(await supabase.from('rendez_vous').select(SEL).eq('coach_id', await myId()).gte('debut', du).lt('debut', au).order('debut')) as RendezVous[];
}
/** Côté client : les rendez-vous posés par mon coach. Vide si la table n'existe pas encore. */
export async function listRdvClient(du: string, au: string): Promise<RendezVous[]> {
  const r = await supabase.from('rendez_vous').select(SEL).eq('client_id', await myId()).gte('debut', du).lt('debut', au).order('debut');
  return r.error ? [] : (r.data as RendezVous[]);
}
export async function creerRdv(r: NouveauRdv): Promise<RendezVous> {
  return must(await supabase.from('rendez_vous').insert({ ...r, coach_id: await myId() }).select(SEL).single()) as RendezVous;
}
export async function supprimerRdv(id: string): Promise<void> {
  must(await supabase.from('rendez_vous').delete().eq('id', id));
}

/** « 18:00 » à l'heure locale. */
export const heureDe = (iso: string) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
/** Jour local (AAAA-MM-JJ) d'un instant. */
export const jourDe = (iso: string) => isoDay(new Date(iso));
