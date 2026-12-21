import { it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';

vi.mock('../../src/data/social', () => ({
  listNotifications: vi.fn(async () => [
    { kind: 'message', id: 'c1', date: new Date().toISOString(), auteur: { id: 'u2', prenom: 'Lucas', photo_url: null }, seance_id: 's1', seance_nom: 'Push day', texte: 'Bravo !' },
    { kind: 'abonne', id: 'abo-u3', date: '2026-12-01T10:00:00Z', auteur: { id: 'u3', prenom: 'Inès', photo_url: null } },
  ]),
  notifsVues: vi.fn(() => '2026-12-10T00:00:00Z'),
  marquerNotifsVues: vi.fn(),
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
