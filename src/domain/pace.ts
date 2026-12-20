/** Allure en secondes par km, ou null si distance ou durée manquante. */
export function paceSecPerKm(distance_m: number, duree_s: number): number | null {
  if (!(distance_m > 0) || !(duree_s > 0)) return null;
  return duree_s / (distance_m / 1000);
}

export function formatPace(s: number): string {
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} /km`;
}

export function formatDuree(s: number): string {
  const t = Math.round(s);
  if (t < 60) return `${t} s`;
  if (t < 3600) return `${Math.round(t / 60)} min`;
  const h = Math.floor(t / 3600);
  const m = Math.round((t % 3600) / 60);
  return `${h} h ${String(m).padStart(2, '0')}`;
}

/** "1:30" ou "12:05" pour un minuteur. */
export function formatChrono(s: number): string {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export function formatDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',')} km` : `${m} m`;
}
