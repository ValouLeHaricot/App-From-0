import { it, expect, vi, beforeEach } from 'vitest';
import { clear } from 'idb-keyval';
import { net, fakeModule } from './fakeSupabase';

vi.mock('../../src/lib/supabase', () => fakeModule);

import { enqueue, flush, pending } from '../../src/offline/queue';

beforeEach(async () => { await clear(); net.online = true; net.calls = []; });

const set = (numero: number, reps: number) => ({ kind: 'upsertSet' as const,
  payload: { seance_id: 's1', exercice_id: 'e1', numero, reps, poids: 60, duree_s: null, distance_m: null, note: null } });

it('hors ligne rien ne part, au retour tout part une seule fois', async () => {
  await enqueue({ kind: 'upsertSession', payload: { id: 's1', nom: 'Pecs' } });
  await enqueue(set(1, 10));
  await enqueue(set(2, 9));
  net.online = false;
  expect(await flush()).toEqual({ sent: 0, left: 3 });
  net.online = true;
  expect(await flush()).toEqual({ sent: 3, left: 0 });
  expect(await flush()).toEqual({ sent: 0, left: 0 });
  expect(net.calls.map((c) => c.table)).toEqual(['seances_faites', 'series_faites', 'series_faites']);
});

it('une série corrigée hors ligne part une seule fois avec la dernière valeur', async () => {
  net.online = false;
  await enqueue(set(1, 10));
  await enqueue(set(1, 8));
  expect(await pending()).toBe(1);
  net.online = true;
  await flush();
  expect(net.calls).toHaveLength(1);
  expect((net.calls[0].payload as { reps: number }).reps).toBe(8);
});

it("garde l'ordre : la séance part avant ses séries", async () => {
  net.online = false;
  await enqueue({ kind: 'upsertSession', payload: { id: 's1', nom: 'A' } });
  await enqueue(set(1, 10));
  await enqueue({ kind: 'upsertSession', payload: { id: 's1', nom: 'A', fin: 'x' } });
  net.online = true;
  await flush();
  expect(net.calls.map((c) => c.table)).toEqual(['seances_faites', 'series_faites', 'seances_faites']);
});

import { rejected, clearRejected } from '../../src/offline/queue';

it("une opération refusée par la base ne bloque pas les suivantes et est mise de côté", async () => {
  net.reject = (p) => (p as { reps?: number }).reps === 99999;
  await enqueue(set(1, 99999));
  await enqueue(set(2, 9));
  expect(await flush()).toEqual({ sent: 1, left: 0 });
  expect(net.calls).toHaveLength(1);
  expect(await rejected()).toBe(1);
  await clearRejected();
  expect(await rejected()).toBe(0);
  net.reject = null;
});
