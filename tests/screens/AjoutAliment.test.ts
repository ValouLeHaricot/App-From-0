import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const riz = { id: 'a1', nom: 'Riz basmati, cuit', marque: null, code: 'ciqual-1', source: 'ciqual', kcal: 150, proteines: 3, glucides: 32, lipides: 0.5, createur: null, favori: false };
vi.mock('../../src/data/nutrition', () => ({
  searchAliments: vi.fn(async () => [riz]),
  listParCategorie: vi.fn(async () => [{ ...riz, id: 'a9', nom: 'Pâtes sèches standard, cuites, non salées' }]),
  addRepas: vi.fn(async () => ({})),
  alimentParCode: vi.fn(async (c: string) => (c === '3017620422003' ? { id: 'o1', nom: 'Pâte à tartiner', marque: 'Nutella', code: c, source: 'off', kcal: 539, proteines: 6.3, glucides: 57.5, lipides: 30.9, createur: null } : null)),
  createAliment: vi.fn(async (a: Record<string, unknown>) => ({ id: 'n1', code: null, source: 'perso', createur: 'u1', ...a })),
  listMesAliments: vi.fn(async () => [
    { id: 'f1', nom: 'Skyr nature', marque: 'Siggi', code: null, source: 'off', kcal: 60, proteines: 11, glucides: 4, lipides: 0, createur: 'u1', favori: true },
    { id: 'm1', nom: 'Barre maison', marque: null, code: null, source: 'perso', kcal: 400, proteines: 20, glucides: 50, lipides: 12, createur: 'u1', favori: false },
  ]),
  setFavori: vi.fn(async () => {}),
}));
vi.mock('../../src/data/recettes', () => ({
  listMesRecettes: vi.fn(async () => [{ id: 'rc1', user_id: 'u1', nom: 'Bowl poulet', photo_url: null, portions: 2, temps_min: 20, etapes: '', partagee: false,
    ingredients: [{ aliment_id: null, nom: 'Riz', grammes: 300, kcal: 450, proteines: 9, glucides: 96, lipides: 1.5 }, { aliment_id: null, nom: 'Poulet', grammes: 200, kcal: 330, proteines: 62, glucides: 0, lipides: 7 }] }]),
  listLivre: vi.fn(async () => []),
}));

vi.mock('../../src/data/plats', () => ({ proposerPlat: vi.fn(async () => ({})) }));
import AjoutAliment from '../../src/screens/AjoutAliment.svelte';
import { proposerPlat } from '../../src/data/plats';
import { searchAliments, addRepas, createAliment, alimentParCode, setFavori, listParCategorie } from '../../src/data/nutrition';

beforeEach(() => {
  vi.clearAllMocks(); location.hash = '';
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 19));
});

it('le repas se choisit en haut (le soir : dîner par défaut)', async () => {
  render(AjoutAliment, { moment: 'auto', jour: '2026-12-21' });
  expect(screen.getByRole('button', { name: 'Dîner' })).toHaveAttribute('aria-pressed', 'true');
  await fireEvent.click(screen.getByRole('button', { name: 'Collation' }));
  expect(screen.getByRole('button', { name: 'Collation' })).toHaveAttribute('aria-pressed', 'true');
});

it('chercher un aliment, l’ajouter, rester pour en ajouter d’autres, puis terminer', async () => {
  render(AjoutAliment, { moment: 'dejeuner', jour: '2026-12-21' });
  expect(screen.getByRole('button', { name: 'Déjeuner' })).toHaveAttribute('aria-pressed', 'true');
  await fireEvent.input(screen.getByLabelText('Chercher un aliment'), { target: { value: 'riz' } });
  await waitFor(() => expect(searchAliments).toHaveBeenCalledWith('riz'));
  await fireEvent.click(await screen.findByRole('button', { name: /Riz basmati, cuit/ }));
  await fireEvent.input(screen.getByLabelText('Quantité (g)'), { target: { value: '200' } });
  expect(screen.getByTestId('apercu')).toHaveTextContent('300 kcal');
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
  expect(addRepas).toHaveBeenCalledWith({ jour: '2026-12-21', moment: 'dejeuner', aliment_id: 'a1', nom: 'Riz basmati, cuit', grammes: 200, kcal: 300, proteines: 6, glucides: 64, lipides: 1 });
  expect(await screen.findByTestId('ajoutes')).toHaveTextContent('Riz basmati, cuit');
  expect(location.hash).toBe('');
  await fireEvent.click(screen.getByRole('button', { name: 'Terminer' }));
  expect(location.hash).toBe('#/alimentation/2026-12-21');
});

