import { it, expect } from 'vitest';
import { applyTheme, initialTheme } from '../../src/ui/theme';

it('applyTheme pose data-theme et le garde', () => {
  applyTheme('rose');
  expect(document.documentElement.dataset.theme).toBe('rose');
  expect(initialTheme()).toBe('rose');
});
it('thème clair par défaut', () => {
  localStorage.clear();
  expect(initialTheme()).toBe('clair');
});
