import type { Sexe, WeekProgram } from '../lib/types';
import { plannedTemplateId, weekdayIndex } from './week';

export type ObjectifNutrition = 'perdre' | 'maintenir' | 'prendre';
export interface Macros { kcal: number; proteines: number; glucides: number; lipides: number; }
export interface ProfilNutrition { sexe: Sexe; poids: number; taille: number; age: number; seances: number; objectif: ObjectifNutrition; }
export interface Objectifs extends Macros { auto: boolean; coach?: boolean; }

export const MOMENTS = [
  { cle: 'petit_dejeuner', nom: 'Petit-déjeuner' },
  { cle: 'collation_matin', nom: 'Collation du matin' },
  { cle: 'dejeuner', nom: 'Déjeuner' },
  { cle: 'collation', nom: 'Collation' },
  { cle: 'diner', nom: 'Dîner' },
] as const;
export type Moment = (typeof MOMENTS)[number]['cle'];

export const OBJECTIFS: { cle: ObjectifNutrition; nom: string }[] = [
  { cle: 'perdre', nom: 'Perdre' }, { cle: 'maintenir', nom: 'Maintenir' }, { cle: 'prendre', nom: 'Prendre' },
];

/** Âge en années révolues à la date donnée. */
export function age(naissance: string, maintenant = new Date()): number {
  const [a, m, j] = naissance.split('-').map(Number);
  let n = maintenant.getFullYear() - a;
  if (maintenant.getMonth() + 1 < m || (maintenant.getMonth() + 1 === m && maintenant.getDate() < j)) n--;
  return n;
}

export function facteurActivite(seances: number): number {
  if (seances <= 0) return 1.2;
  if (seances <= 2) return 1.375;
  if (seances <= 4) return 1.55;
  return 1.725;
}

const AJUSTEMENT: Record<ObjectifNutrition, number> = { perdre: 0.85, maintenir: 1, prendre: 1.1 };

/** Mifflin-St Jeor × activité × objectif, arrondi à 10 kcal. */
export function besoins(p: ProfilNutrition): number {
  const base = 10 * p.poids + 6.25 * p.taille - 5 * p.age + (p.sexe === 'homme' ? 5 : p.sexe === 'femme' ? -161 : -78);
  return Math.round((base * facteurActivite(p.seances) * AJUSTEMENT[p.objectif]) / 10) * 10;
}

/** Objectifs du jour : calcul (protéines 2 g/kg, lipides 1 g/kg, glucides = le reste), plus les ajustements choisis (+ ou −). */
export function objectifs(p: ProfilNutrition, ajust: Partial<Macros> = {}): Objectifs {
  const kcal = besoins(p) + (ajust.kcal ?? 0);
  const proteines = Math.max(0, Math.round(2 * p.poids) + (ajust.proteines ?? 0));
  const lipides = Math.max(0, Math.round(p.poids) + (ajust.lipides ?? 0));
  const glucides = Math.max(0, Math.round((kcal - proteines * 4 - lipides * 9) / 4) + (ajust.glucides ?? 0));
  const auto = !ajust.kcal && !ajust.proteines && !ajust.lipides && !ajust.glucides;
  return { kcal, proteines, lipides, glucides, auto };
}

/** Séances et activités prévues du lundi au dimanche de la semaine en cours (semaine type + jours modifiés). */
export function seancesSemaine(prog: WeekProgram, ex: Map<string, string | null>, maintenant = new Date()): number {
  const lundi = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - weekdayIndex(maintenant), 12);
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + i, 12);
    if (plannedTemplateId(prog, ex, d) != null) n++;
  }
  return n;
}

/** Repas prévus dans la journée et leur part de l'objectif (en %). */
export type PlanRepas = { moment: Moment; pct: number }[];
export const totalPlan = (plan: PlanRepas): number => plan.reduce((s, r) => s + r.pct, 0);

/** Cible d'un repas : sa part de l'objectif du jour, arrondie. */
export function cibleRepas(o: Macros, pct: number): Macros {
  const k = (x: number) => Math.round((x * pct) / 100);
  return { kcal: k(o.kcal), proteines: k(o.proteines), glucides: k(o.glucides), lipides: k(o.lipides) };
}

const r1 = (x: number) => Math.round(x * 10) / 10;

/** Valeurs d'un aliment (pour 100 g) ramenées à une quantité. */
export function pourGrammes(a: Macros, g: number): Macros {
  return { kcal: r1((a.kcal * g) / 100), proteines: r1((a.proteines * g) / 100), glucides: r1((a.glucides * g) / 100), lipides: r1((a.lipides * g) / 100) };
}

export function totaux(l: Macros[]): Macros {
  const t = l.reduce((s, x) => ({ kcal: s.kcal + x.kcal, proteines: s.proteines + x.proteines, glucides: s.glucides + x.glucides, lipides: s.lipides + x.lipides }),
    { kcal: 0, proteines: 0, glucides: 0, lipides: 0 });
  return { kcal: r1(t.kcal), proteines: r1(t.proteines), glucides: r1(t.glucides), lipides: r1(t.lipides) };
}

export interface ChampsNutrition {
  sexe: Sexe; date_naissance?: string | null; taille_cm?: number | null; objectif_nutrition?: ObjectifNutrition | null;
}

/** Profil pour le calcul, ou null tant que la date de naissance ou la taille manque. Sans pesée : 70 kg. */
export function profilDepuis(p: ChampsNutrition, poids: number | null, seances: number, maintenant = new Date()): ProfilNutrition | null {
  if (!p.date_naissance || !p.taille_cm) return null;
  return {
    sexe: p.sexe, poids: poids ?? 70, taille: p.taille_cm, age: age(p.date_naissance, maintenant),
    seances, objectif: p.objectif_nutrition ?? 'maintenir',
  };
}

/** Une portion de recette : son poids et ses valeurs. */
export function parPortion(ings: (Macros & { grammes: number })[], portions: number): Macros & { poids: number } {
  const n = Math.max(1, portions);
  const t = totaux(ings);
  const poids = ings.reduce((s, x) => s + x.grammes, 0);
  return { poids: r1(poids / n), kcal: r1(t.kcal / n), proteines: r1(t.proteines / n), glucides: r1(t.glucides / n), lipides: r1(t.lipides / n) };
}
