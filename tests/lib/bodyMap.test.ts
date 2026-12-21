import { it, expect } from 'vitest';
import { CORPS, corpsPour, CHEVEUX } from '../../src/lib/bodyMap';

const pts = (p: string) => { const n = p.trim().split(/\s+/).map(Number); return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]); };
const largeur = (zones: typeof CORPS, face: string, y0: number, y1: number) => {
  let min = 100, max = 0;
  for (const z of zones.filter((z) => z.face === face && z.zone !== 'forearm' && z.zone !== 'biceps' && z.zone !== 'triceps'))
    for (const p of z.points) for (const [x, y] of pts(p)) if (y >= y0 && y <= y1) { min = Math.min(min, x); max = Math.max(max, x); }
  return max - min;
};

it('homme et autre : la silhouette de base', () => {
  expect(corpsPour('homme')).toBe(CORPS);
  expect(corpsPour('autre')).toBe(CORPS);
  expect(corpsPour(undefined)).toBe(CORPS);
});

it('femme : taille plus fine, hanches plus larges, mêmes zones et mêmes muscles', () => {
  const f = corpsPour('femme');
  expect(f.map((z) => [z.face, z.zone, z.muscles])).toEqual(CORPS.map((z) => [z.face, z.zone, z.muscles]));
  expect(largeur(f, 'avant', 62, 75)).toBeLessThan(largeur(CORPS, 'avant', 62, 75) * 0.9);
  expect(largeur(f, 'arriere', 100, 120)).toBeGreaterThan(largeur(CORPS, 'arriere', 100, 120) * 1.05);
  const poitrine = f.find((z) => z.face === 'avant' && z.zone === 'chest')!;
  expect(poitrine.points).toHaveLength(2);
  expect(pts(poitrine.points[0]).length).toBeGreaterThan(12);
  expect(CHEVEUX.avant).toBeTruthy();
  expect(CHEVEUX.arriere).toBeTruthy();
});
