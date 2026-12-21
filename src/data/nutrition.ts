import { supabase, must, myId } from '../lib/supabase';
import type { Aliment, EntreeRepas } from '../lib/types';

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

export async function createAliment(a: Pick<Aliment, 'nom' | 'marque' | 'kcal' | 'proteines' | 'glucides' | 'lipides'>): Promise<Aliment> {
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
