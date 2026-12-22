import { recadrer } from '../../src/lib/recadrer';
import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const moi = { v: 'u2' };
vi.mock('../../src/data/profiles', () => ({ me: { subscribe: (f: (v: unknown) => void) => writable({ id: moi.v }).subscribe(f) } }));
vi.mock('../../src/data/sessions', () => ({
  setShared: vi.fn(),
  getSession: vi.fn(async () => ({
    session: { id: 's1', user_id: 'u1', template_id: null, nom: 'Pecs', debut: '2026-12-20T10:00:00Z', fin: '2026-12-20T11:00:00Z', partagee: true, medias_partages: false, records_battus: 1,
      series: [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 60, duree_s: null, distance_m: null, note: null }] },
    auteur: { id: 'u1', prenom: 'Lucas', photo_url: null },
    exercices: { e1: { nom: 'Développé couché', type: 'reps_poids', image_url: null } },
  })),
}));
vi.mock('../../src/data/medias', () => ({
  sessionExtras: vi.fn(async () => ({ notes: { e1: 'Charge facile' }, medias: [{ id: 'm1', exercice_id: 'e1', type: 'image', chemin: 'x', url: 'https://x/m1.jpg' }] })),
  uploadMediaNow: vi.fn(async () => ({ id: 'm2', exercice_id: 'e1', type: 'image', chemin: 'y', url: 'blob:y' })),
  deleteMediaNow: vi.fn(), saveNoteNow: vi.fn(), setMediasShared: vi.fn(),
}));
vi.mock('../../src/lib/media', () => ({ prepareFile: vi.fn(async (f: File) => ({ blob: f, type: 'image' })) }));
// On recadre chaque photo avant de l'ajouter.
vi.mock('../../src/lib/recadrer', () => ({ recadrer: vi.fn(async (f: File) => f) }));
vi.mock('../../src/data/social', () => ({
  memberPoints: vi.fn(async () => new Map([['u1', 1200]])),
  listMessages: vi.fn(async () => [{ id: 'c1', seance_id: 's1', texte: 'Costaud !', cree_le: '2026-12-20T12:00:00Z', auteur: { id: 'u3', prenom: 'Inès', photo_url: null } }]),
  addMessage: vi.fn(), deleteMessage: vi.fn(),
}));

import SeanceFaite from '../../src/screens/SeanceFaite.svelte';
import { addMessage, listMessages } from '../../src/data/social';
import { uploadMediaNow, setMediasShared } from '../../src/data/medias';

beforeEach(() => { moi.v = 'u2'; vi.clearAllMocks(); });

it("l'activité de quelqu'un : grade, stats, commentaire et photos de chaque exercice", async () => {
  render(SeanceFaite, { id: 's1' });
  expect(await screen.findByText('Charge facile')).toBeInTheDocument();
  expect(screen.getByAltText('Photo Développé couché 1')).toHaveAttribute('src', 'https://x/m1.jpg');
  expect(await screen.findByText('Or')).toBeInTheDocument();
  expect(screen.getByText('600 kg')).toBeInTheDocument();
  expect(screen.queryByLabelText('Ajouter une photo ou une vidéo à Développé couché')).toBeNull();
});

