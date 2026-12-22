import { it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import BottomNav from '../../src/components/BottomNav.svelte';

it('espace perso : les 5 onglets habituels', () => {
  render(BottomNav, { current: 'accueil' });
  expect(screen.getByRole('link', { name: 'Démarrer' })).toBeInTheDocument();
});

it('espace coach : ses propres onglets', () => {
  render(BottomNav, { current: 'coach-clients' });
  expect(screen.getByRole('link', { name: 'Clients' })).toHaveAttribute('aria-current', 'page');
  for (const n of ['Tableau', 'Agenda', 'Nutrition']) expect(screen.getByRole('link', { name: n })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Démarrer' })).toBeNull();
});
