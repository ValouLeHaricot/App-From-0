import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/exercises', () => ({ getExerciseBySource: vi.fn(async (s: string) => ({ id: `ex-${s}`, nom: s, type: 'distance_duree' })) }));
vi.mock('../../src/data/sessions', () => ({ saveSession: vi.fn(async (s: unknown) => s), setShared: vi.fn(async () => undefined) }));
vi.mock('../../src/lib/supabase', () => ({ myId: async () => 'u1' }));

import Course from '../../src/screens/Course.svelte';
import { saveSession, setShared } from '../../src/data/sessions';

beforeEach(() => vi.clearAllMocks());

it("calcule l'allure, enregistre puis propose le partage", async () => {
  render(Course);
  await fireEvent.input(screen.getByLabelText('Distance (km)'), { target: { value: '5,2' } });
  await fireEvent.input(screen.getByLabelText('Minutes'), { target: { value: '28' } });
  await fireEvent.input(screen.getByLabelText('Secondes'), { target: { value: '30' } });
  expect(screen.getByText('5:29 /km')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la course' }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  const s = vi.mocked(saveSession).mock.calls[0][0];
  expect(s.nom).toBe('Course à pied');
  expect(s.series).toEqual([{ exercice_id: 'ex-fr-course', numero: 1, reps: null, poids: null, duree_s: 1710, distance_m: 5200, note: null }]);
  await fireEvent.click(await screen.findByRole('button', { name: 'Oui, partager' }));
  expect(setShared).toHaveBeenCalledWith(s.id, true);
});

it('refuse une course sans distance', async () => {
  render(Course);
  await fireEvent.input(screen.getByLabelText('Minutes'), { target: { value: '28' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la course' }));
  expect(screen.getByText('Indique la distance.')).toBeInTheDocument();
  expect(saveSession).not.toHaveBeenCalled();
});

it('natation : distance en mètres et allure pour 100 m', async () => {
  render(Course);
  await fireEvent.click(screen.getByRole('button', { name: /Natation/ }));
  await fireEvent.input(screen.getByLabelText('Distance (m)'), { target: { value: '1500' } });
  await fireEvent.input(screen.getByLabelText('Minutes'), { target: { value: '30' } });
  expect(screen.getByText('2:00 /100 m')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: "Enregistrer l'activité" }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  const s = vi.mocked(saveSession).mock.calls[0][0];
  expect(s.nom).toBe('Natation');
  expect(s.series[0]).toMatchObject({ exercice_id: 'ex-fr-natation', distance_m: 1500, duree_s: 1800 });
});

it('randonnée : dénivelé positif enregistré', async () => {
  render(Course);
  await fireEvent.click(screen.getByRole('button', { name: /Randonnée/ }));
  await fireEvent.input(screen.getByLabelText('Distance (km)'), { target: { value: '12' } });
  await fireEvent.input(screen.getByLabelText('Heures'), { target: { value: '3' } });
  await fireEvent.input(screen.getByLabelText('Dénivelé positif (m)'), { target: { value: '650' } });
  await fireEvent.click(screen.getByRole('button', { name: "Enregistrer l'activité" }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  expect(vi.mocked(saveSession).mock.calls[0][0].series[0]).toMatchObject({ exercice_id: 'ex-fr-randonnee', distance_m: 12000, duree_s: 10800, denivele_m: 650 });
});

it('équitation : la durée suffit, distance facultative', async () => {
  render(Course);
  await fireEvent.click(screen.getByRole('button', { name: /Équitation/ }));
  expect(screen.getByLabelText('Distance (km, facultatif)')).toBeInTheDocument();
  await fireEvent.input(screen.getByLabelText('Minutes'), { target: { value: '45' } });
  await fireEvent.click(screen.getByRole('button', { name: "Enregistrer l'activité" }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  const s = vi.mocked(saveSession).mock.calls[0][0];
  expect(s.nom).toBe('Équitation');
  expect(s.series[0]).toMatchObject({ exercice_id: 'ex-fr-equitation', distance_m: null, duree_s: 2700 });
  expect(s.series[0]).not.toHaveProperty('denivele_m');
});

it('refuse une activité sans durée', async () => {
  render(Course);
  await fireEvent.click(screen.getByRole('button', { name: /Ski/ }));
  await fireEvent.click(screen.getByRole('button', { name: "Enregistrer l'activité" }));
  expect(screen.getByText('Indique la durée.')).toBeInTheDocument();
});
