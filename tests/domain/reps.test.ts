import { it, expect } from 'vitest';
import { parseReps, fmtReps } from '../../src/lib/num';
import { compareSet } from '../../src/domain/compare';
import { formatTarget, formatSet } from '../../src/domain/format';

const z = { reps: null, poids: null, duree_s: null, distance_m: null };

it('parseReps : un nombre ou une fourchette « 8-12 », « 8 à 12 », « 12-8 »', () => {
  expect(parseReps('10')).toEqual({ reps: 10, reps_max: null });
  expect(parseReps('8-12')).toEqual({ reps: 8, reps_max: 12 });
  expect(parseReps(' 8 à 12 ')).toEqual({ reps: 8, reps_max: 12 });
  expect(parseReps('12-8')).toEqual({ reps: 8, reps_max: 12 });
  expect(parseReps('8-8')).toEqual({ reps: 8, reps_max: null });
  expect(parseReps('')).toEqual({ reps: null, reps_max: null });
  expect(fmtReps({ reps: 8, reps_max: 12 })).toBe('8-12');
  expect(fmtReps({ reps: 10, reps_max: null })).toBe('10');
});

it('fourchette : vert dedans au même poids, jaune au-dessus, orange en dessous', () => {
  const cible = { ...z, reps: 8, reps_max: 12, poids: 60 };
  expect(compareSet('reps_poids', cible, { ...z, reps: 8, poids: 60 })).toBe('pile');
  expect(compareSet('reps_poids', cible, { ...z, reps: 12, poids: 60 })).toBe('pile');
  expect(compareSet('reps_poids', cible, { ...z, reps: 13, poids: 60 })).toBe('mieux');
  expect(compareSet('reps_poids', cible, { ...z, reps: 7, poids: 60 })).toBe('moins');
  expect(compareSet('reps_poids', cible, { ...z, reps: 10, poids: 62.5 })).toBe('mieux');
  expect(compareSet('poids_du_corps', { ...z, reps: 8, reps_max: 12 }, { ...z, reps: 11 })).toBe('pile');
});

it('objectif affiché avec la fourchette', () => {
  expect(formatTarget('reps_poids', Array(3).fill({ ...z, reps: 8, reps_max: 12, poids: 60 }))).toBe('3 × 8-12 à 60 kg');
  expect(formatTarget('poids_du_corps', Array(3).fill({ ...z, reps: 8, reps_max: 12 }))).toBe('3 × 8-12 reps');
  expect(formatSet('reps_poids', { ...z, reps: 8, reps_max: 12, poids: 60 })).toBe('8-12 × 60 kg');
});
