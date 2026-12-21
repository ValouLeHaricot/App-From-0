import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const ctx = { prog: [] as (string | null)[], done: [] as { template_id: string | null; debut: string }[] };

vi.mock('../../src/data/profiles', () => ({ me: writable({ id: 'u1', prenom: 'Jade', sexe: 'femme' }) }));
vi.mock('../../src/offline/cache', () => ({
  loadProgram: vi.fn(async () => ctx.prog),
  loadTemplates: vi.fn(async () => [{ id: 'pecs', nom: 'Pecs', exercices: [] }]),
}));
vi.mock('../../src/data/sessions', () => ({ listMySessions: vi.fn(async () => ctx.done) }));
vi.mock('../../src/offline/active', () => ({ getActive: vi.fn(async () => null), startSession: vi.fn() }));
vi.mock('../../src/data/social', () => ({ feed: vi.fn(async () => []), myFollows: vi.fn(async () => new Set()), follow: vi.fn(), unfollow: vi.fn() }));

import Accueil from '../../src/screens/Accueil.svelte';
import { feed } from '../../src/data/social';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 20, 9)); // dimanche
  ctx.prog = [null, null, null, null, null, null, 'pecs'];
  ctx.done = [];
});

it('séance du jour à faire', async () => {
  render(Accueil);
  expect(await screen.findByText('Bonjour Jade')).toBeInTheDocument();
  expect(await screen.findByText('Pecs · À faire')).toBeInTheDocument();
  vi.useRealTimers();
});

it('séance du jour terminée', async () => {
  ctx.done = [{ template_id: 'pecs', debut: new Date(2026, 11, 20, 8).toISOString() }];
  render(Accueil);
  expect(await screen.findByText('Pecs · Terminée')).toBeInTheDocument();
  vi.useRealTimers();
});

it('jour de repos', async () => {
  ctx.prog = Array(7).fill(null);
  render(Accueil);
  expect(await screen.findByText('Repos')).toBeInTheDocument();
  vi.useRealTimers();
});

it('fil vide : invitation à suivre des membres', async () => {
  render(Accueil);
  expect(await screen.findByText('Suis des membres pour voir leurs séances')).toBeInTheDocument();
  vi.useRealTimers();
});

it('en scrollant, « Bonjour » devient une barre de verre qui remonte et actualise', async () => {
  vi.useRealTimers();
  const scrollTo = vi.fn();
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  render(Accueil);
  await screen.findByText('Bonjour Jade');
  expect(screen.queryByRole('button', { name: 'Remonter et actualiser' })).toBeNull();
  Object.defineProperty(window, 'scrollY', { value: 200, configurable: true });
  await fireEvent.scroll(window);
  const barre = await screen.findByRole('button', { name: 'Remonter et actualiser' });
  expect(screen.getAllByRole('link', { name: 'Membres' }).length).toBe(2);
  const appels = vi.mocked(feed).mock.calls.length;
  await fireEvent.click(barre);
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  await waitFor(() => expect(vi.mocked(feed).mock.calls.length).toBe(appels + 1));
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
});
