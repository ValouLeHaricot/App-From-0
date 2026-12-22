import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const profil = vi.hoisted(() => ({ id: 'u1', prenom: 'Léo', sexe: 'homme', date_naissance: '1996-01-01', taille_cm: 180, objectif_nutrition: 'perdre', poids_depart: 80, poids_objectif: null,
  ajust_kcal: 0, ajust_proteines: 0, ajust_glucides: 0, ajust_lipides: 0, repas_plan: [] } as Record<string, unknown>));
vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), retirerObjectifCoach: vi.fn(async () => undefined) }));
vi.mock('../../src/data/profiles', () => ({ me: writable(profil), saveProfile: vi.fn(async () => profil) }));
vi.mock('../../src/data/body', () => ({ listWeighings: vi.fn(async () => [{ id: 'p', date: '2026-12-20', kg: 80 }]) }));
// Semaine type : 2 séances ; le calendrier ajoute une activité mercredi.
vi.mock('../../src/offline/cache', () => ({
  loadProgram: vi.fn(async () => ['a', null, null, null, 'c', null, null]),
  loadProgramDates: vi.fn(async () => new Map([['2026-12-23', 'act:course']])),
}));

import ObjectifNutrition from '../../src/screens/ObjectifNutrition.svelte';
import { saveProfile } from '../../src/data/profiles';

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 12));
});

it('calcul avec les séances prévues cette semaine (semaine type + calendrier)', async () => {
  render(ObjectifNutrition);
  const calc = await screen.findByRole('region', { name: 'Calcul' });
  expect(within(calc).getByTestId('calc-kcal')).toHaveTextContent(/^2\s?350$/);
  expect(within(calc).getByTestId('calc-proteines')).toHaveTextContent('160 g');
  expect(screen.getByText(/3 séances prévues cette semaine/)).toBeInTheDocument();
});

it('ajustements : le troisième encart montre le résultat, et on les enregistre', async () => {
  render(ObjectifNutrition);
  await screen.findByRole('region', { name: 'Calcul' });
  await fireEvent.input(screen.getByLabelText('Ajustement kcal'), { target: { value: '-150' } });
  await fireEvent.input(screen.getByLabelText('Ajustement protéines (g)'), { target: { value: '+20' } });
  const fin = screen.getByRole('region', { name: 'Mon objectif' });
  expect(within(fin).getByTestId('fin-kcal')).toHaveTextContent(/^2\s?200$/);
  expect(within(fin).getByTestId('fin-proteines')).toHaveTextContent('180 g');
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith(expect.objectContaining({
    objectif_nutrition: 'perdre', ajust_kcal: -150, ajust_proteines: 20, ajust_glucides: 0, ajust_lipides: 0,
  })));
});

it('poids objectif seulement pour perdre ou prendre', async () => {
  render(ObjectifNutrition);
  await screen.findByRole('region', { name: 'Calcul' });
  await fireEvent.input(screen.getByLabelText('Poids objectif (kg)'), { target: { value: '74,5' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Maintenir' }));
  expect(screen.queryByLabelText('Poids objectif (kg)')).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Prendre' }));
  expect(screen.getByLabelText('Poids objectif (kg)')).toHaveValue('74,5');
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith(expect.objectContaining({ poids_depart: 80, poids_objectif: 74.5 })));
});

it('repas prévus : part de chaque repas, total à 100 %', async () => {
  render(ObjectifNutrition);
  await screen.findByRole('region', { name: 'Calcul' });
  await fireEvent.input(screen.getByLabelText('Petit-déjeuner (%)'), { target: { value: '25' } });
  await fireEvent.input(screen.getByLabelText('Déjeuner (%)'), { target: { value: '50' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(await screen.findByText(/doivent faire 100 %/)).toBeInTheDocument();
  expect(saveProfile).not.toHaveBeenCalled();
  await fireEvent.input(screen.getByLabelText('Dîner (%)'), { target: { value: '25' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith(expect.objectContaining({
    repas_plan: [{ moment: 'petit_dejeuner', pct: 25 }, { moment: 'dejeuner', pct: 50 }, { moment: 'diner', pct: 25 }],
  })));
});

import { getObjectifCoach, retirerObjectifCoach } from '../../src/data/coaching';
it('macros fixées par le coach : affichées en tête, on peut reprendre la main', async () => {
  vi.mocked(getObjectifCoach).mockResolvedValueOnce({ kcal: 1800, proteines: 150, glucides: 180, lipides: 60, coach_id: 'c', maj_le: '' });
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  render(ObjectifNutrition);
  const r = await screen.findByRole('region', { name: 'Fixé par ton coach' });
  expect(within(r).getByTestId('coach-kcal')).toHaveTextContent(/^1\s?800$/);
  expect(within(r).getByTestId('coach-proteines')).toHaveTextContent('150 g');
  await fireEvent.click(within(r).getByRole('button', { name: 'Reprendre la main' }));
  await waitFor(() => expect(retirerObjectifCoach).toHaveBeenCalled());
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Fixé par ton coach' })).toBeNull());
});

it('réglé par le coach (ajustements) : on voit le résultat sur mon profil, pas mon calculateur', async () => {
  vi.mocked(getObjectifCoach).mockResolvedValueOnce({ kcal: null, proteines: null, glucides: null, lipides: null, coach_id: 'c', maj_le: '',
    objectif_nutrition: 'maintenir', ajust_kcal: 0, ajust_proteines: 0, ajust_glucides: 0, ajust_lipides: 0, repas_plan: [] });
  render(ObjectifNutrition);
  const r = await screen.findByRole('region', { name: 'Fixé par ton coach' });
  await waitFor(() => expect(within(r).getByTestId('coach-kcal').textContent).toMatch(/\d/));
  expect(screen.queryByTestId('calc-kcal')).toBeNull();
});
