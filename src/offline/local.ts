import { clear } from 'idb-keyval';
import { flush, pending } from './queue';

/** Essaie d'envoyer ce qui reste, puis rend le nombre d'enregistrements qui seraient perdus. */
export async function unsentCount(): Promise<number> {
  await flush().catch(() => undefined);
  return pending();
}

/** Efface tout ce que l'app garde dans l'appareil (séance en cours, file d'envoi, copies locales). */
export async function clearLocalData(): Promise<void> {
  await clear();
  try { localStorage.removeItem('profil'); } catch { /* ignore */ }
}
