import { supabase, must, myId } from '../lib/supabase';
import type { Aliment, EntreeRepas, MonAliment } from '../lib/types';
import { depuisOff } from '../domain/off';
import { trierAliments } from '../domain/aliments';

const ALI = 'id, nom, marque, code, source, kcal, proteines, glucides, lipides, createur';
const REP = 'id, jour, moment, aliment_id, nom, grammes, kcal, proteines, glucides, lipides';
const NUM = ['kcal', 'proteines', 'glucides', 'lipides', 'grammes'] as const;

function nombres<T extends object>(r: T): T {
  const o = { ...r } as Record<string, unknown>;
  for (const k of NUM) if (k in o) o[k] = Number(o[k]);
  return o as T;
}

/** Recherche dans la bibliothèque (favoris d'abord, puis mes aliments, puis les plus courts). */
export async function searchAliments(q: string): Promise<MonAliment[]> {
  const t = q.trim().replace(/[%,()]/g, ' ');
  if (!t) return [];
  const rows = (must(await supabase.from('aliments').select(ALI).ilike('nom', `%${t}%`).limit(60)) as Aliment[]).map(nombres);
  return (await avecMes(rows)).slice(0, 30);
}

async function avecMes(rows: Aliment[]): Promise<MonAliment[]> {
  const ids = rows.map((r) => r.id);
  const mes = ids.length ? must(await supabase.from('mes_aliments').select('aliment_id, favori').in('aliment_id', ids)) as { aliment_id: string; favori: boolean }[] : [];
  return trierAliments(rows, new Map(mes.map((m) => [m.aliment_id, m.favori])));
}

/** Les aliments de la base rangés dans une catégorie. */
export async function listParCategorie(categorie: string): Promise<MonAliment[]> {
  const rows = (must(await supabase.from('aliments').select(ALI).eq('categorie', categorie).order('nom').limit(200)) as Aliment[]).map(nombres);
  return avecMes(rows);
}

/** Mes aliments, les plus récents d'abord. */
export async function listMesAliments(): Promise<MonAliment[]> {
  const rows = must(await supabase.from('mes_aliments').select(`favori, aliments (${ALI})`).order('ajoute_le', { ascending: false })) as unknown as { favori: boolean; aliments: Aliment | null }[];
  return rows.filter((r) => r.aliments).map((r) => ({ ...nombres(r.aliments as Aliment), favori: r.favori }));
}

export async function setFavori(alimentId: string, favori: boolean): Promise<void> {
  must(await supabase.from('mes_aliments').upsert({ user_id: await myId(), aliment_id: alimentId, favori }, { onConflict: 'user_id,aliment_id' }));
}

async function garder(alimentId: string): Promise<void> {
  must(await supabase.from('mes_aliments').upsert({ user_id: await myId(), aliment_id: alimentId }, { onConflict: 'user_id,aliment_id', ignoreDuplicates: true }));
}

export async function retirerDeMesAliments(alimentId: string): Promise<void> {
  must(await supabase.from('mes_aliments').delete().eq('aliment_id', alimentId));
}

export async function updateAliment(a: Pick<Aliment, 'id' | 'nom' | 'marque' | 'kcal' | 'proteines' | 'glucides' | 'lipides'>): Promise<void> {
  const { id, ...v } = a;
  must(await supabase.from('aliments').update(v).eq('id', id));
}

export async function deleteAliment(id: string): Promise<void> {
  must(await supabase.from('aliments').delete().eq('id', id));
}

export async function createAliment(a: Pick<Aliment, 'nom' | 'marque' | 'kcal' | 'proteines' | 'glucides' | 'lipides'> & { code?: string | null }): Promise<Aliment> {
  return nombres(must(await supabase.from('aliments').insert({ ...a, source: 'perso', createur: await myId() }).select(ALI).single()) as Aliment);
}

export async function listRepas(jour: string): Promise<EntreeRepas[]> {
  return (must(await supabase.from('repas').select(REP).eq('user_id', await myId()).eq('jour', jour).order('cree_le')) as EntreeRepas[]).map(nombres);
}

/** Bilan par jour des repas d'un client (pour son coach), du plus récent au plus ancien. */
export async function bilanRepas(membre: string, du: string, au: string): Promise<{ jour: string; kcal: number; proteines: number; glucides: number; lipides: number }[]> {
  const rows = must(await supabase.from('repas').select('jour, kcal, proteines, glucides, lipides').eq('user_id', membre).gte('jour', du).lte('jour', au)) as
    { jour: string; kcal: number | string; proteines: number | string; glucides: number | string; lipides: number | string }[];
  const m = new Map<string, { jour: string; kcal: number; proteines: number; glucides: number; lipides: number }>();
  for (const r of rows) {
    const t = m.get(r.jour) ?? { jour: r.jour, kcal: 0, proteines: 0, glucides: 0, lipides: 0 };
    t.kcal += Number(r.kcal); t.proteines += Number(r.proteines); t.glucides += Number(r.glucides); t.lipides += Number(r.lipides);
    m.set(r.jour, t);
  }
  return [...m.values()].sort((a, b) => b.jour.localeCompare(a.jour));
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
  if (deja) { await garder(deja.id).catch(() => {}); return deja; }
  const rep = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_fr,brands,nutriments`);
  if (!rep.ok) return null;
  const off = depuisOff(await rep.json(), code);
  if (!off) return null;
  const ins = await supabase.from('aliments').insert({ ...off, source: 'off', createur: await myId() }).select(ALI).single();
  if (ins.error?.code === '23505') return parCode(code); // un autre membre vient de l'ajouter
  return nombres(must(ins) as Aliment);
}
