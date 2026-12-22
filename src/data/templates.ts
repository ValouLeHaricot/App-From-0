import { supabase, must, myId } from '../lib/supabase';
import type { Exercise, SetTarget, Template, TemplateExercise } from '../lib/types';

const SEL = 'id, user_id, nom, emoji, modeles_exercices(exercice_id, ordre, repos_s, series, lie, exercices(id, nom, description, type, muscles, materiel, image_url, createur))';

interface Row { id: string; user_id?: string; nom: string; emoji: string | null; modeles_exercices: { exercice_id: string; ordre: number; repos_s: number; series: SetTarget[]; lie?: boolean | null; exercices: Exercise }[] }

function fromRow(r: Row, moi?: string): Template {
  return {
    id: r.id, nom: r.nom, emoji: r.emoji ?? null, ...(moi && r.user_id && r.user_id !== moi ? { coach: true } : {}),
    exercices: r.modeles_exercices
      .map((m) => ({ exercice_id: m.exercice_id, ordre: m.ordre, repos_s: m.repos_s, series: m.series, lie: !!m.lie, exercice: m.exercices }))
      .sort((a, b) => a.ordre - b.ordre),
  };
}

/** Mes séances, puis celles de mon coach (coach: true) que je peux lancer. */
export async function listTemplates(): Promise<Template[]> {
  const [rows, moi] = await Promise.all([supabase.from('modeles').select(SEL).order('cree_le').then((r) => must(r) as unknown as Row[]), myId()]);
  const t = rows.map((r) => fromRow(r, moi));
  return [...t.filter((x) => !x.coach), ...t.filter((x) => x.coach)];
}

export async function getTemplate(id: string): Promise<Template> {
  return fromRow(must(await supabase.from('modeles').select(SEL).eq('id', id).single()) as unknown as Row);
}

/** Crée ou met à jour une séance modèle et remplace ses exercices. */
export async function saveTemplate(t: Template): Promise<Template> {
  const user_id = await myId();
  const head = t.id
    ? must(await supabase.from('modeles').update({ nom: t.nom, emoji: t.emoji ?? null }).eq('id', t.id).select('id').single())
    : must(await supabase.from('modeles').insert({ nom: t.nom, emoji: t.emoji ?? null, user_id }).select('id').single());
  const id = (head as { id: string }).id;
  must(await supabase.from('modeles_exercices').delete().eq('modele_id', id));
  const lignes = t.exercices.map((e: TemplateExercise, i) => ({
    modele_id: id, exercice_id: e.exercice_id, ordre: i, repos_s: e.repos_s, series: e.series, lie: !!e.lie && i < t.exercices.length - 1,
  }));
  if (lignes.length) must(await supabase.from('modeles_exercices').insert(lignes));
  return getTemplate(id);
}

export async function duplicateTemplate(id: string): Promise<Template> {
  const t = await getTemplate(id);
  return saveTemplate({ ...t, id: '', nom: `${t.nom} (copie)` });
}

export async function deleteTemplate(id: string): Promise<void> {
  must(await supabase.from('modeles').delete().eq('id', id));
}
