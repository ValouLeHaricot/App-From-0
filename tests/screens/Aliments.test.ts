import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const d = vi.hoisted(() => {
  const al = (id: string, nom: string, o: Record<string, unknown> = {}) => ({ id, nom, marque: null, code: null, source: 'ciqual', kcal: 100, proteines: 1, glucides: 2, lipides: 3, createur: null, favori: false, ...o });
  return {
    mes: [
      al('f1', 'Skyr nature', { source: 'off', marque: 'Siggi', createur: 'u1', favori: true }),
      al('p1', 'Barre maison', { source: 'perso', createur: 'u1', kcal: 400 }),
      al('o2', 'Biscuit scanné par B', { source: 'off', createur: 'u2' }),
    ],
    al,
  };
});

vi.mock('../../src/lib/supabase', () => ({ myId: async () => 'u1' }));
vi.mock('../../src/data/nutrition', () => ({
  listMesAliments: vi.fn(async () => d.mes.map((x) => ({ ...x }))),
  searchAliments: vi.fn(async () => [d.al('c1', 'Pomme, pulpe et peau, crue')]),
  listParCategorie: vi.fn(async () => [d.al('c2', 'Banane, pulpe, crue')]),
  setFavori: vi.fn(async () => {}),
  updateAliment: vi.fn(async () => {}),
  deleteAliment: vi.fn(async () => {}),
  retirerDeMesAliments: vi.fn(async () => {}),
}));

import Aliments from '../../src/screens/Aliments.svelte';
import { setFavori, updateAliment, deleteAliment, retirerDeMesAliments, searchAliments, listParCategorie } from '../../src/data/nutrition';

beforeEach(() => vi.clearAllMocks());

it('ouvre sur les favoris', async () => {
  render(Aliments);
  expect(await screen.findByText('Skyr nature')).toBeInTheDocument();
  expect(screen.queryByText('Barre maison')).not.toBeInTheDocument();
});

it('l’onglet Mes aliments liste tout ce que j’ai créé ou scanné', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Mes aliments' }));
  expect(screen.getByText('Barre maison')).toBeInTheDocument();
  expect(screen.getByText('Biscuit scanné par B')).toBeInTheDocument();
});

it('l’étoile ajoute ou retire des favoris', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Mes aliments' }));
  await fireEvent.click(screen.getAllByRole('button', { name: 'Ajouter aux favoris' })[0]);
  expect(setFavori).toHaveBeenCalledWith('p1', true);
  await fireEvent.click(screen.getAllByRole('button', { name: 'Retirer des favoris' })[0]);
  expect(setFavori).toHaveBeenCalledWith('f1', false);
});

it('modifier un aliment que j’ai créé', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Mes aliments' }));
  await fireEvent.click(screen.getByRole('button', { name: /Barre maison/ }));
  await fireEvent.input(screen.getByLabelText('Kcal pour 100 g'), { target: { value: '420' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(updateAliment).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1', nom: 'Barre maison', kcal: 420 }));
});

it('supprimer mon aliment perso, retirer un produit scanné par un autre', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Mes aliments' }));
  await fireEvent.click(screen.getByRole('button', { name: /Barre maison/ }));
  await fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
  expect(deleteAliment).toHaveBeenCalledWith('p1');
  await waitFor(() => expect(screen.queryByText('Barre maison')).not.toBeInTheDocument());
  await fireEvent.click(screen.getByRole('button', { name: /Biscuit scanné par B/ }));
  expect(screen.queryByLabelText('Kcal pour 100 g')).not.toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Retirer de mes aliments' }));
  expect(retirerDeMesAliments).toHaveBeenCalledWith('o2');
});

it('Base : chercher dans la bibliothèque et mettre en favori', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Base' }));
  await fireEvent.input(screen.getByLabelText('Chercher un aliment'), { target: { value: 'pomme' } });
  await waitFor(() => expect(searchAliments).toHaveBeenCalledWith('pomme'));
  await screen.findByText('Pomme, pulpe et peau, crue');
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter aux favoris' }));
  expect(setFavori).toHaveBeenCalledWith('c1', true);
});

it('Base : parcourir par catégorie', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Base' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Fruits' }));
  expect(listParCategorie).toHaveBeenCalledWith('Fruits');
  expect(await screen.findByText('Banane, pulpe, crue')).toBeInTheDocument();
});
