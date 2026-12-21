import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const act = {
  id: 's9', user_id: 'u1', template_id: 't1', nom: 'Pecs', debut: new Date().toISOString(), fin: null, partagee: false, exerciceCourant: null,
  series: [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 70, duree_s: null, distance_m: null, note: null }],
  template: { id: 't1', nom: 'Pecs', exercices: [{ exercice_id: 'e1', ordre: 0, repos_s: 90, series: [],
    exercice: { id: 'e1', nom: 'DC', description: '', type: 'reps_poids', muscles: [], materiel: null, image_url: null, createur: null } }] },
};
// 11 séances passées = 275 pts ; celle-ci (+25, +2 × 10 : charge max et 1RM) fait passer Argent (300).
const passees = Array.from({ length: 11 }, (_, i) => ({ debut: `2026-0${(i % 9) + 1}-0${(i % 7) + 1}T10:00:00`, records_battus: 0 }));

vi.mock('../../src/offline/active', () => ({ getActive: vi.fn(async () => structuredClone(act)), finishSession: vi.fn(), discardSession: vi.fn() }));
vi.mock('../../src/offline/cache', () => ({
  history: vi.fn(async () => [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 60, duree_s: null, distance_m: null, note: null, date: '2026-01-01', seance_id: 'old' }]),
  loadProgram: vi.fn(async () => Array(7).fill(null)),
}));
vi.mock('../../src/data/sessions', () => ({ listMySessions: vi.fn(async () => passees) }));

import FinSeance from '../../src/screens/FinSeance.svelte';
import { getActive, finishSession } from '../../src/offline/active';

it('annonce les points gagnés et le nouveau grade', async () => {
  render(FinSeance);
  expect(await screen.findByText('+45 pts')).toBeInTheDocument();
  expect(await screen.findByText(/Nouveau grade : Argent/)).toBeInTheDocument();
});

it('avec photos ou commentaires : demande si on les partage aussi', async () => {
  vi.mocked(getActive).mockResolvedValueOnce({ ...structuredClone(act), notes: { e1: 'Top' }, medias: [{ id: 'm1', exercice_id: 'e1', type: 'image', chemin: 'x' }] } as never);
  render(FinSeance);
  await fireEvent.click(await screen.findByRole('button', { name: 'Oui, partager' }));
  expect(await screen.findByText('Partager aussi tes photos, vidéos et commentaires ?')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Sans les médias' }));
  await waitFor(() => expect(finishSession).toHaveBeenCalledWith(expect.any(Number), true, false));
});

it('sans médias : partage direct', async () => {
  vi.mocked(finishSession).mockClear();
  render(FinSeance);
  await fireEvent.click(await screen.findByRole('button', { name: 'Oui, partager' }));
  await waitFor(() => expect(finishSession).toHaveBeenCalledWith(expect.any(Number), true, false));
  expect(screen.queryByText(/Partager aussi/)).toBeNull();
});
