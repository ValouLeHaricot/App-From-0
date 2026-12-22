import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';

vi.mock('../../src/data/templates', () => ({
  listTemplates: vi.fn(async () => [{ id: 't1', nom: 'Jambes', emoji: '🦵', exercices: [] }]),
  duplicateTemplate: vi.fn(),
  deleteTemplate: vi.fn(async () => undefined),
}));
vi.mock('../../src/data/program', () => ({ getProgram: vi.fn(async () => Array(7).fill(null)), getProgramDates: vi.fn(async () => new Map()), getProgramSeries: vi.fn(async () => new Map()), getProgramDetails: vi.fn(async () => new Map()), setIndispo: vi.fn() }));

vi.mock('../../src/data/rdv', async (orig) => ({ ...(await orig<typeof import('../../src/data/rdv')>()), listRdvClient: vi.fn(async () => []) }));
import Seances from '../../src/screens/Seances.svelte';
import { deleteTemplate } from '../../src/data/templates';

it('la poubelle supprime la séance après une seconde touche', async () => {
  render(Seances);
  await fireEvent.click(await screen.findByRole('button', { name: 'Supprimer Jambes' }));
  expect(deleteTemplate).not.toHaveBeenCalled();
  await fireEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression de Jambes' }));
  await waitFor(() => expect(deleteTemplate).toHaveBeenCalledWith('t1'));
  expect(screen.getByText('🦵')).toBeInTheDocument();
});
