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
  createAliment: vi.fn(async (a: Record<string, unknown>) => ({ id: 'n1', source: 'perso', createur: 'u1', ...a })),
  alimentParCode: vi.fn(async (c: string) => (c === '3017620422003' ? d.al('o9', 'Pâte à tartiner', { source: 'off', marque: 'Nutella', code: c }) : null)),
}));

import Aliments from '../../src/screens/Aliments.svelte';
import { createAliment, alimentParCode, setFavori, updateAliment, deleteAliment, retirerDeMesAliments, searchAliments, listParCategorie } from '../../src/data/nutrition';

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

it('créer un aliment à la main : il arrive dans Mes aliments', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Créer un aliment' }));
  await fireEvent.input(screen.getByLabelText('Nom'), { target: { value: 'Galette maison' } });
  await fireEvent.input(screen.getByLabelText('Kcal pour 100 g'), { target: { value: '310' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Créer' }));
  expect(createAliment).toHaveBeenCalledWith({ nom: 'Galette maison', marque: null, code: null, kcal: 310, proteines: 0, glucides: 0, lipides: 0 });
  expect(await screen.findByText('Galette maison')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Mes aliments' })).toHaveAttribute('aria-pressed', 'true');
});

it('scanner un produit : connu, il arrive dans Mes aliments ; inconnu, on complète sa fiche', async () => {
  render(Aliments);
  await fireEvent.click(await screen.findByRole('button', { name: 'Scanner un code-barres' }));
  await fireEvent.input(await screen.findByLabelText('Code-barres'), { target: { value: '3017620422003' } });
  await fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(alimentParCode).toHaveBeenCalledWith('3017620422003');
  expect(await screen.findByText('Pâte à tartiner')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Scanner un code-barres' }));
  await fireEvent.input(await screen.findByLabelText('Code-barres'), { target: { value: '12345678' } });
  await fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(await screen.findByText(/Produit inconnu/)).toBeInTheDocument();
  await fireEvent.input(screen.getByLabelText('Nom'), { target: { value: 'Biscuit du coin' } });
  await fireEvent.input(screen.getByLabelText('Kcal pour 100 g'), { target: { value: '450' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Créer' }));
  expect(createAliment).toHaveBeenCalledWith(expect.objectContaining({ nom: 'Biscuit du coin', code: '12345678' }));
});
