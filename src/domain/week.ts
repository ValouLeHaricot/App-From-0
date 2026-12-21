import type { WeekProgram } from '../lib/types';

export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

/** Lundi = 0 … dimanche = 6, à l'heure locale. */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function todayTemplateId(prog: WeekProgram, now: Date): string | null {
  return prog[weekdayIndex(now)] ?? null;
}

/** 'AAAA-MM-JJ' à l'heure locale. */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 'JJ/MM/AA' depuis 'AAAA-MM-JJ' ou une date ISO complète. */
export function frDate(s: string): string {
  const d = s.length > 10 ? isoDay(new Date(s)) : s;
  const [y, m, j] = d.split('-');
  return `${j}/${m}/${y.slice(2)}`;
}

/** Séance prévue un jour donné : une exception pour cette date l'emporte sur le programme de la semaine. */
export function plannedTemplateId(prog: WeekProgram, exceptions: Map<string, string | null>, d: Date): string | null {
  const k = isoDay(d);
  return exceptions.has(k) ? exceptions.get(k)! : todayTemplateId(prog, d);
}
