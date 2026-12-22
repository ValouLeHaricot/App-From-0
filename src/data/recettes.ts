import { supabase, must, myId } from '../lib/supabase';
import { compresser } from '../lib/media';
import type { Ingredient, Recette } from '../lib/types';
import type { Author } from './social';
import { PUBLIC_PROFIL } from '../lib/profilPublic';

const SEL = 'id, user_id, nom, photo_url, portions, temps_min, etapes, partagee, cree_le, recette_ingredients(aliment_id, nom, grammes, kcal, proteines, glucides, lipides, ordre)';
type Ligne = Omit<Recette, 'ingredients'> & { recette_ingredients?: (Ingredient & { ordre: number })[] };

function depuisLigne(r: Ligne): Recette {
  const { recette_ingredients, ...reste } = r;
  const ingredients = [...(recette_ingredients ?? [])].sort((a, b) => a.ordre - b.ordre)
    .map(({ ordre: _o, ...i }) => ({ ...i, grammes: Number(i.grammes), kcal: Number(i.kcal), proteines: Number(i.proteines), glucides: Number(i.glucides), lipides: Number(i.lipides) }));
  return { ...reste, ingredients };
}

export async function listMesRecettes(): Promise<Recette[]> {
  const rows = must(await supabase.from('recettes').select(SEL).eq('user_id', await myId()).order('cree_le', { ascending: false })) as unknown as Ligne[];
  return rows.map(depuisLigne);
}

/** Recettes d'autres membres enregistrées dans mon livre (celles qui ne sont plus publiées disparaissent). */
export async function listLivre(): Promise<Recette[]> {
  const ids = (must(await supabase.from('recettes_livre').select('recette_id').order('ajoute_le', { ascending: false })) as { recette_id: string }[]).map((x) => x.recette_id);
  if (!ids.length) return [];
  const rows = must(await supabase.from('recettes').select(SEL).in('id', ids)) as unknown as Ligne[];
  const parId = new Map(rows.map((r) => [r.id, depuisLigne(r)]));
  return ids.map((id) => parId.get(id)).filter((r): r is Recette => !!r);
}

export async function getRecette(id: string): Promise<{ recette: Recette; auteur: Author; dansLivre: boolean }> {
  const r = depuisLigne(must(await supabase.from('recettes').select(SEL).eq('id', id).single()) as unknown as Ligne);
  const [a, livre] = await Promise.all([
    supabase.from('profils').select(PUBLIC_PROFIL).eq('id', r.user_id).maybeSingle().then((x) => must(x) as Author | null),
    supabase.from('recettes_livre').select('recette_id').eq('recette_id', id).maybeSingle().then((x) => !!must(x)),
  ]);
  return { recette: r, auteur: a ?? { id: r.user_id, prenom: '?', photo_url: null }, dansLivre: livre };
}

export type RecetteEdition = Pick<Recette, 'nom' | 'photo_url' | 'portions' | 'temps_min' | 'etapes' | 'partagee' | 'ingredients'> & { id?: string };

/** Crée ou met à jour une recette ; ses ingrédients sont remplacés en entier. Rend son id. */
export async function saveRecette(r: RecetteEdition): Promise<string> {
  const { id, ingredients, ...champs } = r;
  let rid = id;
  if (rid) must(await supabase.from('recettes').update(champs).eq('id', rid));
  else rid = (must(await supabase.from('recettes').insert({ ...champs, user_id: await myId() }).select('id').single()) as { id: string }).id;
  must(await supabase.from('recette_ingredients').delete().eq('recette_id', rid));
  if (ingredients.length)
    must(await supabase.from('recette_ingredients').insert(ingredients.map((i, ordre) => ({ ...i, ordre, recette_id: rid }))));
  return rid;
}

export async function deleteRecette(id: string): Promise<void> {
  must(await supabase.from('recettes').delete().eq('id', id));
}

