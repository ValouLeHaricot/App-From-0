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
  expect(screen.getByRole('link', { name: '3 messages' })).toHaveAttribute('href', '#/historique/s1');
});

it('sans PR ni médias : rien de vide affiché', () => {
  render(FeedCard, { item: { ...item, recordsBattus: 0, medias: [], nbMessages: 0, auteur: { ...item.auteur, points: null } }, moi: false, suivi: true });
  expect(screen.queryByText(/nouveaux? PR/)).toBeNull();
  expect(screen.queryByText('Argent')).toBeNull();
  expect(screen.getByRole('link', { name: 'Écrire un message' })).toBeInTheDocument();
});

const act = (nom: string, s: Record<string, number | null>) => ({ ...item, medias: [], session: { ...item.session, nom,
  series: [{ exercice_id: 'x', numero: 1, reps: null, poids: null, duree_s: null, distance_m: null, note: null, ...s }] } });

it('randonnée : distance, durée et dénivelé', () => {
  render(FeedCard, { item: act('Randonnée', { distance_m: 12000, duree_s: 10800, denivele_m: 650 }), moi: false, suivi: true });
  expect(screen.getByText('12 km')).toBeInTheDocument();
  expect(screen.getByText('3 h 00')).toBeInTheDocument();
  expect(screen.getByText('650 m')).toBeInTheDocument();
  expect(screen.getByText('D+')).toBeInTheDocument();
});

it('natation : allure pour 100 m', () => {
  render(FeedCard, { item: act('Natation', { distance_m: 1500, duree_s: 1800 }), moi: false, suivi: true });
  expect(screen.getByText('2:00 /100 m')).toBeInTheDocument();
});

it('équitation sans distance : la durée seule', () => {
  render(FeedCard, { item: act('Équitation', { duree_s: 2700 }), moi: false, suivi: true });
  expect(screen.getByText('45 min')).toBeInTheDocument();
  expect(screen.queryByText('Distance')).toBeNull();
  expect(screen.queryByText('Exercice')).toBeNull();
});

it('Hyrox : la durée seule, sans poids soulevé', () => {
  const series = Array.from({ length: 16 }, (_, i) => ({ exercice_id: 'h', numero: i + 1, reps: i === 15 ? 100 : null, poids: i === 15 ? 6 : null, duree_s: 300, distance_m: null, note: `É${i}` }));
  render(FeedCard, { item: { ...item, medias: [], session: { ...item.session, nom: 'Hyrox', series } }, moi: false, suivi: true });
  expect(screen.getByText('Durée')).toBeInTheDocument();
  expect(screen.queryByText('Soulevés')).toBeNull();
});

it('badge Coach certifié à côté du grade', () => {
  render(FeedCard, { item: { ...item, auteur: { ...item.auteur, coach_certifie: true } }, moi: false, suivi: true });
  expect(screen.getByText('Coach certifié')).toBeInTheDocument();
});

it('autre activité au nom libre : durée seule, pas de nombre d’exercices', () => {
  render(FeedCard, { item: act('Yoga', { duree_s: 3600 }), moi: false, suivi: true });
  expect(screen.getByText('Durée')).toBeInTheDocument();
  expect(screen.queryByText(/Exercice/)).toBeNull();
});
