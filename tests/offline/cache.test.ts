import { it, expect, vi, beforeEach } from 'vitest';
import { clear } from 'idb-keyval';
import type { Template } from '../../src/lib/types';

const tpl: Template = { id: 't1', nom: 'Pecs', exercices: [{ exercice_id: 'e1', ordre: 0, repos_s: 90, series: [] }] };
const h = (date: string, numero: number, reps: number) => ({ exercice_id: 'e1', numero, reps, poids: 60, duree_s: null, distance_m: null, note: null, date });
const online = { v: true };
const fail = () => Promise.reject(new TypeError('Failed to fetch'));

vi.mock('../../src/data/templates', () => ({ listTemplates: vi.fn(() => (online.v ? Promise.resolve([tpl]) : fail())) }));
vi.mock('../../src/data/program', () => ({ getProgram: vi.fn(() => (online.v ? Promise.resolve(['t1', null, null, null, null, null, null]) : fail())) }));
vi.mock('../../src/data/exercises', () => ({
  exerciseHistory: vi.fn(() => (online.v ? Promise.resolve([h('2026-12-01', 1, 8), h('2026-12-08', 1, 10), h('2026-12-08', 2, 9)]) : fail())),
}));

import { cacheForOffline, loadTemplates, loadProgram, lastPerf, history } from '../../src/offline/cache';

beforeEach(async () => { await clear(); online.v = true; });

it('hors ligne : séances, programme et dernière perf viennent du cache', async () => {
  await cacheForOffline();
  online.v = false;
  expect((await loadTemplates()).map((t) => t.nom)).toEqual(['Pecs']);
  expect((await loadProgram())[0]).toBe('t1');
  expect((await lastPerf('e1')).map((s) => s.reps)).toEqual([10, 9]);
  expect(await history('e1')).toHaveLength(3);
});

it('la dernière perf ignore la séance en cours', async () => {
  const { exerciseHistory } = await import('../../src/data/exercises');
  vi.mocked(exerciseHistory).mockResolvedValueOnce([
    { ...h('2026-12-08', 1, 10), seance_id: 'ancienne' }, { ...h('2026-12-20', 1, 12), seance_id: 'encours' },
  ]);
  expect((await lastPerf('e1', 'encours')).map((s) => s.reps)).toEqual([10]);
});

it('sans cache ni réseau, la dernière perf est vide', async () => {
  online.v = false;
  expect(await lastPerf('e9')).toEqual([]);
});
