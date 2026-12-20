import { it, expect } from 'vitest';
import { parseLegacySet, planLegacyImport, LEGACY_MAP } from '../../src/domain/legacy';
import type { Exercise } from '../../src/lib/types';

it('lit les séries en texte libre', () => {
  expect(parseLegacySet('40 kg × 10')).toEqual({ reps: 10, poids: 40, duree_s: null, distance_m: null, note: null });
  expect(parseLegacySet('40kg x10')).toEqual({ reps: 10, poids: 40, duree_s: null, distance_m: null, note: null });
  expect(parseLegacySet('62,5 kg × 8')).toEqual({ reps: 8, poids: 62.5, duree_s: null, distance_m: null, note: null });
  expect(parseLegacySet('10 × 40')).toEqual({ reps: 10, poids: 40, duree_s: null, distance_m: null, note: null });
  expect(parseLegacySet('PDC × 12')).toEqual({ reps: 12, poids: null, duree_s: null, distance_m: null, note: null });
  expect(parseLegacySet('20 min')).toEqual({ reps: null, poids: null, duree_s: 1200, distance_m: null, note: null });
  expect(parseLegacySet('1:30')).toEqual({ reps: null, poids: null, duree_s: 90, distance_m: null, note: null });
  expect(parseLegacySet('5 km 30 min')).toEqual({ reps: null, poids: null, duree_s: 1800, distance_m: 5000, note: null });
  expect(parseLegacySet('bof')).toEqual({ reps: null, poids: null, duree_s: null, distance_m: null, note: 'bof' });
  expect(parseLegacySet('')).toEqual({ reps: null, poids: null, duree_s: null, distance_m: null, note: null });
});

const ex = (id: string, nom: string): Exercise => ({ id, nom, description: '', type: 'reps_poids', muscles: [], materiel: null, image_url: null, createur: null });

const sample = {
  version: 1,
  seances: [
    { id: 'pec', name: 'Pec - Épaules', emoji: '💪', exercises: [{ id: 'a1', name: 'Développé couché', series: 2 }, { id: 'a2', name: 'Mon exo bizarre', series: 1 }],
      sessions: { '2026-11-02': { a1_1: '40 kg × 10', a1_2: '40 kg × 8', a2_1: 'bof' } } },
    { id: 'dos', name: 'Dos - Bras', exercises: [], sessions: {} },
    { id: 'quad', name: 'Quadriceps', exercises: [], sessions: {} },
    { id: 'ischios', name: 'Ischios - Fessiers', exercises: [], sessions: {} },
    { id: 'cardio', name: 'Cardio', exercises: [], sessions: {} },
  ],
  diet: { goal: 1800, days: {} },
  poids: { start: 72, goal: 62, entries: [
    { id: 'e1', date: '2026-11-01', poids: 70, taille: 80, cuisseG: 55 },
    { id: 'e2', date: '2026-11-08', poids: null, brasD: 30 },
  ] },
};

it("prépare l'import", () => {
  const plan = planLegacyImport(sample, new Map([['Développé couché', ex('dc', 'Développé couché')]]));
  expect(plan.templates.map((t) => t.nom)).toEqual(['Pec - Épaules', 'Dos - Bras', 'Quadriceps', 'Ischios - Fessiers', 'Cardio']);
  expect(plan.aCreer).toEqual(['Mon exo bizarre']);
  expect(plan.sessions).toHaveLength(1);
  const s = plan.sessions[0];
  expect(s.partagee).toBe(false);
  expect(s.importee).toBe(true);
  expect(s.series.filter((x) => x.exercice_id === 'dc').map((x) => x.reps)).toEqual([10, 8]);
  expect(plan.illisibles).toBe(1);
  expect(plan.weighings).toEqual([{ id: '', date: '2026-11-01', kg: 70 }]);
  expect(plan.measurements).toEqual([
    { id: '', date: '2026-11-01', valeurs: { taille: 80, cuisse_g: 55 } },
    { id: '', date: '2026-11-08', valeurs: { bras_d: 30 } },
  ]);
  expect(plan.poidsDepart).toBe(72);
  expect(plan.poidsObjectif).toBe(62);
});

it('refuse un fichier qui ne vient pas de l\'ancienne app', () => {
  expect(() => planLegacyImport({ foo: 1 }, new Map())).toThrow("Ce fichier n'est pas une sauvegarde de l'ancienne app.");
});

it('connaît les 22 exercices de l\'ancienne app', () => {
  expect(Object.keys(LEGACY_MAP)).toHaveLength(22);
});

it('les ids de séances sont stables : relancer l\'import ne crée pas de doublons', () => {
  const m = new Map([['Développé couché', ex('dc', 'Développé couché')]]);
  const a = planLegacyImport(sample, m).sessions.map((s) => s.id);
  const b = planLegacyImport(sample, m).sessions.map((s) => s.id);
  expect(a).toEqual(b);
  expect(a[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
