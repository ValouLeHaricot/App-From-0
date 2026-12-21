import { it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import DateField from '../../src/components/DateField.svelte';

it('affiche la date en français et suit la saisie', async () => {
  render(DateField, { value: '2025-12-21', label: 'Date' });
  expect(screen.getByTestId('date-affichee')).toHaveTextContent('dim. 21 déc. 2025');
  await fireEvent.input(screen.getByLabelText('Date'), { target: { value: '2025-12-25' } });
  expect(screen.getByTestId('date-affichee')).toHaveTextContent('jeu. 25 déc. 2025');
});

it("sans l'année quand c'est l'année en cours", () => {
  const an = new Date().getFullYear();
  render(DateField, { value: `${an}-03-02`, label: 'Date' });
  expect(screen.getByTestId('date-affichee').textContent).toMatch(/^\S+ 2 mars$/);
});

it('sans date : texte d’attente', () => {
  render(DateField, { value: '', label: 'Fin', vide: 'Pas de fin' });
  expect(screen.getByTestId('date-affichee')).toHaveTextContent('Pas de fin');
});
