/** Lit un nombre saisi à la française ("62,5"). Rend null si vide ou illisible. */
export function parseNum(s: string | null | undefined): number | null {
  if (s == null) return null;
  const t = String(s).trim().replace(/\s/g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Affiche un nombre à la française ("62,5"). */
export function fmtNum(n: number | null | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return '';
  return Number(n.toFixed(digits)).toString().replace('.', ',');
}
