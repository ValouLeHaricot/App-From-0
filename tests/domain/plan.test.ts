import { it, expect } from 'vitest';
import { datesRecurrence, activiteDuPlan } from '../../src/domain/plan';

it('récurrence chaque semaine, bornes comprises', () => {
  expect(datesRecurrence('2026-12-22', '2027-01-12', 'semaine')).toEqual(['2026-12-22', '2026-12-29', '2027-01-05', '2027-01-12']);
});
it('récurrence chaque jour', () => {
  expect(datesRecurrence('2026-12-30', '2027-01-02', 'jour')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
});
it('fin avant début : rien ; limitée à un an', () => {
  expect(datesRecurrence('2026-12-22', '2026-12-01', 'jour')).toEqual([]);
  expect(datesRecurrence('2026-01-01', '2030-01-01', 'jour')).toHaveLength(366);
});
it('valeur du planning : séance ou activité', () => {
  expect(activiteDuPlan('act:natation')?.nom).toBe('Natation');
  expect(activiteDuPlan('t1')).toBeNull();
  expect(activiteDuPlan(null)).toBeNull();
});
