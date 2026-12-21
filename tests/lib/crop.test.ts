import { it, expect } from 'vitest';
import { cadre, borner, zoneSource } from '../../src/lib/crop';

it('cadre : la largeur donnée, la hauteur selon le format (Original = format de la photo)', () => {
  expect(cadre(300, 1, 4000, 3000)).toEqual({ w: 300, h: 300 });
  expect(cadre(300, 4 / 5, 4000, 3000)).toEqual({ w: 300, h: 375 });
  expect(cadre(300, null, 4000, 3000)).toEqual({ w: 300, h: 225 });
});

it("borner : la photo couvre toujours le cadre, on ne voit jamais de vide", () => {
  // Photo 4000x3000 dans un cadre carré de 300 : échelle de base 0,1 (300/3000), largeur affichée 400.
  const v = borner({ x: 50, y: 20, zoom: 1 }, { w: 300, h: 300 }, 4000, 3000);
  expect(v.x).toBe(0); expect(v.y).toBe(0);
  const g = borner({ x: -999, y: 0, zoom: 1 }, { w: 300, h: 300 }, 4000, 3000);
  expect(g.x).toBe(-100);
  expect(borner({ x: 0, y: 0, zoom: 0.2 }, { w: 300, h: 300 }, 4000, 3000).zoom).toBe(1);
  expect(borner({ x: 0, y: 0, zoom: 9 }, { w: 300, h: 300 }, 4000, 3000).zoom).toBe(4);
});

it('zoneSource : la partie de la photo d’origine visible dans le cadre', () => {
  expect(zoneSource({ x: -100, y: 0, zoom: 1 }, { w: 300, h: 300 }, 4000, 3000)).toEqual({ sx: 1000, sy: 0, sw: 3000, sh: 3000 });
  expect(zoneSource({ x: -150, y: -150, zoom: 2 }, { w: 300, h: 300 }, 4000, 3000)).toEqual({ sx: 750, sy: 750, sw: 1500, sh: 1500 });
});
