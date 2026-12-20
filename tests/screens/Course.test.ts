import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/exercises', () => ({ getExerciseBySource: vi.fn(async () => ({ id: 'run', nom: 'Course à pied', type: 'distance_duree' })) }));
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
  expect(s.series).toEqual([{ exercice_id: 'run', numero: 1, reps: null, poids: null, duree_s: 1710, distance_m: 5200, note: null }]);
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
