import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), retirerObjectifCoach: vi.fn(async () => undefined),
  listClients: vi.fn(async () => [
    { membre: { id: 'u2', prenom: 'Inès', photo_url: null }, statut: 'accepte', cree_le: '2026-12-20T10:00:00Z' },
    { membre: { id: 'u3', prenom: 'Lucas', photo_url: null }, statut: 'en_attente', cree_le: '2026-12-21T10:00:00Z' },
  ]),
  envoyerDemande: vi.fn(async () => undefined),
  retirerClient: vi.fn(async () => undefined),
}));
vi.mock('../../src/data/social', () => ({
  listMembers: vi.fn(async () => [{ id: 'u2', prenom: 'Inès', photo_url: null }, { id: 'u4', prenom: 'Hugo', photo_url: null }]),
}));

import CoachClients from '../../src/screens/CoachClients.svelte';
import { envoyerDemande, retirerClient } from '../../src/data/coaching';

beforeEach(() => vi.clearAllMocks());

it('mes clients et les demandes en attente', async () => {
  render(CoachClients);
  expect(await screen.findByRole('link', { name: /Inès/ })).toHaveAttribute('href', '#/coach/client/u2');
  expect(screen.getByText('En attente')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Annuler la demande à Lucas' }));
  await waitFor(() => expect(retirerClient).toHaveBeenCalledWith('u3'));
});

it('ajouter un client : chercher un membre et lui envoyer une demande', async () => {
  render(CoachClients);
  await screen.findByRole('link', { name: /Inès/ });
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter un client' }));
  const hugo = await screen.findByRole('button', { name: 'Envoyer une demande à Hugo' });
  expect(screen.queryByRole('button', { name: 'Envoyer une demande à Inès' })).toBeNull();
  await fireEvent.click(hugo);
  await waitFor(() => expect(envoyerDemande).toHaveBeenCalledWith('u4'));
  expect(await screen.findByText('Demande envoyée')).toBeInTheDocument();
});
