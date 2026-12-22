import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';

vi.mock('../../src/lib/supabase', () => ({ myId: vi.fn(async () => 'moi'), supabase: {} }));
vi.mock('../../src/data/templates', () => ({
  listTemplates: vi.fn(async () => [{ id: 'tc', nom: 'Full body', emoji: '🔥', exercices: [] }]),
  listTemplatesPour: vi.fn(async () => [{ id: 'tp', nom: 'Jambes d’Inès', emoji: '🦵', exercices: [], pour: 'b' }]),
}));
vi.mock('../../src/data/program', () => ({
  // Inès : séance chaque lundi (sa séance à elle), indisponible le 23, Full body posé par moi le 26.
  getProgram: vi.fn(async () => ['tb', null, null, null, null, null, null]),
  getProgramDetails: vi.fn(async () => new Map([
    ['2026-12-23', { valeur: null, indispo: true, coach_id: null }],
    ['2026-12-26', { valeur: 'tc', indispo: false, coach_id: 'moi' }],
  ])),
  poserChezClient: vi.fn(async () => undefined),
  retirerChezClient: vi.fn(async () => undefined),
}));

import ProgrammeClient from '../../src/components/coach/ProgrammeClient.svelte';
import { poserChezClient, retirerChezClient, getProgram } from '../../src/data/program';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 22, 9)); vi.clearAllMocks(); });
afterEach(() => vi.useRealTimers());
const jour = (c: HTMLElement, d: string) => c.querySelector(`[data-day="${d}"]`) as HTMLElement;

it('le planning du client : ses séances, ses indisponibilités, ce que j\'ai posé', async () => {
  const { container } = render(ProgrammeClient, { client: 'b', prenom: 'Inès' });
  await waitFor(() => expect(jour(container, '2026-12-23')).toHaveTextContent('🚫'));
  expect(getProgram).toHaveBeenCalledWith('b');
  expect(jour(container, '2026-12-21')).toHaveTextContent('🏋️');
  expect(jour(container, '2026-12-26')).toHaveTextContent('🔥');
  expect(jour(container, '2026-12-26')).toHaveClass('marque');

  await fireEvent.click(jour(container, '2026-12-23'));
  expect(await screen.findByRole('dialog')).toHaveTextContent("Inès n'est pas disponible");
  await fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
  await fireEvent.click(jour(container, '2026-12-28'));
  expect(await screen.findByRole('dialog')).toHaveTextContent('Inès a déjà prévu');
  await fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
});

it('placer une séance sur un jour libre, retirer ce que j\'ai posé', async () => {
  const { container } = render(ProgrammeClient, { client: 'b', prenom: 'Inès' });
  await waitFor(() => expect(jour(container, '2026-12-23')).toHaveTextContent('🚫'));
  await fireEvent.click(jour(container, '2026-12-24'));
  let d = await screen.findByRole('dialog');
  expect(within(d).getByRole('button', { name: 'Placer pour Inès' })).toBeDisabled();
  await fireEvent.click(within(d).getByRole('button', { name: /Full body/ }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Placer pour Inès' }));
  expect(poserChezClient).toHaveBeenCalledWith('b', '2026-12-24', 'tc');
  await waitFor(() => expect(jour(container, '2026-12-24')).toHaveTextContent('🔥'));

  await fireEvent.click(jour(container, '2026-12-26'));
  d = await screen.findByRole('dialog');
  await fireEvent.click(within(d).getByRole('button', { name: 'Retirer' }));
  expect(retirerChezClient).toHaveBeenCalledWith('b', '2026-12-26');
  await waitFor(() => expect(jour(container, '2026-12-26')).not.toHaveTextContent('🔥'));
});

it('ses séances personnalisées : la liste, la création, et en tête au moment de placer', async () => {
  const { container } = render(ProgrammeClient, { client: 'b', prenom: 'Inès' });
  expect(await screen.findByRole('link', { name: /Jambes d’Inès/ })).toHaveAttribute('href', '#/coach/client/b/seance/tp');
  expect(screen.getByRole('link', { name: '＋ Nouvelle séance pour Inès' })).toHaveAttribute('href', '#/coach/client/b/seance/nouvelle');
  await fireEvent.click(jour(container, '2026-12-24'));
  const d = await screen.findByRole('dialog');
  expect(d).toHaveTextContent(/Ses séances.*Jambes d’Inès.*Mes séances.*Full body/);
  await fireEvent.click(within(d).getByRole('button', { name: /Jambes d’Inès/ }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Placer pour Inès' }));
  expect(poserChezClient).toHaveBeenCalledWith('b', '2026-12-24', 'tp');
});
