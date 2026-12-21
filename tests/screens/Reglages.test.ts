import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const meStore = vi.hoisted(() => ({ v: null as unknown }));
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

it('les objectifs de poids se règlent dans Réglages, rubrique Données perso', async () => {
  render(Reglages);
  expect(screen.getByRole('heading', { name: 'Données perso' })).toBeTruthy();
  await fireEvent.input(screen.getByLabelText('Poids de départ (kg)'), { target: { value: '66,5' } });
  await fireEvent.input(screen.getByLabelText('Poids objectif (kg)'), { target: { value: '61' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les objectifs' }));
  await waitFor(() => expect(saveProfile).toHaveBeenCalledWith({ poids_depart: 66.5, poids_objectif: 61 }));
});
