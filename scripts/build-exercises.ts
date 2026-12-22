/**
 * Construit supabase/seed/exercices.sql depuis free-exercise-db (domaine public) et nos traductions.
 * Lancer : npx tsx scripts/build-exercises.ts
 */
import type { ExerciseType } from '../src/lib/types';

export interface FreeExercise {
  id: string; name: string; instructions: string[]; primaryMuscles: string[]; secondaryMuscles: string[];
  equipment: string | null; category: string; images: string[];
}
export interface FrEntry { nom: string; description: string; type?: ExerciseType; }
export interface ExerciseRow {
  source_id: string; nom: string; nom_en: string; description: string; type: ExerciseType;
  muscles: string[]; materiel: string | null; image_url: string | null;
}

const SRC = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';

const MUSCLES: Record<string, string> = {
  abdominals: 'Abdos', abductors: 'Abducteurs', adductors: 'Adducteurs', biceps: 'Biceps', calves: 'Mollets',
  chest: 'Pectoraux', forearms: 'Avant-bras', glutes: 'Fessiers', hamstrings: 'Ischios', lats: 'Grand dorsal',
  'lower back': 'Lombaires', 'middle back': 'Milieu du dos', neck: 'Cou', quadriceps: 'Quadriceps',
  shoulders: 'Épaules', traps: 'Trapèzes', triceps: 'Triceps',
};
const MATERIEL: Record<string, string> = {
  'body only': 'Poids du corps', barbell: 'Barre', dumbbell: 'Haltères', cable: 'Poulie', machine: 'Machine',
  kettlebells: 'Kettlebell', bands: 'Élastiques', 'medicine ball': 'Médecine-ball', 'exercise ball': 'Swiss ball',
  'foam roll': 'Rouleau', 'e-z curl bar': 'Barre EZ', other: 'Autre',
};

export function typeFor(src: FreeExercise, fr?: FrEntry): ExerciseType {
  if (fr?.type) return fr.type;
  if (src.category === 'cardio') return 'distance_duree';
  if (src.equipment === 'body only') return 'poids_du_corps';
  return 'reps_poids';
}

export function toRow(src: FreeExercise, fr: FrEntry | undefined): ExerciseRow {
  return {
    source_id: src.id,
    nom: fr?.nom ?? src.name,
    nom_en: src.name,
    description: fr?.description ?? src.instructions.join(' '),
    type: typeFor(src, fr),
    muscles: src.primaryMuscles.map((m) => MUSCLES[m] ?? m),
    materiel: src.equipment ? MATERIEL[src.equipment] ?? src.equipment : null,
    image_url: src.images[0] ? `${SRC}/exercises/${src.images[0]}` : null,
  };
}

const clean = (s: string) => s.replace(/;/g, ',').replace(/\s+/g, ' ').trim();
const q = (s: string | null) => (s == null ? 'null' : `'${clean(s).replace(/'/g, "''")}'`);
// Les textes libres (noms, descriptions en anglais) sont encodés en base64 : l'éditeur SQL de Supabase
// cherche des noms de tables dans tout le texte, guillemets compris (« … from the floor » donnait
// l'erreur relation "the" does not exist).
const t64 = (s: string) => `convert_from(decode('${Buffer.from(clean(s), 'utf8').toString('base64')}', 'base64'), 'UTF8')`;
const arr = (a: string[]) => `array[${a.map(q).join(', ')}]::text[]`;

export function toSql(rows: ExerciseRow[]): string {
  const values = rows.map((r) =>
    `(${q(r.source_id)}, ${t64(r.nom)}, ${t64(r.nom_en)}, ${t64(r.description)}, ${q(r.type)}, ${arr(r.muscles)}, ${q(r.materiel)}, ${q(r.image_url)})`);
  return `-- Généré par scripts/build-exercises.ts — ne pas modifier à la main.
-- Source : free-exercise-db (https://github.com/yuhonas/free-exercise-db), domaine public (Unlicense).
insert into public.exercices (source_id, nom, nom_en, description, type, muscles, materiel, image_url) values
${values.join(',\n')}
on conflict (source_id) do nothing;
`;
}

export const COURSE: ExerciseRow = {
  source_id: 'fr-course', nom: 'Course à pied', nom_en: 'Running', description: 'Sortie de course à pied en extérieur.',
  type: 'distance_duree', muscles: ['Quadriceps', 'Ischios', 'Mollets'], materiel: null, image_url: null,
};

