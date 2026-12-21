import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const profil = vi.hoisted(() => ({ id: 'u1', prenom: 'Léo', sexe: 'homme', date_naissance: '1996-01-01', taille_cm: 180, objectif_nutrition: 'perdre', poids_depart: 80, poids_objectif: null } as Record<string, unknown>));
vi.mock('../../src/data/profiles', () => ({ me: writable(profil), saveProfile: vi.fn(async () => profil) }));
vi.mock('../../src/data/body', () => ({ listWeighings: vi.fn(async () => [{ id: 'p', date: '2026-12-20', kg: 80 }]) }));
vi.mock('../../src/offline/cache', () => ({ loadProgram: vi.fn(async () => ['a', null, 'b', null, 'c', null, null]) }));

import ObjectifNutrition from '../../src/screens/ObjectifNutrition.svelte';
import { saveProfile } from '../../src/data/profiles';

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 12));
});

it('calcule à partir du profil et des 3 séances de la semaine', async () => {
  render(ObjectifNutrition);
  const k = await screen.findByLabelText('Kcal par jour');
  expect(k).toHaveValue('2350');
  expect(screen.getByLabelText('Protéines (g)')).toHaveValue('160');
  expect(screen.getByText(/3 séances par semaine/)).toBeInTheDocument();
});

it('changer d’objectif recalcule ; une valeur tapée à la main est gardée', async () => {
  render(ObjectifNutrition);
  await screen.findByLabelText('Kcal par jour');
  await fireEvent.click(screen.getByRole('button', { name: 'Maintenir' }));
  expect(screen.getByLabelText('Kcal par jour')).toHaveValue('2760');
  await fireEvent.input(screen.getByLabelText('Protéines (g)'), { target: { value: '180' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith(expect.objectContaining({
    objectif_nutrition: 'maintenir', kcal_obj: null, proteines_obj: 180, glucides_obj: null, lipides_obj: null, taille_cm: 180, date_naissance: '1996-01-01',
  })));
});

it('les objectifs de poids se règlent aussi ici', async () => {
  render(ObjectifNutrition);
  await screen.findByLabelText('Kcal par jour');
  expect(screen.getByLabelText('Poids de départ (kg)')).toHaveValue('80');
  await fireEvent.input(screen.getByLabelText('Poids objectif (kg)'), { target: { value: '74,5' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith(expect.objectContaining({ poids_depart: 80, poids_objectif: 74.5 })));
});
