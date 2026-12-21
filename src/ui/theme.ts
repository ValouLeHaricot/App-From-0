import type { Theme } from '../lib/types';

/** Les thèmes de Fit From 0. `bg` sert aussi de couleur de barre (theme-color). L'icône suit le thème. */
export const THEMES: { key: Theme; label: string; bg: string; dark: boolean }[] = [
  { key: 'volcan', label: 'Volcan', bg: '#3A1208', dark: true },
  { key: 'crepuscule', label: 'Crépuscule', bg: '#2B1240', dark: true },
  { key: 'ocean', label: 'Océan', bg: '#0A1A33', dark: true },
  { key: 'lilas', label: 'Lilas', bg: '#24262C', dark: true },
  { key: 'neon', label: 'Néon', bg: '#0B0B14', dark: true },
  { key: 'foret', label: 'Forêt', bg: '#0E2620', dark: true },
  { key: 'peche', label: 'Pêche', bg: '#FFD9C2', dark: false },
  { key: 'bonbon', label: 'Bonbon', bg: '#FBD3E6', dark: false },
];
/** Anciens thèmes (avant les dégradés) et leur remplaçant. */
const ANCIENS: Record<string, Theme> = { marine: 'lilas', safran: 'volcan', agrumes: 'peche' };
export const DEFAUT: Theme = 'volcan';
const KEY = 'theme';

/** Thème connu (ou son remplaçant pour un ancien thème), sinon Volcan, le thème par défaut. */
export function normalizeTheme(t: string | null | undefined): Theme {
  if (t && ANCIENS[t]) return ANCIENS[t];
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
