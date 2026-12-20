import { supabase, must, myId } from '../lib/supabase';
import { createExercise, exercisesBySource } from './exercises';
import { saveTemplate } from './templates';
import { saveProfile } from './profiles';
import { LEGACY_MAP, placeholder, planLegacyImport, type LegacyPlan } from '../domain/legacy';
import type { Exercise, Profile } from '../lib/types';

/** Lit le fichier et prépare l'import (exercices de l'ancienne app reliés à la base commune). */
export async function prepareLegacyImport(json: unknown): Promise<LegacyPlan> {
  const bySource = await exercisesBySource(Object.values(LEGACY_MAP));
  const byName = new Map<string, Exercise>();
  for (const [nom, src] of Object.entries(LEGACY_MAP)) { const e = bySource.get(src); if (e) byName.set(nom, e); }
  return planLegacyImport(json, byName);
}

const chunks = <T>(a: T[], n = 200) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** Écrit l'import dans la base. `onProgress` reçoit un texte d'étape et une fraction 0…1. */
export async function runLegacyImport(plan: LegacyPlan, me: Profile | null, onProgress: (etape: string, f: number) => void): Promise<void> {
  const uid = await myId();
  const ids = new Map<string, string>();
  onProgress('Exercices', 0);
  for (const nom of plan.aCreer) {
    const e = await createExercise({ nom, description: "Importé de l'ancienne app", type: 'reps_poids', muscles: [], materiel: null });
    ids.set(placeholder(nom), e.id);
  }
  const fix = (id: string) => ids.get(id) ?? id;

  onProgress('Séances', 0.1);
  for (const t of plan.templates) {
    if (t.exercices.length) await saveTemplate({ ...t, exercices: t.exercices.map((e) => ({ ...e, exercice_id: fix(e.exercice_id) })) });
  }

  onProgress('Historique des séances', 0.3);
  const heads = plan.sessions.map((s) => ({ id: s.id, user_id: uid, modele_id: null, nom: s.nom, debut: s.debut, fin: s.fin, partagee: false, importee: true }));
  for (const c of chunks(heads)) must(await supabase.from('seances_faites').upsert(c));
  const sets = plan.sessions.flatMap((s) => s.series.map((x) => ({ seance_id: s.id, ...x, exercice_id: fix(x.exercice_id) })));
  const parts = chunks(sets);
  for (const [i, c] of parts.entries()) {
    must(await supabase.from('series_faites').upsert(c, { onConflict: 'seance_id,exercice_id,numero' }));
    onProgress('Historique des séances', 0.3 + 0.4 * ((i + 1) / parts.length));
  }

  onProgress('Poids et mensurations', 0.8);
  for (const c of chunks(plan.weighings.map(({ id: _i, ...w }) => ({ ...w, user_id: uid })))) must(await supabase.from('pesees').insert(c));
  for (const c of chunks(plan.measurements.map(({ id: _i, ...m }) => ({ ...m, user_id: uid })))) must(await supabase.from('mensurations').insert(c));
  const patch: Partial<Profile> = {};
  if (me?.poids_depart == null && plan.poidsDepart != null) patch.poids_depart = plan.poidsDepart;
  if (me?.poids_objectif == null && plan.poidsObjectif != null) patch.poids_objectif = plan.poidsObjectif;
  if (Object.keys(patch).length) await saveProfile(patch);
  onProgress('Terminé', 1);
}