it('écrire un message sur une activité', async () => {
  render(SeanceFaite, { id: 's1' });
  expect(await screen.findByText('Costaud !')).toBeInTheDocument();
  await fireEvent.input(screen.getByLabelText('Écrire un message'), { target: { value: 'Bien joué' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
  expect(addMessage).toHaveBeenCalledWith('s1', 'Bien joué');
  await waitFor(() => expect(listMessages).toHaveBeenCalledTimes(2));
});

it('ma séance : ajouter une photo après coup et partager les médias', async () => {
  moi.v = 'u1';
  render(SeanceFaite, { id: 's1' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Ajouter un commentaire ou un média à Développé couché' }));
  const input = screen.getByLabelText('Ajouter une photo ou une vidéo à Développé couché');
  const f = new File(['x'], 'p.jpg', { type: 'image/jpeg' });
  await fireEvent.change(input, { target: { files: [f] } });
  expect(recadrer).toHaveBeenCalledWith(f);
  await waitFor(() => expect(uploadMediaNow).toHaveBeenCalledWith('s1', 'e1', f, 'image'));
  await fireEvent.click(screen.getByRole('button', { name: 'Partager aussi mes photos et commentaires' }));
  expect(setMediasShared).toHaveBeenCalledWith('s1', true);
});

it("ma séance : un exercice sans commentaire ni média n'affiche qu'un bouton +", async () => {
  moi.v = 'u1';
  const { sessionExtras } = await import('../../src/data/medias');
  vi.mocked(sessionExtras).mockResolvedValueOnce({ notes: {}, medias: [] });
  render(SeanceFaite, { id: 's1' });
  const plus = await screen.findByRole('button', { name: 'Ajouter un commentaire ou un média à Développé couché' });
  expect(screen.queryByLabelText('Commentaire sur Développé couché')).toBeNull();
  expect(screen.queryByLabelText('Ajouter une photo ou une vidéo à Développé couché')).toBeNull();
  await fireEvent.click(plus);
  expect(screen.getByLabelText('Commentaire sur Développé couché')).toBeInTheDocument();
  expect(screen.getByLabelText('Ajouter une photo ou une vidéo à Développé couché')).toBeInTheDocument();
});

it('ma séance : un commentaire existant se lit comme un texte, sans case vide en dessous', async () => {
  moi.v = 'u1';
  render(SeanceFaite, { id: 's1' });
  expect(await screen.findByText('Charge facile')).toBeInTheDocument();
  expect(screen.getByAltText('Photo Développé couché 1')).toBeInTheDocument();
  expect(screen.queryByLabelText('Commentaire sur Développé couché')).toBeNull();
  expect(screen.queryByLabelText('Ajouter une photo ou une vidéo à Développé couché')).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter un commentaire ou un média à Développé couché' }));
  expect(screen.getByLabelText('Commentaire sur Développé couché')).toHaveValue('Charge facile');
});

it("la séance de quelqu'un d'autre : le champ pour écrire est déjà là, même sans message", async () => {
  vi.mocked(listMessages).mockResolvedValueOnce([]);
  render(SeanceFaite, { id: 's1' });
  expect(await screen.findByRole('textbox', { name: 'Écrire un message' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Écrire un message' })).toBeNull();
});

it('ma séance sans message : juste un bouton + pour écrire', async () => {
  moi.v = 'u1';
  vi.mocked(listMessages).mockResolvedValueOnce([]);
  render(SeanceFaite, { id: 's1' });
  const plus = await screen.findByRole('button', { name: 'Écrire un message' });
  expect(screen.queryByText(/Pas encore de message/)).toBeNull();
  expect(screen.queryByRole('textbox', { name: 'Écrire un message' })).toBeNull();
  await fireEvent.click(plus);
  expect(screen.getByRole('textbox', { name: 'Écrire un message' })).toBeInTheDocument();
});

it('messages en discussion : les miens à droite, les autres à gauche avec leur profil', async () => {
  vi.mocked(listMessages).mockResolvedValueOnce([
    { id: 'c1', seance_id: 's1', texte: 'Costaud !', cree_le: '2026-12-20T12:00:00Z', auteur: { id: 'u3', prenom: 'Inès', photo_url: null } },
    { id: 'c2', seance_id: 's1', texte: 'Merci', cree_le: '2026-12-20T12:05:00Z', auteur: { id: 'u2', prenom: 'Moi', photo_url: null } },
  ]);
  render(SeanceFaite, { id: 's1' });
  const mien = (await screen.findByText('Merci')).closest('.message')!;
  const autre = screen.getByText('Costaud !').closest('.message')!;
  expect(mien).toHaveClass('moi');
  expect(autre).not.toHaveClass('moi');
  expect(screen.getByRole('link', { name: 'Inès' })).toHaveAttribute('href', '#/membre/u3');
});
