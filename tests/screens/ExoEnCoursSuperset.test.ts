import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const exo = (id: string, nom: string) => ({ id, nom, description: '', type: 'reps_poids', muscles: [], materiel: null, image_url: null, createur: null });
const serie = () => ({ reps: 8, reps_max: 12, poids: 20, duree_s: null, distance_m: null });
const act = {
  id: 's1', user_id: 'u1', template_id: 't1', nom: 'Bras', debut: '2026-12-20T10:00:00Z', fin: null, partagee: false, series: [] as object[],
  exerciceCourant: 'e1',
  template: { id: 't1', nom: 'Bras', exercices: [
    { exercice_id: 'e1', ordre: 0, repos_s: 60, lie: true, exercice: exo('e1', 'Curl'), series: [serie(), serie()] },
    { exercice_id: 'e2', ordre: 1, repos_s: 90, lie: false, exercice: exo('e2', 'Triceps poulie'), series: [serie(), serie()] },
  ] },
};
let faites: object[] = [];

vi.mock('../../src/offline/active', () => ({
  getActive: vi.fn(async () => ({ ...structuredClone(act), series: structuredClone(faites) })),
  validateSet: vi.fn(async (s: object) => { faites = [...faites, s]; return { ...structuredClone(act), series: structuredClone(faites) }; }),
  addSet: vi.fn(), setCurrent: vi.fn(async () => undefined), setRest: vi.fn(async () => undefined),
  addMedia: vi.fn(), removeMedia: vi.fn(), setNote: vi.fn(),
}));
vi.mock('../../src/offline/cache', () => ({ history: vi.fn(async () => []), lastPerf: vi.fn(async () => []) }));
vi.mock('../../src/data/medias', () => ({ mediaUrl: vi.fn() }));

import ExoEnCours from '../../src/screens/ExoEnCours.svelte';
import { setRest } from '../../src/offline/active';

beforeEach(() => { faites = []; location.hash = ''; vi.clearAllMocks(); });

it('superset : après une série de Curl, on passe aux triceps sans repos', async () => {
  render(ExoEnCours, { exoId: 'e1' });
  expect((await screen.findByText('Superset')).parentElement).toHaveTextContent(/Superset\s*Curl\s*→\s*Triceps poulie/);
  expect(screen.getAllByText('Visé 8-12 reps')).toHaveLength(2);
  await fireEvent.click(screen.getByRole('button', { name: 'Valider S1' }));
  await waitFor(() => expect(location.hash).toBe('#/en-cours/e2'));
  expect(setRest).not.toHaveBeenCalledWith(expect.any(Number));
});

it('superset : après les triceps (fin du tour), repos puis retour au Curl', async () => {
  faites = [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 20, duree_s: null, distance_m: null, note: null }];
  render(ExoEnCours, { exoId: 'e2' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Valider S1' }));
  await waitFor(() => expect(location.hash).toBe('#/en-cours/e1'));
  expect(setRest).toHaveBeenCalledWith(expect.any(Number));
});
