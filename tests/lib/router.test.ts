import { describe, it, expect } from 'vitest';
import { parseRoute } from '../../src/lib/router';

describe('parseRoute', () => {
  it('lit une route avec paramètre', () => {
    expect(parseRoute('#/seances/abc')).toEqual({ name: 'seance', params: { id: 'abc' } });
  });
  it('hash vide = accueil', () => {
    expect(parseRoute('')).toEqual({ name: 'accueil', params: {} });
  });
  it('route inconnue = accueil', () => {
    expect(parseRoute('#/inconnu')).toEqual({ name: 'accueil', params: {} });
  });
  it('routes simples et imbriquées', () => {
    expect(parseRoute('#/en-cours')).toEqual({ name: 'seance-en-cours', params: {} });
    expect(parseRoute('#/en-cours/x1')).toEqual({ name: 'exo-en-cours', params: { exo: 'x1' } });
    expect(parseRoute('#/historique/s9')).toEqual({ name: 'seance-faite', params: { id: 's9' } });
    expect(parseRoute('#/seances/nouvelle')).toEqual({ name: 'seance', params: { id: 'nouvelle' } });
    expect(parseRoute('#/programme')).toEqual({ name: 'programme', params: {} });
    expect(parseRoute('#/exercices')).toEqual({ name: 'exercices', params: {} });
  });
});

it('route des notifications', async () => {
  const { parseRoute } = await import('../../src/lib/router');
  expect(parseRoute('#/notifications').name).toBe('notifications');
});

it('routes des autres activités', async () => {
  const { parseRoute } = await import('../../src/lib/router');
  expect(parseRoute('#/activites')).toEqual({ name: 'activites', params: {} });
  expect(parseRoute('#/activite/natation')).toEqual({ name: 'activite', params: { cle: 'natation' } });
});
