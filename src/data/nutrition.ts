import { supabase, must, myId } from '../lib/supabase';
import type { Aliment, EntreeRepas } from '../lib/types';
import { depuisOff } from '../domain/off';

const ALI = 'id, nom, marque, code, source, kcal, proteines, glucides, lipides, createur';
const REP = 'id, jour, moment, aliment_id, nom, grammes, kcal, proteines, glucides, lipides';
const NUM = ['kcal', 'proteines', 'glucides', 'lipides', 'grammes'] as const;

function nombres<T extends object>(r: T): T {
  const o = { ...r } as Record<string, unknown>;
  for (const k of NUM) if (k in o) o[k] = Number(o[k]);
  return o as T;
}

/** Recherche dans la bibliothèque (mes aliments d'abord, puis les plus courts). */
export async function searchAliments(q: string): Promise<Aliment[]> {
  const t = q.trim().replace(/[%,()]/g, ' ');
  if (!t) return [];
  const rows = must(await supabase.from('aliments').select(ALI).ilike('nom', `%${t}%`).limit(60)) as Aliment[];
  const moi = await myId();
  return rows.map(nombres)
    .sort((a, b) => Number(b.createur === moi) - Number(a.createur === moi) || a.nom.length - b.nom.length || a.nom.localeCompare(b.nom))
    .slice(0, 30);
}

export async function createAliment(a: Pick<Aliment, 'nom' | 'marque' | 'kcal' | 'proteines' | 'glucides' | 'lipides'> & { code?: string | null }): Promise<Aliment> {
  return nombres(must(await supabase.from('aliments').insert({ ...a, source: 'perso', createur: await myId() }).select(ALI).single()) as Aliment);
}

export async function listRepas(jour: string): Promise<EntreeRepas[]> {
  return (must(await supabase.from('repas').select(REP).eq('jour', jour).order('cree_le')) as EntreeRepas[]).map(nombres);
}

export async function addRepas(e: Omit<EntreeRepas, 'id'>): Promise<EntreeRepas> {
  return nombres(must(await supabase.from('repas').insert({ ...e, user_id: await myId() }).select(REP).single()) as EntreeRepas);
}

export async function updateRepas(e: EntreeRepas): Promise<void> {
  const { id, grammes, kcal, proteines, glucides, lipides } = e;
  must(await supabase.from('repas').update({ grammes, kcal, proteines, glucides, lipides }).eq('id', id));
}

export async function deleteRepas(id: string): Promise<void> {
  must(await supabase.from('repas').delete().eq('id', id));
}

async function parCode(code: string): Promise<Aliment | null> {
  const r = must(await supabase.from('aliments').select(ALI).eq('code', code).maybeSingle()) as Aliment | null;
  return r ? nombres(r) : null;
}

/**
 * Produit scanné : d'abord la bibliothèque (déjà scanné par un membre), sinon Open Food Facts,
 * qu'on enregistre dans la bibliothèque pour la prochaine fois. null si le produit est inconnu.
 */
export async function alimentParCode(code: string): Promise<Aliment | null> {
  const deja = await parCode(code);
  if (deja) return deja;
  const rep = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_fr,brands,nutriments`);
  if (!rep.ok) return null;
  const off = depuisOff(await rep.json(), code);
  if (!off) return null;
  const ins = await supabase.from('aliments').insert({ ...off, source: 'off', createur: await myId() }).select(ALI).single();
  if (ins.error?.code === '23505') return parCode(code); // un autre membre vient de l'ajouter
  return nombres(must(ins) as Aliment);
}
