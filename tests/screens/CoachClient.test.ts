import { it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';

vi.mock('../../src/data/social', () => ({
  getMembre: vi.fn(async () => ({ id: 'u2', prenom: 'Inès', photo_url: null })),
  memberPoints: vi.fn(async () => new Map([['u2', 1200]])),
}));
vi.mock('../../src/data/body', () => ({
  listWeighings: vi.fn(async () => [{ id: 'p1', date: '2026-12-01', kg: 64 }, { id: 'p2', date: '2026-12-20', kg: 62.5 }]),
  listMeasurements: vi.fn(async () => [{ id: 'm1', date: '2026-12-20', valeurs: { taille: 68, fesses: 95 } }]),
}));
vi.mock('../../src/data/sessions', () => ({
  listMySessions: vi.fn(async () => [{ id: 's1', user_id: 'u2', template_id: null, nom: 'Jambes', debut: '2026-12-21T10:00:00Z', fin: '2026-12-21T11:00:00Z', partagee: false, series: [{ exercice_id: 'e1', numero: 1, reps: 8, poids: 60, duree_s: null, distance_m: null, note: null }] }]),
}));
vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), retirerObjectifCoach: vi.fn(async () => undefined), retirerClient: vi.fn() }));

import CoachClient from '../../src/screens/CoachClient.svelte';
import { listWeighings, listMeasurements } from '../../src/data/body';
import { listMySessions } from '../../src/data/sessions';

it('fiche client : poids, mensurations et séances passées du client', async () => {
  render(CoachClient, { id: 'u2' });
  expect(await screen.findByRole('heading', { name: 'Inès' })).toBeInTheDocument();
  expect(await screen.findByText('62,5 kg')).toBeInTheDocument();
  expect(screen.getByText(/−1,5 kg/)).toBeInTheDocument();
  expect(screen.getByText('68 cm')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Jambes/ })).toHaveAttribute('href', '#/historique/s1');
  expect(listWeighings).toHaveBeenCalledWith('u2');
  expect(listMeasurements).toHaveBeenCalledWith('u2');
  expect(listMySessions).toHaveBeenCalledWith('u2');
});
