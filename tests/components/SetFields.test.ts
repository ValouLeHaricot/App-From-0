import { render, screen } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import SetFields from '../../src/components/SetFields.svelte';

// Un champ hors de .champ garde width: 100% et écrase ses voisins.
it.each(['reps_poids', 'poids_du_corps'] as const)('partage la ligne entre reps, max et kg (%s)', (type) => {
  render(SetFields, { type, value: { reps: 8, reps_max: 12, poids: 60, duree_s: null, distance_m: null }, n: 1, fourchette: true, onchange: () => {} });
  for (const nom of ['Reps S1', 'Reps max S1', 'Kg S1']) expect(screen.getByLabelText(nom).parentElement).toHaveClass('champ');
});
