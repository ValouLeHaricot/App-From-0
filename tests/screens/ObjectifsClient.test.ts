import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';

const profilInes = vi.hoisted(() => ({
  sexe: 'femme', date_naissance: '1996-05-01', taille_cm: 165, objectif_nutrition: 'maintenir', poids_depart: 64, poids_objectif: null,
  ajust_kcal: 100, ajust_proteines: 0, ajust_glucides: 0, ajust_lipides: 0, repas_plan: [],
} as Record<string, unknown>));
vi.mock('../../src/data/coaching', () => ({
  getObjectifCoach: vi.fn(async () => null),
  setObjectifCoach: vi.fn(async () => undefined),
  retirerObjectifCoach: vi.fn(async () => undefined),
  getProfilNutrition: vi.fn(async () => profilInes),
}));
vi.mock('../../src/data/body', () => ({ listWeighings: vi.fn(async () => [{ id: 'w', date: '2026-12-20', kg: 62.5 }]) }));
vi.mock('../../src/data/program', () => ({
  getProgram: vi.fn(async () => ['a', null, 'b', null, null, null, null]), getProgramDates: vi.fn(async () => new Map()),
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
  platsPour: vi.fn(async () => [{ id: 'p1', coach_id: 'moi', client_id: 'b', jour: null, moment: 'dejeuner', aliment_id: null, nom: 'Bowl poulet', grammes: 400, kcal: 520, proteines: 38, glucides: 60, lipides: 12 }]),
  retirerPlat: vi.fn(async () => undefined),
}));
import { platsPour, retirerPlat } from '../../src/data/plats';
import ObjectifsClient from '../../src/components/coach/ObjectifsClient.svelte';
import { setObjectifCoach, retirerObjectifCoach, getObjectifCoach, getProfilNutrition } from '../../src/data/coaching';

const nb = (el: HTMLElement) => Number((el.textContent ?? '').replace(/\D/g, ''));

beforeEach(() => vi.clearAllMocks());

it('le même calcul que Mon suivi, à partir du profil, de la pesée et des séances du client', async () => {
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
  const calc = await screen.findByTestId('calc-kcal');
  expect(getProfilNutrition).toHaveBeenCalledWith('b');
  expect(document.body).toHaveTextContent('62,5 kg · 2 séances prévues cette semaine');
  // part de ses propres réglages : +100 kcal
  expect(screen.getByLabelText('Ajustement kcal')).toHaveValue('+100');
  expect(nb(screen.getByTestId('fin-kcal')) - nb(calc)).toBe(100);
  expect(document.body).toHaveTextContent(/2\s?000 kcal en moyenne/);
});

it('le coach ajuste et répartit les repas, puis enregistre pour le client', async () => {
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
  const calc = nb(await screen.findByTestId('calc-kcal'));
  await fireEvent.click(screen.getByRole('button', { name: 'Perdre' }));
  const perte = nb(screen.getByTestId('calc-kcal'));
  expect(perte).toBeLessThan(calc);
  await fireEvent.input(screen.getByLabelText('Ajustement kcal'), { target: { value: '-150' } });
  await fireEvent.input(screen.getByLabelText('Ajustement protéines (g)'), { target: { value: '+20' } });
  expect(nb(screen.getByTestId('fin-kcal'))).toBe(perte - 150);
  await fireEvent.input(screen.getByLabelText('Déjeuner (%)'), { target: { value: '60' } });
  await fireEvent.input(screen.getByLabelText('Dîner (%)'), { target: { value: '30' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Fixer pour Inès' }));
  expect(await screen.findByText(/Les repas doivent faire 100 %/)).toBeInTheDocument();
  expect(setObjectifCoach).not.toHaveBeenCalled();
  await fireEvent.input(screen.getByLabelText('Dîner (%)'), { target: { value: '40' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Fixer pour Inès' }));
  await waitFor(() => expect(setObjectifCoach).toHaveBeenCalledWith('b', {
    objectif_nutrition: 'perdre', ajust_kcal: -150, ajust_proteines: 20, ajust_glucides: 0, ajust_lipides: 0,
    repas_plan: [{ moment: 'dejeuner', pct: 60 }, { moment: 'diner', pct: 40 }],
  }));
  expect(await screen.findByText('Objectif envoyé à Inès.')).toBeInTheDocument();
});

it('réglage déjà posé par le coach : on le retrouve, et on peut le retirer', async () => {
  vi.mocked(getObjectifCoach).mockResolvedValueOnce({ kcal: null, proteines: null, glucides: null, lipides: null, coach_id: 'moi', maj_le: '',
    objectif_nutrition: 'prendre', ajust_kcal: 250, ajust_proteines: 0, ajust_glucides: 0, ajust_lipides: 0, repas_plan: [] });
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
  await waitFor(() => expect(screen.getByLabelText('Ajustement kcal')).toHaveValue('+250'));
  expect(screen.getByRole('button', { name: 'Prendre' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('region', { name: 'Objectif de Inès' })).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: /Retirer \(retour/ }));
  await waitFor(() => expect(retirerObjectifCoach).toHaveBeenCalledWith('b'));
  expect(await screen.findByText('Inès revient à son propre calcul.')).toBeInTheDocument();
  expect(screen.getByLabelText('Ajustement kcal')).toHaveValue('+100');
});

it('sans date de naissance ni taille : pas de calcul, un message', async () => {
  vi.mocked(getProfilNutrition).mockResolvedValueOnce({ ...profilInes, date_naissance: null, taille_cm: null } as never);
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
  expect(await screen.findByText(/Inès n'a pas encore indiqué sa date de naissance/)).toBeInTheDocument();
  expect(screen.queryByTestId('calc-kcal')).toBeNull();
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

it('plats proposés : repas par repas, valables tous les jours', async () => {
  render(ObjectifsClient, { client: 'b', prenom: 'Inès' });
  await waitFor(() => expect(platsPour).toHaveBeenCalledWith('b'));
  expect(await screen.findByText('Bowl poulet', { selector: '.txt' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Jour suivant' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Proposer pour Dîner' })).toHaveAttribute('href', '#/coach/client/b/plat/diner');
  expect(document.body).toHaveTextContent('Total proposé : 520 kcal');
  await fireEvent.click(screen.getByRole('button', { name: 'Retirer Bowl poulet' }));
  expect(retirerPlat).toHaveBeenCalledWith('p1');
  await waitFor(() => expect(within(document.body).queryByText('Bowl poulet', { selector: '.txt' })).toBeNull());
});
