import { it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { clear, set } from 'idb-keyval';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

// Ce que rend la base à un client quand la séance du coach contient un exercice créé par le coach : `exercices` vaut null.
const lignes = [{ id: 't1', user_id: 'coach', pour_client: 'u1', nom: 'Séance du coach', emoji: null, modeles_exercices: [
  { exercice_id: 'x1', ordre: 0, repos_s: 90, lie: false, exercices: null, series: [{ reps: 10, poids: 20, duree_s: null, distance_m: null }] },
] }];
vi.mock('../../src/lib/supabase', () => ({
  supabase: { from: () => ({
    select: () => ({ order: async () => ({ data: lignes, error: null }) }),
    upsert: async () => ({ data: null, error: null }),
  }) },
  must: <T>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; },
  myId: async () => 'u1', configured: true,
}));
vi.mock('../../src/data/program', () => ({ getProgram: async () => Array(7).fill(null), getProgramDates: async () => new Map() }));

import Demarrer from '../../src/screens/Demarrer.svelte';
import SeanceEnCours from '../../src/screens/SeanceEnCours.svelte';

beforeEach(async () => { await clear(); location.hash = ''; });

it('un client lance une séance de son coach dont un exercice ne lui est pas lisible', async () => {
  const { unmount } = render(Demarrer);
  await fireEvent.click(await screen.findByRole('button', { name: /Séance du coach/ }));
  await waitFor(() => expect(location.hash).toBe('#/en-cours'));
  unmount();
  render(SeanceEnCours);
  expect(await screen.findByText('10 × 20 kg')).toBeInTheDocument();
  expect(screen.getByText('Exercice du coach')).toBeInTheDocument();
});

it('une séance déjà bloquée dans le téléphone se rouvre', async () => {
  const e = lignes[0].modeles_exercices[0];
  await set('seance-active', { id: 's1', user_id: 'u1', template_id: 't1', nom: 'Bloquée', debut: new Date().toISOString(), fin: null,
    partagee: false, series: [], exerciceCourant: null, template: { id: 't1', nom: 'Bloquée', exercices: [{ ...e, exercice: null }] } });
  render(SeanceEnCours);
  expect(await screen.findByText('Exercice du coach')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Terminer la séance' })).toBeInTheDocument();
});

it('une séance avec deux fois le même exercice s’ouvre, et ses séries sont réunies', async () => {
  const k = { ...lignes[0].modeles_exercices[0], exercice_id: 'k', exercice: { id: 'k', nom: 'Kickback fessier', description: '', type: 'reps_poids', muscles: [], materiel: null, image_url: null, createur: null } };
  await set('seance-active', { id: 's1', user_id: 'u1', template_id: 't1', nom: 'Ischio Fessiers', debut: new Date().toISOString(), fin: null,
    partagee: false, series: [], exerciceCourant: null, template: { id: 't1', nom: 'Ischio Fessiers', exercices: [k, { ...k, ordre: 1 }] } });
  render(SeanceEnCours);
  expect(await screen.findByText('Kickback fessier')).toBeInTheDocument();
  expect(screen.getByText('2 × 10 à 20 kg')).toBeInTheDocument();
});
