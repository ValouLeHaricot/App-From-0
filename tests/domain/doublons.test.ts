import { it, expect } from 'vitest';
import { fusionnerDoublons } from '../../src/domain/doublons';

const s = (poids: number) => ({ reps: 10, poids, duree_s: null, distance_m: null });
const e = (id: string, lie = false, poids = 20) => ({ exercice_id: id, ordre: 0, repos_s: 90, lie, series: [s(poids)] });

it('réunit deux fois le même exercice et garde toutes ses séries dans l’ordre', () => {
  const r = fusionnerDoublons([e('a'), e('k', false, 20), e('k', false, 25), e('b')]);
  expect(r.map((x) => [x.exercice_id, x.ordre])).toEqual([['a', 0], ['k', 1], ['b', 2]]);
  expect(r[1].series.map((x) => x.poids)).toEqual([20, 25]);
});

it('garde des supersets cohérents', () => {
  expect(fusionnerDoublons([e('a', true), e('a'), e('b')]).map((x) => x.lie)).toEqual([false, false]);
  expect(fusionnerDoublons([e('a', true), e('b', true), e('a'), e('c')]).map((x) => x.lie)).toEqual([true, false, false]);
});

it('ne change rien sans doublon', () => {
  const x = [e('a', true), e('b')];
  expect(fusionnerDoublons(x)).toEqual(x.map((y, i) => ({ ...y, ordre: i })));
});
