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

/**
 * Id gardé dans la session locale de Supabase, même si le jeton a expiré.
 * Hors ligne, getSession() ne rend plus la session expirée : on lit alors directement l'appareil.
 */
export function storedUserId(): string | null {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !/^sb-.*-auth-token$/.test(k)) continue;
      const v = JSON.parse(localStorage.getItem(k) ?? 'null');
      const id = v?.user?.id ?? v?.currentSession?.user?.id;
      if (typeof id === 'string') return id;
    }
  } catch { /* stockage illisible */ }
  return null;
}

/** Id de l'utilisateur connecté (marche hors ligne, même avec un jeton expiré). */
export async function myId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id ?? storedUserId();
  if (!id) throw new Error('Non connecté');
  return id;
}
