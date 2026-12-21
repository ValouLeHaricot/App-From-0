import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import PrPopupHote from './PrPopupHote.svelte';

afterEach(() => vi.useRealTimers());

it("se ferme seul après 2,5 s même si l'écran se rafraîchit (minuteur de repos)", async () => {
  vi.useFakeTimers();
  const onclose = vi.fn();
  const r = render(PrPopupHote, { onclose });
  for (let i = 0; i < 5; i++) { await r.rerender({ onclose, tick: i }); vi.advanceTimersByTime(500); }
  expect(onclose).toHaveBeenCalledTimes(1);
});

it('se ferme au toucher, y compris à côté de la carte', async () => {
  const onclose = vi.fn();
  render(PrPopupHote, { onclose });
  await fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
  expect(onclose).toHaveBeenCalledTimes(1);
});
