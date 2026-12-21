import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { writable } from 'svelte/store';

vi.mock('../../src/data/profiles', () => ({ me: writable({ id: 'u1', sexe: 'homme' }) }));
vi.mock('../../src/data/body', () => ({
  listMeasurements: vi.fn(async () => [
    { id: 'm1', date: '2026-11-01', valeurs: { taille: 82, bras_g: 34 } },
    { id: 'm2', date: '2026-12-01', valeurs: { taille: 80 } },
  ]),
  addMeasurement: vi.fn(async () => undefined),
  deleteMeasurement: vi.fn(async () => undefined),
}));

import Mensurations from '../../src/screens/Mensurations.svelte';
import { addMeasurement } from '../../src/data/body';

beforeEach(() => vi.clearAllMocks());

it('les dernières mesures s’affichent sur le corps', async () => {
  render(Mensurations);
  expect(await screen.findByTestId('val-taille')).toHaveTextContent('80');
  expect(screen.getByTestId('val-bras_g')).toHaveTextContent('34');
  expect(screen.queryByTestId('val-poitrine')).not.toBeInTheDocument();
  expect(screen.queryByText('Nouvelles mesures (cm)')).not.toBeInTheDocument();
});

it('toucher un membre pour renseigner sa mesure', async () => {
  render(Mensurations);
  await screen.findByTestId('val-taille');
  await fireEvent.click(screen.getByRole('button', { name: 'Poitrine' }));
  await fireEvent.input(screen.getByLabelText('Poitrine (cm)'), { target: { value: '98,5' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(addMeasurement).toHaveBeenCalledWith({ date: expect.any(String), valeurs: { poitrine: 98.5 } }));
});
