import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { glisseOnglets, voisins } from '../../src/lib/glisseOnglets';

function toucher(el: Element, type: string, x?: number, y?: number, t = 0) {
  const e = new Event(type, { bubbles: true, cancelable: true });
  const touches = x == null ? [] : [{ clientX: x, clientY: y }];
  Object.defineProperty(e, 'touches', { value: touches });
  Object.defineProperty(e, 'timeStamp', { value: t });
  el.dispatchEvent(e);
  return e;
}

let page: HTMLElement, fin: () => void;
beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(window, 'innerWidth', { value: 400, configurable: true });
  location.hash = '#/seances';
  page = document.createElement('div');
  page.innerHTML = '<p id="txt">Bonjour</p><div id="defile" style="overflow-x:auto"><span>chips</span></div>';
  document.body.appendChild(page);
  fin = glisseOnglets(() => voisins('seances'))(page) as () => void;
});
afterEach(() => { fin(); page.remove(); vi.useRealTimers(); });

it('voisins : onglets du menu dans l’ordre, rien pour une sous-page', () => {
  expect(voisins('accueil')).toEqual({ precedent: null, suivant: '#/seances' });
  expect(voisins('suivi')).toEqual({ precedent: '#/alimentation', suivant: null });
  expect(voisins('coach-agenda')).toEqual({ precedent: '#/coach/clients', suivant: '#/coach/nutrition' });
  expect(voisins('seance')).toEqual({ precedent: null, suivant: null });
});

it('glisser vers la gauche : la page suit le doigt puis passe à l’onglet suivant', () => {
  const p = page.querySelector('#txt')!;
  toucher(p, 'touchstart', 300, 300, 0);
  toucher(p, 'touchmove', 280, 302, 20);
  const m = toucher(p, 'touchmove', 150, 305, 120);
  expect(page.style.transform).toBe('translateX(-150px)');
  expect(m.defaultPrevented).toBe(true); // pas de défilement vertical pendant le glissé
  toucher(p, 'touchend');
  vi.advanceTimersByTime(300);
  expect(location.hash).toBe('#/demarrer');
});

it('un petit glissé revient en place ; un défilement vertical ne fait rien', () => {
  const p = page.querySelector('#txt')!;
  toucher(p, 'touchstart', 300, 300, 0);
  toucher(p, 'touchmove', 260, 300, 400);
  toucher(p, 'touchend');
  vi.advanceTimersByTime(300);
  expect(location.hash).toBe('#/seances');
  expect(page.style.transform).toBe('');
  toucher(p, 'touchstart', 200, 300, 0);
  toucher(p, 'touchmove', 195, 200, 50);
  toucher(p, 'touchmove', 100, 100, 100);
  expect(page.style.transform).toBe('');
});

it('le bord de l’écran reste au geste du téléphone, et une zone qui défile de côté garde son défilement', () => {
  toucher(page.querySelector('#txt')!, 'touchstart', 10, 300, 0);
  toucher(page.querySelector('#txt')!, 'touchmove', 250, 300, 50);
  expect(page.style.transform).toBe('');
  const d = page.querySelector('#defile') as HTMLElement;
  Object.defineProperty(d, 'scrollWidth', { value: 800 });
  Object.defineProperty(d, 'clientWidth', { value: 300 });
  toucher(d, 'touchstart', 300, 300, 0);
  toucher(d, 'touchmove', 100, 300, 50);
  expect(page.style.transform).toBe('');
});

it('écoute au niveau du document (sur iPhone, Safari ne prévient pas toujours une zone de page qui vient de grandir)', () => {
  const ajout = vi.spyOn(document, 'addEventListener');
  const f = glisseOnglets(() => voisins('seances'))(page) as () => void;
  expect(ajout).toHaveBeenCalledWith('touchmove', expect.any(Function), { passive: false });
  f();
  ajout.mockRestore();
});

it('un geste commencé hors de la page (le menu) ne fait pas glisser la page', () => {
  const dehors = document.createElement('nav');
  document.body.appendChild(dehors);
  toucher(dehors, 'touchstart', 300, 300, 0);
  toucher(dehors, 'touchmove', 280, 302, 20);
  toucher(dehors, 'touchmove', 150, 305, 120);
  expect(page.style.transform).toBe('');
  dehors.remove();
});

it('un geste commencé dans une zone vide de l’écran (sous le contenu) fait aussi glisser la page', () => {
  toucher(document.body, 'touchstart', 300, 700, 0);
  toucher(document.body, 'touchmove', 280, 702, 20);
  toucher(document.body, 'touchmove', 150, 705, 120);
  expect(page.style.transform).toBe('translateX(-150px)');
  toucher(document.body, 'touchend');
});
