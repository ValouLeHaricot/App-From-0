/** Lecture d'une sauvegarde de l'ancienne app « App-Sport-and-Nutri » (bouton « Sauvegarder », clé suivi-v1). */
import type { DoneSession, DoneSet, Exercise, Measurement, SetTarget, Template, Weighing, Zone } from '../lib/types';

/** Nom dans l'ancienne app → exercice de la base commune (source_id). */
export const LEGACY_MAP: Record<string, string> = {
  'Développé couché': 'Barbell_Bench_Press_-_Medium_Grip',
  'Développé incliné haltères': 'Incline_Dumbbell_Press',
  'Développé militaire': 'Standing_Military_Press',
  'Élévations latérales': 'Side_Lateral_Raise',
  'Tractions': 'Pullups',
  'Rowing barre': 'Bent_Over_Barbell_Row',
  'Tirage poitrine': 'Wide-Grip_Lat_Pulldown',
  'Curl biceps': 'Barbell_Curl',
  'Triceps poulie': 'Triceps_Pushdown',
  'Squat': 'Barbell_Squat',
  'Presse à cuisses': 'Leg_Press',
  'Fentes': 'Dumbbell_Lunges',
  'Leg extension': 'Leg_Extensions',
  'Mollets debout': 'Standing_Calf_Raises',
  'Hip thrust': 'Barbell_Hip_Thrust',
  'Soulevé de terre roumain (RDL)': 'Romanian_Deadlift',
  'Leg curl': 'Lying_Leg_Curls',
  'Tapis de course': 'Jogging_Treadmill',
  'Vélo': 'Bicycling_Stationary',
  'Rameur': 'Rowing_Stationary',
  'Gainage': 'Plank',
  'Abdos': 'Crunches',
};

const ZONE_MAP: Record<string, Zone> = {
  taille: 'taille', poitrine: 'poitrine', epaules: 'epaules', fesses: 'fesses',
  cuisseG: 'cuisse_g', cuisseD: 'cuisse_d', brasG: 'bras_g', brasD: 'bras_d',
};

export type ParsedSet = Pick<DoneSet, 'reps' | 'poids' | 'duree_s' | 'distance_m' | 'note'>;

const NUM = '(\\d+(?:[.,]\\d+)?)';
const n = (s: string) => Number(s.replace(',', '.'));

