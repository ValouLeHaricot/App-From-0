import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const profil = vi.hoisted(() => ({ id: 'u1', prenom: 'Léo', sexe: 'homme', date_naissance: '1996-01-01', taille_cm: 180, objectif_nutrition: 'perdre', poids_depart: 80, poids_objectif: null } as Record<string, unknown>));
vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), retirerObjectifCoach: vi.fn(async () => undefined) }));
vi.mock('../../src/data/profiles', () => ({ me: writable(profil) }));
vi.mock('../../src/data/body', () => ({ listWeighings: vi.fn(async () => [{ id: 'p', date: '2026-12-20', kg: 80 }]) }));
vi.mock('../../src/offline/cache', () => ({ loadProgramDates: vi.fn(async () => new Map()), loadProgram: vi.fn(async () => ['a', null, 'b', null, 'c', null, null]) }));
vi.mock('../../src/data/nutrition', () => ({
  listRepas: vi.fn(async () => [
    { id: 'r1', jour: '2026-12-21', moment: 'petit_dejeuner', aliment_id: 'a1', nom: "Flocon d'avoine", grammes: 80, kcal: 293.6, proteines: 10.6, glucides: 46.3, lipides: 5.2 },
    { id: 'r2', jour: '2026-12-21', moment: 'dejeuner', aliment_id: 'a2', nom: 'Riz basmati, cuit', grammes: 200, kcal: 300, proteines: 6, glucides: 64, lipides: 1 },
  ]),
  deleteRepas: vi.fn(async () => undefined),
  updateRepas: vi.fn(async () => undefined),
  addRepas: vi.fn(async (e: Record<string, unknown>) => ({ id: 'n1', ...e })),
}));
vi.mock('../../src/data/plats', () => ({
  platsProposes: vi.fn(async () => [{ id: 'p1', coach_id: 'c', client_id: 'u1', jour: null, moment: 'diner', aliment_id: null, nom: 'Saumon et quinoa', grammes: 350, kcal: 560, proteines: 40, glucides: 45, lipides: 20 }]),
}));

import Alimentation from '../../src/screens/Alimentation.svelte';
import { deleteRepas, updateRepas, addRepas } from '../../src/data/nutrition';
import { platsProposes } from '../../src/data/plats';

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 12));
});

it('affiche le reste de kcal, les macros et les repas de la journée', async () => {
  vi.mocked(platsProposes).mockResolvedValueOnce([]);
  render(Alimentation);
  // objectif 2350 (cf. domaine), mangé 593,6 → reste 1756
  expect(await screen.findByText('1 756')).toBeInTheDocument();
  expect(screen.getByText(/594 \/ 2 350 kcal/)).toBeInTheDocument();
  expect(screen.getByTestId('anneau-proteines')).toHaveTextContent('17 / 160 g');
  for (const m of ['Petit-déjeuner', 'Déjeuner']) expect(screen.getByRole('heading', { name: new RegExp(m) })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: /Collation|Dîner/ })).not.toBeInTheDocument();
  expect(screen.getByText("Flocon d'avoine")).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ajouter à Déjeuner' })).toHaveAttribute('href', '#/alimentation/ajout/dejeuner/2026-12-21');
  expect(screen.getByRole('link', { name: 'Ajouter un repas' })).toHaveAttribute('href', '#/alimentation/ajout/auto/2026-12-21');
});

