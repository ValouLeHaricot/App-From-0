import { it, expect, vi, beforeEach } from 'vitest';
import { route, parseRoute } from '../../src/lib/router';
import { apresPublication, retour } from '../../src/lib/nav';

const aller = (h: string) => { location.hash = h; route.set(parseRoute(h)); };
beforeEach(() => sessionStorage.clear());

it('après une publication, retour mène au dernier grand onglet', () => {
  aller('#/suivi');
  aller('#/poids');
  apresPublication('#/historique/s1');
  route.set(parseRoute('#/historique/s1'));
  expect(location.hash).toBe('#/historique/s1');
  retour();
  expect(location.hash).toBe('#/suivi');
});

it('sans publication, retour revient simplement en arrière', () => {
  const back = vi.spyOn(history, 'back').mockImplementation(() => {});
  aller('#/recettes');
  retour();
  expect(back).toHaveBeenCalled();
});

it('le retour spécial ne vaut que sur la page publiée', () => {
  const back = vi.spyOn(history, 'back').mockImplementation(() => {});
  aller('#/accueil');
  apresPublication('#/historique/s2');
  aller('#/membres');
  retour();
  expect(back).toHaveBeenCalled();
});
