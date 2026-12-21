/** Calculs du recadrage d'une photo : un cadre fixe, la photo déplacée et zoomée dessous. */
export type Vue = { x: number; y: number; zoom: number };
export type Taille = { w: number; h: number };
export const ZOOM_MAX = 4;

/** Taille du cadre à l'écran : `format` = largeur / hauteur (null = format de la photo). */
export function cadre(largeur: number, format: number | null, iw: number, ih: number): Taille {
  const f = format ?? iw / ih;
  return { w: largeur, h: Math.round(largeur / f) };
}

/** Échelle de la photo à l'écran : elle couvre juste le cadre au zoom 1. */
export function echelle(c: Taille, iw: number, ih: number, zoom: number): number {
  return Math.max(c.w / iw, c.h / ih) * zoom;
}

/** Garde le zoom entre 1 et 4 et la photo collée aux bords du cadre (jamais de vide). */
export function borner(v: Vue, c: Taille, iw: number, ih: number): Vue {
  const zoom = Math.min(ZOOM_MAX, Math.max(1, v.zoom));
  const s = echelle(c, iw, ih, zoom);
  const minX = c.w - iw * s, minY = c.h - ih * s;
  const x = Math.min(0, Math.max(minX, v.x)), y = Math.min(0, Math.max(minY, v.y));
  return { x: x + 0, y: y + 0, zoom };
}

/** Zone de la photo d'origine (en pixels) visible dans le cadre. */
export function zoneSource(v: Vue, c: Taille, iw: number, ih: number): { sx: number; sy: number; sw: number; sh: number } {
  const s = echelle(c, iw, ih, v.zoom);
  const r = (n: number) => Math.round(n) + 0; // + 0 : pas de « -0 »
  return { sx: r(-v.x / s), sy: r(-v.y / s), sw: r(c.w / s), sh: r(c.h / s) };
}