it('ajouter une recette directement, en portions', async () => {
  render(AjoutAliment, { moment: 'dejeuner', jour: '2026-12-21' });
  await fireEvent.click(screen.getByRole('button', { name: 'Recettes' }));
  await fireEvent.click(await screen.findByRole('button', { name: /Bowl poulet/ }));
  await fireEvent.click(screen.getByRole('button', { name: 'Une portion de plus' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
  expect(addRepas).toHaveBeenCalledWith({ jour: '2026-12-21', moment: 'dejeuner', aliment_id: null, nom: 'Bowl poulet (2 portions)', grammes: 500, kcal: 780, proteines: 71, glucides: 96, lipides: 8.6 });
});

it('par défaut : mes favoris ; puis mes aliments ; puis la base par catégorie', async () => {
  render(AjoutAliment, { moment: 'dejeuner', jour: '2026-12-21' });
  expect(await screen.findByRole('button', { name: /Skyr nature/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Barre maison/ })).not.toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Mes aliments' }));
  expect(screen.getByRole('button', { name: /Barre maison/ })).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Base' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Féculents' }));
  expect(listParCategorie).toHaveBeenCalledWith('Féculents');
  expect(await screen.findByRole('button', { name: /Pâtes sèches/ })).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Catégories' }));
  expect(screen.getByRole('button', { name: 'Viandes' })).toBeInTheDocument();
});

it('mettre en favori l’aliment choisi', async () => {
  render(AjoutAliment, { moment: 'dejeuner', jour: '2026-12-21' });
  await fireEvent.click(screen.getByRole('button', { name: 'Mes aliments' }));
  await fireEvent.click(await screen.findByRole('button', { name: /Barre maison/ }));
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter aux favoris' }));
  expect(setFavori).toHaveBeenCalledWith('m1', true);
  expect(screen.getByRole('button', { name: 'Retirer des favoris' })).toBeInTheDocument();
});

it('créer un aliment perso puis l’ajouter', async () => {
  render(AjoutAliment, { moment: 'collation', jour: '2026-12-21' });
  await fireEvent.click(screen.getByRole('button', { name: 'Créer un aliment' }));
  await fireEvent.input(screen.getByLabelText('Nom'), { target: { value: 'Barre protéinée' } });
  await fireEvent.input(screen.getByLabelText('Kcal pour 100 g'), { target: { value: '380' } });
  await fireEvent.input(screen.getByLabelText('Protéines pour 100 g'), { target: { value: '30' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Créer' }));
  expect(createAliment).toHaveBeenCalledWith({ nom: 'Barre protéinée', marque: null, code: null, kcal: 380, proteines: 30, glucides: 0, lipides: 0 });
  expect(await screen.findByLabelText('Quantité (g)')).toHaveValue('100');
});

it('scanner un produit connu : on passe directement aux grammes', async () => {
  render(AjoutAliment, { moment: 'collation', jour: '2026-12-21' });
  await fireEvent.click(screen.getByRole('button', { name: 'Scanner un code-barres' }));
  await fireEvent.input(await screen.findByLabelText('Code-barres'), { target: { value: '3017620422003' } });
  await fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(alimentParCode).toHaveBeenCalledWith('3017620422003');
  expect(await screen.findByText('Pâte à tartiner')).toBeInTheDocument();
  expect(screen.getByLabelText('Quantité (g)')).toBeInTheDocument();
});

it('produit inconnu : fiche à compléter, enregistrée avec son code', async () => {
  render(AjoutAliment, { moment: 'collation', jour: '2026-12-21' });
  await fireEvent.click(screen.getByRole('button', { name: 'Scanner un code-barres' }));
  await fireEvent.input(await screen.findByLabelText('Code-barres'), { target: { value: '12345678' } });
  await fireEvent.click(screen.getByRole('button', { name: 'OK' }));
  expect(await screen.findByText(/Produit inconnu/)).toBeInTheDocument();
  await fireEvent.input(screen.getByLabelText('Nom'), { target: { value: 'Gâteau du coin' } });
  await fireEvent.input(screen.getByLabelText('Kcal pour 100 g'), { target: { value: '420' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Créer' }));
  expect(createAliment).toHaveBeenCalledWith(expect.objectContaining({ nom: 'Gâteau du coin', kcal: 420, code: '12345678' }));
});

it('coach : proposer une recette à son client, pas dans mon journal', async () => {
  render(AjoutAliment, { moment: 'diner', jour: '2026-12-23', pour: 'b' });
  expect(screen.getByRole('heading', { name: 'Proposer un plat' })).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Recettes' }));
  await fireEvent.click(await screen.findByRole('button', { name: /Bowl poulet/ }));
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
  await waitFor(() => expect(proposerPlat).toHaveBeenCalledWith('b', expect.objectContaining({ moment: 'diner', nom: 'Bowl poulet', kcal: 390 })));
  expect(vi.mocked(proposerPlat).mock.calls[0][1]).not.toHaveProperty('jour');
  expect(addRepas).not.toHaveBeenCalled();
  await fireEvent.click(await screen.findByRole('button', { name: 'Terminer' }));
  expect(location.hash).toBe('#/coach/client/b/objectifs');
});
