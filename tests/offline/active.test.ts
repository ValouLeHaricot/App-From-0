import { it, expect, vi, beforeEach } from 'vitest';
import { clear } from 'idb-keyval';
import { net, fakeModule } from './fakeSupabase';
import type { Template } from '../../src/lib/types';

vi.mock('../../src/lib/supabase', () => fakeModule);

const tpl: Template = { id: 't1', nom: 'Pecs', exercices: [
  { exercice_id: 'e1', ordre: 0, repos_s: 90, series: [{ reps: 10, poids: 60, duree_s: null, distance_m: null }, { reps: 10, poids: 60, duree_s: null, distance_m: null }] },
] };
const s = (numero: number, reps: number) => ({ exercice_id: 'e1', numero, reps, poids: 60, duree_s: null, distance_m: null, note: null });

beforeEach(async () => { await clear(); net.online = true; net.calls = []; vi.resetModules(); });

it("reprend la séance après que l'app a été fermée", async () => {
  net.online = false;
  const a = await import('../../src/offline/active');
  await a.startSession(tpl);
  await a.setCurrent('e1');
  await a.validateSet(s(1, 10));
  await a.validateSet(s(2, 9));
  vi.resetModules();
  const b = await import('../../src/offline/active');
  const act = await b.getActive();
  expect(act?.series.map((x) => x.reps)).toEqual([10, 9]);
  expect(act?.exerciceCourant).toBe('e1');
  expect(act?.template.nom).toBe('Pecs');
});

it('corriger une série remplace la précédente', async () => {
  const a = await import('../../src/offline/active');
  await a.startSession(tpl);
  await a.validateSet(s(1, 10));
  await a.validateSet(s(1, 7));
  expect((await a.getActive())?.series).toEqual([s(1, 7)]);
});

it('ajouter une série copie la dernière cible', async () => {
  const a = await import('../../src/offline/active');
  await a.startSession(tpl);
  const act = await a.addSet('e1');
  expect(act.template.exercices[0].series).toHaveLength(3);
});

it('terminer vide la séance active, met la fin et envoie tout', async () => {
  const a = await import('../../src/offline/active');
  await a.startSession(tpl);
  await a.validateSet(s(1, 10));
  const done = await a.finishSession(2);
  expect(done.fin).toBeTruthy();
  expect(done.records_battus).toBe(2);
  expect(await a.getActive()).toBeNull();
  const q = await import('../../src/offline/queue');
  await q.flush();
  const last = net.calls.filter((c) => c.table === 'seances_faites').at(-1)!.payload as { fin: string; records_battus: number };
  expect(last.fin).toBe(done.fin);
  expect(last.records_battus).toBe(2);
});

it('abandonner efface la séance côté serveur', async () => {
  const a = await import('../../src/offline/active');
  const act = await a.startSession(tpl);
  await a.discardSession();
  expect(await a.getActive()).toBeNull();
  const q = await import('../../src/offline/queue');
  await q.flush();
  expect(net.calls.at(-1)).toMatchObject({ table: 'seances_faites', op: 'delete', payload: { id: act.id } });
});
