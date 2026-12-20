import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import type { Exercise } from '../../src/lib/types';

const dc: Exercise = { id: 'e1', nom: 'Développé couché', description: '', type: 'reps_poids', muscles: [], materiel: null, image_url: null, createur: null };
const run: Exercise = { id: 'e2', nom: 'Rameur', description: '', type: 'distance_duree', muscles: [], materiel: null, image_url: null, createur: null };
let catalogue = [dc];

vi.mock('../../src/data/exercises', () => ({
  searchExercises: vi.fn(async () => catalogue),
  createExercise: vi.fn(),
}));
vi.mock('../../src/data/templates', () => ({
  getTemplate: vi.fn(),
  saveTemplate: vi.fn(async (t: unknown) => ({ ...(t as object), id: 't1' })),
  deleteTemplate: vi.fn(),
}));

import EditionSeance from '../../src/screens/EditionSeance.svelte';
import { saveTemplate } from '../../src/data/templates';

beforeEach(() => { vi.clearAllMocks(); catalogue = [dc]; });

async function ajouter(nom: string) {
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter un exercice' }));
  await fireEvent.click(await screen.findByText(nom));
}

it('4 séries identiques à 10 × 62,5 kg, repos 90 s par défaut', async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await fireEvent.input(screen.getByLabelText('Nom de la séance'), { target: { value: 'Pecs' } });
  await ajouter('Développé couché');
  await fireEvent.input(screen.getByLabelText('Séries'), { target: { value: '4' } });
  await fireEvent.click(screen.getByLabelText('Même valeur pour toutes les séries'));
  await fireEvent.input(screen.getByLabelText('Reps S1'), { target: { value: '10' } });
  await fireEvent.input(screen.getByLabelText('Kg S1'), { target: { value: '62,5' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }));
  await waitFor(() => expect(saveTemplate).toHaveBeenCalled());
  const t = vi.mocked(saveTemplate).mock.calls[0][0];
  expect(t.nom).toBe('Pecs');
  expect(t.exercices[0].repos_s).toBe(90);
  expect(t.exercices[0].series).toEqual(Array(4).fill({ reps: 10, poids: 62.5, duree_s: null, distance_m: null }));
});

it("un exercice distance + durée n'a pas de champ kg", async () => {
  catalogue = [run];
  render(EditionSeance, { id: 'nouvelle' });
  await ajouter('Rameur');
  expect(screen.queryByLabelText('Kg S1')).toBeNull();
  expect(screen.getByLabelText('Km S1')).toBeInTheDocument();
  expect(screen.getByLabelText('Durée S1')).toBeInTheDocument();
});

it('refuse une séance sans nom', async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }));
  expect(screen.getByText('Donne un nom à la séance.')).toBeInTheDocument();
  expect(saveTemplate).not.toHaveBeenCalled();
});
