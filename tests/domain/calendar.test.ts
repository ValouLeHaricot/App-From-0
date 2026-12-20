import { it, expect, vi } from 'vitest';
import { monthGrid, daysInPeriods } from '../../src/domain/calendar';

it('grille de décembre 2026 commence un mardi', () => {
  const g = monthGrid(2026, 11);
  expect(g[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  expect(g.flat().filter(Boolean)).toHaveLength(31);
  expect(g.every((w) => w.length === 7)).toBe(true);
});
it('jours de règles dans le mois', () => {
  const d = daysInPeriods([{ id: '1', debut: '2026-12-03', fin: '2026-12-07' }], 2026, 11);
  expect([...d].sort()).toEqual(['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07']);
});
it('période à cheval sur deux mois', () => {
  const d = daysInPeriods([{ id: '1', debut: '2026-11-29', fin: '2026-12-02' }], 2026, 11);
  expect([...d].sort()).toEqual(['2026-12-01', '2026-12-02']);
});
it("période sans fin compte jusqu'à aujourd'hui", () => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 20, 10));
  const d = daysInPeriods([{ id: '1', debut: '2026-12-18', fin: null }], 2026, 11);
  expect([...d].sort()).toEqual(['2026-12-18', '2026-12-19', '2026-12-20']);
  vi.useRealTimers();
});
