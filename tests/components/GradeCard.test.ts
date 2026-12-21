import { it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import GradeCard from '../../src/components/GradeCard.svelte';

it('montre le grade, les points et ce qui manque pour le suivant', () => {
  render(GradeCard, { pts: 450 });
  expect(screen.getByText('Argent')).toBeInTheDocument();
  expect(screen.getByText('450 pts')).toBeInTheDocument();
  expect(screen.getByText('Encore 550 pts pour Or')).toBeInTheDocument();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '21');
});

it('au grade maximum', () => {
  render(GradeCard, { pts: 12000 });
  expect(screen.getByText('Légende')).toBeInTheDocument();
  expect(screen.getByText('Grade maximum atteint')).toBeInTheDocument();
});
