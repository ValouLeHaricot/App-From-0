import { it, expect } from 'vitest';
import { checkVideo, fitSize } from '../../src/lib/media';

it('vidéo : 15 s et 25 Mo maximum', () => {
  expect(checkVideo(12, 8_000_000)).toBeNull();
  expect(checkVideo(15.4, 8_000_000)).toBeNull();
  expect(checkVideo(16, 8_000_000)).toBe('Vidéo trop longue : 15 secondes maximum.');
  expect(checkVideo(10, 30_000_000)).toBe('Vidéo trop lourde : 25 Mo maximum.');
});

it('photo : réduite à 1600 px sur le grand côté, jamais agrandie', () => {
  expect(fitSize(4032, 3024)).toEqual({ w: 1600, h: 1200 });
  expect(fitSize(3024, 4032)).toEqual({ w: 1200, h: 1600 });
  expect(fitSize(800, 600)).toEqual({ w: 800, h: 600 });
});
