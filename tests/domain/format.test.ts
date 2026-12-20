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
