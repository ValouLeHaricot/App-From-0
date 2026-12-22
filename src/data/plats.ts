import { supabase, must, myId } from '../lib/supabase';
import type { EntreeRepas } from '../lib/types';

/** Un plat que le coach propose à son client pour un repas d'une journée (valeurs copiées). */
export type Plat = EntreeRepas & { client_id: string; coach_id: string };
const SEL = 'id, coach_id, client_id, jour, moment, aliment_id, nom, grammes, kcal, proteines, glucides, lipides';
const nombres = (p: Plat): Plat => ({ ...p, grammes: +p.grammes, kcal: +p.kcal, proteines: +p.proteines, glucides: +p.glucides, lipides: +p.lipides });

/** Coach : ce que j'ai proposé à ce client pour ce jour. */
export async function platsPour(client: string, jour: string): Promise<Plat[]> {
  const rows = must(await supabase.from('plats_proposes').select(SEL).eq('coach_id', await myId()).eq('client_id', client).eq('jour', jour).order('cree_le')) as Plat[];
  return rows.map(nombres);
}
/** Client : ce que mon coach me propose ce jour-là. Vide si la table n'existe pas encore. */
export async function platsDuJour(jour: string): Promise<Plat[]> {
  const r = await supabase.from('plats_proposes').select(SEL).eq('client_id', await myId()).eq('jour', jour).order('cree_le');
  return r.error ? [] : (r.data as Plat[]).map(nombres);
}
export async function proposerPlat(client: string, e: Omit<EntreeRepas, 'id'>): Promise<Plat> {
  return nombres(must(await supabase.from('plats_proposes').insert({ ...e, client_id: client, coach_id: await myId() }).select(SEL).single()) as Plat);
}
export async function retirerPlat(id: string): Promise<void> {
  must(await supabase.from('plats_proposes').delete().eq('id', id));
}
