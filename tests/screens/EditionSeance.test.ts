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
  await fireEvent.input(screen.getByLabelText('Reps S1'), { target: { value: '10' } });
  await fireEvent.input(screen.getByLabelText('Kg S1'), { target: { value: '62,5' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter une série' }));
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

it('+ ajoute une série, − en retire une, plus de champ « nombre de séries »', async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await ajouter('Développé couché');
  expect(screen.queryByLabelText('Séries')).toBeNull();
  expect(screen.getAllByLabelText(/^Reps S/)).toHaveLength(3);
  await fireEvent.input(screen.getByLabelText('Reps S3'), { target: { value: '8' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter une série' }));
  expect(screen.getAllByLabelText(/^Reps S/)).toHaveLength(4);
  expect(screen.getByLabelText('Reps S4')).toHaveValue('8');
  await fireEvent.click(screen.getByRole('button', { name: 'Supprimer S1' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Supprimer S1' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Supprimer S1' }));
  expect(screen.getAllByLabelText(/^Reps S/)).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Supprimer S1' })).toBeNull();
});

it("enregistre l'emoji choisi pour la séance", async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await fireEvent.input(screen.getByLabelText('Nom de la séance'), { target: { value: 'Jambes' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Emoji 🦵' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }));
  await waitFor(() => expect(saveTemplate).toHaveBeenCalled());
  expect(vi.mocked(saveTemplate).mock.calls[0][0].emoji).toBe('🦵');
});

it("toucher le nom d'un exercice ouvre sa description", async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await ajouter('Développé couché');
  await fireEvent.click(await screen.findByRole('button', { name: 'Description de Développé couché' }));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Pas encore de description');
});

it('pas de case à cocher : les lignes suivantes recopient la première', async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await ajouter('Développé couché');
  expect(screen.queryByRole('checkbox')).toBeNull();
  await fireEvent.input(screen.getByLabelText('Reps S1'), { target: { value: '10' } });
  expect(screen.getByLabelText('Reps max S1')).toHaveValue('10');
  expect(screen.getByLabelText('Reps S3')).toHaveValue('10');
  // Une ligne modifiée à la main n'est plus recopiée.
  await fireEvent.input(screen.getByLabelText('Reps S3'), { target: { value: '6' } });
  await fireEvent.input(screen.getByLabelText('Reps S1'), { target: { value: '12' } });
  expect(screen.getByLabelText('Reps S2')).toHaveValue('12');
  expect(screen.getByLabelText('Reps S3')).toHaveValue('6');
});

it('fourchette de reps : 8 puis 12 dans le second champ', async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await fireEvent.input(screen.getByLabelText('Nom de la séance'), { target: { value: 'Pecs' } });
  await ajouter('Développé couché');
  await fireEvent.input(screen.getByLabelText('Reps S1'), { target: { value: '8' } });
  await fireEvent.input(screen.getByLabelText('Reps max S1'), { target: { value: '12' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }));
  await waitFor(() => expect(saveTemplate).toHaveBeenCalled());
  const t = vi.mocked(saveTemplate).mock.calls[0][0];
  expect(t.exercices[0].series).toHaveLength(3);
  expect(t.exercices[0].series.every((s) => s.reps === 8 && s.reps_max === 12)).toBe(true);
});

it('le second champ ne peut pas être plus petit que le premier', async () => {
  render(EditionSeance, { id: 'nouvelle' });
  await ajouter('Développé couché');
  await fireEvent.input(screen.getByLabelText('Reps S1'), { target: { value: '10' } });
  const max = screen.getByLabelText('Reps max S1');
  await fireEvent.input(max, { target: { value: '6' } });
  await fireEvent.change(max, { target: { value: '6' } });
  expect(max).toHaveValue('10');
});

it('superset : on lie un exercice au suivant', async () => {
  catalogue = [dc, run];
  render(EditionSeance, { id: 'nouvelle' });
  await fireEvent.input(screen.getByLabelText('Nom de la séance'), { target: { value: 'Combo' } });
  await ajouter('Développé couché');
  await ajouter('Rameur');
  // Le dernier exercice n'a pas de bouton (rien à lier après lui).
  expect(screen.getAllByRole('button', { name: /Superset avec l'exercice suivant/ })).toHaveLength(1);
  await fireEvent.click(screen.getByRole('button', { name: /Superset avec l'exercice suivant/ }));
  expect(screen.getByText('Superset')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }));
  await waitFor(() => expect(saveTemplate).toHaveBeenCalled());
  const t = vi.mocked(saveTemplate).mock.calls[0][0];
  expect(t.exercices.map((e) => !!e.lie)).toEqual([true, false]);
});

it('coach : une séance faite pour un client lui est destinée, puis retour à sa fiche', async () => {
  render(EditionSeance, { id: 'nouvelle', pour: 'b' });
  await fireEvent.input(screen.getByLabelText('Nom de la séance'), { target: { value: 'Jambes d’Inès' } });
  await ajouter('Développé couché');
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la séance' }));
  await waitFor(() => expect(saveTemplate).toHaveBeenCalledWith(expect.objectContaining({ nom: 'Jambes d’Inès', pour: 'b' })));
  await waitFor(() => expect(location.hash).toBe('#/coach/client/b/programme'));
});
