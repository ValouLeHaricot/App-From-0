import { it, expect, vi, beforeEach } from 'vitest';

const appels: [string, unknown[]][] = [];
vi.mock('../../src/lib/supabase', () => {
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'upsert', 'delete', 'eq', 'order']) q[m] = (...a: unknown[]) => { appels.push([m, a]); return q; };
  (q as { then: unknown }).then = (ok: (v: unknown) => void) => ok({ data: [], error: null });
  return { supabase: { from: (t: string) => { appels.push(['from', [t]]); return q; } }, must: <T>(r: { data: T }) => r.data, myId: async () => 'u1' };
});

import { saveCycleDay } from '../../src/data/body';

beforeEach(() => { appels.length = 0; });

it('enregistre la journée (upsert sur le jour)', async () => {
  await saveCycleDay({ jour: '2026-12-21', flux: 'moyen', douleur: null, symptomes: ['crampes'] });
  expect(appels).toContainEqual(['from', ['regles_jours']]);
  expect(appels).toContainEqual(['upsert', [{ user_id: 'u1', jour: '2026-12-21', flux: 'moyen', douleur: null, symptomes: ['crampes'] }, { onConflict: 'user_id,jour' }]]);
});

it('une journée vidée est effacée', async () => {
  await saveCycleDay({ jour: '2026-12-21', flux: null, douleur: null, symptomes: [] });
  expect(appels.map((a) => a[0])).toContain('delete');
  expect(appels).toContainEqual(['eq', ['jour', '2026-12-21']]);
});
