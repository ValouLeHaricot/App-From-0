import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { clear, get } from 'idb-keyval';

vi.mock('../../src/data/exercises', () => ({ getExerciseBySource: vi.fn(async (s: string) => ({ id: `ex-${s}`, nom: s, type: 'duree' })) }));
vi.mock('../../src/data/sessions', () => ({ saveSession: vi.fn(async (s: unknown) => s) }));
vi.mock('../../src/lib/supabase', () => ({ myId: async () => 'u1' }));

import Activite from '../../src/screens/Activite.svelte';
import { saveSession } from '../../src/data/sessions';

beforeEach(async () => { await clear(); vi.clearAllMocks(); });

it('Hyrox : catégorie, puis les 16 étapes une à une, valeurs modifiables, puis publier', async () => {
  render(Activite, { cle: 'hyrox' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Pro Homme' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Démarrer' }));
  expect(await screen.findByText('Étape 1/16')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Course 1' })).toBeInTheDocument();
  expect(await get('hyrox-en-cours')).toMatchObject({ division: 'pro-homme', etape: 0 });
  await fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' })); // course 1
  await fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' })); // SkiErg
  await fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' })); // course 2
  expect(screen.getByRole('heading', { name: 'Sled push' })).toBeInTheDocument();
  expect(screen.getByText(/202 kg/)).toBeInTheDocument();
  const kg = screen.getByLabelText('Poids (kg)');
  expect(kg).toHaveValue('202');
  await fireEvent.input(kg, { target: { value: '180' } });
  for (let i = 3; i < 15; i++) await fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
  expect(screen.getByRole('heading', { name: 'Wall balls' })).toBeInTheDocument();
  await fireEvent.input(screen.getByLabelText('Répétitions'), { target: { value: '90' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Terminer' }));
  expect(await screen.findByText('Hyrox terminé')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Publier' }));
  await waitFor(() => expect(saveSession).toHaveBeenCalled());
  const s = vi.mocked(saveSession).mock.calls[0][0];
  expect(s).toMatchObject({ nom: 'Hyrox', partagee: true });
  expect(s.series).toHaveLength(16);
  expect(s.series[3]).toMatchObject({ exercice_id: 'ex-fr-hyrox', numero: 4, distance_m: 50, poids: 180, note: 'Sled push' });
  expect(s.series[15]).toMatchObject({ reps: 90, poids: 9, note: 'Wall balls' });
  expect(await get('hyrox-en-cours')).toBeUndefined();
});

it('Hyrox : la catégorie est obligatoire', async () => {
  render(Activite, { cle: 'hyrox' });
  expect(await screen.findByRole('button', { name: 'Démarrer' })).toBeDisabled();
});
