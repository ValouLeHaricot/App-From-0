import type { Period } from '../lib/types';
import { isoDay } from './week';

export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

/** Semaines du mois (lundi en premier), cases vides = null. */
export function monthGrid(year: number, month0: number): (string | null)[][] {
  const first = new Date(year, month0, 1);
  const n = new Date(year, month0 + 1, 0).getDate();
  const cells: (string | null)[] = Array((first.getDay() + 6) % 7).fill(null);
  for (let d = 1; d <= n; d++) cells.push(isoDay(new Date(year, month0, d)));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Jours du mois couverts par des périodes (une période sans fin va jusqu'à aujourd'hui). */
export function daysInPeriods(periods: Period[], year: number, month0: number): Set<string> {
  const out = new Set<string>();
  const start = isoDay(new Date(year, month0, 1));
  const end = isoDay(new Date(year, month0 + 1, 0));
  const today = isoDay(new Date());
  for (const p of periods) {
    const fin = p.fin ?? today;
    const [y, m, d] = p.debut.split('-').map(Number);
    for (let cur = new Date(y, m - 1, d); ; cur.setDate(cur.getDate() + 1)) {
      const k = isoDay(cur);
      if (k > fin || k > end) break;
      if (k >= start) out.add(k);
    }
  }
  return out;
}
