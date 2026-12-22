import { supabase, must, myId } from '../lib/supabase';
import type { CycleDay, Measurement, Period, Weighing } from '../lib/types';

/** Mes pesées, ou celles d'un client que je coache. */
export async function listWeighings(membre?: string): Promise<Weighing[]> {
  const uid = membre ?? await myId();
  const rows = must(await supabase.from('pesees').select('id, date, kg').eq('user_id', uid).order('date')) as Weighing[];
  return rows.map((r) => ({ ...r, kg: Number(r.kg) }));
}
export async function addWeighing(w: Omit<Weighing, 'id'>): Promise<void> {
  must(await supabase.from('pesees').insert({ ...w, user_id: await myId() }));
}
export async function updateWeighing(w: Weighing): Promise<void> {
  must(await supabase.from('pesees').update({ date: w.date, kg: w.kg }).eq('id', w.id));
}
export async function deleteWeighing(id: string): Promise<void> {
  must(await supabase.from('pesees').delete().eq('id', id));
}

export async function listMeasurements(membre?: string): Promise<Measurement[]> {
  const uid = membre ?? await myId();
  return must(await supabase.from('mensurations').select('id, date, valeurs').eq('user_id', uid).order('date')) as Measurement[];
}
export async function addMeasurement(m: Omit<Measurement, 'id'>): Promise<void> {
  must(await supabase.from('mensurations').insert({ ...m, user_id: await myId() }));
}
export async function updateMeasurement(m: Measurement): Promise<void> {
  must(await supabase.from('mensurations').update({ date: m.date, valeurs: m.valeurs }).eq('id', m.id));
}
export async function deleteMeasurement(id: string): Promise<void> {
  must(await supabase.from('mensurations').delete().eq('id', id));
}

export async function listPeriods(): Promise<Period[]> {
  return must(await supabase.from('regles').select('id, debut, fin').order('debut', { ascending: false })) as Period[];
}
export async function addPeriod(p: Omit<Period, 'id'>): Promise<void> {
  must(await supabase.from('regles').insert({ ...p, user_id: await myId() }));
}
export async function updatePeriod(p: Period): Promise<void> {
  must(await supabase.from('regles').update({ debut: p.debut, fin: p.fin }).eq('id', p.id));
}
export async function deletePeriod(id: string): Promise<void> {
  must(await supabase.from('regles').delete().eq('id', id));
}

export async function listCycleDays(): Promise<CycleDay[]> {
  return must(await supabase.from('regles_jours').select('jour, flux, douleur, symptomes').order('jour')) as CycleDay[];
}
/** Enregistre la journée ; une journée sans rien de noté est effacée. */
export async function saveCycleDay(j: CycleDay): Promise<void> {
  if (!j.flux && !j.douleur && !j.symptomes.length) {
    must(await supabase.from('regles_jours').delete().eq('jour', j.jour));
    return;
  }
  must(await supabase.from('regles_jours').upsert({ user_id: await myId(), ...j }, { onConflict: 'user_id,jour' }));
}
