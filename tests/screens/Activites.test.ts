import { it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Activites from '../../src/screens/Activites.svelte';

it('liste des autres activités, et saisie d’une activité déjà faite', () => {
  render(Activites);
  expect(screen.getByRole('link', { name: /Natation/ })).toHaveAttribute('href', '#/activite/natation');
  expect(screen.getByRole('link', { name: /Randonnée/ })).toHaveAttribute('href', '#/activite/randonnee');
  expect(screen.getByRole('link', { name: /déjà faite/ })).toHaveAttribute('href', '#/course');
});
