import { it, expect, vi } from 'vitest';

const appels: [string, unknown[]][] = [];
vi.mock('../../src/lib/supabase', () => {
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'limit', 'or', 'contains', 'eq']) q[m] = (...a: unknown[]) => { appels.push([m, a]); return q; };
  q.order = async () => ({ data: [], error: null });
  return { supabase: { from: () => q }, must: <T>(r: { data: T }) => r.data, myId: async () => 'u1' };
});

import { searchExercises } from '../../src/data/exercises';

it('la recherche cache les exercices archivés de la base simplifiée', async () => {
  await searchExercises('curl');
  expect(appels).toContainEqual(['eq', ['archive', false]]);
});
