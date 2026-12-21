import { it, expect } from 'vitest';
import { DIVISIONS, etapesHyrox } from '../../src/domain/hyrox';

it('9 catégories officielles, poids de la saison', () => {
  expect(DIVISIONS.map((d) => d.nom)).toEqual(['Open Femme', 'Open Homme', 'Pro Femme', 'Pro Homme', 'Doubles Femme', 'Doubles Homme', 'Doubles Mixte', 'Doubles Pro Femme', 'Doubles Pro Homme']);
  const pro = DIVISIONS.find((d) => d.cle === 'pro-homme')!;
  expect(pro.poids).toEqual({ sledPush: 202, sledPull: 153, farmers: 32, sandbag: 30, wallBall: 9 });
  expect(DIVISIONS.find((d) => d.cle === 'open-femme')!.poids).toEqual({ sledPush: 102, sledPull: 78, farmers: 16, sandbag: 10, wallBall: 4 });
});

it('8 × (1 km de course + une station), dans l’ordre officiel', () => {
  const e = etapesHyrox(DIVISIONS.find((d) => d.cle === 'open-homme')!);
  expect(e).toHaveLength(16);
  expect(e.filter((_, i) => i % 2 === 0).every((x) => x.nom.startsWith('Course') && x.distance_m === 1000)).toBe(true);
  expect(e.filter((_, i) => i % 2 === 1).map((x) => x.nom)).toEqual(['SkiErg', 'Sled push', 'Sled pull', 'Burpees sauts en longueur', 'Rameur', 'Farmers carry', 'Fentes avec sac', 'Wall balls']);
  expect(e[3]).toMatchObject({ distance_m: 50, poids: 152 });
  expect(e[15]).toMatchObject({ reps: 100, poids: 6 });
  expect(e[15].description).toContain('3 m');
});
