import { supabase, must, myId } from '../lib/supabase';
import { PUBLIC_PROFIL } from '../lib/profilPublic';
import type { Author } from './social';

export type Statut = 'en_attente' | 'accepte';
export interface Lien { membre: Author; statut: Statut; cree_le: string }
type Ligne = { coach_id: string; client_id: string; statut: Statut; cree_le: string };

async function profils(ids: string[]): Promise<Map<string, Author>> {
  if (!ids.length) return new Map();
  const rows = must(await supabase.from('profils').select(PUBLIC_PROFIL).in('id', [...new Set(ids)])) as Author[];
  return new Map(rows.map((a) => [a.id, a]));
}
const inconnu = (id: string): Author => ({ id, prenom: '?', photo_url: null });

/** Mes clients (acceptés) et mes demandes en attente, du plus récent au plus ancien. */
export async function listClients(): Promise<Lien[]> {
  const uid = await myId();
  const rows = must(await supabase.from('coachings').select('coach_id, client_id, statut, cree_le').eq('coach_id', uid).order('cree_le', { ascending: false })) as Ligne[];
  const p = await profils(rows.map((r) => r.client_id));
  return rows.map((r) => ({ membre: p.get(r.client_id) ?? inconnu(r.client_id), statut: r.statut, cree_le: r.cree_le }));
}

/** Mes coachs : celui que j'ai accepté et les demandes reçues. */
export async function listCoachs(): Promise<Lien[]> {
  const uid = await myId();
  const r = await supabase.from('coachings').select('coach_id, client_id, statut, cree_le').eq('client_id', uid).order('cree_le', { ascending: false });
  if (r.error) return [];
  const rows = r.data as Ligne[];
  const p = await profils(rows.map((x) => x.coach_id));
  return rows.map((x) => ({ membre: p.get(x.coach_id) ?? inconnu(x.coach_id), statut: x.statut, cree_le: x.cree_le }));
}

export async function envoyerDemande(client: string): Promise<void> {
  must(await supabase.from('coachings').insert({ coach_id: await myId(), client_id: client }));
}
export async function accepterCoach(coach: string): Promise<void> {
  must(await supabase.from('coachings').update({ statut: 'accepte', accepte_le: new Date().toISOString() }).eq('coach_id', coach).eq('client_id', await myId()));
}
/** Refuser une demande ou arrêter le coaching (côté client). */
export async function quitterCoach(coach: string): Promise<void> {
  must(await supabase.from('coachings').delete().eq('coach_id', coach).eq('client_id', await myId()));
}
/** Annuler une demande ou arrêter de suivre un client (côté coach). */
export async function retirerClient(client: string): Promise<void> {
  must(await supabase.from('coachings').delete().eq('coach_id', await myId()).eq('client_id', client));
}

/** Macros du jour fixées par un coach. */
export interface ObjectifCoach { kcal: number; proteines: number; glucides: number; lipides: number; coach_id: string; maj_le: string }
const OBJ = 'kcal, proteines, glucides, lipides, coach_id, maj_le';

/** Les macros fixées par mon coach (ou, pour un coach, celles de son client). null si aucune, ou si la base n'est pas à jour (migration 0030). */
export async function getObjectifCoach(client?: string): Promise<ObjectifCoach | null> {
  const r = await supabase.from('objectifs_coach').select(OBJ).eq('client_id', client ?? await myId()).maybeSingle();
  return r.error ? null : (r.data as ObjectifCoach | null);
}

export async function setObjectifCoach(client: string, m: { kcal: number; proteines: number; glucides: number; lipides: number }): Promise<void> {
  must(await supabase.from('objectifs_coach').upsert({ client_id: client, coach_id: await myId(), ...m, maj_le: new Date().toISOString() }));
}

/** Retire les macros fixées par le coach (le client revient à son propre calcul). */
export async function retirerObjectifCoach(client?: string): Promise<void> {
  must(await supabase.from('objectifs_coach').delete().eq('client_id', client ?? await myId()));
}
