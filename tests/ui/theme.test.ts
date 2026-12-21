import { it, expect, beforeEach } from 'vitest';
import { applyTheme, initialTheme, normalizeTheme, THEMES } from '../../src/ui/theme';

beforeEach(() => {
  localStorage.clear();
  document.head.innerHTML = '<link rel="apple-touch-icon" href="icon-marine-180.png"><link rel="icon" href="icon-marine-192.png"><meta name="theme-color" content="#000">';
});

it('applyTheme pose data-theme et le garde', () => {
  applyTheme('ocean');
  expect(document.documentElement.dataset.theme).toBe('ocean');
  expect(initialTheme()).toBe('ocean');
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
  expect(normalizeTheme('neon')).toBe('neon');
  expect(THEMES.map((t) => t.key)).toEqual(['volcan', 'crepuscule', 'ocean', 'lilas', 'neon', 'foret', 'peche', 'bonbon']);
});

it('les anciens thèmes passent à leur remplaçant en dégradé', () => {
  expect(normalizeTheme('marine')).toBe('lilas');
  expect(normalizeTheme('safran')).toBe('volcan');
  expect(normalizeTheme('agrumes')).toBe('peche');
  localStorage.setItem('theme', 'marine');
  expect(initialTheme()).toBe('lilas');
});
