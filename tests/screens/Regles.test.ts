import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

const etat = vi.hoisted(() => ({ periodes: [] as { id: string; debut: string; fin: string | null }[], jours: [] as unknown[] }));
vi.mock('../../src/data/body', () => ({
  listPeriods: vi.fn(async () => etat.periodes),
  listCycleDays: vi.fn(async () => etat.jours),
  addPeriod: vi.fn(async () => undefined), updatePeriod: vi.fn(async () => undefined), deletePeriod: vi.fn(async () => undefined),
  saveCycleDay: vi.fn(async () => undefined),
}));

import Regles from '../../src/screens/Regles.svelte';
import { addPeriod, updatePeriod, saveCycleDay } from '../../src/data/body';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-10T12:00:00'));
  etat.periodes = [{ id: 'a', debut: '2026-12-01', fin: '2026-12-05' }];
  etat.jours = [];
  vi.clearAllMocks();
});
afterEach(() => vi.useRealTimers());

it('affiche le jour du cycle et la prévision des prochaines règles', async () => {
  render(Regles);
  expect(await screen.findByText('Jour 10 du cycle')).toBeInTheDocument();
  expect(screen.getByText(/Prochaines règles dans 19 jours/)).toBeInTheDocument();
});

it("noter un flux aujourd'hui enregistre la journée et ouvre la période", async () => {
  render(Regles);
  await screen.findByText('Jour 10 du cycle');
  await fireEvent.click(screen.getByRole('button', { name: 'Moyen' }));
  await waitFor(() => expect(saveCycleDay).toHaveBeenCalledWith({ jour: '2026-12-10', flux: 'moyen', douleur: null, symptomes: [] }));
  expect(addPeriod).toHaveBeenCalledWith({ debut: '2026-12-10', fin: null });
  expect(screen.getByRole('button', { name: 'Moyen' })).toHaveAttribute('aria-pressed', 'true');
});

it('douleur et symptômes en un tap', async () => {
  render(Regles);
  await screen.findByText('Jour 10 du cycle');
  await fireEvent.click(screen.getByRole('button', { name: 'Forte' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Crampes' }));
  await waitFor(() => expect(saveCycleDay).toHaveBeenLastCalledWith({ jour: '2026-12-10', flux: null, douleur: 'forte', symptomes: ['crampes'] }));
  expect(addPeriod).not.toHaveBeenCalled();
});

it('règles en cours : jour des règles et bouton pour les terminer', async () => {
  etat.periodes = [{ id: 'b', debut: '2026-12-08', fin: null }];
  render(Regles);
  expect(await screen.findByText('Règles · jour 3')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: "Finies aujourd'hui" }));
  expect(updatePeriod).toHaveBeenCalledWith({ id: 'b', debut: '2026-12-08', fin: '2026-12-10' });
});

it("bouton « elles commencent aujourd'hui »", async () => {
  render(Regles);
  await fireEvent.click(await screen.findByRole('button', { name: "Mes règles commencent aujourd'hui" }));
  expect(addPeriod).toHaveBeenCalledWith({ debut: '2026-12-10', fin: null });
});
