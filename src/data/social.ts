import { supabase, must, myId } from '../lib/supabase';
import { fromRow } from './sessions';
import { PUBLIC_PROFIL } from '../lib/profilPublic';
import type { DoneSession, Profile } from '../lib/types';
import { volumeKg } from '../domain/format';

export type Author = Pick<Profile, 'id' | 'prenom' | 'photo_url'> & { points?: number | null; coach_certifie?: boolean };
export interface FeedMedia { id: string; type: 'image' | 'video'; url: string }
export interface FeedItem {
  session: DoneSession; auteur: Author; nbExos: number; dureeS: number; recordsBattus: number;
  volume: number; medias: FeedMedia[]; nbMessages: number;
}

const SEL = 'id, user_id, modele_id, nom, debut, fin, partagee, importee, records_battus, series_faites(exercice_id, numero, reps, poids, duree_s, distance_m, denivele_m, note)';

/** Points (grade) de chaque membre, calculés par la base. Vide si la base n'est pas à jour (migration 0009). */
export async function memberPoints(ids: string[]): Promise<Map<string, number>> {
  if (!ids.length) return new Map();
  const r = await supabase.rpc('points_membres', { ids });
  if (r.error) return new Map();
  return new Map((r.data as { user_id: string; points: number }[]).map((x) => [x.user_id, x.points]));
}

/** Photos et vidéos partagées de ces séances (3 au plus par séance), avec liens temporaires. */
async function feedMedias(seanceIds: string[]): Promise<Map<string, FeedMedia[]>> {
  const out = new Map<string, FeedMedia[]>();
  if (!seanceIds.length) return out;
  const r = await supabase.from('medias').select('id, seance_id, type, chemin, seances_faites!inner(medias_partages)')
    .in('seance_id', seanceIds).eq('seances_faites.medias_partages', true).order('cree_le');
  if (r.error || !r.data?.length) return out;
  const rows = (r.data as unknown as { id: string; seance_id: string; type: 'image' | 'video'; chemin: string }[])
    .filter((m, i, all) => all.slice(0, i).filter((x) => x.seance_id === m.seance_id).length < 3);
  const urls = (await supabase.storage.from('medias').createSignedUrls(rows.map((m) => m.chemin), 3600)).data ?? [];
  rows.forEach((m, i) => {
    const url = urls[i]?.signedUrl;
    if (url) out.set(m.seance_id, [...(out.get(m.seance_id) ?? []), { id: m.id, type: m.type, url }]);
  });
  return out;
}

async function messageCounts(seanceIds: string[]): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  if (!seanceIds.length) return m;
  const r = await supabase.from('commentaires').select('seance_id').in('seance_id', seanceIds);
  if (r.error) return m;
  for (const x of r.data as { seance_id: string }[]) m.set(x.seance_id, (m.get(x.seance_id) ?? 0) + 1);
  return m;
}
const PAGE = 20;

/** Mes séances partagées et celles des personnes que je suis (la base filtre les autres), 20 par page. */
export async function feed(before?: string, auteur?: string, limite = PAGE): Promise<FeedItem[]> {
  let q = supabase.from('seances_faites').select(SEL).eq('partagee', true).not('fin', 'is', null)
    .order('debut', { ascending: false }).limit(limite);
  if (before) q = q.lt('debut', before);
  if (auteur) q = q.eq('user_id', auteur);
  const rows = must(await q) as unknown as Parameters<typeof fromRow>[0][];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const sids = rows.map((r) => r.id);
  const [auteurs, points, medias, messages] = await Promise.all([
    ids.length ? supabase.from('profils').select(PUBLIC_PROFIL).in('id', ids).then((x) => must(x) as Author[]) : Promise.resolve([] as Author[]),
    memberPoints(ids).catch(() => new Map<string, number>()),
    feedMedias(sids).catch(() => new Map<string, FeedMedia[]>()),
    messageCounts(sids).catch(() => new Map<string, number>()),
  ]);
  const parId = new Map(auteurs.map((a) => [a.id, a]));
  return rows.map((r) => {
    const s = fromRow(r);
    const a = parId.get(s.user_id) ?? { id: s.user_id, prenom: '?', photo_url: null };
    return {
      session: s,
      auteur: { ...a, points: points.get(s.user_id) ?? null },
      nbExos: new Set(s.series.map((x) => x.exercice_id)).size,
      dureeS: s.fin ? Math.max(0, (new Date(s.fin).getTime() - new Date(s.debut).getTime()) / 1000) : 0,
      recordsBattus: s.records_battus ?? 0,
      volume: volumeKg(s.series),
      medias: medias.get(s.id) ?? [],
      nbMessages: messages.get(s.id) ?? 0,
    };
  });
}