it('changer la quantité recalcule la ligne, et on peut la supprimer', async () => {
  render(Alimentation);
  await fireEvent.click(await screen.findByRole('button', { name: /Riz basmati/ }));
  const g = screen.getByLabelText('Quantité (g)');
  await fireEvent.input(g, { target: { value: '100' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(updateRepas).toHaveBeenCalledWith(expect.objectContaining({ id: 'r2', grammes: 100, kcal: 150, glucides: 32 }));
  await fireEvent.click(await screen.findByRole('button', { name: /Riz basmati/ }));
  await fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
  expect(deleteRepas).toHaveBeenCalledWith('r2');
});

it("sans âge ni taille : invite à régler l'objectif", async () => {
  const { me } = await import('../../src/data/profiles');
  (me as ReturnType<typeof writable>).set({ ...profil, taille_cm: null });
  render(Alimentation);
  expect(await screen.findByRole('link', { name: /Calculer mon objectif/ })).toHaveAttribute('href', '#/objectif');
  (me as ReturnType<typeof writable>).set(profil);
});

it('un switch mène au journal, aux aliments et aux recettes', async () => {
  render(Alimentation);
  const nav = screen.getByRole('navigation', { name: 'Alimentation' });
  expect(within(nav).getByRole('link', { name: 'Journalier' })).toHaveAttribute('aria-current', 'page');
  expect(within(nav).getByRole('link', { name: 'Aliments' })).toHaveAttribute('href', '#/aliments');
  expect(within(nav).getByRole('link', { name: 'Recettes' })).toHaveAttribute('href', '#/recettes');
  expect(screen.queryByRole('link', { name: 'Objectif' })).not.toBeInTheDocument();
});

it('repas prévus dans l’objectif : chaque repas avec sa jauge, même vide', async () => {
  profil.repas_plan = [{ moment: 'petit_dejeuner', pct: 25 }, { moment: 'dejeuner', pct: 50 }, { moment: 'diner', pct: 25 }];
  render(Alimentation);
  // 2350 kcal : petit-déj 588, déjeuner 1175, dîner 588
  const dej = await screen.findByRole('progressbar', { name: 'Déjeuner' });
  expect(dej).toHaveAttribute('aria-valuenow', '300');
  expect(dej).toHaveAttribute('aria-valuemax', '1175');
  expect(screen.getByRole('progressbar', { name: 'Dîner' })).toHaveAttribute('aria-valuenow', '0');
  expect(screen.getByRole('link', { name: 'Ajouter à Dîner' })).toHaveAttribute('href', '#/alimentation/ajout/diner/2026-12-21');
  expect(screen.queryByRole('link', { name: 'Ajouter un repas' })).toBeNull();
  profil.repas_plan = [];
});

import { getObjectifCoach } from '../../src/data/coaching';
it('objectif fixé par le coach : il remplace le calcul', async () => {
  vi.mocked(getObjectifCoach).mockResolvedValueOnce({ kcal: 1800, proteines: 150, glucides: 180, lipides: 60, coach_id: 'c', maj_le: '' });
  render(Alimentation);
  await waitFor(() => expect(document.body).toHaveTextContent(/594 \/ 1\s?800 kcal/));
  expect(document.body).toHaveTextContent('Objectif fixé par ton coach');
});

it('les plats proposés par mon coach : sous le repas, un ＋ les ajoute à mon journal', async () => {
  render(Alimentation);
  const b = await screen.findByRole('button', { name: 'Ajouter Saumon et quinoa' });
  expect(screen.getByText('Proposé par ton coach')).toBeInTheDocument();
  await fireEvent.click(b);
  await waitFor(() => expect(addRepas).toHaveBeenCalledWith({ jour: '2026-12-21', moment: 'diner', aliment_id: null, nom: 'Saumon et quinoa', grammes: 350, kcal: 560, proteines: 40, glucides: 45, lipides: 20 }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Ajouter Saumon et quinoa' })).toBeNull());
  expect(screen.getByRole('button', { name: /Saumon et quinoa/ })).toBeInTheDocument(); // dans le journal
});

it('objectif réglé par le coach (objectif + ajustements) : recalculé sur mon profil', async () => {
  vi.mocked(getObjectifCoach).mockResolvedValueOnce({ kcal: null, proteines: null, glucides: null, lipides: null, coach_id: 'c', maj_le: '',
    objectif_nutrition: 'perdre', ajust_kcal: -350, ajust_proteines: 0, ajust_glucides: 0, ajust_lipides: 0, repas_plan: [] });
  render(Alimentation);
  // calcul « perdre » = 2 350 (cf. 1er test), moins 350 du coach
  await waitFor(() => expect(document.body).toHaveTextContent(/594 \/ 2\s?000 kcal/));
  expect(document.body).toHaveTextContent('Objectif fixé par ton coach');
});
