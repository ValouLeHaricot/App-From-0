import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';

vi.mock('../../src/data/templates', () => ({
  listTemplates: vi.fn(async () => [{ id: 't1', nom: 'Pecs', emoji: '💪', exercices: [] }, { id: 't2', nom: 'Jambes', emoji: '🦵', exercices: [] },
    { id: 'tc', nom: 'Full body coach', emoji: '🔥', exercices: [], coach: true }]),
  duplicateTemplate: vi.fn(), deleteTemplate: vi.fn(),
}));
vi.mock('../../src/data/program', () => ({
  getProgram: vi.fn(async () => ['t1', null, null, null, null, null, null]),
  getProgramDates: vi.fn(async () => new Map<string, string | null>([['2026-12-14', null], ['2026-12-23', 'tc']])),
  setProgramDay: vi.fn(async () => undefined),
  setProgramDate: vi.fn(async () => undefined),
  clearProgramDate: vi.fn(async () => undefined),
  getProgramSeries: vi.fn(async () => new Map()),
  setProgramSeries: vi.fn(async () => undefined),
  deleteProgramSeries: vi.fn(async () => undefined),
  getProgramDetails: vi.fn(async () => new Map([['2026-12-14', { valeur: null, indispo: true, coach_id: null }], ['2026-12-23', { valeur: 'tc', indispo: false, coach_id: 'c1' }]])),
  setIndispo: vi.fn(async () => undefined),
}));

vi.mock('../../src/data/rdv', async (orig) => ({
  ...(await orig<typeof import('../../src/data/rdv')>()),
  listRdvClient: vi.fn(async () => [
    { id: 'r1', coach_id: 'c1', client_id: 'moi', debut: new Date(2026, 11, 23, 18, 0).toISOString(), duree_min: 60, genre: 'seance', modele_id: 'tc', note: null },
    { id: 'r2', coach_id: 'c1', client_id: 'moi', debut: new Date(2026, 11, 26, 9, 30).toISOString(), duree_min: 30, genre: 'accompagnement', modele_id: null, note: 'Bilan' },
  ]),
}));

import Seances from '../../src/screens/Seances.svelte';
import { setIndispo, setProgramDay, setProgramDate, setProgramSeries, deleteProgramSeries, getProgramDates, getProgramSeries } from '../../src/data/program';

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

it('une activité dans le planning', async () => {
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-07')).toHaveTextContent('💪'));
  await fireEvent.click(jour(container, '2026-12-22'));
  const d = await screen.findByRole('dialog');
  await fireEvent.click(within(d).getByRole('button', { name: /Natation/ }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Ce jour seulement' }));
  expect(setProgramDate).toHaveBeenCalledWith('2026-12-22', 'act:natation');
  await waitFor(() => expect(jour(container, '2026-12-22')).toHaveTextContent('🏊'));
});

it('supprimer un jour en un tap', async () => {
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-07')).toHaveTextContent('💪'));
  await fireEvent.click(jour(container, '2026-12-07'));
  await fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Supprimer ce jour' }));
  expect(setProgramDate).toHaveBeenCalledWith('2026-12-07', null);
  await waitFor(() => expect(jour(container, '2026-12-07')).not.toHaveTextContent('💪'));
});

it('répéter sur une période : chaque semaine du 22 décembre au 12 janvier', async () => {
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-07')).toHaveTextContent('💪'));
  await fireEvent.click(jour(container, '2026-12-22'));
  const d = await screen.findByRole('dialog');
  await fireEvent.click(within(d).getByRole('button', { name: /Natation/ }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Répéter sur une période' }));
  expect(within(d).getByLabelText('Du')).toHaveValue('2026-12-22');
  await fireEvent.input(within(d).getByLabelText('Au'), { target: { value: '2027-01-12' } });
  await fireEvent.click(within(d).getByRole('button', { name: 'Chaque semaine' }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Créer la récurrence' }));
  expect(setProgramSeries).toHaveBeenCalledWith(['2026-12-22', '2026-12-29', '2027-01-05', '2027-01-12'], 'act:natation', expect.any(String));
  await waitFor(() => expect(jour(container, '2026-12-29')).toHaveTextContent('🏊'));
});

it('supprimer toute une récurrence', async () => {
  vi.mocked(getProgramDates).mockResolvedValueOnce(new Map([['2026-12-23', 't2'], ['2026-12-30', 't2']]));
  vi.mocked(getProgramSeries).mockResolvedValueOnce(new Map([['2026-12-23', 'S1'], ['2026-12-30', 'S1']]));
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-30')).toHaveTextContent('🦵'));
  await fireEvent.click(jour(container, '2026-12-23'));
  await fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Supprimer toute la récurrence (2 jours)' }));
  expect(deleteProgramSeries).toHaveBeenCalledWith('S1');
  await waitFor(() => expect(jour(container, '2026-12-30')).not.toHaveTextContent('🦵'));
});

it('jour indisponible et séance posée par le coach', async () => {
  const { container } = render(Seances);
  await waitFor(() => expect(jour(container, '2026-12-14')).toHaveTextContent('🚫'));
  expect(jour(container, '2026-12-23')).toHaveTextContent('🔥');
  expect(screen.queryByRole('link', { name: /Full body coach/ })).toBeNull(); // pas dans ma liste de séances
  await fireEvent.click(jour(container, '2026-12-23'));
  let d = await screen.findByRole('dialog');
  expect(d).toHaveTextContent('Prévu par ton coach');
  expect(within(d).getByRole('button', { name: /Full body coach/ })).toHaveAttribute('aria-pressed', 'true');
  await fireEvent.click(within(d).getByRole('button', { name: 'Fermer' }));
  await fireEvent.click(jour(container, '2026-12-29'));
  d = await screen.findByRole('dialog');
  expect(within(d).queryByRole('button', { name: /Full body coach/ })).toBeNull();
  await fireEvent.click(within(d).getByRole('button', { name: '🚫 Indisponible' }));
  expect(within(d).queryByRole('button', { name: /Tous les/ })).toBeNull();
  await fireEvent.click(within(d).getByRole('button', { name: 'Ce jour seulement' }));
  expect(setIndispo).toHaveBeenCalledWith('2026-12-29');
  await waitFor(() => expect(jour(container, '2026-12-29')).toHaveTextContent('🚫'));
});

it('les rendez-vous posés par mon coach : dans le calendrier et dans le jour, avec l’heure', async () => {
  const { container } = render(Seances);
  const j26 = () => container.querySelector('[data-day="2026-12-26"]') as HTMLElement;
  await waitFor(() => expect(j26()).toHaveTextContent('📅'));
  await fireEvent.click(j26());
  const d = await screen.findByRole('dialog');
  expect(d).toHaveTextContent('09:30 – 10:00');
  expect(d).toHaveTextContent('🤝 Accompagnement avec ton coach');
  expect(d).toHaveTextContent('Bilan');
  await fireEvent.click(within(d).getByRole('button', { name: 'Fermer' }));
  await fireEvent.click(container.querySelector('[data-day="2026-12-23"]') as HTMLElement);
  expect(await screen.findByRole('dialog')).toHaveTextContent('18:00 – 19:00🔥 Séance avec ton coach : Full body coach');
});
