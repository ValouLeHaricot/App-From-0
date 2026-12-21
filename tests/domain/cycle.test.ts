import { it, expect, describe } from 'vitest';
import { ajouterJours, ecartJours, statsCycle, etatJour, actionFlux } from '../../src/domain/cycle';

const P = (id: string, debut: string, fin: string | null) => ({ id, debut, fin });

describe('dates', () => {
  it('ajoute et compte des jours sans souci de fuseau', () => {
    expect(ajouterJours('2026-12-30', 3)).toBe('2027-01-02');
    expect(ecartJours('2026-12-01', '2026-12-29')).toBe(28);
  });
});

describe('statsCycle', () => {
  it('sans historique : rien à prévoir', () => {
    const s = statsCycle([], '2026-12-21');
    expect(s.prochaine).toBeNull();
    expect(s.enCours).toBeNull();
    expect(s.dureeCycle).toBe(28);
  });

  it('moyenne des derniers cycles, jour du cycle et prochaines règles', () => {
    const s = statsCycle([P('c', '2026-12-01', '2026-12-05'), P('a', '2026-10-06', '2026-10-10'), P('b', '2026-11-03', '2026-11-08')], '2026-12-10');
    expect(s.dureeCycle).toBe(28); // 28 et 28
    expect(s.dureeRegles).toBe(5); // 5, 6, 5 → 5
    expect(s.jourCycle).toBe(10);
    expect(s.prochaine).toBe('2026-12-29');
    expect(s.dansJours).toBe(19);
    expect(s.ovulation).toBe('2026-12-15');
    expect(s.enCours).toBeNull();
  });

  it('ignore les écarts aberrants (oubli de saisie)', () => {
    const s = statsCycle([P('a', '2026-08-01', '2026-08-05'), P('b', '2026-10-30', '2026-11-03'), P('c', '2026-11-30', null)], '2026-12-02');
    expect(s.dureeCycle).toBe(31);
  });

  it('règles en cours : période ouverte récente', () => {
    const s = statsCycle([P('a', '2026-12-19', null)], '2026-12-21');
    expect(s.enCours?.id).toBe('a');
    expect(s.jourRegles).toBe(3);
  });

  it('une période ouverte oubliée depuis longtemps ne compte plus comme en cours', () => {
    expect(statsCycle([P('a', '2026-11-01', null)], '2026-12-21').enCours).toBeNull();
  });

  it('retard : dansJours négatif', () => {
    expect(statsCycle([P('a', '2026-11-01', '2026-11-05')], '2026-12-02').dansJours).toBe(-3);
  });
});

describe('etatJour', () => {
  const periodes = [P('a', '2026-12-01', '2026-12-05')];
  const s = statsCycle(periodes, '2026-12-10');
  it('règles, prévision, fenêtre fertile', () => {
    expect(etatJour('2026-12-03', periodes, s, '2026-12-10')).toBe('regles');
    expect(etatJour('2026-12-29', periodes, s, '2026-12-10')).toBe('prevu');
    expect(etatJour('2027-01-02', periodes, s, '2026-12-10')).toBe('prevu');
    expect(etatJour('2027-01-03', periodes, s, '2026-12-10')).toBeNull();
    expect(etatJour('2026-12-15', periodes, s, '2026-12-10')).toBe('fertile');
    expect(etatJour('2026-12-08', periodes, s, '2026-12-10')).toBeNull();
  });
});

describe('actionFlux : noter un flux crée ou prolonge la période', () => {
  const today = '2026-12-21';
  it("rien à faire si le jour est déjà dans une période", () => {
    expect(actionFlux([P('a', '2026-12-19', null)], '2026-12-20', today)).toEqual({ type: 'aucune' });
    expect(actionFlux([P('a', '2026-12-01', '2026-12-05')], '2026-12-03', today)).toEqual({ type: 'aucune' });
  });
  it('aujourd’hui sans période : ouvre une période', () => {
    expect(actionFlux([], today, today)).toEqual({ type: 'creer', debut: today, fin: null });
  });
  it('un jour passé isolé : période d’un jour', () => {
    expect(actionFlux([], '2026-12-02', today)).toEqual({ type: 'creer', debut: '2026-12-02', fin: '2026-12-02' });
  });
  it('le lendemain de la fin : prolonge', () => {
    expect(actionFlux([P('a', '2026-12-01', '2026-12-05')], '2026-12-06', today)).toEqual({ type: 'modifier', id: 'a', debut: '2026-12-01', fin: '2026-12-06' });
  });
  it('la veille du début : avance le début', () => {
    expect(actionFlux([P('a', '2026-12-01', '2026-12-05')], '2026-11-30', today)).toEqual({ type: 'modifier', id: 'a', debut: '2026-11-30', fin: '2026-12-05' });
  });
});
