import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/social', () => ({
  listNotifications: vi.fn(async () => [
    { kind: 'message', id: 'c1', date: new Date().toISOString(), auteur: { id: 'u2', prenom: 'Lucas', photo_url: null }, seance_id: 's1', seance_nom: 'Push day', texte: 'Bravo !' },
    { kind: 'abonne', id: 'abo-u3', date: '2026-12-01T10:00:00Z', auteur: { id: 'u3', prenom: 'Inès', photo_url: null } },
  ]),
  notifsVues: vi.fn(() => '2026-12-10T00:00:00Z'),
  marquerNotifsVues: vi.fn(),
}));

vi.mock('../../src/data/coaching', () => ({ getObjectifCoach: vi.fn(async () => null), retirerObjectifCoach: vi.fn(async () => undefined),
  listCoachs: vi.fn(async () => []),
  accepterCoach: vi.fn(async () => undefined),
  quitterCoach: vi.fn(async () => undefined),
}));

import Notifications from '../../src/screens/Notifications.svelte';
import { marquerNotifsVues } from '../../src/data/social';

it('liste les messages et les nouveaux abonnés, puis les marque comme vus', async () => {
  render(Notifications);
  const msg = await screen.findByRole('link', { name: /Lucas a écrit sur Push day/ });
  expect(msg).toHaveAttribute('href', '#/historique/s1');
  expect(msg).toHaveTextContent('« Bravo ! »');
  expect(msg.closest('[data-nouveau]')).not.toBeNull();
  expect(document.body).toHaveTextContent('Inès te suit maintenant');
  expect(marquerNotifsVues).toHaveBeenCalled();
});

import { listCoachs, accepterCoach, quitterCoach } from '../../src/data/coaching';

it('demande de coaching : accepter ou refuser', async () => {
  vi.mocked(listCoachs).mockResolvedValue([
    { membre: { id: 'c1', prenom: 'Sam', photo_url: null, coach_certifie: true }, statut: 'en_attente', cree_le: '2026-12-22T07:00:00Z' },
    { membre: { id: 'c2', prenom: 'Max', photo_url: null }, statut: 'en_attente', cree_le: '2026-12-22T06:00:00Z' },
  ]);
  render(Notifications);
  await waitFor(() => expect(document.body).toHaveTextContent('Sam veut devenir ton coach'));
  await fireEvent.click(screen.getByRole('button', { name: 'Accepter Sam comme coach' }));
  await waitFor(() => expect(accepterCoach).toHaveBeenCalledWith('c1'));
  await waitFor(() => expect(document.body).toHaveTextContent('Sam est ton coach'));
  await fireEvent.click(screen.getByRole('button', { name: 'Refuser la demande de Max' }));
  await waitFor(() => expect(quitterCoach).toHaveBeenCalledWith('c2'));
  await waitFor(() => expect(document.body).not.toHaveTextContent('Max veut devenir ton coach'));
});
