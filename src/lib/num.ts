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

/** Lit une durée "1:30", "1:02:03" ou "45" (secondes). Rend null si vide ou illisible. */
export function parseChrono(s: string | null | undefined): number | null {
  if (s == null || !String(s).trim()) return null;
  const parts = String(s).trim().split(':');
  if (parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  return parts.reduce((acc, p) => acc * 60 + Number(p), 0);
}