/** Lit une série notée en texte libre ("40 kg × 10", "PDC × 12", "20 min"…). Illisible → gardée en note. */
export function parseLegacySet(txt: string): ParsedSet {
  const r: ParsedSet = { reps: null, poids: null, duree_s: null, distance_m: null, note: null };
  const t = (txt ?? '').trim().toLowerCase();
  if (!t) return r;
  const X = '\\s*[x×*]\\s*';
  let m: RegExpMatchArray | null;
  if ((m = t.match(new RegExp(`^${NUM}\\s*kg${X}(\\d+)`)))) return { ...r, poids: n(m[1]), reps: Number(m[2]) };
  if ((m = t.match(new RegExp(`^(\\d+)${X}${NUM}\\s*kg`)))) return { ...r, reps: Number(m[1]), poids: n(m[2]) };
  if ((m = t.match(/^(?:pdc|bw|poids du corps)\s*[x×*]?\s*(\d+)/)) || (m = t.match(/^(\d+)\s*[x×*]?\s*(?:pdc|bw|poids du corps)/)))
    return { ...r, reps: Number(m[1]) };
  if ((m = t.match(new RegExp(`^${NUM}${X}${NUM}$`)))) {
    const a = n(m[1]); const b = n(m[2]);
    // Sans unité : le petit nombre entier (≤ 30) est le nombre de reps ; sinon on suit l'ancienne app (poids × reps).
    if (Number.isInteger(a) && a <= 30 && !(Number.isInteger(b) && b <= 30)) return { ...r, reps: a, poids: b };
    return { ...r, poids: a, reps: Number.isInteger(b) ? b : Math.round(b) };
  }
  const km = t.match(new RegExp(`${NUM}\\s*km`));
  const h = t.match(/(\d+)\s*h(?![a-z])/);
  const min = t.match(/(\d+)\s*(?:min|mn|')/);
  const sec = t.match(/(\d+)\s*(?:s|sec|")(?![a-z])/);
  const chrono = t.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (chrono) {
    const parts = chrono.slice(1).filter(Boolean).map(Number);
    return { ...r, duree_s: parts.reduce((acc, p) => acc * 60 + p, 0) };
  }
  if (km || h || min || sec) {
    const d = (h ? Number(h[1]) * 3600 : 0) + (min ? Number(min[1]) * 60 : 0) + (sec ? Number(sec[1]) : 0);
    return { ...r, distance_m: km ? Math.round(n(km[1]) * 1000) : null, duree_s: d || null };
  }
  if ((m = t.match(/^(\d+)\s*(?:reps?|rép[ée]titions?)?$/))) return { ...r, reps: Number(m[1]) };
  return { ...r, note: txt.trim() };
}

export interface LegacyPlan {
  templates: Template[];
  sessions: DoneSession[];
  weighings: Weighing[];
  measurements: Measurement[];
  poidsDepart: number | null;
  poidsObjectif: number | null;
  aCreer: string[];
  illisibles: number;
}

interface LegacyData {
  seances: { id: string; name: string; exercises: { id: string; name: string; series: number }[]; sessions: Record<string, Record<string, string>> }[];
  poids: { start: number | null; goal: number | null; entries: Record<string, unknown>[] };
}

/** Identifiant provisoire d'un exercice qui n'existe pas encore (à créer comme exercice perso). */
export const placeholder = (nom: string) => `nouveau:${nom}`;

/** UUID stable calculé depuis un texte (même entrée → même id), pour qu'un import relancé écrase au lieu de dupliquer. */
export function stableUuid(key: string): string {
  const h = (seed: number) => {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < key.length; i++) {
      const c = key.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  };
  const x = (h(1) + h(2)).split('');
  x[12] = '4';
  x[16] = '89ab'[parseInt(x[16], 16) & 3];
  const s = x.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
}
const vide = (): SetTarget => ({ reps: null, poids: null, duree_s: null, distance_m: null });

/** Prépare l'import sans rien écrire. `exByName` : nom de l'ancienne app → exercice trouvé dans la base. */
export function planLegacyImport(json: unknown, exByName: Map<string, Exercise>): LegacyPlan {
  const d = json as LegacyData;
  if (!d || !Array.isArray(d.seances) || !d.poids || !Array.isArray(d.poids.entries))
    throw new Error("Ce fichier n'est pas une sauvegarde de l'ancienne app.");

  const aCreer = new Set<string>();
  const idOf = (nom: string) => {
    const e = exByName.get(nom);
    if (e) return e.id;
    aCreer.add(nom);
    return placeholder(nom);
  };

  let illisibles = 0;
  const templates: Template[] = [];
  const sessions: DoneSession[] = [];
  for (const s of d.seances) {
    const exs = s.exercises ?? [];
    templates.push({ id: '', nom: s.name, exercices: exs.map((e, i) => ({
      exercice_id: idOf(e.name), ordre: i, repos_s: 90, series: Array.from({ length: Math.max(1, e.series || 1) }, vide) })) });
    for (const [date, cells] of Object.entries(s.sessions ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
      const series: DoneSet[] = [];
      for (const e of exs) {
        for (let k = 1; k <= Math.max(1, e.series || 1); k++) {
          const raw = cells?.[`${e.id}_${k}`];
          if (!raw || !String(raw).trim()) continue;
          const p = parseLegacySet(String(raw));
          if (p.note) illisibles++;
          series.push({ exercice_id: idOf(e.name), numero: k, ...p });
        }
      }
      if (!series.length) continue;
      const debut = new Date(`${date}T12:00:00`).toISOString();
      sessions.push({ id: stableUuid(`ancienne-app|${s.id}|${date}`), user_id: '', template_id: null, nom: s.name, debut, fin: debut, partagee: false, importee: true, series });
    }
  }

  const entries = [...d.poids.entries].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const weighings: Weighing[] = entries.filter((e) => typeof e.poids === 'number')
    .map((e) => ({ id: '', date: String(e.date), kg: e.poids as number }));
  const measurements: Measurement[] = [];
  for (const e of entries) {
    const valeurs: Partial<Record<Zone, number>> = {};
    for (const [k, z] of Object.entries(ZONE_MAP)) if (typeof e[k] === 'number') valeurs[z] = e[k] as number;
    if (Object.keys(valeurs).length) measurements.push({ id: '', date: String(e.date), valeurs });
  }

  return {
    templates, sessions, weighings, measurements,
    poidsDepart: typeof d.poids.start === 'number' ? d.poids.start : null,
    poidsObjectif: typeof d.poids.goal === 'number' ? d.poids.goal : null,
    aCreer: [...aCreer], illisibles,
  };
}
