import { it, expect } from 'vitest';
import { epley, records } from '../../src/domain/records';
import type { DoneSet } from '../../src/lib/types';

const s = (o: Partial<DoneSet>, date = '2026-12-01') => ({
  exercice_id: 'x', numero: 1, reps: null, poids: null, duree_s: null, distance_m: null, note: null, date, ...o,
});

it('epley', () => { expect(epley(100, 10)).toBe(133.3); });

it('reps × poids : poids max et meilleur 1RM, séries incomplètes ignorées', () => {
  expect(records('reps_poids', [s({ reps: 10, poids: 60 }), s({ reps: 3, poids: 80 }, '2026-12-08'), s({ reps: null, poids: 90 }), s({ reps: 5, poids: null })]))
    .toEqual({ poidsMax: { poids: 80, reps: 3, date: '2026-12-08' }, rm1: { valeur: 88, date: '2026-12-08' } });
});
it('aucune série = aucun record', () => { expect(records('reps_poids', [])).toEqual({}); });
it('reps 0 ou poids 0 ne font pas de record', () => {
  expect(records('reps_poids', [s({ reps: 0, poids: 50 }), s({ reps: 5, poids: 0 })])).toEqual({});
});
it('poids du corps : plus de reps', () => {
  expect(records('poids_du_corps', [s({ reps: 12 }), s({ reps: 15, poids: 10 })]).repsMax).toEqual({ reps: 15, date: '2026-12-01' });
});
it('durée : plus longue', () => {
  expect(records('duree', [s({ duree_s: 60 }), s({ duree_s: 90 }, '2026-12-02'), s({})])).toEqual({ dureeMax: { duree_s: 90, date: '2026-12-02' } });
});
it('distance + durée : plus longue distance et meilleure allure', () => {
  expect(records('distance_duree', [s({ distance_m: 5000, duree_s: 1500 }), s({ distance_m: 10000, duree_s: 3300 })]))
    .toEqual({ distanceMax: { distance_m: 10000, date: '2026-12-01' }, meilleureAllure: { s_par_km: 300, date: '2026-12-01' } });
});
it('distance sans durée : pas de NaN', () => {
  expect(records('distance_duree', [s({ distance_m: 5000 })])).toEqual({ distanceMax: { distance_m: 5000, date: '2026-12-01' } });
});
