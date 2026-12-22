import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/coaching', () => ({
  listClients: vi.fn(async () => [{ membre: { id: 'b', prenom: 'Inès', photo_url: null }, statut: 'accepte', cree_le: '' }]),
  getObjectifCoach: vi.fn(async () => null),
  setObjectifCoach: vi.fn(async () => undefined),
  retirerObjectifCoach: vi.fn(async () => undefined),
}));
vi.mock('../../src/data/nutrition', () => ({
  bilanRepas: vi.fn(async () => [{ jour: '2026-12-21', kcal: 2100.4, proteines: 150, glucides: 220, lipides: 70 }, { jour: '2026-12-20', kcal: 1900, proteines: 120, glucides: 200, lipides: 60 }]),
}));

vi.mock('../../src/data/recettes', () => ({
  listMesRecettes: vi.fn(async () => [{ id: 'r1', user_id: 'moi', nom: 'Bowl poulet', photo_url: null, portions: 2, temps_min: null, etapes: '', partagee: false, cree_le: '', ingredients: [{ aliment_id: null, nom: 'Riz', grammes: 200, kcal: 800, proteines: 10, glucides: 160, lipides: 4 }] }]),
  recettesDonneesA: vi.fn(async () => new Set<string>()),
  donnerRecette: vi.fn(async () => undefined),
  reprendreRecette: vi.fn(async () => undefined),
}));

import CoachNutrition from '../../src/screens/CoachNutrition.svelte';
import { setObjectifCoach, retirerObjectifCoach, getObjectifCoach } from '../../src/data/coaching';

beforeEach(() => vi.clearAllMocks());

it('fixer les macros du client et voir ce qu\'il a mangé', async () => {
  render(CoachNutrition);
  await waitFor(() => expect(document.body).toHaveTextContent(/2\s?000 kcal en moyenne/));
  expect(document.body).toHaveTextContent(/2\s?100 kcal/);
  await fireEvent.input(screen.getByLabelText('Calories (kcal)'), { target: { value: '2200' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Fixer pour Inès' }));
  expect(await screen.findByText(/Renseigne les calories/)).toBeInTheDocument();
  expect(setObjectifCoach).not.toHaveBeenCalled();
  await fireEvent.input(screen.getByLabelText('Protéines (g)'), { target: { value: '160' } });
  await fireEvent.input(screen.getByLabelText('Glucides (g)'), { target: { value: '230' } });
  await fireEvent.input(screen.getByLabelText('Lipides (g)'), { target: { value: '70' } });
  expect(document.body).toHaveTextContent(/Les macros font 2\s?190 kcal/);
  await fireEvent.click(screen.getByRole('button', { name: 'Fixer pour Inès' }));
  await waitFor(() => expect(setObjectifCoach).toHaveBeenCalledWith('b', { kcal: 2200, proteines: 160, glucides: 230, lipides: 70 }));
  expect(await screen.findByText('Objectif envoyé à Inès.')).toBeInTheDocument();
});

it('retirer les macros déjà fixées', async () => {
  vi.mocked(getObjectifCoach).mockResolvedValueOnce({ kcal: 2400, proteines: 170, glucides: 260, lipides: 75, coach_id: 'moi', maj_le: '' });
  render(CoachNutrition);
  await waitFor(() => expect(screen.getByLabelText('Calories (kcal)')).toHaveValue('2400'));
  await fireEvent.click(screen.getByRole('button', { name: /Retirer/ }));
  await waitFor(() => expect(retirerObjectifCoach).toHaveBeenCalledWith('b'));
  expect(await screen.findByText('Inès revient à son propre calcul.')).toBeInTheDocument();
});

import { donnerRecette, reprendreRecette } from '../../src/data/recettes';
it('donner une de mes recettes au client, puis la reprendre', async () => {
  render(CoachNutrition);
  await fireEvent.click(await screen.findByRole('button', { name: 'Donner Bowl poulet à Inès' }));
  expect(donnerRecette).toHaveBeenCalledWith('r1', 'b');
  const b = await screen.findByRole('button', { name: 'Reprendre Bowl poulet' });
  expect(b).toHaveTextContent('Donnée ✓');
  await fireEvent.click(b);
  expect(reprendreRecette).toHaveBeenCalledWith('r1', 'b');
});
