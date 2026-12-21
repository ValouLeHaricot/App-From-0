import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';

vi.mock('../../src/data/templates', () => ({
  listTemplates: vi.fn(async () => [{ id: 't1', nom: 'Pecs', emoji: '💪', exercices: [] }, { id: 't2', nom: 'Jambes', emoji: '🦵', exercices: [] }]),
  duplicateTemplate: vi.fn(), deleteTemplate: vi.fn(),
}));
vi.mock('../../src/data/program', () => ({
  getProgram: vi.fn(async () => ['t1', null, null, null, null, null, null]),
  getProgramDates: vi.fn(async () => new Map([['2026-12-14', null]])),
  setProgramDay: vi.fn(async () => undefined),
  setProgramDate: vi.fn(async () => undefined),
  clearProgramDate: vi.fn(async () => undefined),
}));

import Seances from '../../src/screens/Seances.svelte';
import { setProgramDay, setProgramDate } from '../../src/data/program';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 21, 9)); vi.clearAllMocks(); });
afterEach(() => vi.useRealTimers());

const jour = (c: HTMLElement, d: string) => c.querySelector(`[data-day="${d}"]`) as HTMLElement;

it('calendrier du mois : le programme de la semaine, avec ses exceptions ; deux boutons de même taille', async () => {
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-07')).toHaveTextContent('💪'));
  expect(jour(container, '2026-12-14')).not.toHaveTextContent('💪'); // repos exceptionnel
  expect(screen.getByRole('link', { name: '＋ Nouvelle séance' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: "Liste d'exercices" })).toHaveAttribute('href', '#/exercices');
  expect(screen.queryByText(/★/)).toBeNull();
});

it('toucher un jour : choisir la séance pour ce jour seulement', async () => {
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-07')).toHaveTextContent('💪'));
  await fireEvent.click(jour(container, '2026-12-22'));
  const d = await screen.findByRole('dialog');
  expect(d).toHaveTextContent('Mardi 22 décembre');
  await fireEvent.click(within(d).getByRole('button', { name: /Jambes/ }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Ce jour seulement' }));
  expect(setProgramDate).toHaveBeenCalledWith('2026-12-22', 't2');
  await waitFor(() => expect(jour(container, '2026-12-22')).toHaveTextContent('🦵'));
});

it('toucher un jour : régler tous les mardis', async () => {
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-07')).toHaveTextContent('💪'));
  await fireEvent.click(jour(container, '2026-12-08'));
  const d = await screen.findByRole('dialog');
  await fireEvent.click(within(d).getByRole('button', { name: /Pecs/ }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Tous les mardis' }));
  expect(setProgramDay).toHaveBeenCalledWith(1, 't1');
  await waitFor(() => expect(jour(container, '2026-12-15')).toHaveTextContent('💪'));
});
