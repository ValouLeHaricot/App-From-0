import type { TemplateExercise } from '../lib/types';

/**
 * Un exercice présent deux fois dans une séance devient un seul exercice avec toutes ses séries à la suite.
 * Les séries faites sont rangées par exercice et par numéro : deux lignes du même exercice se mélangeraient,
 * et l'écran de séance, qui identifie chaque ligne par son exercice, restait blanc.
 */
export function fusionnerDoublons(exos: TemplateExercise[]): TemplateExercise[] {
  const r: TemplateExercise[] = [];
  for (const e of exos) {
    const deja = r.find((x) => x.exercice_id === e.exercice_id);
    if (!deja) { r.push({ ...e }); continue; }
    deja.series = [...deja.series, ...e.series];
    // Le lien de superset passe à l'exercice qui précède maintenant le suivant.
    const avant = r[r.length - 1];
    avant.lie = avant === deja ? !!e.lie : !!avant.lie && !!e.lie;
  }
  return r.map((e, i) => ({ ...e, ordre: i }));
}
