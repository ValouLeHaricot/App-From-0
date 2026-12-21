import { it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { writable } from 'svelte/store';

vi.mock('../../src/data/profiles', () => ({ me: writable({ id: 'u2' }) }));
vi.mock('../../src/data/sessions', () => ({
  setShared: vi.fn(),
  getSession: vi.fn(async () => ({
    session: { id: 's1', user_id: 'u1', template_id: null, nom: 'Pecs', debut: '2026-12-20T10:00:00Z', fin: '2026-12-20T11:00:00Z', partagee: true,
      series: [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 60, duree_s: null, distance_m: null, note: null }] },
    auteur: { id: 'u1', prenom: 'Lucas', photo_url: null },
    exercices: { e1: { nom: 'Développé couché', type: 'reps_poids' } },
  })),
}));
vi.mock('../../src/data/medias', () => ({
  sessionExtras: vi.fn(async () => ({ notes: { e1: 'Charge facile' }, medias: [{ id: 'm1', exercice_id: 'e1', type: 'image', chemin: 'x', url: 'https://x/m1.jpg' }] })),
}));

import SeanceFaite from '../../src/screens/SeanceFaite.svelte';

it('montre le commentaire et les photos de chaque exercice', async () => {
  render(SeanceFaite, { id: 's1' });
  expect(await screen.findByText(/Charge facile/)).toBeInTheDocument();
  expect(screen.getByAltText('Photo Développé couché 1')).toHaveAttribute('src', 'https://x/m1.jpg');
});
