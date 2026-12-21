import { supabase, must } from '../lib/supabase';

export interface MediaRow { id: string; exercice_id: string; type: 'image' | 'video'; chemin: string }

/** Lien temporaire (1 h) vers un fichier du stockage privé. */
export async function mediaUrl(chemin: string): Promise<string> {
  const { data, error } = await supabase.storage.from('medias').createSignedUrl(chemin, 3600);
  if (error) throw error;
  return data.signedUrl;
}

/** Commentaires et médias d'une séance (ceux que j'ai le droit de voir), avec liens temporaires. */
export async function sessionExtras(seanceId: string): Promise<{ notes: Record<string, string>; medias: (MediaRow & { url: string })[] }> {
  const [n, m] = await Promise.all([
    supabase.from('exos_notes').select('exercice_id, commentaire').eq('seance_id', seanceId),
    supabase.from('medias').select('id, exercice_id, type, chemin').eq('seance_id', seanceId).order('cree_le'),
  ]);
  // Avant la migration 0008, ces tables n'existent pas : on n'affiche simplement rien.
  if (n.error || m.error) return { notes: {}, medias: [] };
  const rows = must(m) as MediaRow[];
  const urls = rows.length
    ? (await supabase.storage.from('medias').createSignedUrls(rows.map((r) => r.chemin), 3600)).data ?? []
    : [];
  return {
    notes: Object.fromEntries((n.data as { exercice_id: string; commentaire: string }[]).filter((x) => x.commentaire.trim()).map((x) => [x.exercice_id, x.commentaire])),
    medias: rows.map((r, i) => ({ ...r, url: urls[i]?.signedUrl ?? '' })).filter((r) => r.url),
  };
}
