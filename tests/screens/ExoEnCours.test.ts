import { recadrer } from '../../src/lib/recadrer';
import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const act = {
  id: 's1', user_id: 'u1', template_id: 't1', nom: 'Pecs', debut: '2026-12-20T10:00:00Z', fin: null, partagee: false, series: [],
  exerciceCourant: 'e1',
  template: { id: 't1', nom: 'Pecs', exercices: [{ exercice_id: 'e1', ordre: 0, repos_s: 90,
    exercice: { id: 'e1', nom: 'Développé couché', description: 'Allongé sur le banc, descendre la barre.', type: 'reps_poids', muscles: ['Pectoraux'], materiel: null, image_url: null, createur: null },
    series: Array.from({ length: 4 }, () => ({ reps: 10, poids: 60, duree_s: null, distance_m: null })) }] },
};

vi.mock('../../src/offline/active', () => ({
  getActive: vi.fn(async () => structuredClone(act)),
  validateSet: vi.fn(async (s: object) => ({ ...structuredClone(act), series: [s] })),
  addSet: vi.fn(async () => structuredClone(act)),
  setCurrent: vi.fn(async () => undefined),
  addMedia: vi.fn(async (exercice_id: string, _b: Blob, type: string) => ({ id: 'm1', exercice_id, type, chemin: 'u1/s1/m1.jpg' })),
  removeMedia: vi.fn(async () => undefined),
  setNote: vi.fn(async () => undefined),
}));
vi.mock('../../src/lib/media', () => ({ prepareFile: vi.fn(async (f: File) => ({ blob: f, type: 'image' })) }));
// On recadre chaque photo avant de l'ajouter.
vi.mock('../../src/lib/recadrer', () => ({ recadrer: vi.fn(async (f: File) => f) }));
vi.mock('../../src/data/medias', () => ({ mediaUrl: vi.fn(async () => 'https://x/m1.jpg') }));
vi.mock('../../src/offline/cache', () => ({
  history: vi.fn(async () => [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 60, duree_s: null, distance_m: null, note: null, date: '2026-12-13', seance_id: 'old' }]),
  lastPerf: vi.fn(async () => [10, 10, 9, 8].map((reps, i) => ({ exercice_id: 'e1', numero: i + 1, reps, poids: 60, duree_s: null, distance_m: null, note: null, date: '2026-12-13' }))),
}));

import ExoEnCours from '../../src/screens/ExoEnCours.svelte';
import { validateSet, addMedia, removeMedia, setNote } from '../../src/offline/active';

it("montre la dernière perf (sans le pavé « Objectif »), valide S1 en une touche et lance le repos", async () => {
  render(ExoEnCours, { exoId: 'e1' });
  expect(await screen.findByTestId('prec-e1-4')).toHaveTextContent('Préc. 8 × 60 kg');
  expect(screen.getByTestId('prec-e1-1')).toHaveTextContent('Préc. 10 × 60 kg');
  expect(screen.queryByText(/Dernière fois/)).toBeNull();
  expect(screen.queryByText(/Objectif :/)).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Valider S1' }));
  expect(validateSet).toHaveBeenCalledWith({ exercice_id: 'e1', numero: 1, reps: 10, poids: 60, duree_s: null, distance_m: null, note: null });
  await waitFor(() => expect(screen.getByRole('timer')).toHaveTextContent('1:30'));
});

it('colore la série validée selon l’objectif (vert = pile)', async () => {
  render(ExoEnCours, { exoId: 'e1' });
  const b = await screen.findByRole('button', { name: 'Valider S1' });
  await fireEvent.click(b);
  await waitFor(() => expect(b).toHaveAttribute('data-verdict', 'pile'));
});

it('série moins bonne : orange', async () => {
  render(ExoEnCours, { exoId: 'e1' });
  await fireEvent.input(await screen.findByLabelText('Reps S2'), { target: { value: '7' } });
  const b = screen.getByRole('button', { name: 'Valider S2' });
  await fireEvent.click(b);
  await waitFor(() => expect(b).toHaveAttribute('data-verdict', 'moins'));
  expect(screen.queryByText('Nouveau PR !')).toBeNull();
});

it('affiche « Nouveau PR ! » quand un record tombe', async () => {
  render(ExoEnCours, { exoId: 'e1' });
  await fireEvent.input(await screen.findByLabelText('Kg S1'), { target: { value: '65' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Valider S1' }));
  expect(await screen.findByText('Nouveau PR !')).toBeInTheDocument();
  expect(screen.getByText('Charge max : 65 kg')).toBeInTheDocument();
});

it('toucher le nom ouvre la description de l’exercice', async () => {
  render(ExoEnCours, { exoId: 'e1' });
  await fireEvent.click(await screen.findByRole('button', { name: /Développé couché/ }));
  const d = await screen.findByRole('dialog');
  expect(d).toHaveTextContent('Allongé sur le banc, descendre la barre.');
  expect(d).toHaveTextContent('Pectoraux');
  expect(d.querySelector('[data-muscles~="Pectoraux"]')?.getAttribute('data-niveau')).toBe('3');
});

it('commentaire et photo sur l’exercice', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:x');
  render(ExoEnCours, { exoId: 'e1' });
  const plus = await screen.findByRole('button', { name: 'Ajouter un commentaire ou un média' });
  expect(screen.queryByLabelText('Commentaire')).toBeNull();
  expect(screen.queryByText(/15 s maximum/)).toBeNull();
  await fireEvent.click(plus);
  const zone = screen.getByLabelText('Commentaire');
  await fireEvent.input(zone, { target: { value: 'Genou OK' } });
  await fireEvent.blur(zone);
  expect(setNote).toHaveBeenCalledWith('e1', 'Genou OK');
  const f = new File(['x'], 'p.jpg', { type: 'image/jpeg' });
  await fireEvent.change(screen.getByLabelText('Ajouter une photo ou une vidéo'), { target: { files: [f] } });
  expect(recadrer).toHaveBeenCalledWith(f);
  await waitFor(() => expect(addMedia).toHaveBeenCalledWith('e1', f, 'image'));
  await fireEvent.click(await screen.findByRole('button', { name: 'Retirer le média 1' }));
  expect(removeMedia).toHaveBeenCalledWith('m1');
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Retirer le média 1' })).toBeNull());
});
