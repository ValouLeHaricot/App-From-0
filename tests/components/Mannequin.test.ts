import { it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Mannequin from '../../src/components/Mannequin.svelte';

it('colore les zones selon les séries de la semaine et liste les muscles oubliés', async () => {
  const { container } = render(Mannequin, { series: new Map([['Pectoraux', 12], ['Biceps', 2]]) });
  const pecs = container.querySelectorAll('[data-muscles~="Pectoraux"]');
  expect(pecs.length).toBeGreaterThan(0);
  pecs.forEach((p) => expect(p.getAttribute('data-niveau')).toBe('3'));
  expect(container.querySelector('[data-muscles~="Biceps"]')?.getAttribute('data-niveau')).toBe('1');
  expect(container.querySelector('[data-muscles~="Mollets"]')?.getAttribute('data-niveau')).toBe('0');
  expect(screen.getByText(/Pas encore travaillé/).parentElement).toHaveTextContent('Mollets');
  expect(screen.getByText(/Pas encore travaillé/).parentElement).not.toHaveTextContent('Pectoraux');
  await fireEvent.click(pecs[0]);
  expect(screen.getByText('Pectoraux : 12 séries')).toBeInTheDocument();
});

it('mode fiche exercice : seuls les muscles visés sont allumés', () => {
  const { container } = render(Mannequin, { cibles: ['Quadriceps'] });
  expect(container.querySelector('[data-muscles~="Quadriceps"]')?.getAttribute('data-niveau')).toBe('3');
  expect(container.querySelector('[data-muscles~="Pectoraux"]')?.getAttribute('data-niveau')).toBe('0');
  expect(screen.queryByText(/Pas encore travaillé/)).toBeNull();
});

it('profil femme : silhouette féminine avec cheveux, mêmes muscles cliquables', () => {
  const { container } = render(Mannequin, { cibles: ['Pectoraux'], sexe: 'femme' });
  expect(container.querySelectorAll('[data-cheveux]')).toHaveLength(2);
  expect(container.querySelector('[data-muscles~="Pectoraux"]')?.getAttribute('data-niveau')).toBe('3');
  expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe('Muscles, vue de face');
});

it('profil homme : pas de cheveux', () => {
  const { container } = render(Mannequin, { cibles: ['Pectoraux'], sexe: 'homme' });
  expect(container.querySelectorAll('[data-cheveux]')).toHaveLength(0);
});
