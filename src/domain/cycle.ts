// Suivi du cycle façon Clue : moyenne des derniers cycles, prévision des prochaines règles,
// fenêtre fertile estimée. Toutes les dates sont des jours « AAAA-MM-JJ » (aucun fuseau horaire).
import type { Period } from '../lib/types';

const JOUR = 86_400_000;
const enMs = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));

export function ajouterJours(d: string, n: number): string {
  return new Date(enMs(d) + n * JOUR).toISOString().slice(0, 10);
}
/** Nombre de jours de a à b (positif si b est après a). */
export function ecartJours(a: string, b: string): number {
  return Math.round((enMs(b) - enMs(a)) / JOUR);
}

/** Une période sans fin n'est plus considérée en cours au-delà de 10 jours (oubli de la clore). */
const MAX_OUVERTE = 10;
const finEffective = (p: Period, today: string) => {
  const limite = ajouterJours(p.debut, MAX_OUVERTE - 1);
  return p.fin ?? (today < limite ? today : limite);
};

const moyenne = (xs: number[], defaut: number) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : defaut);

export interface StatsCycle {
  dureeCycle: number;
  dureeRegles: number;
  enCours: Period | null;
  jourRegles: number | null;
  jourCycle: number | null;
  prochaine: string | null;
  dansJours: number | null;
  ovulation: string | null;
}

export function statsCycle(periodes: Period[], today: string): StatsCycle {
  const tri = [...periodes].sort((a, b) => a.debut.localeCompare(b.debut));
  const ecarts: number[] = [];
  for (let i = 1; i < tri.length; i++) {
    const e = ecartJours(tri[i - 1].debut, tri[i].debut);
    if (e >= 15 && e <= 60) ecarts.push(e);
  }
  const dureeCycle = moyenne(ecarts.slice(-6), 28);
  const dureeRegles = moyenne(tri.filter((p) => p.fin).slice(-6).map((p) => ecartJours(p.debut, p.fin!) + 1), 5);

  const derniere = [...tri].reverse().find((p) => p.debut <= today) ?? null;
  if (!derniere) return { dureeCycle, dureeRegles, enCours: null, jourRegles: null, jourCycle: null, prochaine: null, dansJours: null, ovulation: null };

  const enCours = today <= finEffective(derniere, today) ? derniere : null;
  const prochaine = ajouterJours(derniere.debut, dureeCycle);
  return {
    dureeCycle,
    dureeRegles,
    enCours,
    jourRegles: enCours ? ecartJours(enCours.debut, today) + 1 : null,
    jourCycle: ecartJours(derniere.debut, today) + 1,
    prochaine,
    dansJours: ecartJours(today, prochaine),
    ovulation: ajouterJours(prochaine, -14),
  };
}

export type EtatJour = 'regles' | 'prevu' | 'fertile' | null;

export function etatJour(jour: string, periodes: Period[], s: StatsCycle, today: string): EtatJour {
  if (periodes.some((p) => p.debut <= jour && jour <= finEffective(p, today))) return 'regles';
  if (s.prochaine && jour >= today) {
    if (jour >= s.prochaine && jour <= ajouterJours(s.prochaine, s.dureeRegles - 1)) return 'prevu';
    if (s.ovulation && jour >= ajouterJours(s.ovulation, -5) && jour <= ajouterJours(s.ovulation, 1)) return 'fertile';
  }
  return null;
}

export type ActionFlux =
  | { type: 'aucune' }
  | { type: 'creer'; debut: string; fin: string | null }
  | { type: 'modifier'; id: string; debut: string; fin: string | null };

/** Noter un flux un jour donné : la période correspondante est créée, prolongée ou avancée. */
export function actionFlux(periodes: Period[], jour: string, today: string): ActionFlux {
  if (periodes.some((p) => p.debut <= jour && jour <= finEffective(p, today))) return { type: 'aucune' };
  const veille = ajouterJours(jour, -1), lendemain = ajouterJours(jour, 1);
  const avant = periodes.find((p) => p.fin === veille);
  if (avant) return { type: 'modifier', id: avant.id, debut: avant.debut, fin: jour };
  const apres = periodes.find((p) => p.debut === lendemain);
  if (apres) return { type: 'modifier', id: apres.id, debut: jour, fin: apres.fin };
  return { type: 'creer', debut: jour, fin: jour === today ? null : jour };
}
