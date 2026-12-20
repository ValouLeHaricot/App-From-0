import { supabase, must, myId } from '../lib/supabase';
import { createExercise, exercisesBySource } from './exercises';
import { saveTemplate } from './templates';
import { saveProfile } from './profiles';
import { LEGACY_MAP, placeholder, planLegacyImport, stableUuid, type LegacyPlan } from '../domain/legacy';
import { listTemplates } from './templates';
import { listWeighings, listMeasurements } from './body';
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
  // Relancer l'import ne doit rien dupliquer : on réutilise ce qui existe déjà.
  const miens = must(await supabase.from('exercices').select('id, nom').eq('createur', uid)) as { id: string; nom: string }[];
  for (const nom of plan.aCreer) {
    const deja = miens.find((m) => m.nom === nom);
    const id = deja?.id ?? (await createExercise({ nom, description: "Importé de l'ancienne app", type: 'reps_poids', muscles: [], materiel: null })).id;
    ids.set(placeholder(nom), id);
  }
  const fix = (id: string) => ids.get(id) ?? id;

  onProgress('Séances', 0.1);
  const nomsModeles = new Set((await listTemplates()).map((t) => t.nom));
  for (const t of plan.templates) {
    if (t.exercices.length && !nomsModeles.has(t.nom)) await saveTemplate({ ...t, exercices: t.exercices.map((e) => ({ ...e, exercice_id: fix(e.exercice_id) })) });
  }

  onProgress('Historique des séances', 0.3);
  const sid = (id: string) => stableUuid(`${uid}|${id}`);
  const heads = plan.sessions.map((s) => ({ id: sid(s.id), user_id: uid, modele_id: null, nom: s.nom, debut: s.debut, fin: s.fin, partagee: false, importee: true }));
  for (const c of chunks(heads)) must(await supabase.from('seances_faites').upsert(c));
  const sets = plan.sessions.flatMap((s) => s.series.map((x) => ({ seance_id: sid(s.id), ...x, exercice_id: fix(x.exercice_id) })));
  const parts = chunks(sets);
  for (const [i, c] of parts.entries()) {
    must(await supabase.from('series_faites').upsert(c, { onConflict: 'seance_id,exercice_id,numero' }));
    onProgress('Historique des séances', 0.3 + 0.4 * ((i + 1) / parts.length));
  }

  onProgress('Poids et mensurations', 0.8);
  const pesees = new Set((await listWeighings()).map((w) => `${w.date}|${w.kg}`));
  const mesures = new Set((await listMeasurements()).map((m) => m.date));
  const nvPesees = plan.weighings.filter((w) => !pesees.has(`${w.date}|${w.kg}`)).map(({ id: _i, ...w }) => ({ ...w, user_id: uid }));
  const nvMesures = plan.measurements.filter((m) => !mesures.has(m.date)).map(({ id: _i, ...m }) => ({ ...m, user_id: uid }));
  for (const c of chunks(nvPesees)) must(await supabase.from('pesees').insert(c));
  for (const c of chunks(nvMesures)) must(await supabase.from('mensurations').insert(c));
  const patch: Partial<Profile> = {};
  if (me?.poids_depart == null && plan.poidsDepart != null) patch.poids_depart = plan.poidsDepart;
  if (me?.poids_objectif == null && plan.poidsObjectif != null) patch.poids_objectif = plan.poidsObjectif;
  if (Object.keys(patch).length) await saveProfile(patch);
  onProgress('Terminé', 1);
}