/** Nombre de séances terminées d'un membre (null si la base n'est pas à jour, migration 0024). */
export async function nbSeances(id: string): Promise<number | null> {
  const r = await supabase.rpc('nb_seances_membres', { ids: [id] });
  if (r.error) return null;
  return (r.data as { nb: number }[])[0]?.nb ?? 0;
}

export async function getMembre(id: string): Promise<Author | null> {
  const r = must(await supabase.from('profils').select(PUBLIC_PROFIL).eq('id', id).limit(1)) as Author[];
  return r[0] ?? null;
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
  let req = supabase.from('profils').select(PUBLIC_PROFIL).neq('id', uid).neq('prenom', '').order('prenom').limit(100);
  const t = q.trim().replace(/[%,()]/g, ' ');
  if (t) req = req.ilike('prenom', `%${t}%`);
  return must(await req) as Author[];
}

export interface Message { id: string; seance_id: string; texte: string; cree_le: string; auteur: Author }

async function auteursDe(ids: string[]): Promise<Map<string, Author>> {
  const u = [...new Set(ids)];
  if (!u.length) return new Map();
  const rows = must(await supabase.from('profils').select(PUBLIC_PROFIL).in('id', u)) as Author[];
  return new Map(rows.map((a) => [a.id, a]));
}

/** Messages laissés sur une activité, du plus ancien au plus récent. */
export async function listMessages(seanceId: string): Promise<Message[]> {
  const r = await supabase.from('commentaires').select('id, seance_id, user_id, texte, cree_le').eq('seance_id', seanceId).order('cree_le');
  if (r.error) return [];
  const rows = r.data as { id: string; seance_id: string; user_id: string; texte: string; cree_le: string }[];
  const a = await auteursDe(rows.map((x) => x.user_id));
  return rows.map(({ user_id, ...m }) => ({ ...m, auteur: a.get(user_id) ?? { id: user_id, prenom: '?', photo_url: null } }));
}

export async function addMessage(seanceId: string, texte: string): Promise<void> {
  must(await supabase.from('commentaires').insert({ seance_id: seanceId, texte: texte.trim().slice(0, 500) }));
}

export async function deleteMessage(id: string): Promise<void> {
  must(await supabase.from('commentaires').delete().eq('id', id));
}

export type Notif =
  | { kind: 'message'; id: string; date: string; auteur: Author; seance_id: string; seance_nom: string; texte: string }
  | { kind: 'abonne'; id: string; date: string; auteur: Author };

/** Messages des autres sur mes activités et nouveaux abonnés, du plus récent au plus ancien. */
export async function listNotifications(): Promise<Notif[]> {
  const uid = await myId();
  const [m, f] = await Promise.all([
    supabase.from('commentaires').select('id, seance_id, user_id, texte, cree_le, seances_faites!inner(user_id, nom)')
      .eq('seances_faites.user_id', uid).neq('user_id', uid).order('cree_le', { ascending: false }).limit(50),
    supabase.from('abonnements').select('suiveur, cree_le').eq('suivi', uid).order('cree_le', { ascending: false }).limit(50),
  ]);
  const msgs = (m.error ? [] : m.data) as unknown as { id: string; seance_id: string; user_id: string; texte: string; cree_le: string; seances_faites: { nom: string } }[];
  const abos = (f.error ? [] : f.data) as { suiveur: string; cree_le: string }[];
  const a = await auteursDe([...msgs.map((x) => x.user_id), ...abos.map((x) => x.suiveur)]);
  const inconnu = (id: string): Author => ({ id, prenom: '?', photo_url: null });
  const out: Notif[] = [
    ...msgs.map((x) => ({ kind: 'message' as const, id: x.id, date: x.cree_le, auteur: a.get(x.user_id) ?? inconnu(x.user_id), seance_id: x.seance_id, seance_nom: x.seances_faites?.nom ?? '', texte: x.texte })),
    ...abos.map((x) => ({ kind: 'abonne' as const, id: `abo-${x.suiveur}`, date: x.cree_le, auteur: a.get(x.suiveur) ?? inconnu(x.suiveur) })),
  ];
  return out.sort((p, q) => q.date.localeCompare(p.date)).slice(0, 50);
}

const VUES = 'notifs-vues';
export const notifsVues = (): string => localStorage.getItem(VUES) ?? '';
export const marquerNotifsVues = (): void => localStorage.setItem(VUES, new Date().toISOString());
export const nonLues = (n: Notif[]): number => { const v = notifsVues(); return n.filter((x) => x.date > v).length; };
