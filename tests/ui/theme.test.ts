import { it, expect, beforeEach } from 'vitest';
import { applyTheme, initialTheme, normalizeTheme, THEMES } from '../../src/ui/theme';

beforeEach(() => {
  localStorage.clear();
  document.head.innerHTML = '<link rel="apple-touch-icon" href="icon-marine-180.png"><link rel="icon" href="icon-marine-192.png"><meta name="theme-color" content="#000">';
});

it('applyTheme pose data-theme et le garde', () => {
  applyTheme('safran');
  expect(document.documentElement.dataset.theme).toBe('safran');
  expect(initialTheme()).toBe('safran');
});

it("l'icône de l'app et la couleur de barre suivent le thème", () => {
  applyTheme('bonbon');
  expect(document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href')).toBe('icon-bonbon-180.png');
  expect(document.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe('icon-bonbon-192.png');
  expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(THEMES.find((t) => t.key === 'bonbon')!.bg);
});

it('Volcan par défaut, et les thèmes inconnus deviennent Volcan', () => {
  expect(initialTheme()).toBe('volcan');
  expect(normalizeTheme('rose')).toBe('volcan');
  expect(normalizeTheme('clair')).toBe('volcan');
  expect(normalizeTheme('marine')).toBe('marine');
  expect(normalizeTheme('agrumes')).toBe('agrumes');
  expect(THEMES.map((t) => t.key)).toEqual(['volcan', 'marine', 'bonbon', 'safran', 'agrumes']);
});
