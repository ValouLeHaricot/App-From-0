import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const act = {
  id: 's1', user_id: 'u1', template_id: 't1', nom: 'Pecs', debut: '2026-12-20T10:00:00Z', fin: null, partagee: false, series: [],
  exerciceCourant: 'e1',
  template: { id: 't1', nom: 'Pecs', exercices: [{ exercice_id: 'e1', ordre: 0, repos_s: 90,
    exercice: { id: 'e1', nom: 'Développé couché', description: '', type: 'reps_poids', muscles: [], materiel: null, image_url: null, createur: null },
    series: Array.from({ length: 4 }, () => ({ reps: 10, poids: 60, duree_s: null, distance_m: null })) }] },
};

vi.mock('../../src/offline/active', () => ({
  getActive: vi.fn(async () => structuredClone(act)),
  validateSet: vi.fn(async () => structuredClone(act)),
  addSet: vi.fn(async () => structuredClone(act)),
  setCurrent: vi.fn(async () => undefined),
}));
vi.mock('../../src/offline/cache', () => ({
  lastPerf: vi.fn(async () => [10, 10, 9, 8].map((reps, i) => ({ exercice_id: 'e1', numero: i + 1, reps, poids: 60, duree_s: null, distance_m: null, note: null, date: '2026-12-13' }))),
}));

import ExoEnCours from '../../src/screens/ExoEnCours.svelte';
import { validateSet } from '../../src/offline/active';

it("montre l'objectif et la dernière perf, valide S1 en une touche et lance le repos", async () => {
  render(ExoEnCours, { exoId: 'e1' });
  expect(await screen.findByText('Objectif : 4 × 10 à 60 kg')).toBeInTheDocument();
  expect(await screen.findByTestId('prec-4')).toHaveTextContent('Préc. 8 × 60 kg');
  expect(screen.getByTestId('prec-1')).toHaveTextContent('Préc. 10 × 60 kg');
  expect(screen.queryByText(/Dernière fois/)).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Valider S1' }));
  expect(validateSet).toHaveBeenCalledWith({ exercice_id: 'e1', numero: 1, reps: 10, poids: 60, duree_s: null, distance_m: null, note: null });
  await waitFor(() => expect(screen.getByRole('timer')).toHaveTextContent('1:30'));
});
