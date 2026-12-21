import { it, expect } from 'vitest';
import { typeFor, toRow, toSql, type FreeExercise } from '../../scripts/build-exercises';

const base: FreeExercise = {
  id: 'X', name: 'X', instructions: ['Do it.'], primaryMuscles: ['chest'], secondaryMuscles: [],
  equipment: 'barbell', category: 'strength', images: ['X/0.jpg'],
};

it('type selon la catégorie et le matériel', () => {
  expect(typeFor({ ...base, category: 'cardio', equipment: 'machine' })).toBe('distance_duree');
  expect(typeFor({ ...base, equipment: 'body only' })).toBe('poids_du_corps');
  expect(typeFor({ ...base, equipment: 'barbell' })).toBe('reps_poids');
  expect(typeFor({ ...base, equipment: 'body only' }, { nom: 'Gainage', description: '', type: 'duree' })).toBe('duree');
});

it('nom FR si traduit, sinon anglais ; nom_en toujours rempli ; muscles traduits', () => {
  const fr = toRow(base, { nom: 'Développé couché', description: 'Allongé sur le banc.' });
  expect(fr.nom).toBe('Développé couché');
  expect(fr.nom_en).toBe('X');
  expect(fr.description).toBe('Allongé sur le banc.');
  expect(fr.muscles).toEqual(['Pectoraux']);
  expect(fr.image_url).toBe('https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/X/0.jpg');
  const en = toRow(base, undefined);
  expect(en.nom).toBe('X');
  expect(en.description).toBe('Do it.');
});

const decode = (sql: string) => sql.replace(/convert_from\(decode\('([^']*)', 'base64'\), 'UTF8'\)/g,
  (_, b) => `'${Buffer.from(b, 'base64').toString('utf8').replace(/'/g, "''")}'`);

it("échappe l'apostrophe dans le SQL", () => {
  const sql = toSql([toRow({ ...base, id: 'Farmers_Walk', name: "Farmer's Walk" }, undefined)]);
  expect(decode(sql)).toContain("'Farmer''s Walk'");
  expect(sql).toContain('on conflict (source_id) do nothing');
});

it("aucun texte libre lisible dans le SQL (l'éditeur de Supabase y cherche des noms de tables)", () => {
  const src = { ...base, name: 'Deadlift From Blocks', instructions: ['Lift the bar from the floor; step into the rack.', 'Caution:\nbe careful.'] };
  const sql = toSql([toRow(src, undefined)]);
  const motsCles = [...sql.matchAll(/\b(from|into|join|update)\s+(\w+)/gi)].map((m) => m[0]);
  expect(motsCles).toEqual(['into public']);
  expect(sql.split('\n').filter((l) => l.startsWith('('))).toHaveLength(1);
  expect(decode(sql)).toContain("'Lift the bar from the floor, step into the rack. Caution: be careful.'");
});