/** Nos exercices maison, absents de free-exercise-db. */
export const EXTRAS: ExerciseRow[] = [
  { source_id: 'fr-kickback-triceps-poulie', nom: 'Kickback triceps à la poulie', nom_en: 'Cable Triceps Kickback',
    description: "Penché en avant, coude collé au corps, tends le bras vers l'arrière avec la poignée de la poulie basse, puis reviens lentement.",
    type: 'reps_poids', muscles: ['Triceps'], materiel: 'Poulie', image_url: null },
  // Sports saisis à la main depuis Démarrer › Enregistrer une activité.
  { source_id: 'fr-natation', nom: 'Natation', nom_en: 'Swimming', description: 'Séance de natation en piscine ou en eau libre.',
    type: 'distance_duree', muscles: ['Grand dorsal', 'Épaules', 'Pectoraux'], materiel: null, image_url: null },
  { source_id: 'fr-randonnee', nom: 'Randonnée', nom_en: 'Hiking', description: 'Randonnée à pied, avec le dénivelé positif.',
    type: 'distance_duree', muscles: ['Quadriceps', 'Fessiers', 'Mollets'], materiel: null, image_url: null },
  { source_id: 'fr-equitation', nom: 'Équitation', nom_en: 'Horse riding', description: 'Séance à cheval : manège, carrière ou balade.',
    type: 'duree', muscles: ['Abdos', 'Adducteurs', 'Lombaires'], materiel: null, image_url: null },
  { source_id: 'fr-ski', nom: 'Ski', nom_en: 'Skiing', description: 'Journée ou séance de ski, alpin ou de fond.',
    type: 'duree', muscles: ['Quadriceps', 'Fessiers', 'Abdos'], materiel: null, image_url: null },
  { source_id: 'fr-hyrox', nom: 'Hyrox', nom_en: 'Hyrox', description: '8 × 1 km de course, chacun suivi d’une station : SkiErg, sled push, sled pull, burpees, rameur, farmers carry, fentes, wall balls.',
    type: 'duree', muscles: ['Quadriceps', 'Fessiers', 'Épaules', 'Grand dorsal', 'Abdos'], materiel: null, image_url: null },
  { source_id: 'fr-autre', nom: 'Autre activité', nom_en: 'Other activity', description: 'Activité libre, avec son nom, sa durée et sa distance si besoin.',
    type: 'distance_duree', muscles: [], materiel: null, image_url: null },
];

/** Base simplifiée : la course, nos exos maison et les exercices classiques traduits en français. */
export function gardes(src: FreeExercise[], fr: Record<string, FrEntry>): ExerciseRow[] {
  return [COURSE, ...EXTRAS, ...src.filter((s) => fr[s.id]).map((s) => toRow(s, fr[s.id]))];
}

/** Migration : met à jour les exercices gardés (noms français) et archive les autres exercices communs. */
export function toMigrationSql(rows: ExerciseRow[]): string {
  const values = rows.map((r) =>
    `(${q(r.source_id)}, ${t64(r.nom)}, ${t64(r.nom_en)}, ${t64(r.description)}, ${q(r.type)}, ${arr(r.muscles)}, ${q(r.materiel)}, ${q(r.image_url)})`);
  const ids = `array[${rows.map((r) => q(r.source_id)).join(', ')}]::text[]`;
  return `insert into public.exercices (source_id, nom, nom_en, description, type, muscles, materiel, image_url) values
${values.join(',\n')}
on conflict (source_id) do update set nom = excluded.nom, nom_en = excluded.nom_en, description = excluded.description,
  type = excluded.type, muscles = excluded.muscles, materiel = excluded.materiel, image_url = excluded.image_url;
update public.exercices set archive = (createur is null and source_id <> all (${ids}));
`;
}

async function main() {
  const { readFileSync, writeFileSync, mkdirSync } = await import('node:fs');
  const fr: Record<string, FrEntry> = JSON.parse(readFileSync(new URL('./exercices-fr.json', import.meta.url), 'utf8'));
  const res = await fetch(`${SRC}/dist/exercises.json`);
  if (!res.ok) throw new Error(`Téléchargement impossible : ${res.status}`);
  const src: FreeExercise[] = await res.json();
  const unknown = Object.keys(fr).filter((id) => !src.some((s) => s.id === id));
  if (unknown.length) throw new Error(`Traductions sans exercice source : ${unknown.join(', ')}`);
  const rows = gardes(src, fr);
  mkdirSync(new URL('../supabase/seed/', import.meta.url), { recursive: true });
  writeFileSync(new URL('../supabase/seed/exercices.sql', import.meta.url), toSql(rows));
  if (process.argv.includes('--migration')) writeFileSync(new URL('./exercices-migration.sql', import.meta.url), toMigrationSql(rows));
  console.log(`${rows.length} exercices écrits.`);
}

if (process.argv[1]?.endsWith('build-exercises.ts')) main().catch((e) => { console.error(e); process.exit(1); });
