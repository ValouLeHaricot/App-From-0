import type { DoneSet } from '../lib/types';
import { weekdayIndex } from './week';

/** Nombre de séries faites par muscle depuis lundi (semaine en cours). */
export function weeklyMuscleSets(seances: { debut: string; series: DoneSet[] }[], musclesParExo: Map<string, string[]>, now: Date): Map<string, number> {
  const lundi = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekdayIndex(now)).getTime();
  const m = new Map<string, number>();
  for (const s of seances) {
    const t = new Date(s.debut).getTime();
    if (t < lundi || t > now.getTime()) continue;
    for (const x of s.series) for (const mu of musclesParExo.get(x.exercice_id) ?? []) m.set(mu, (m.get(mu) ?? 0) + 1);
  }
  return m;
}

/** 0 = pas travaillé, 1 = un peu (1-3 séries), 2 = bien (4-9), 3 = à fond (10 et plus, le volume conseillé par semaine). */
export function niveau(series: number): 0 | 1 | 2 | 3 {
  return series <= 0 ? 0 : series < 4 ? 1 : series < 10 ? 2 : 3;
}
