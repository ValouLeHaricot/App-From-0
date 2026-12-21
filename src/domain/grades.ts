import type { WeekProgram } from '../lib/types';
import { isoDay, weekdayIndex } from './week';

/** Barème : 25 points par séance, 10 par record battu, 50 de bonus par semaine tenue. */
export const PTS_SEANCE = 25, PTS_PR = 10, PTS_SEMAINE = 50;

export interface Grade { nom: string; min: number; icone: string; couleur: string }
export const GRADES: Grade[] = [
  { nom: 'Bronze', min: 0, icone: '🥉', couleur: '#C98A55' },
  { nom: 'Argent', min: 300, icone: '🥈', couleur: '#C4CAD3' },
  { nom: 'Or', min: 1000, icone: '🥇', couleur: '#F2C230' },
  { nom: 'Platine', min: 2500, icone: '💠', couleur: '#8FE3E0' },
  { nom: 'Diamant', min: 5000, icone: '💎', couleur: '#7FB2FF' },
  { nom: 'Légende', min: 10000, icone: '👑', couleur: '#FF6B4A' },
];

type S = { debut: string; records_battus?: number | null };

/** Lundi (AAAA-MM-JJ) de la semaine d'une date, à l'heure locale. */
function lundi(d: Date): string {
  const l = new Date(d.getFullYear(), d.getMonth(), d.getDate() - weekdayIndex(d));
  return isoDay(l);
}

/** Total de points. Une semaine est « tenue » si on y a fait au moins autant de séances que le programme en prévoit. */
export function points(seances: S[], prog: WeekProgram, now: Date): number {
  let total = 0;
  const parSemaine = new Map<string, number>();
  for (const s of seances) {
    total += PTS_SEANCE + PTS_PR * Math.max(0, s.records_battus ?? 0);
    const k = lundi(new Date(s.debut));
    parSemaine.set(k, (parSemaine.get(k) ?? 0) + 1);
  }
  const prevues = prog.filter(Boolean).length;
  if (prevues > 0) {
    const fin = lundi(now);
    for (const [k, n] of parSemaine) if (k <= fin && n >= prevues) total += PTS_SEMAINE;
  }
  return total;
}

export function gradeOf(pts: number): { grade: Grade; suivant: Grade | null; reste: number; progression: number } {
  let i = 0;
  while (i + 1 < GRADES.length && pts >= GRADES[i + 1].min) i++;
  const grade = GRADES[i], suivant = GRADES[i + 1] ?? null;
  if (!suivant) return { grade, suivant, reste: 0, progression: 1 };
  return { grade, suivant, reste: suivant.min - pts, progression: (pts - grade.min) / (suivant.min - grade.min) };
}
