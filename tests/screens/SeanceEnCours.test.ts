import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const exo = (id: string, nom: string) => ({ id, nom, description: '', type: 'reps_poids', muscles: [], materiel: null, image_url: null, createur: null });
const s = () => ({ reps: 10, poids: 40, duree_s: null, distance_m: null });
const base = () => ({
  id: 's1', user_id: 'u1', template_id: 't1', nom: 'Haut', debut: new Date().toISOString(), fin: null, partagee: false, exerciceCourant: null,
  series: [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 40, duree_s: null, distance_m: null, note: null }],
  template: { id: 't1', nom: 'Haut', exercices: [
    { exercice_id: 'e1', ordre: 0, repos_s: 90, exercice: exo('e1', 'Développé couché'), series: [s(), s()] },
    { exercice_id: 'e2', ordre: 1, repos_s: 90, exercice: exo('e2', 'Rowing'), series: [s(), s()] },
  ] },
});
vi.mock('../../src/offline/active', () => ({
  getActive: vi.fn(async () => base()), setCurrent: vi.fn(), discardSession: vi.fn(),
  ajouterExo: vi.fn(async (e: { id: string; nom: string }) => { const a = base(); a.template.exercices.push({ exercice_id: e.id, ordre: 2, repos_s: 90, exercice: exo(e.id, e.nom), series: [s()] }); return a; }),
  remplacerExo: vi.fn(async (_v: string, e: { id: string; nom: string }) => { const a = base(); a.template.exercices[1] = { ...a.template.exercices[1], exercice_id: e.id, exercice: exo(e.id, e.nom) }; return a; }),
}));
vi.mock('../../src/screens/ChoixExercice.svelte', async () => ({ default: (await import('./fixtures/FauxChoix.svelte')).default }));

import SeanceEnCours from '../../src/screens/SeanceEnCours.svelte';
import { ajouterExo, remplacerExo } from '../../src/offline/active';

beforeEach(() => vi.clearAllMocks());

it('ajouter un exercice pendant la séance', async () => {
  render(SeanceEnCours);
  await fireEvent.click(await screen.findByRole('button', { name: '＋ Ajouter un exercice' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Prendre Tractions' }));
  expect(ajouterExo).toHaveBeenCalledWith(expect.objectContaining({ id: 'e7' }));
  expect(await screen.findByText('Tractions')).toBeInTheDocument();
});

it('changer un exercice pas encore commencé (pas celui déjà commencé)', async () => {
  render(SeanceEnCours);
  await screen.findByText('Rowing');
  expect(screen.queryByRole('button', { name: 'Changer Développé couché' })).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Changer Rowing' }));
  expect(screen.getByText('Changer d’exercice')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Prendre Tractions' }));
  expect(remplacerExo).toHaveBeenCalledWith('e2', expect.objectContaining({ id: 'e7' }));
  await waitFor(() => expect(screen.queryByText('Rowing')).toBeNull());
});
