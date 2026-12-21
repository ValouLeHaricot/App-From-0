import { it, expect } from 'vitest';
import { zoneMesure, centre } from '../../src/lib/mesuresCorps';

it('chaque partie du corps correspond à une mesure (gauche = côté droit de l’image, vue de face)', () => {
  expect(zoneMesure('avant', 'chest', '30 40 40 50')).toBe('poitrine');
  expect(zoneMesure('avant', 'abs', '45 60 48 70')).toBe('taille');
  expect(zoneMesure('avant', 'front-deltoids', '75 40 79 45')).toBe('epaules');
  expect(zoneMesure('avant', 'biceps', '72 50 80 60')).toBe('bras_g');
  expect(zoneMesure('avant', 'biceps', '18 60 26 50')).toBe('bras_d');
  expect(zoneMesure('avant', 'quadriceps', '62 110 70 130')).toBe('cuisse_g');
  expect(zoneMesure('arriere', 'gluteal', '30 110 45 120')).toBe('fesses');
  expect(zoneMesure('avant', 'head', '45 5 55 10')).toBeNull();
});

it('centre d’un polygone', () => {
  expect(centre(['0 0 10 0 10 10 0 10'])).toEqual({ x: 5, y: 5 });
});
