// Le menu du bas sert de poignée : on le tire vers le haut, toute la page monte et laisse voir l'autre espace.
// Un simple toucher sur un onglet reste un toucher ; le glissé ne démarre qu'après quelques pixels vers le haut.
import { accueilDe, autre, doitBasculer, type Espace } from './espace';

export interface ParamsGlisse { espace: Espace; feuille: HTMLElement | null; ondrag?: (actif: boolean) => void }

const SEUIL = 10;

export function allerVersAutre(espace: Espace) { location.hash = accueilDe(autre(espace)); window.scrollTo(0, 0); }

/** Attachement Svelte : {@attach glisseEspace(() => ({ espace, feuille, ondrag }))}. Les paramètres sont relus à chaque geste. */
export const glisseEspace = (params: () => ParamsGlisse) => (node: HTMLElement) => {
  const P = { get p() { return params(); } };
  let depart: { x: number; y: number; scroll: number; id: number } | null = null;
  let actif = false;
  let dernier = { y: 0, t: 0 };
  let vitesse = 0;
  let bloqueClic = false;

  function poser(dy: number, anime: boolean) {
    if (!P.p.feuille) return;
    P.p.feuille.style.transition = anime ? 'transform .32s cubic-bezier(.2,.8,.2,1)' : 'none';
    P.p.feuille.style.transform = dy ? `translateY(${dy}px)` : '';
  }
  function figer(on: boolean, scroll = 0) {
    if (!P.p.feuille) return;
    P.p.feuille.classList.toggle('glisse', on);
    const ecran = P.p.feuille.firstElementChild as HTMLElement | null;
    if (ecran) ecran.style.marginTop = on ? `${-scroll}px` : '';
  }

  function bas(e: PointerEvent) {
    depart = { x: e.clientX, y: e.clientY, scroll: window.scrollY, id: e.pointerId };
    dernier = { y: e.clientY, t: e.timeStamp }; vitesse = 0; actif = false;
  }
  function bouge(e: PointerEvent) {
    if (!depart || e.pointerId !== depart.id) return;
    const dy = e.clientY - depart.y, dx = e.clientX - depart.x;
    if (!actif) {
      if (dy > -SEUIL || Math.abs(dx) > Math.abs(dy)) return;
      actif = true;
      node.setPointerCapture?.(e.pointerId);
      figer(true, depart.scroll);
      P.p.ondrag?.(true);
    }
    const dt = Math.max(1, e.timeStamp - dernier.t);
    vitesse = (e.clientY - dernier.y) / dt;
    dernier = { y: e.clientY, t: e.timeStamp };
    poser(Math.min(0, dy), false);
  }
  function haut(e: PointerEvent) {
    if (!depart || e.pointerId !== depart.id) return;
    const etait = actif, dy = Math.min(0, e.clientY - depart.y), scroll = depart.scroll;
    depart = null; actif = false;
    if (!etait) return;
    bloqueClic = true; setTimeout(() => (bloqueClic = false), 400);
    const h = window.innerHeight;
    if (doitBasculer(dy, vitesse, h)) {
      poser(-h, true);
      setTimeout(() => { allerVersAutre(P.p.espace); poser(0, false); figer(false); P.p.ondrag?.(false); }, 330);
    } else {
      poser(0, true);
      setTimeout(() => { figer(false); window.scrollTo(0, scroll); P.p.ondrag?.(false); }, 330);
    }
  }
  // Après un glissé, le relâchement ne doit pas ouvrir l'onglet sous le doigt.
  function clic(e: MouseEvent) { if (bloqueClic) { e.preventDefault(); e.stopPropagation(); bloqueClic = false; } }

  node.addEventListener('pointerdown', bas);
  node.addEventListener('pointermove', bouge);
  node.addEventListener('pointerup', haut);
  node.addEventListener('pointercancel', haut);
  node.addEventListener('click', clic, true);
  return () => {
    node.removeEventListener('pointerdown', bas);
    node.removeEventListener('pointermove', bouge);
    node.removeEventListener('pointerup', haut);
    node.removeEventListener('pointercancel', haut);
    node.removeEventListener('click', clic, true);
  };
};
