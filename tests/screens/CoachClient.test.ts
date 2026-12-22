import { it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';

vi.mock('../../src/lib/supabase', () => ({ myId: vi.fn(async () => 'moi'), supabase: {} }));
vi.mock('../../src/data/social', () => ({
  getMembre: vi.fn(async () => ({ id: 'u2', prenom: 'Inès', photo_url: null })),
  memberPoints: vi.fn(async () => new Map([['u2', 1200]])),
}));
vi.mock('../../src/data/body', () => ({
  listWeighings: vi.fn(async () => [{ id: 'p1', date: '2026-12-01', kg: 64 }, { id: 'p2', date: '2026-12-20', kg: 62.5 }]),
  listMeasurements: vi.fn(async () => [{ id: 'm1', date: '2026-12-20', valeurs: { taille: 68, fesses: 95 } }]),
}));
vi.mock('../../src/data/sessions', () => ({
  listMySessions: vi.fn(async () => [{ id: 's1', user_id: 'u2', template_id: null, nom: 'Jambes', debut: new Date(Date.now() - 86400000).toISOString(), fin: new Date(Date.now() - 82800000).toISOString(), partagee: false, series: [{ exercice_id: 'e1', numero: 1, reps: 8, poids: 60, duree_s: null, distance_m: null, note: null }] }]),
}));
vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), getProfilNutrition: vi.fn(async () => null), setObjectifCoach: vi.fn(), retirerObjectifCoach: vi.fn(async () => undefined), retirerClient: vi.fn() }));
vi.mock('../../src/data/templates', () => ({ listTemplates: vi.fn(async () => []), listTemplatesPour: vi.fn(async () => []) }));
vi.mock('../../src/data/program', () => ({
  getProgram: vi.fn(async () => Array(7).fill(null)), getProgramDates: vi.fn(async () => new Map()), getProgramDetails: vi.fn(async () => new Map()),
  poserChezClient: vi.fn(), retirerChezClient: vi.fn(),
}));
vi.mock('../../src/data/nutrition', () => ({ bilanRepas: vi.fn(async () => []) }));
vi.mock('../../src/data/recettes', () => ({ listMesRecettes: vi.fn(async () => []), recettesDonneesA: vi.fn(async () => new Set()), donnerRecette: vi.fn(), reprendreRecette: vi.fn() }));

vi.mock('../../src/data/plats', () => ({ platsPour: vi.fn(async () => []), retirerPlat: vi.fn() }));
import CoachClient from '../../src/screens/CoachClient.svelte';
import { listWeighings, listMeasurements } from '../../src/data/body';
import { listMySessions } from '../../src/data/sessions';
import { getProgram } from '../../src/data/program';

it('fiche client : trois onglets, le programme par défaut', async () => {
  render(CoachClient, { id: 'u2' });
  expect(await screen.findByRole('heading', { name: 'Inès' })).toBeInTheDocument();
  const nav = screen.getByRole('navigation', { name: 'Fiche de Inès' });
  expect(nav).toHaveTextContent('ProgrammeSuiviObjectifs');
  expect(screen.getByRole('link', { name: 'Programme' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Suivi' })).toHaveAttribute('href', '#/coach/client/u2/suivi');
  await vi.waitFor(() => expect(getProgram).toHaveBeenCalledWith('u2'));
});

it('onglet Suivi : stats, poids, mensurations et séances passées', async () => {
  render(CoachClient, { id: 'u2', onglet: 'suivi' });
  expect(await screen.findByText('62,5 kg')).toBeInTheDocument();
  expect(screen.getByText(/−1,5 kg/)).toBeInTheDocument();
  expect(screen.getByText('68 cm')).toBeInTheDocument();
  expect(screen.getByText('séances sur 30 jours').previousElementSibling).toHaveTextContent('1');
  expect(screen.getByRole('link', { name: /Jambes/ })).toHaveAttribute('href', '#/historique/s1');
  expect(listWeighings).toHaveBeenCalledWith('u2');
  expect(listMeasurements).toHaveBeenCalledWith('u2');
  expect(listMySessions).toHaveBeenCalledWith('u2');
});

it('onglet Objectifs : les macros du client', async () => {
  render(CoachClient, { id: 'u2', onglet: 'objectifs' });
  expect(await screen.findByRole('button', { name: 'Fixer pour Inès' })).toBeInTheDocument();
});
