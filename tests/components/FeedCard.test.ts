import { it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import FeedCard from '../../src/components/FeedCard.svelte';

const item = {
  session: { id: 's1', user_id: 'u2', template_id: null, nom: 'Push day', debut: new Date(Date.now() - 3 * 3600e3).toISOString(), fin: new Date(Date.now() - 2 * 3600e3).toISOString(), partagee: true,
    series: [{ exercice_id: 'e1', numero: 1, reps: 10, poids: 60, duree_s: null, distance_m: null, note: null }] },
  auteur: { id: 'u2', prenom: 'Inès', photo_url: null, points: 450 },
  nbExos: 3, dureeS: 3600, recordsBattus: 2, volume: 1100, nbMessages: 3,
  medias: [{ id: 'm1', type: 'image' as const, url: 'https://x/1.jpg' }, { id: 'm2', type: 'video' as const, url: 'https://x/2.mp4' }],
};

it('carte du fil : grade, poids total, nouveaux PR, médias et messages', () => {
  render(FeedCard, { item, moi: false, suivi: true });
  expect(screen.getByText('Argent')).toBeInTheDocument();
  expect(screen.getByText(/^1.100 kg$/)).toBeInTheDocument();
  expect(screen.getByText('2 nouveaux PR')).toBeInTheDocument();
  expect(screen.getByAltText('Photo de la séance Push day')).toHaveAttribute('src', 'https://x/1.jpg');
  expect(screen.getByRole('link', { name: '💬 3 messages' })).toHaveAttribute('href', '#/historique/s1');
});

it('sans PR ni médias : rien de vide affiché', () => {
  render(FeedCard, { item: { ...item, recordsBattus: 0, medias: [], nbMessages: 0, auteur: { ...item.auteur, points: null } }, moi: false, suivi: true });
  expect(screen.queryByText(/nouveaux? PR/)).toBeNull();
  expect(screen.queryByText('Argent')).toBeNull();
  expect(screen.getByRole('link', { name: '💬 Écrire un message' })).toBeInTheDocument();
});
