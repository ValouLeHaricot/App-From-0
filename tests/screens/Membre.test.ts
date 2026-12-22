import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const ctx = { suivis: new Set<string>(['u2']) };
vi.mock('../../src/data/profiles', () => ({ me: writable({ id: 'u1', prenom: 'Jade' }) }));
vi.mock('../../src/data/social', () => ({
  getMembre: vi.fn(async (id: string) => ({ id, prenom: 'Inès', photo_url: null })),
  memberPoints: vi.fn(async () => new Map([['u2', 1200]])),
  nbSeances: vi.fn(async () => 42),
  myFollows: vi.fn(async () => ctx.suivis), follow: vi.fn(), unfollow: vi.fn(),
  feed: vi.fn(async () => [{
    session: { id: 's1', user_id: 'u2', template_id: null, nom: 'Push day', debut: '2026-12-20T10:00:00Z', fin: '2026-12-20T11:00:00Z', partagee: true, series: [] },
    auteur: { id: 'u2', prenom: 'Inès', photo_url: null, points: 1200 }, nbExos: 4, dureeS: 3600, recordsBattus: 0, volume: 0, medias: [], nbMessages: 0,
  }]),
}));
vi.mock('../../src/data/recettes', () => ({
  recettesDe: vi.fn(async () => [{ id: 'r1', user_id: 'u2', nom: 'Bowl poulet', portions: 1, temps_min: null, photo_url: null, etapes: '', partagee: true, cree_le: '2026-12-21T10:00:00Z', ingredients: [] }]),
}));

import Membre from '../../src/screens/Membre.svelte';
import { feed, unfollow } from '../../src/data/social';

beforeEach(() => { vi.clearAllMocks(); ctx.suivis = new Set(['u2']); });

it('profil : grade, nombre de séances et dernières publications', async () => {
  render(Membre, { id: 'u2' });
  expect(await screen.findByRole('heading', { name: 'Inès' })).toBeInTheDocument();
  expect(await screen.findByText('Or')).toBeInTheDocument();
  expect(screen.getByText('42')).toBeInTheDocument();
  expect(await screen.findByText('Push day')).toBeInTheDocument();
  expect(screen.getByText(/Bowl poulet/)).toBeInTheDocument();
  expect(feed).toHaveBeenCalledWith(undefined, 'u2', 10);
});

it('se désabonner depuis le profil', async () => {
  render(Membre, { id: 'u2' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Suivi' }));
  await waitFor(() => expect(unfollow).toHaveBeenCalledWith('u2'));
  expect(screen.getByRole('button', { name: 'Suivre' })).toBeInTheDocument();
});

it("pas suivi : ses séances restent cachées", async () => {
  ctx.suivis = new Set();
  vi.mocked(feed).mockResolvedValueOnce([]);
  render(Membre, { id: 'u2' });
  expect(await screen.findByText('Suis Inès pour voir ses séances')).toBeInTheDocument();
});
