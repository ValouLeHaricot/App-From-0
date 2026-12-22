import { PUBLIC_PROFIL } from '../lib/profilPublic';
import { supabase, must, myId } from '../lib/supabase';
import { enqueue, flush } from '../offline/queue';
import type { DoneSession, DoneSet, Profile } from '../lib/types';

const SEL = 'id, user_id, modele_id, nom, debut, fin, partagee, importee, records_battus, series_faites(exercice_id, numero, reps, poids, duree_s, distance_m, denivele_m, note)';

interface Row { id: string; user_id: string; modele_id: string | null; nom: string; debut: string; fin: string | null;
  partagee: boolean; importee: boolean; records_battus: number; series_faites: DoneSet[]; medias_partages?: boolean }

export function fromRow(r: Row): DoneSession {
  return {
    id: r.id, user_id: r.user_id, template_id: r.modele_id, nom: r.nom, debut: r.debut, fin: r.fin, partagee: r.partagee,
    importee: r.importee, records_battus: r.records_battus,
    ...(r.medias_partages != null ? { medias_partages: r.medias_partages } : {}),
    series: (r.series_faites ?? []).map((s) => ({ ...s, poids: s.poids == null ? null : Number(s.poids) }))
      .sort((a, b) => a.exercice_id.localeCompare(b.exercice_id) || a.numero - b.numero),
  };
}

/** Enregistre une séance complète (course, import) en passant par la file d'envoi. */
export async function saveSession(s: DoneSession): Promise<DoneSession> {
  await enqueue({ kind: 'upsertSession', payload: {
    id: s.id, user_id: s.user_id || (await myId()), modele_id: s.template_id, nom: s.nom, debut: s.debut, fin: s.fin,
    partagee: s.partagee, importee: !!s.importee, records_battus: s.records_battus ?? 0 } });
  for (const x of s.series) await enqueue({ kind: 'upsertSet', payload: { seance_id: s.id, ...x } });
  await flush();
  return s;
}

export async function setShared(id: string, partagee: boolean): Promise<void> {
  await enqueue({ kind: 'setShared', payload: { id, partagee } });
  await flush();
}

/** Mes séances terminées, ou celles d'un client que je coache. */
export async function listMySessions(membre?: string): Promise<DoneSession[]> {
  const uid = membre ?? await myId();
  const rows = must(await supabase.from('seances_faites').select(SEL).eq('user_id', uid).not('fin', 'is', null)
    .order('debut', { ascending: false }).limit(500)) as unknown as Row[];
  return rows.map(fromRow);
}

export async function getSession(id: string): Promise<{ session: DoneSession; auteur: Pick<Profile, 'id' | 'prenom' | 'photo_url' | 'coach_certifie'>; exercices: Record<string, { nom: string; type: string; image_url: string | null }> }> {
  const r = must(await supabase.from('seances_faites').select(SEL.replace('records_battus,', 'records_battus, medias_partages,')).eq('id', id).single()) as unknown as Row;
  const session = fromRow(r);
  const auteur = must(await supabase.from('profils').select(PUBLIC_PROFIL).eq('id', r.user_id).single()) as Pick<Profile, 'id' | 'prenom' | 'photo_url' | 'coach_certifie'>;
  const ids = [...new Set(session.series.map((s) => s.exercice_id))];
  const ex = ids.length ? must(await supabase.from('exercices').select('id, nom, type, image_url').in('id', ids)) as { id: string; nom: string; type: string; image_url: string | null }[] : [];
  return { session, auteur, exercices: Object.fromEntries(ex.map((e) => [e.id, e])) };
}
