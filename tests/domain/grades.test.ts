import { it, expect } from 'vitest';
import { points, gradeOf, GRADES } from '../../src/domain/grades';

const s = (jour: string, records_battus = 0) => ({ debut: `${jour}T10:00:00`, records_battus });
const prog = ['a', null, 'b', null, null, null, null]; // 2 séances prévues par semaine

it('25 points par séance et 10 par PR', () => {
  expect(points([s('2026-12-01'), s('2026-12-09', 2)], [null, null, null, null, null, null, null], new Date(2026, 11, 21))).toBe(70);
});

it('bonus de 50 pour chaque semaine tenue (autant de séances que prévu)', () => {
  // semaine du 30/11 : 2 séances (tenue), semaine du 07/12 : 1 seule
  const l = [s('2026-11-30'), s('2026-12-03'), s('2026-12-08')];
  expect(points(l, prog, new Date(2026, 11, 21))).toBe(75 + 50);
});

it('la semaine en cours compte dès qu’elle est tenue', () => {
  const l = [s('2026-12-21'), s('2026-12-22')];
  expect(points(l, prog, new Date(2026, 11, 22))).toBe(50 + 50);
});

it('sans programme : pas de bonus', () => {
  expect(points([s('2026-12-21')], Array(7).fill(null), new Date(2026, 11, 22))).toBe(25);
});

it('grades : Bronze → Argent → Or → Platine → Diamant → Légende', () => {
  expect(GRADES.map((g) => g.nom)).toEqual(['Bronze', 'Argent', 'Or', 'Platine', 'Diamant', 'Légende']);
  expect(gradeOf(0)).toMatchObject({ grade: { nom: 'Bronze' }, suivant: { nom: 'Argent' }, reste: 300, progression: 0 });
  expect(gradeOf(150)).toMatchObject({ grade: { nom: 'Bronze' }, progression: 0.5 });
  expect(gradeOf(1000).grade.nom).toBe('Or');
  expect(gradeOf(20000)).toMatchObject({ grade: { nom: 'Légende' }, suivant: null, reste: 0, progression: 1 });
});
