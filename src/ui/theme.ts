import type { Theme } from '../lib/types';

const KEY = 'theme';
const THEMES: Theme[] = ['clair', 'sombre', 'rose'];

export function applyTheme(t: Theme): void {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem(KEY, t); } catch { /* stockage indisponible */ }
}

export function initialTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY) as Theme | null;
    if (t && THEMES.includes(t)) return t;
  } catch { /* ignore */ }
  return 'clair';
}
