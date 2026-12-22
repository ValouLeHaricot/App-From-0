import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/coaching', () => ({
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

vi.mock('../../src/data/plats', () => ({
  platsPour: vi.fn(async () => [{ id: 'p1', coach_id: 'moi', client_id: 'b', jour: '2026-12-23', moment: 'dejeuner', aliment_id: null, nom: 'Bowl poulet', grammes: 400, kcal: 520, proteines: 38, glucides: 60, lipides: 12 }]),
  retirerPlat: vi.fn(async () => undefined),
}));
import { platsPour, retirerPlat } from '../../src/data/plats';
import ObjectifsClient from '../../src/components/coach/ObjectifsClient.svelte';
import { setObjectifCoach, retirerObjectifCoach, getObjectifCoach } from '../../src/data/coaching';

beforeEach(() => vi.clearAllMocks());

it('fixer les macros du client et voir ce qu\'il a mangé', async () => {
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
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
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
  await waitFor(() => expect(screen.getByLabelText('Calories (kcal)')).toHaveValue('2400'));
  await fireEvent.click(screen.getByRole('button', { name: /Retirer \(retour/ }));
  await waitFor(() => expect(retirerObjectifCoach).toHaveBeenCalledWith('b'));
  expect(await screen.findByText('Inès revient à son propre calcul.')).toBeInTheDocument();
});

import { donnerRecette, reprendreRecette } from '../../src/data/recettes';
it('donner une de mes recettes au client, puis la reprendre', async () => {
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Donner Bowl poulet à Inès' }));
  expect(donnerRecette).toHaveBeenCalledWith('r1', 'b');
  const b = await screen.findByRole('button', { name: 'Reprendre Bowl poulet' });
  expect(b).toHaveTextContent('Donnée ✓');
  await fireEvent.click(b);
  expect(reprendreRecette).toHaveBeenCalledWith('r1', 'b');
});

it('journée proposée : les plats repas par repas, en ajouter, en retirer', async () => {
  render(ObjectifsClient, { client: 'b', prenom: 'Inès', jour: '2026-12-23' });
  await waitFor(() => expect(platsPour).toHaveBeenCalledWith('b', '2026-12-23'));
  expect(await screen.findByText('Bowl poulet', { selector: '.txt' })).toBeInTheDocument();
  expect(document.body).toHaveTextContent('Mercredi 23 décembre');
  expect(screen.getByRole('link', { name: 'Proposer pour Dîner' })).toHaveAttribute('href', '#/coach/client/b/plat/diner/2026-12-23');
  expect(document.body).toHaveTextContent('Total proposé : 520 kcal');
  await fireEvent.click(screen.getByRole('button', { name: 'Retirer Bowl poulet' }));
  expect(retirerPlat).toHaveBeenCalledWith('p1');
  await fireEvent.click(screen.getByRole('button', { name: 'Jour suivant' }));
  await waitFor(() => expect(platsPour).toHaveBeenCalledWith('b', '2026-12-24'));
});
