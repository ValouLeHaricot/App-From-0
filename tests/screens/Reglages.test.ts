import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const meStore = vi.hoisted(() => ({ v: null as unknown }));
vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), retirerObjectifCoach: vi.fn(async () => undefined), listCoachs: vi.fn(async () => []), quitterCoach: vi.fn() }));
vi.mock('../../src/data/profiles', async () => {
  const { writable } = await import('svelte/store');
  meStore.v = writable({ id: 'u1', prenom: 'Camille', sexe: 'femme', est_coach: false, coach_demande: false, theme: 'lilas',
    photo_url: null, poids_depart: null, poids_objectif: null });
  return { me: meStore.v, saveProfile: vi.fn(async () => undefined), uploadPhoto: vi.fn(), signOut: vi.fn() };
});

import Reglages from '../../src/screens/Reglages.svelte';
import { saveProfile } from '../../src/data/profiles';

it('on peut demander le statut coach après la création du profil', async () => {
  render(Reglages);
  await fireEvent.click(screen.getByRole('button', { name: 'Coach : oui' }));
  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith({ coach_demande: true }));
});

it('les objectifs de poids ne sont plus dans Réglages (ils sont dans Objectif)', async () => {
  render(Reglages);
  expect(screen.queryByLabelText('Poids objectif (kg)')).not.toBeInTheDocument();
});
