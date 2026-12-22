import { it, expect } from 'vitest';
import { SPORTS, sportDuNom, formatPace100 } from '../../src/domain/sports';
import { formatSet } from '../../src/domain/format';

it('sept sports (dont une libre), chacun avec son exercice dans la base', () => {
  expect(SPORTS.map((s) => s.cle)).toEqual(['course', 'natation', 'randonnee', 'equitation', 'ski', 'hyrox', 'autre']);
  expect(SPORTS.map((s) => s.source)).toEqual(['fr-course', 'fr-natation', 'fr-randonnee', 'fr-equitation', 'fr-ski', 'fr-hyrox', 'fr-autre']);
});

it('retrouve le sport d’une activité par son nom', () => {
  expect(sportDuNom('Natation')?.cle).toBe('natation');
  expect(sportDuNom('Jambes')).toBeNull();
});

it('allure de nage pour 100 m', () => {
  expect(formatPace100(1500, 1800)).toBe('2:00 /100 m');
});

it('le dénivelé apparaît dans le détail', () => {
  expect(formatSet('distance_duree', { reps: null, poids: null, duree_s: 3 * 3600, distance_m: 12000, denivele_m: 650 })).toBe('12 km en 3 h 00 · D+ 650 m');
});
