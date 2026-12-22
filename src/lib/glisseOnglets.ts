// Glisser la page à gauche ou à droite pour passer à l'onglet voisin du menu. Seule la page bouge : le menu reste fixe.
// On laisse les bords de l'écran au geste « retour » du téléphone, et les zones qui défilent de côté à leur propre défilement.

export interface ParamsOnglets { precedent: string | null; suivant: string | null }

const BORD = 24;       // px laissés au geste du système, de chaque côté
const DECIDE = 10;     // px avant de savoir si le geste est horizontal
const SEUIL = 0.25;    // part de la largeur pour changer d'onglet
const VITE = 0.5;      // ou une vitesse suffisante (px/ms)
const ANIM = 260;

function defileDeCote(el: Element | null, stop: Element): boolean {
  for (let e = el; e && e !== stop; e = e.parentElement) {
    if (e.matches('input, textarea, select, [data-sans-glisse]')) return true;
    const s = getComputedStyle(e);
    if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth) return true;
  }
  return false;
}

/** Attachement Svelte : {@attach glisseOnglets(() => ({ precedent, suivant }))} (adresses #/… des onglets voisins, ou null). */
export const glisseOnglets = (params: () => ParamsOnglets) => (node: HTMLElement) => {
  let g: { x: number; y: number; t: number; horiz: boolean | null } | null = null;
  let dx = 0, vx = 0, dernier = { x: 0, t: 0 };

  function poser(x: number, anime: boolean) {
    node.style.transition = anime ? `transform ${ANIM}ms cubic-bezier(.2,.8,.2,1)` : 'none';
    node.style.transform = x ? `translateX(${x}px)` : '';
  }

  function bas(e: TouchEvent) {
    if (e.touches.length !== 1) { g = null; return; }
    // Sur la page ou dans une zone vide autour d’elle (le fond de l’écran) ; pas sur le menu, qui est à côté.
    const cible = e.target as Node;
    if (!node.contains(cible) && !cible.contains(node)) return;
    const t = e.touches[0], w = window.innerWidth;
    if (t.clientX < BORD || t.clientX > w - BORD) return;
    if (defileDeCote(e.target as Element, node)) return;
    g = { x: t.clientX, y: t.clientY, t: e.timeStamp, horiz: null };
    dx = 0; vx = 0; dernier = { x: t.clientX, t: e.timeStamp };
  }
  function bouge(e: TouchEvent) {
    if (!g) return;
    const t = e.touches[0];
    if (!t) return;
    const ddx = t.clientX - g.x, ddy = t.clientY - g.y;
    if (g.horiz === null) {
      if (Math.abs(ddy) > DECIDE && Math.abs(ddy) >= Math.abs(ddx)) { g = null; return; }
      if (Math.abs(ddx) < DECIDE || Math.abs(ddx) < Math.abs(ddy) * 1.3) return;
      g.horiz = true;
    }
    e.preventDefault(); // la page ne défile pas pendant le glissé de côté
    const p = params();
    const voisin = ddx < 0 ? p.suivant : p.precedent;
    dx = voisin ? ddx : ddx * 0.25; // sans voisin, la page résiste
    vx = (t.clientX - dernier.x) / Math.max(1, e.timeStamp - dernier.t);
    dernier = { x: t.clientX, t: e.timeStamp };
    poser(dx, false);
  }
  function haut() {
    if (!g) return;
    const etait = g.horiz;
    g = null;
    if (!etait) return;
    const p = params(), w = window.innerWidth;
    const vers = dx < 0 ? p.suivant : p.precedent;
    const passe = vers && (Math.abs(dx) > w * SEUIL || (Math.abs(vx) > VITE && Math.sign(vx) === Math.sign(dx)));
    if (!passe) { poser(0, true); return; }
    const sens = dx < 0 ? -1 : 1;
    poser(sens * w, true);
    setTimeout(() => {
      location.hash = vers!;
      window.scrollTo(0, 0);
      poser(-sens * w, false);
      requestAnimationFrame(() => requestAnimationFrame(() => poser(0, true)));
    }, ANIM);
  }
  function annule() { if (g) { const h = g.horiz; g = null; if (h) poser(0, true); } }

  // Écoute sur le document et non sur la page : sur iPhone, Safari ne transmet le toucher qu'aux zones qu'il sait écoutées,
  // et il ne met pas toujours à jour la zone d'une page qui grandit après son chargement.
  document.addEventListener('touchstart', bas, { passive: true });
  document.addEventListener('touchmove', bouge, { passive: false });
  document.addEventListener('touchend', haut);
  document.addEventListener('touchcancel', annule);
  return () => {
    document.removeEventListener('touchstart', bas);
    document.removeEventListener('touchmove', bouge);
    document.removeEventListener('touchend', haut);
    document.removeEventListener('touchcancel', annule);
  };
};

/** Onglets du menu, dans l'ordre, pour chaque espace (nom de route → adresse). */
export const ONGLETS = {
  perso: [['accueil', '#/'], ['seances', '#/seances'], ['demarrer', '#/demarrer'], ['alimentation', '#/alimentation'], ['suivi', '#/suivi']],
  coach: [['coach-accueil', '#/coach'], ['coach-clients', '#/coach/clients'], ['coach-agenda', '#/coach/agenda'], ['coach-nutrition', '#/coach/nutrition']],
} as const;

/** Voisins de l'onglet affiché ; aucun si la page n'est pas un onglet du menu (fiche, sous-page…). */
export function voisins(route: string): ParamsOnglets {
  for (const liste of Object.values(ONGLETS)) {
    const i = liste.findIndex(([n]) => n === route);
    if (i >= 0) return { precedent: liste[i - 1]?.[1] ?? null, suivant: liste[i + 1]?.[1] ?? null };
  }
  return { precedent: null, suivant: null };
}
