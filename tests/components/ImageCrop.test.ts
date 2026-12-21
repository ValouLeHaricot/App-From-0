import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import ImageCrop from '../../src/components/ImageCrop.svelte';

it('propose les formats et se ferme sans photo si on annule', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  const onfini = vi.fn();
  render(ImageCrop, { fichier: new Blob(['x'], { type: 'image/jpeg' }), onfini });
  expect(screen.getByRole('dialog', { name: 'Recadrer la photo' })).toBeTruthy();
  for (const f of ['Original', 'Carré', '4:5', '16:9']) expect(screen.getByRole('button', { name: f })).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Carré' }));
  expect(screen.getByRole('button', { name: 'Carré' })).toHaveClass('on');
  await fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
  expect(onfini).toHaveBeenCalledWith(null);
});
