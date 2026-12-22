import { writable } from 'svelte/store';
import { supabase, must, myId } from '../lib/supabase';
import type { Profile } from '../lib/types';
import { normalizeTheme } from '../ui/theme';

export const me = writable<Profile | null>(null);

const CACHE = 'profil';

function cleanProfile(p: Record<string, unknown>): Profile {
  return {
    id: p.id as string,
    prenom: (p.prenom as string) ?? '',
    sexe: (p.sexe as Profile['sexe']) ?? 'autre',
    est_coach: !!p.est_coach,
    coach_demande: !!p.coach_demande,
    coach_certifie: !!p.coach_certifie,
    theme: normalizeTheme(p.theme as string | null),
    photo_url: (p.photo_url as string) ?? null,
    poids_depart: p.poids_depart == null ? null : Number(p.poids_depart),
    poids_objectif: p.poids_objectif == null ? null : Number(p.poids_objectif),
    date_naissance: (p.date_naissance as string) ?? null,
    taille_cm: p.taille_cm == null ? null : Number(p.taille_cm),
    objectif_nutrition: (p.objectif_nutrition as Profile['objectif_nutrition']) ?? 'maintenir',
    kcal_obj: p.kcal_obj == null ? null : Number(p.kcal_obj),
    proteines_obj: p.proteines_obj == null ? null : Number(p.proteines_obj),
    glucides_obj: p.glucides_obj == null ? null : Number(p.glucides_obj),
    lipides_obj: p.lipides_obj == null ? null : Number(p.lipides_obj),
    ajust_kcal: Number(p.ajust_kcal ?? 0), ajust_proteines: Number(p.ajust_proteines ?? 0),
    ajust_glucides: Number(p.ajust_glucides ?? 0), ajust_lipides: Number(p.ajust_lipides ?? 0),
    repas_plan: Array.isArray(p.repas_plan) ? (p.repas_plan as { moment: string; pct: number }[]) : [],
  };
}

export async function signUp(email: string, password: string, invitation: string): Promise<{ confirmer: boolean }> {
  const ok = must(await supabase.rpc('check_invitation', { code: invitation.trim() }));
  if (!ok) throw { message: 'invitation_invalide' };
  const res = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { invitation: invitation.trim() }, emailRedirectTo: location.origin + location.pathname },
  });
  if (res.error) throw res.error;
  // Avec la confirmation par mail active, Supabase ne dit pas que le mail est déjà pris : il rend un compte sans identité.
  if (res.data.user && Array.isArray(res.data.user.identities) && res.data.user.identities.length === 0)
    throw { message: 'User already registered' };
  return { confirmer: !res.data.session };
}

export async function signIn(email: string, password: string): Promise<void> {
  const res = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (res.error) throw res.error;
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  localStorage.removeItem(CACHE);
  me.set(null);
}

/** Profil de l'utilisateur connecté. Hors ligne, rend la dernière copie gardée sur l'appareil. */
export async function getMyProfile(): Promise<Profile | null> {
  const id = await myId();
  try {
    const row = must(await supabase.rpc('mon_profil').maybeSingle()) as Record<string, unknown> | null;
    const p = row ? cleanProfile(row) : null;
    if (p) localStorage.setItem(CACHE, JSON.stringify(p));
    me.set(p);
    return p;
  } catch (e) {
    const cached = localStorage.getItem(CACHE);
    if (cached) {
      const p = JSON.parse(cached) as Profile;
      if (p.id === id) { me.set(p); return p; }
    }
    throw e;
  }
}

export async function saveProfile(patch: Partial<Profile>): Promise<Profile> {
  const id = await myId();
  const { id: _ignore, est_coach: _coach, coach_certifie: _certif, ...rest } = patch;
  must(await supabase.from('profils').update(rest).eq('id', id));
  const p = await getMyProfile();
  if (!p) throw new Error('Profil introuvable');
  return p;
}

/** Envoie une photo de profil (réduite à 512 px) et rend son adresse publique. */
export async function uploadPhoto(file: File): Promise<string> {
  const id = await myId();
  const blob = await shrink(file, 512);
  const path = `${id}/profil.jpg`;
  const up = await supabase.storage.from('photos').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
  if (up.error) throw up.error;
  const { data } = supabase.storage.from('photos').getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}

async function shrink(file: File, max: number): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b ?? file), 'image/jpeg', 0.85));
  } catch {
    return file;
  }
}
