import { it, expect } from 'vitest';
import { weeklyMuscleSets, niveau } from '../../src/domain/muscles';

const set = (exercice_id: string) => ({ exercice_id, numero: 1, reps: 10, poids: 50, duree_s: null, distance_m: null, note: null });
const muscles = new Map([['dc', ['Pectoraux']], ['sq', ['Quadriceps', 'Fessiers']]]);

it('compte les séries par muscle sur la semaine en cours (depuis lundi)', () => {
  const now = new Date(2026, 11, 23, 12); // mercredi
  const seances = [
    { debut: new Date(2026, 11, 21, 18).toISOString(), series: [set('dc'), set('dc'), set('sq')] },
    { debut: new Date(2026, 11, 20, 18).toISOString(), series: [set('dc')] }, // dimanche précédent : hors semaine
    { debut: new Date(2026, 11, 23, 8).toISOString(), series: [set('sq'), set('inconnu')] },
  ];
  const m = weeklyMuscleSets(seances, muscles, now);
  expect(Object.fromEntries(m)).toEqual({ Pectoraux: 2, Quadriceps: 2, Fessiers: 2 });
});

it('niveau : 0 rien, 1 léger (1-3), 2 moyen (4-9), 3 complet (10+)', () => {
  expect([0, 1, 3, 4, 9, 10, 25].map(niveau)).toEqual([0, 1, 1, 2, 2, 3, 3]);
});
