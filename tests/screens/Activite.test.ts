import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { clear, get, set } from 'idb-keyval';

vi.mock('../../src/data/exercises', () => ({ getExerciseBySource: vi.fn(async (s: string) => ({ id: `ex-${s}`, nom: s, type: 'distance_duree' })) }));
vi.mock('../../src/data/sessions', () => ({ saveSession: vi.fn(async (s: unknown) => s) }));
vi.mock('../../src/lib/supabase', () => ({ myId: async () => 'u1' }));

import Activite from '../../src/screens/Activite.svelte';
import { saveSession } from '../../src/data/sessions';

beforeEach(async () => { await clear(); vi.clearAllMocks(); location.hash = ''; });

it('démarrer lance le chrono et garde l’activité en cours dans le téléphone', async () => {
  render(Activite, { cle: 'natation' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Démarrer' }));
  expect(await screen.findByRole('timer')).toHaveTextContent('0:00:00');
  expect(await get('activite-active')).toMatchObject({ cle: 'natation' });
  expect(screen.getByRole('button', { name: 'Terminer' })).toBeInTheDocument();
});

it('terminer : heures de début et de fin modifiables, distance, puis publier', async () => {
  await set('activite-active', { cle: 'natation', debut: '2026-12-21T09:00:00.000Z' });
  render(Activite, { cle: 'natation' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Terminer' }));
  const debut = screen.getByLabelText('Début') as HTMLInputElement;
  const fin = screen.getByLabelText('Fin') as HTMLInputElement;
  expect(debut.value).toMatch(/^2026-12-21T\d\d:00$/);
  await fireEvent.input(debut, { target: { value: '2026-12-21T10:00' } });
  await fireEvent.input(fin, { target: { value: '2026-12-21T10:45' } });
  await fireEvent.input(screen.getByLabelText('Distance (m)'), { target: { value: '1500' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Publier' }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  const s = vi.mocked(saveSession).mock.calls[0][0];
  expect(s).toMatchObject({ nom: 'Natation', partagee: true, debut: new Date('2026-12-21T10:00').toISOString(), fin: new Date('2026-12-21T10:45').toISOString() });
  expect(s.series[0]).toMatchObject({ exercice_id: 'ex-fr-natation', distance_m: 1500, duree_s: 2700 });
  expect(await get('activite-active')).toBeUndefined();
  expect(location.hash).toBe(`#/historique/${s.id}`);
});

it('refuse une fin avant le début', async () => {
  await set('activite-active', { cle: 'equitation', debut: '2026-12-21T09:00:00.000Z' });
  render(Activite, { cle: 'equitation' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Terminer' }));
  await fireEvent.input(screen.getByLabelText('Début'), { target: { value: '2026-12-21T11:00' } });
  await fireEvent.input(screen.getByLabelText('Fin'), { target: { value: '2026-12-21T10:00' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Garder pour moi' }));
  expect(screen.getByText('La fin doit être après le début.')).toBeInTheDocument();
  expect(saveSession).not.toHaveBeenCalled();
});

it('garder pour moi : enregistrée sans partage, distance facultative', async () => {
  await set('activite-active', { cle: 'equitation', debut: '2026-12-21T09:00:00.000Z' });
  render(Activite, { cle: 'equitation' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Terminer' }));
  await fireEvent.input(screen.getByLabelText('Début'), { target: { value: '2026-12-21T09:00' } });
  await fireEvent.input(screen.getByLabelText('Fin'), { target: { value: '2026-12-21T10:00' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Garder pour moi' }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  const s = vi.mocked(saveSession).mock.calls[0][0];
  expect(s).toMatchObject({ nom: 'Équitation', partagee: false });
  expect(s.series[0]).toMatchObject({ distance_m: null, duree_s: 3600 });
});

it('une autre activité en cours : on propose de la reprendre', async () => {
  await set('activite-active', { cle: 'ski', debut: new Date().toISOString() });
  render(Activite, { cle: 'natation' });
  expect(await screen.findByRole('link', { name: /Reprendre Ski/ })).toHaveAttribute('href', '#/activite/ski');
});

it('autre activité : on lui donne un nom, distance facultative', async () => {
  await set('activite-active', { cle: 'autre', debut: '2026-12-21T09:00:00.000Z' });
  render(Activite, { cle: 'autre' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Terminer' }));
  await fireEvent.input(screen.getByLabelText('Début'), { target: { value: '2026-12-21T09:00' } });
  await fireEvent.input(screen.getByLabelText('Fin'), { target: { value: '2026-12-21T10:00' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Publier' }));
  expect(screen.getByText('Indique le nom de l’activité.')).toBeInTheDocument();
  await fireEvent.input(screen.getByLabelText('Nom de l’activité'), { target: { value: 'Yoga' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Publier' }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  const s = vi.mocked(saveSession).mock.calls[0][0];
  expect(s).toMatchObject({ nom: 'Yoga' });
  expect(s.series[0]).toMatchObject({ exercice_id: 'ex-fr-autre', duree_s: 3600, distance_m: null });
});
