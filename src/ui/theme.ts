import type { Theme } from '../lib/types';

/** Les thèmes de Fit From 0. `bg` sert aussi de couleur de barre (theme-color). L'icône suit le thème. */
export const THEMES: { key: Theme; label: string; bg: string; dark: boolean }[] = [
  { key: 'marine', label: 'Marine', bg: '#1A2B50', dark: true },
  { key: 'volcan', label: 'Volcan', bg: '#171718', dark: true },
  { key: 'bonbon', label: 'Bonbon', bg: '#F6F5F2', dark: false },
  { key: 'safran', label: 'Safran', bg: '#605B4C', dark: true },
  { key: 'agrumes', label: 'Agrumes', bg: '#F6F5F2', dark: false },
];
export const DEFAUT: Theme = 'marine';
const KEY = 'theme';

/** Thème connu, sinon Marine (les anciens thèmes clair / sombre / rose n'existent plus). */
export function normalizeTheme(t: string | null | undefined): Theme {
  return THEMES.some((x) => x.key === t) ? (t as Theme) : DEFAUT;
}

function setHead(selector: string, attr: string, value: string) {
  document.querySelectorAll(selector).forEach((el) => el.setAttribute(attr, value));
}

export function applyTheme(t: Theme): void {
  const th = THEMES.find((x) => x.key === t) ?? THEMES[0];
  document.documentElement.dataset.theme = th.key;
  // Sur iPhone, l'icône est lue au moment de « Sur l'écran d'accueil » : on la garde à jour pour ce moment-là.
  setHead('link[rel="apple-touch-icon"]', 'href', `icon-${th.key}-180.png`);
  setHead('link[rel="icon"]', 'href', `icon-${th.key}-192.png`);
  setHead('meta[name="theme-color"]', 'content', th.bg);
  setHead('meta[name="apple-mobile-web-app-status-bar-style"]', 'content', th.dark ? 'black-translucent' : 'default');
  try { localStorage.setItem(KEY, th.key); } catch { /* stockage indisponible */ }
}

export function initialTheme(): Theme {
  try { return normalizeTheme(localStorage.getItem(KEY)); } catch { return DEFAUT; }
}
