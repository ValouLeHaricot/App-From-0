import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const R = vi.hoisted(() => ({
  bowl: { id: 'r1', user_id: 'u1', nom: 'Bowl poulet', photo_url: null, portions: 2, temps_min: 20, etapes: 'Cuire le riz\nGriller le poulet', partagee: false, cree_le: '2026-12-21T10:00:00Z',
    ingredients: [{ aliment_id: 'a1', nom: 'Riz basmati, cuit', grammes: 300, kcal: 444, proteines: 9.9, glucides: 94.8, lipides: 1.5 }, { aliment_id: 'a2', nom: 'Poulet, filet', grammes: 200, kcal: 242, proteines: 46, glucides: 0, lipides: 6 }] },
}));
vi.mock('../../src/data/profiles', () => ({ me: writable({ id: 'u1', prenom: 'Léo' }) }));
vi.mock('../../src/data/recettes', () => ({
  listMesRecettes: vi.fn(async () => [R.bowl]),
  listLivre: vi.fn(async () => []),
  listRecettesDuCoach: vi.fn(async () => []),
  getRecette: vi.fn(async (id: string) => ({ recette: id === 'r1' ? R.bowl : { ...R.bowl, id: 'r9', user_id: 'u2', nom: 'Crêpes', partagee: true }, auteur: { id: 'u2', prenom: 'Inès', photo_url: null }, dansLivre: false })),
  saveRecette: vi.fn(async () => 'r2'), deleteRecette: vi.fn(), setRecettePartagee: vi.fn(), ajouterAuLivre: vi.fn(), retirerDuLivre: vi.fn(),
  uploadPhotoRecette: vi.fn(async () => 'https://x/p.jpg'),
}));
vi.mock('../../src/data/nutrition', () => ({
  addRepas: vi.fn(async () => ({})),
  searchAliments: vi.fn(async () => [{ id: 'a3', nom: 'Brocoli, cuit', marque: null, code: null, source: 'ciqual', kcal: 29, proteines: 2.5, glucides: 1.9, lipides: 0.4, createur: null }]),
  createAliment: vi.fn(), alimentParCode: vi.fn(),
  listMesAliments: vi.fn(async () => []), setFavori: vi.fn(async () => {}),
}));

import Recettes from '../../src/screens/Recettes.svelte';
import Recette from '../../src/screens/Recette.svelte';
import EditionRecette from '../../src/screens/EditionRecette.svelte';
import { addRepas } from '../../src/data/nutrition';
import { saveRecette, ajouterAuLivre, setRecettePartagee } from '../../src/data/recettes';

beforeEach(() => {
  vi.clearAllMocks(); location.hash = '';
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 12));
});

it('le livre liste mes recettes avec les kcal par portion', async () => {
  render(Recettes);
  const c = await screen.findByRole('link', { name: /Bowl poulet/ });
  expect(c).toHaveAttribute('href', '#/recettes/r1');
  expect(c).toHaveTextContent('343 kcal / portion');
  expect(screen.getByRole('link', { name: 'Nouvelle recette' })).toHaveAttribute('href', '#/recettes/nouvelle');
});

it('fiche : valeurs par portion, étapes, et ajout de 2 portions (repas choisi selon l\'heure)', async () => {
  vi.setSystemTime(new Date(2026, 11, 21, 20));
  render(Recette, { id: 'r1' });
  expect(await screen.findByText('343')).toBeInTheDocument();
  expect(screen.getByText('Griller le poulet')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Dîner' })).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Une portion de plus' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
  expect(addRepas).toHaveBeenCalledWith({ jour: '2026-12-21', moment: 'diner', aliment_id: null, nom: 'Bowl poulet (2 portions)', grammes: 500, kcal: 686, proteines: 56, glucides: 94.8, lipides: 7.6 });
});

it('ma recette : la publier dans le fil', async () => {
  render(Recette, { id: 'r1' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Publier dans le fil' }));
  expect(setRecettePartagee).toHaveBeenCalledWith('r1', true);
});

it("la recette d'un autre membre : l'enregistrer dans mon livre", async () => {
  render(Recette, { id: 'r9' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Enregistrer dans mon livre' }));
  expect(ajouterAuLivre).toHaveBeenCalledWith('r9');
  expect(screen.queryByRole('button', { name: 'Modifier' })).toBeNull();
});

it('créer une recette avec un ingrédient de la bibliothèque', async () => {
  render(EditionRecette, {});
  await fireEvent.input(screen.getByLabelText('Nom de la recette'), { target: { value: 'Poêlée' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter un ingrédient' }));
  await fireEvent.input(screen.getByLabelText('Chercher un aliment'), { target: { value: 'broc' } });
  await fireEvent.click(await screen.findByRole('button', { name: /Brocoli/ }, { timeout: 2000 }));
  await fireEvent.input(screen.getByLabelText('Quantité (g)'), { target: { value: '200' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter à la recette' }));
  expect(await screen.findByText('Brocoli, cuit')).toBeInTheDocument();
  await fireEvent.input(screen.getByLabelText('Étapes'), { target: { value: 'Faire revenir' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(saveRecette).toHaveBeenCalledWith(expect.objectContaining({
    nom: 'Poêlée', portions: 1, etapes: 'Faire revenir', partagee: false,
    ingredients: [{ aliment_id: 'a3', nom: 'Brocoli, cuit', grammes: 200, kcal: 58, proteines: 5, glucides: 3.8, lipides: 0.8 }],
  })));
  await waitFor(() => expect(location.hash).toBe('#/recettes/r2'));
});

import { listRecettesDuCoach } from '../../src/data/recettes';
it('les recettes données par mon coach ont leur onglet Coach', async () => {
  vi.mocked(listRecettesDuCoach).mockResolvedValueOnce([{ ...R.bowl, id: 'rc', user_id: 'c1', nom: 'Bowl du coach' }]);
  render(Recettes);
  await fireEvent.click(await screen.findByRole('button', { name: 'Coach' }));
  expect(await screen.findByRole('link', { name: /Bowl du coach/ })).toHaveAttribute('href', '#/recettes/rc');
});
