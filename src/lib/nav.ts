// Retour après une publication : on revient sur le dernier grand onglet, pas sur le formulaire.
import { route } from './router';

const ONGLETS = ['accueil', 'seances', 'demarrer', 'alimentation', 'suivi'];
const CLE = 'retour-onglet';
let dernier = '#/';

route.subscribe((r) => {
  if (ONGLETS.includes(r.name) && typeof location !== 'undefined') dernier = location.hash || '#/';
});

/** Va sur la page publiée en remplaçant le formulaire dans l'historique. */
export function apresPublication(hash: string): void {
  try { sessionStorage.setItem(CLE, JSON.stringify({ page: hash, onglet: dernier })); } catch { /* navigation privée */ }
  location.replace(hash);
}

/** Bouton retour des écrans secondaires. */
export function retour(): void {
  let m: { page: string; onglet: string } | null = null;
  try { m = JSON.parse(sessionStorage.getItem(CLE) ?? 'null'); sessionStorage.removeItem(CLE); } catch { /* rien */ }
  if (m && m.page === location.hash) { location.hash = m.onglet; return; }
  history.back();
}
