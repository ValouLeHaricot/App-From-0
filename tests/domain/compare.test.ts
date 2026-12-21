import { it, expect } from 'vitest';
import { compareSet, beatenLabels } from '../../src/domain/compare';
import { records } from '../../src/domain/records';

const t = (reps: number | null, poids: number | null = null, duree_s: number | null = null, distance_m: number | null = null) => ({ reps, poids, duree_s, distance_m });

it('reps × poids : pile, mieux, moins, zéro', () => {
  expect(compareSet('reps_poids', t(10, 60), t(10, 60))).toBe('pile');
  expect(compareSet('reps_poids', t(10, 60), t(11, 60))).toBe('mieux');
  expect(compareSet('reps_poids', t(10, 60), t(10, 62.5))).toBe('mieux');
  expect(compareSet('reps_poids', t(10, 60), t(8, 60))).toBe('moins');
  expect(compareSet('reps_poids', t(10, 60), t(0, 60))).toBe('zero');
  expect(compareSet('reps_poids', t(10, 60), t(null, null))).toBe('zero');
});

it('reps × poids mixte : on compare le volume', () => {
  expect(compareSet('reps_poids', t(10, 60), t(8, 80))).toBe('mieux'); // 640 > 600
  expect(compareSet('reps_poids', t(10, 60), t(12, 40))).toBe('moins'); // 480 < 600
});

it('poids du corps, durée, distance', () => {
  expect(compareSet('poids_du_corps', t(12), t(15))).toBe('mieux');
  expect(compareSet('poids_du_corps', t(12), t(12))).toBe('pile');
  expect(compareSet('duree', t(null, null, 60), t(null, null, 45))).toBe('moins');
  expect(compareSet('duree', t(null, null, 60), t(null, null, 0))).toBe('zero');
  expect(compareSet('distance_duree', t(null, null, 1500, 5000), t(null, null, 1400, 5000))).toBe('mieux');
  expect(compareSet('distance_duree', t(null, null, 1500, 5000), t(null, null, 1500, 4000))).toBe('moins');
});

it('sans objectif chiffré : toute série faite compte comme pile', () => {
  expect(compareSet('reps_poids', t(null, null), t(8, 50))).toBe('pile');
});

it('beatenLabels décrit les records battus', () => {
  const d = (reps: number, poids: number) => ({ exercice_id: 'e', numero: 1, reps, poids, duree_s: null, distance_m: null, note: null, date: '2026-12-01' });
  const avant = records('reps_poids', [d(10, 60)]);
  const apres = records('reps_poids', [d(10, 60), d(8, 70)]);
  expect(beatenLabels(avant, apres)).toEqual(['Charge max : 70 kg', '1RM estimé : 88,7 kg']);
  expect(beatenLabels({}, apres)).toEqual([]);
});