export async function setRecettePartagee(id: string, v: boolean): Promise<void> {
  must(await supabase.from('recettes').update({ partagee: v }).eq('id', id));
}

export async function ajouterAuLivre(id: string): Promise<void> {
  must(await supabase.from('recettes_livre').upsert({ recette_id: id, user_id: await myId() }, { onConflict: 'user_id,recette_id' }));
}
export async function retirerDuLivre(id: string): Promise<void> {
  must(await supabase.from('recettes_livre').delete().eq('recette_id', id));
}

/** Photo de recette (compressée), dans mon dossier du stockage public des photos. */
export async function uploadPhotoRecette(file: Blob): Promise<string> {
  const uid = await myId();
  const blob = file instanceof File ? await compresser(file) : file;
  const chemin = `${uid}/recettes/${crypto.randomUUID()}.jpg`;
  const up = await supabase.storage.from('photos').upload(chemin, blob, { contentType: 'image/jpeg' });
  if (up.error) throw up.error;
  return supabase.storage.from('photos').getPublicUrl(chemin).data.publicUrl;
}

/** Recettes publiées par les personnes que je suis (et moi), les plus récentes d'abord. */
/** Dernières recettes publiées par un membre. */
export async function recettesDe(id: string, limite = 10): Promise<Recette[]> {
  const q = supabase.from('recettes').select(SEL).eq('partagee', true).eq('user_id', id).order('cree_le', { ascending: false }).limit(limite);
  return (must(await q) as unknown as Ligne[]).map(depuisLigne);
}

export async function feedRecettes(avant?: string, limite = 20): Promise<{ recette: Recette; auteur: Author }[]> {
  const moi = await myId();
  const suivis = (must(await supabase.from('abonnements').select('suivi').eq('suiveur', moi)) as { suivi: string }[]).map((x) => x.suivi);
  let q = supabase.from('recettes').select(SEL).eq('partagee', true).in('user_id', [moi, ...suivis]).order('cree_le', { ascending: false }).limit(limite);
  if (avant) q = q.lt('cree_le', avant);
  const rows = (must(await q) as unknown as Ligne[]).map(depuisLigne);
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const auteurs = ids.length ? must(await supabase.from('profils').select(PUBLIC_PROFIL).in('id', ids)) as Author[] : [];
  const parId = new Map(auteurs.map((a) => [a.id, a]));
  return rows.map((recette) => ({ recette, auteur: parId.get(recette.user_id) ?? { id: recette.user_id, prenom: '?', photo_url: null } }));
}

/** Recettes que mon coach m'a données, de la plus récente à la plus ancienne. */
export async function listRecettesDuCoach(): Promise<Recette[]> {
  const r = await supabase.from('recettes_donnees').select('recette_id').eq('client_id', await myId()).order('donne_le', { ascending: false });
  if (r.error) return [];
  const ids = (r.data as { recette_id: string }[]).map((x) => x.recette_id);
  if (!ids.length) return [];
  const rows = must(await supabase.from('recettes').select(SEL).in('id', ids)) as unknown as Ligne[];
  const parId = new Map(rows.map((x) => [x.id, depuisLigne(x)]));
  return ids.map((id) => parId.get(id)).filter((x): x is Recette => !!x);
}

/** Pour un coach : les recettes déjà données à ce client. */
export async function recettesDonneesA(client: string): Promise<Set<string>> {
  const r = await supabase.from('recettes_donnees').select('recette_id').eq('client_id', client).eq('coach_id', await myId());
  return new Set(r.error ? [] : (r.data as { recette_id: string }[]).map((x) => x.recette_id));
}

export async function donnerRecette(recette: string, client: string): Promise<void> {
  must(await supabase.from('recettes_donnees').insert({ recette_id: recette, client_id: client, coach_id: await myId() }));
}

export async function reprendreRecette(recette: string, client: string): Promise<void> {
  must(await supabase.from('recettes_donnees').delete().eq('recette_id', recette).eq('client_id', client));
}
