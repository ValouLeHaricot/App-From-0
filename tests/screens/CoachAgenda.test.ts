import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';

vi.mock('../../src/data/coaching', () => ({
  listClients: vi.fn(async () => [
    { membre: { id: 'b', prenom: 'Inès', photo_url: null }, statut: 'accepte', cree_le: '' },
    { membre: { id: 'c', prenom: 'Hugo', photo_url: null }, statut: 'accepte', cree_le: '' },
    { membre: { id: 'x', prenom: 'Lucas', photo_url: null }, statut: 'en_attente', cree_le: '' },
  ]),
}));
vi.mock('../../src/data/templates', () => ({
  listTemplates: vi.fn(async () => [{ id: 'tj', nom: 'Jambes', emoji: '🦵', exercices: [] }, { id: 'tc', nom: 'Du coach', emoji: '🔥', exercices: [], coach: true }]),
  listTemplatesPour: vi.fn(async (c: string) => (c === 'c' ? [{ id: 'tp', nom: 'Spécial Hugo', emoji: '⭐', exercices: [], pour: 'c' }] : [])),
}));
vi.mock('../../src/data/rdv', async (orig) => ({
  ...(await orig<typeof import('../../src/data/rdv')>()),
  listRdvCoach: vi.fn(async () => [{ id: 'r1', coach_id: 'moi', client_id: 'b', debut: new Date(2026, 11, 22, 18, 0).toISOString(), duree_min: 45, genre: 'accompagnement', modele_id: null, note: 'Bilan du mois' }]),
  creerRdv: vi.fn(async (r) => ({ id: 'r2', coach_id: 'moi', ...r })),
  supprimerRdv: vi.fn(async () => undefined),
}));

import CoachAgenda from '../../src/screens/CoachAgenda.svelte';
import { creerRdv, supprimerRdv } from '../../src/data/rdv';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 22, 9)); vi.clearAllMocks(); });
afterEach(() => vi.useRealTimers());
const jour = (c: HTMLElement, d: string) => c.querySelector(`[data-day="${d}"]`) as HTMLElement;

it('les rendez-vous du jour, avec l’heure, le client et le type', async () => {
  const { container } = render(CoachAgenda);
  expect(await screen.findByText('Bilan du mois')).toBeInTheDocument();
  expect(document.body).toHaveTextContent('18:00');
  expect(document.body).toHaveTextContent('18:45');
  expect(document.body).toHaveTextContent('Inès');
  expect(document.body).toHaveTextContent('🤝 Accompagnement');
  expect(jour(container, '2026-12-22')).toHaveTextContent('📅');
  await fireEvent.click(jour(container, '2026-12-23'));
  expect(screen.getByText('Aucun rendez-vous ce jour-là.')).toBeInTheDocument();
});

it('poser une séance à une heure avec un client', async () => {
  const { container } = render(CoachAgenda);
  await screen.findByText('Bilan du mois');
  await fireEvent.click(jour(container, '2026-12-28'));
  await fireEvent.click(await screen.findByRole('button', { name: '＋ Nouveau rendez-vous' }));
  const d = screen.getByRole('dialog', { name: 'Nouveau rendez-vous' });
  expect(within(d).queryByRole('button', { name: /Lucas/ })).toBeNull(); // pas encore client
  expect(within(d).queryByRole('button', { name: /Du coach/ })).toBeNull();
  await fireEvent.click(within(d).getByRole('button', { name: 'Enregistrer' }));
  expect(within(d).getByText('Choisis un client.')).toBeInTheDocument();
  await fireEvent.click(within(d).getByRole('button', { name: /Hugo/ }));
  await fireEvent.input(within(d).getByLabelText('Heure'), { target: { value: '07:30' } });
  await fireEvent.click(within(d).getByRole('button', { name: '45 min' }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Enregistrer' }));
  expect(within(d).getByText('Choisis une séance.')).toBeInTheDocument();
  expect(await within(d).findByRole('button', { name: /Spécial Hugo/ })).toBeInTheDocument(); // ses séances à lui
  await fireEvent.click(within(d).getByRole('button', { name: /Jambes/ }));
  await fireEvent.click(within(d).getByRole('button', { name: 'Enregistrer' }));
  await waitFor(() => expect(creerRdv).toHaveBeenCalledWith({ client_id: 'c', debut: new Date(2026, 11, 28, 7, 30).toISOString(), duree_min: 45, genre: 'seance', modele_id: 'tj', note: null }));
  expect(await screen.findByText('🦵 Jambes')).toBeInTheDocument();
  expect(jour(container, '2026-12-28')).toHaveTextContent('📅');
});

it('annuler un rendez-vous', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  render(CoachAgenda);
  await fireEvent.click(await screen.findByRole('button', { name: 'Annuler le rendez-vous de 18:00' }));
  expect(supprimerRdv).toHaveBeenCalledWith('r1');
  await waitFor(() => expect(screen.queryByText('Bilan du mois')).toBeNull());
});
