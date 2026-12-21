import { it, expect } from 'vitest';
import { formatSet, formatSetsLine } from '../../src/domain/format';

const z = { reps: null, poids: null, duree_s: null, distance_m: null };
it('formatSet selon le type', () => {
  expect(formatSet('reps_poids', { ...z, reps: 10, poids: 62.5 })).toBe('10 × 62,5 kg');
  expect(formatSet('poids_du_corps', { ...z, reps: 12 })).toBe('12 reps');
  expect(formatSet('poids_du_corps', { ...z, reps: 8, poids: 10 })).toBe('8 reps +10 kg');
  expect(formatSet('duree', { ...z, duree_s: 90 })).toBe('1:30');
  expect(formatSet('distance_duree', { ...z, distance_m: 5000, duree_s: 1500 })).toBe('5 km en 25:00 (5:00 /km)');
  expect(formatSet('reps_poids', z)).toBe('—');
});
it('ligne résumé : même poids partout', () => {
  expect(formatSetsLine('reps_poids', [10, 10, 9, 8].map((r) => ({ ...z, reps: r, poids: 60 })))).toBe('10/10/9/8 à 60 kg');
  expect(formatSetsLine('reps_poids', [{ ...z, reps: 10, poids: 60 }, { ...z, reps: 8, poids: 65 }])).toBe('10 × 60 kg, 8 × 65 kg');
  expect(formatSetsLine('reps_poids', [])).toBe('');
});
import { formatTarget } from '../../src/domain/format';
it('objectif compact quand toutes les séries sont identiques', () => {
  expect(formatTarget('reps_poids', Array(4).fill({ ...z, reps: 10, poids: 60 }))).toBe('4 × 10 à 60 kg');
  expect(formatTarget('poids_du_corps', Array(3).fill({ ...z, reps: 12 }))).toBe('3 × 12 reps');
  expect(formatTarget('duree', Array(3).fill({ ...z, duree_s: 60 }))).toBe('3 × 1:00');
  expect(formatTarget('reps_poids', [{ ...z, reps: 10, poids: 60 }, { ...z, reps: 8, poids: 65 }])).toBe('10 × 60 kg, 8 × 65 kg');
  expect(formatTarget('reps_poids', [])).toBe('');
});

import { volumeKg, formatKg } from '../../src/domain/format';
it('poids total soulevé : reps × kg des séries avec charge', () => {
  const s = (reps: number | null, poids: number | null) => ({ reps, poids, duree_s: null, distance_m: null });
  expect(volumeKg([s(10, 60), s(8, 62.5), s(12, null), s(null, 40)])).toBe(1100);
  expect(formatKg(1100)).toBe('1\u202f100 kg');
  expect(formatKg(12500.4)).toBe('12,5 t');
});
