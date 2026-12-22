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
  expect(screen.getByRole('link', { name: 'Agenda' })).toHaveAttribute('href', '#/coach');
  expect(screen.getAllByRole('link')).toHaveLength(2); // seulement Agenda et Clients
  expect(screen.queryByRole('link', { name: 'Démarrer' })).toBeNull();
});

import { fireEvent } from '@testing-library/svelte';
import { vi } from 'vitest';

it('sans espace coach : pas de poignée', () => {
  render(BottomNav, { current: 'accueil' });
  expect(screen.queryByRole('button', { name: /Glisser vers le haut/ })).toBeNull();
});

it('coach : le nom de l’autre espace est collé dans le menu, un toucher y mène', async () => {
  location.hash = '#/';
  render(BottomNav, { current: 'accueil', espace: 'perso' });
  const nav = screen.getByRole('navigation', { name: 'Menu principal' });
  const b = screen.getByRole('button', { name: 'Glisser vers le haut : espace coach' });
  expect(nav).toContainElement(b);
  await fireEvent.click(b);
  expect(location.hash).toBe('#/coach');
});

it('coach : tirer tout le menu vers le haut fait monter la page puis change d’espace', async () => {
  vi.useFakeTimers();
  location.hash = '#/';
  const feuille = document.createElement('div');
  feuille.appendChild(document.createElement('div'));
  document.body.appendChild(feuille);
  const ondrag = vi.fn();
  render(BottomNav, { current: 'accueil', espace: 'perso', feuille, ondrag });
  const lien = screen.getByRole('link', { name: 'Séances' });
  await fireEvent.pointerDown(lien, { pointerId: 1, clientX: 100, clientY: 700 });
  await fireEvent.pointerMove(lien, { pointerId: 1, clientX: 102, clientY: 690 });
  expect(ondrag).toHaveBeenCalledWith(true);
  expect(feuille.classList.contains('glisse')).toBe(true);
  await fireEvent.pointerMove(lien, { pointerId: 1, clientX: 102, clientY: 300 });
  expect(feuille.style.transform).toBe('translateY(-400px)');
  await fireEvent.pointerUp(lien, { pointerId: 1, clientX: 102, clientY: 300 });
  // le relâchement n'ouvre pas l'onglet sous le doigt
  const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
  lien.dispatchEvent(clic);
  expect(clic.defaultPrevented).toBe(true);
  vi.advanceTimersByTime(400);
  expect(location.hash).toBe('#/coach');
  expect(ondrag).toHaveBeenLastCalledWith(false);
  vi.useRealTimers();
});

it('coach : un simple toucher sur un onglet reste un toucher', async () => {
  const feuille = document.createElement('div');
  const ondrag = vi.fn();
  render(BottomNav, { current: 'accueil', espace: 'perso', feuille, ondrag });
  const lien = screen.getByRole('link', { name: 'Séances' });
  await fireEvent.pointerDown(lien, { pointerId: 2, clientX: 100, clientY: 700 });
  await fireEvent.pointerMove(lien, { pointerId: 2, clientX: 101, clientY: 697 });
  await fireEvent.pointerUp(lien, { pointerId: 2, clientX: 101, clientY: 697 });
  const clic = new MouseEvent('click', { bubbles: true, cancelable: true });
  lien.dispatchEvent(clic);
  expect(clic.defaultPrevented).toBe(false);
  expect(ondrag).not.toHaveBeenCalled();
});
