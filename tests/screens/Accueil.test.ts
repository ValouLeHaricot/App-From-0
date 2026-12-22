import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { writable } from 'svelte/store';

const ctx = { prog: [] as (string | null)[], done: [] as { template_id: string | null; debut: string }[], ex: new Map<string, string | null>() };

vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), retirerObjectifCoach: vi.fn(async () => undefined), listCoachs: vi.fn(async () => []), quitterCoach: vi.fn() }));
vi.mock('../../src/data/profiles', () => ({ me: writable({ id: 'u1', prenom: 'Jade', sexe: 'femme' }) }));
vi.mock('../../src/offline/cache', () => ({
  loadProgram: vi.fn(async () => ctx.prog),
  loadTemplates: vi.fn(async () => [{ id: 'pecs', nom: 'Pecs', exercices: [] }, { id: 'dos', nom: 'Dos', exercices: [] }]),
  loadProgramDates: vi.fn(async () => ctx.ex),
}));
vi.mock('../../src/data/sessions', () => ({ listMySessions: vi.fn(async () => ctx.done) }));
vi.mock('../../src/offline/active', () => ({ getActive: vi.fn(async () => null), startSession: vi.fn() }));
vi.mock('../../src/data/social', () => ({
  feed: vi.fn(async () => []), myFollows: vi.fn(async () => new Set()), follow: vi.fn(), unfollow: vi.fn(),
  memberPoints: vi.fn(async () => new Map([['u1', 450]])),
  listNotifications: vi.fn(async () => [{ kind: 'abonne', id: 'a', date: '2026-12-20T08:00:00Z' }, { kind: 'abonne', id: 'b', date: '2026-12-20T07:00:00Z' }]),
  nonLues: vi.fn((n: unknown[]) => n.length),
}));

vi.mock('../../src/lib/objectifsJour', () => ({ chargerObjectifs: vi.fn(async () => ({ profil: null, obj: { kcal: 2000, proteines: 120, glucides: 230, lipides: 70, auto: true } })) }));
vi.mock('../../src/data/nutrition', () => ({ listRepas: vi.fn(async () => [{ id: 'r', kcal: 520.4, proteines: 0, glucides: 0, lipides: 0 }]) }));

vi.mock('../../src/data/recettes', () => ({ feedRecettes: vi.fn(async () => []) }));

import Accueil from '../../src/screens/Accueil.svelte';
import { feedRecettes } from '../../src/data/recettes';
import { feed } from '../../src/data/social';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 20, 9)); // dimanche
  ctx.prog = [null, null, null, null, null, null, 'pecs'];
  ctx.done = [];
  ctx.ex = new Map();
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
  const t = await screen.findByText('Pecs · Terminée');
  expect(t.closest('button')).toBeNull();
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
  const loupes = screen.getAllByRole('link', { name: 'Chercher des membres' });
  expect(loupes.length).toBe(2);
  // Icônes dessinées (cloche, loupe), plus d'emoji.
  expect(loupes[0].querySelector('svg')).not.toBeNull();
  expect(document.body.textContent).not.toMatch(/🔔|👥/);
  const appels = vi.mocked(feed).mock.calls.length;
  await fireEvent.click(barre);
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  await waitFor(() => expect(vi.mocked(feed).mock.calls.length).toBe(appels + 1));
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
});

it('grade sous « Bonjour » et cloche des notifications à côté des membres', async () => {
  vi.useRealTimers();
  render(Accueil);
  expect(await screen.findByText('Argent')).toBeInTheDocument();
  expect(await screen.findByRole('link', { name: 'Notifications (2 non lues)' })).toHaveAttribute('href', '#/notifications');
});

it('tirer vers le bas en haut de page recharge le fil, sans symbole ↻', async () => {
  vi.useRealTimers();
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  render(Accueil);
  await screen.findByText('Bonjour Jade');
  expect(screen.queryByText('↻')).toBeNull();
  const avant = vi.mocked(feed).mock.calls.length;
  await fireEvent.touchStart(window, { touches: [{ clientY: 100 }] });
  await fireEvent.touchMove(window, { touches: [{ clientY: 260 }] });
  await fireEvent.touchEnd(window, { changedTouches: [{ clientY: 260 }] });
  await waitFor(() => expect(vi.mocked(feed).mock.calls.length).toBe(avant + 1));
});

it('séance du jour : une exception du calendrier remplace le programme', async () => {
  ctx.ex = new Map([['2026-12-20', 'dos']]);
  render(Accueil);
  expect(await screen.findByText('Dos · À faire')).toBeInTheDocument();
  vi.useRealTimers();
});

it("activité prévue aujourd'hui : la tuile l'affiche et l'ouvre", async () => {
  ctx.ex = new Map([['2026-12-20', 'act:natation']]);
  render(Accueil);
  expect(await screen.findByText('🏊 Natation · À faire')).toBeInTheDocument();
  await fireEvent.click(screen.getByText('🏊 Natation · À faire'));
  expect(location.hash).toBe('#/activite/natation');
  vi.useRealTimers();
});

it('la tuile Kcal montre ce qu’il reste à manger aujourd’hui', async () => {
  render(Accueil);
  const t = await screen.findByRole('link', { name: /Kcal/ });
  expect(t).toHaveAttribute('href', '#/alimentation');
  await waitFor(() => expect(t).toHaveTextContent('1 480'));
  expect(t).toHaveTextContent('520 / 2 000');
});

it('une recette publiée apparaît dans le fil', async () => {
  vi.mocked(feedRecettes).mockResolvedValueOnce([{ recette: { id: 'r1', user_id: 'u3', nom: 'Crêpes protéinées', photo_url: null, portions: 2, temps_min: 15, etapes: '', partagee: true, cree_le: '2026-12-20T08:00:00Z',
    ingredients: [{ aliment_id: null, nom: 'Farine', grammes: 100, kcal: 350, proteines: 10, glucides: 70, lipides: 1 }] }, auteur: { id: 'u3', prenom: 'Inès', photo_url: null } }]);
  render(Accueil);
  const lien = await screen.findByRole('link', { name: /Crêpes protéinées/ });
  expect(lien).toHaveAttribute('href', '#/recettes/r1');
  expect(lien).toHaveTextContent('175');
});
