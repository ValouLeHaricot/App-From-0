import { it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import RestTimer from '../../src/components/RestTimer.svelte';

afterEach(() => vi.useRealTimers());

it("se base sur l'heure de fin : juste après une mise en veille, affiche 0:00 et vibre une fois", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 20, 10, 0, 0));
  const vibrate = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  const onend = vi.fn();
  render(RestTimer, { endAt: Date.now() + 90_000, onend });
  expect(screen.getByRole('timer')).toHaveTextContent('1:30');
  vi.setSystemTime(new Date(2026, 11, 20, 10, 1, 35)); // l'écran était en veille : aucun tick entre-temps
  await vi.advanceTimersByTimeAsync(300);
  expect(screen.getByRole('timer')).toHaveTextContent('0:00');
  await vi.advanceTimersByTimeAsync(2000);
  expect(vibrate).toHaveBeenCalledTimes(1);
  expect(onend).toHaveBeenCalledTimes(1);
});
