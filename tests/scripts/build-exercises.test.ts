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

it("échappe l'apostrophe dans le SQL", () => {
  const sql = toSql([toRow({ ...base, id: 'Farmers_Walk', name: "Farmer's Walk" }, undefined)]);
  expect(sql).toContain("'Farmer''s Walk'");
  expect(sql).toContain('on conflict (source_id) do update');
});

it("aucun « ; » ni retour à la ligne dans les valeurs (l'éditeur SQL de Supabase découpe sur « ; »)", () => {
  const sql = toSql([toRow({ ...base, instructions: ['Grip the bar; the arms act as hooks.', 'Caution:\nbe careful.'] }, undefined)]);
  const values = sql.split('\n').filter((l) => l.startsWith('('));
  expect(values).toHaveLength(1);
  expect(values[0]).not.toContain(';');
  expect(values[0]).toContain("'Grip the bar, the arms act as hooks. Caution: be careful.'");
});
