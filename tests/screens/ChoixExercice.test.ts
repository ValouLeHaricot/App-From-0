import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import type { Exercise } from '../../src/lib/types';

const dc: Exercise = { id: 'e1', nom: 'Développé couché', description: '', type: 'reps_poids', muscles: ['Pectoraux'], materiel: 'Barre', image_url: null, createur: null };

vi.mock('../../src/data/exercises', () => ({
  searchExercises: vi.fn(async () => [dc]),
  createExercise: vi.fn(async (e: Partial<Exercise>) => ({ ...dc, ...e, id: 'n1' })),
}));

const sq: Exercise = { ...dc, id: 'e2', nom: 'Squat', image_url: 'https://exemple.fr/squat.jpg' };
let favoris = new Set<string>();
vi.mock('../../src/data/favorites', () => ({
  listFavoriteIds: vi.fn(async () => new Set(favoris)),
  listFavorites: vi.fn(async () => [sq]),
  setFavorite: vi.fn(async () => undefined),
}));

import ChoixExercice from '../../src/screens/ChoixExercice.svelte';
import { searchExercises, createExercise } from '../../src/data/exercises';

beforeEach(() => { vi.clearAllMocks(); favoris = new Set(); });
import { listFavorites, setFavorite } from '../../src/data/favorites';

it('cherche et choisit un exercice', async () => {
  const onpick = vi.fn();
  render(ChoixExercice, { onpick });
  await fireEvent.input(screen.getByPlaceholderText('Rechercher un exercice'), { target: { value: 'dév' } });
  await waitFor(() => expect(searchExercises).toHaveBeenLastCalledWith('dév', undefined));
  await fireEvent.click(await screen.findByText('Développé couché'));
  expect(onpick).toHaveBeenCalledWith(dc);
});

it("refuse un exercice perso sans nom", async () => {
  render(ChoixExercice, { onpick: vi.fn() });
  await fireEvent.click(screen.getByRole('button', { name: 'Créer mon exercice' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(screen.getByText("Donne un nom à l'exercice.")).toBeInTheDocument();
  expect(createExercise).not.toHaveBeenCalled();
});

it('crée un exercice perso et le choisit', async () => {
  const onpick = vi.fn();
  render(ChoixExercice, { onpick });
  await fireEvent.click(screen.getByRole('button', { name: 'Créer mon exercice' }));
  await fireEvent.input(screen.getByLabelText('Nom'), { target: { value: 'Mon exo' } });
  await fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'duree' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(onpick).toHaveBeenCalled());
  expect(createExercise).toHaveBeenCalledWith(expect.objectContaining({ nom: 'Mon exo', type: 'duree' }));
});

it('le filtre Favoris montre mes favoris, avec leur image', async () => {
  const { container } = render(ChoixExercice, { onpick: vi.fn() });
  await fireEvent.click(screen.getByRole('button', { name: '★ Favoris' }));
  expect(await screen.findByText('Squat')).toBeInTheDocument();
  expect(listFavorites).toHaveBeenCalled();
  expect(container.querySelector('img[src="https://exemple.fr/squat.jpg"]')).not.toBeNull();
});

it("l'étoile ajoute un exercice aux favoris", async () => {
  render(ChoixExercice, { onpick: vi.fn() });
  await fireEvent.click(await screen.findByRole('button', { name: 'Ajouter Développé couché aux favoris' }));
  expect(setFavorite).toHaveBeenCalledWith('e1', true);
  expect(await screen.findByRole('button', { name: 'Retirer Développé couché des favoris' })).toBeInTheDocument();
});
