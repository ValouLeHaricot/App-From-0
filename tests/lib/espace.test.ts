import { it, expect } from 'vitest';
import { espaceDe, doitBasculer, accueilDe } from '../../src/lib/espace';

it('l’espace suit la page affichée', () => {
  expect(espaceDe('coach-accueil')).toBe('coach');
  expect(espaceDe('coach-clients')).toBe('coach');
  expect(espaceDe('accueil')).toBe('perso');
  expect(accueilDe('coach')).toBe('#/coach');
  expect(accueilDe('perso')).toBe('#/');
});

it('on bascule en glissant assez haut, ou vite vers le haut', () => {
  expect(doitBasculer(-300, 0, 800)).toBe(true);
  expect(doitBasculer(-120, 0, 800)).toBe(false);
  expect(doitBasculer(-80, -1.2, 800)).toBe(true);
  expect(doitBasculer(-20, -1.2, 800)).toBe(false);
  expect(doitBasculer(200, 0, 800)).toBe(false);
});
