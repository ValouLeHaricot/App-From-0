const RESEAU = 'Pas de connexion au serveur. Vérifie ton réseau, ou la base est peut-être en pause.';
const DEFAUT = 'Une erreur est survenue. Réessaie.';

const TABLE: [RegExp, string][] = [
  [/invitation_invalide|Database error saving new user/i, "Code d'invitation invalide."],
  [/already registered|already been registered/i, 'Un compte existe déjà avec ce mail.'],
  [/Invalid login credentials/i, 'Mail ou mot de passe incorrect.'],
  [/Email not confirmed/i, "Confirme d'abord ton mail avec le lien reçu."],
  [/Password should be at least/i, 'Le mot de passe doit faire au moins 6 caractères.'],
  [/valid email|invalid format|Unable to validate email/i, 'Ce mail ne semble pas valide.'],
  [/rate limit|too many requests/i, 'Trop de tentatives. Attends quelques minutes.'],
  [/Failed to fetch|Load failed|NetworkError|fetch failed|network/i, RESEAU],
];

/** Traduit une erreur (Supabase, réseau…) en message français pour l'utilisateur. */
export function frMessage(err: unknown): string {
  if (err == null) return DEFAUT;
  const msg = typeof err === 'string' ? err : (err as { message?: unknown }).message;
  if (typeof msg !== 'string') return DEFAUT;
  for (const [re, fr] of TABLE) if (re.test(msg)) return fr;
  return DEFAUT;
}
