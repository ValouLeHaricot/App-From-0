import { supabase, must, myId } from '../lib/supabase';
import { fromRow } from './sessions';
import type { DoneSession, Profile } from '../lib/types';

export type Author = Pick<Profile, 'id' | 'prenom' | 'photo_url'>;
export interface FeedItem { session: DoneSession; auteur: Author; nbExos: number; dureeS: number; recordsBattus: number }

const SEL = 'id, user_id, modele_id, nom, debut, fin, partagee, importee, records_battus, series_faites(exercice_id, numero, reps, poids, duree_s, distance_m, note)';
const PAGE = 20;

/** Mes séances partagées et celles des personnes que je suis (la base filtre les autres), 20 par page. */
export async function feed(before?: string): Promise<FeedItem[]> {
  let q = supabase.from('seances_faites').select(SEL).eq('partagee', true).not('fin', 'is', null)
    .order('debut', { ascending: false }).limit(PAGE);
  if (before) q = q.lt('debut', before);
  const rows = must(await q) as unknown as Parameters<typeof fromRow>[0][];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const auteurs = ids.length ? must(await supabase.from('profils').select('id, prenom, photo_url').in('id', ids)) as Author[] : [];
  const parId = new Map(auteurs.map((a) => [a.id, a]));
  return rows.map((r) => {
    const s = fromRow(r);
    return {
      session: s,
      auteur: parId.get(s.user_id) ?? { id: s.user_id, prenom: '?', photo_url: null },
      nbExos: new Set(s.series.map((x) => x.exercice_id)).size,
      dureeS: s.fin ? Math.max(0, (new Date(s.fin).getTime() - new Date(s.debut).getTime()) / 1000) : 0,
      recordsBattus: s.records_battus ?? 0,
    };
  });
}

export async function myFollows(): Promise<Set<string>> {
  const uid = await myId();
  const rows = must(await supabase.from('abonnements').select('suivi').eq('suiveur', uid)) as { suivi: string }[];
  return new Set(rows.map((r) => r.suivi));
}

export async function isFollowing(id: string): Promise<boolean> {
  return (await myFollows()).has(id);
}

export async function follow(id: string): Promise<void> {
  const uid = await myId();
  must(await supabase.from('abonnements').upsert({ suiveur: uid, suivi: id }));
}

export async function unfollow(id: string): Promise<void> {
  const uid = await myId();
  must(await supabase.from('abonnements').delete().eq('suiveur', uid).eq('suivi', id));
}

export async function listMembers(q = ''): Promise<Author[]> {
  const uid = await myId();
  let req = supabase.from('profils').select('id, prenom, photo_url').neq('id', uid).neq('prenom', '').order('prenom').limit(100);
  const t = q.trim().replace(/[%,()]/g, ' ');
  if (t) req = req.ilike('prenom', `%${t}%`);
  return must(await req) as Author[];
}
