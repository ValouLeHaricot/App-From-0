import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Vrai si l'app a reçu l'adresse et la clé de la base (voir docs/guide-supabase.md). */
export const configured = !!(url && key);

export const supabase: SupabaseClient = createClient(url || 'http://localhost:54321', key || 'cle-manquante', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

/** Lève l'erreur Supabase si présente, sinon rend les données. */
export function must<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

/** Id de l'utilisateur connecté (lu dans la session gardée sur l'appareil, marche hors ligne). */
export async function myId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Non connecté');
  return id;
}
