import { it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';

const { meStore } = vi.hoisted(() => ({ meStore: { v: null as null | import('svelte/store').Writable<Record<string, unknown> | null> } }));

vi.mock('../../src/data/profiles', async () => { const { writable } = await import('svelte/store'); meStore.v = writable(null); return { me: meStore.v }; });
vi.mock('../../src/data/body', () => ({
  listWeighings: vi.fn(async () => [{ id: 'p1', date: '2026-11-01', kg: 70 }, { id: 'p2', date: '2026-12-10', kg: 66.5 }]),
  listMeasurements: vi.fn(async () => []),
  listPeriods: vi.fn(async () => [{ id: 'r1', debut: '2026-12-03', fin: '2026-12-07' }]),
}));
vi.mock('../../src/data/templates', () => ({ listTemplates: vi.fn(async () => []) }));
vi.mock('../../src/data/sessions', () => ({
  listMySessions: vi.fn(async () => [{ id: 's1', nom: 'Pecs', debut: new Date(2026, 11, 12, 10).toISOString(), fin: new Date(2026, 11, 12, 11).toISOString(), series: [], partagee: false, user_id: 'u1', template_id: null }]),
}));

import Suivi from '../../src/screens/Suivi.svelte';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 20, 9));
});

it('profil homme : pas de règles', async () => {
  meStore.v!.set({ id: 'u1', prenom: 'Léo', sexe: 'homme', poids_depart: 70, poids_objectif: 62 });
  const { container } = render(Suivi);
  expect(await screen.findByText('Pecs')).toBeInTheDocument();
  expect(screen.queryByText('Règles')).toBeNull();
  expect(container.querySelectorAll('[data-regles]')).toHaveLength(0);
  vi.useRealTimers();
});

it('profil femme : 5 jours de règles, la séance du 12, et le reste à perdre', async () => {
  meStore.v!.set({ id: 'u1', prenom: 'Jade', sexe: 'femme', poids_depart: 70, poids_objectif: 62 });
  const { container } = render(Suivi);
  expect(await screen.findByText('Pecs')).toBeInTheDocument();
  expect(screen.getByText('Règles')).toBeInTheDocument();
  expect(container.querySelectorAll('[data-regles]')).toHaveLength(5);
  expect(container.querySelector('[data-seance]')?.getAttribute('data-day')).toBe('2026-12-12');
  expect(screen.getByText('Reste 4,5 kg')).toBeInTheDocument();
  vi.useRealTimers();
});
