// Hyrox : 8 × (1 km de course + une station). Poids officiels par catégorie (saison 2025-2026, traîneau compris).
export interface PoidsHyrox { sledPush: number; sledPull: number; farmers: number; sandbag: number; wallBall: number }
export interface Division { cle: string; nom: string; femme: boolean; doubles: boolean; poids: PoidsHyrox }

const OPEN_F: PoidsHyrox = { sledPush: 102, sledPull: 78, farmers: 16, sandbag: 10, wallBall: 4 };
const OPEN_H: PoidsHyrox = { sledPush: 152, sledPull: 103, farmers: 24, sandbag: 20, wallBall: 6 };
const PRO_H: PoidsHyrox = { sledPush: 202, sledPull: 153, farmers: 32, sandbag: 30, wallBall: 9 };

export const DIVISIONS: Division[] = [
  { cle: 'open-femme', nom: 'Open Femme', femme: true, doubles: false, poids: OPEN_F },
  { cle: 'open-homme', nom: 'Open Homme', femme: false, doubles: false, poids: OPEN_H },
  { cle: 'pro-femme', nom: 'Pro Femme', femme: true, doubles: false, poids: OPEN_H },
  { cle: 'pro-homme', nom: 'Pro Homme', femme: false, doubles: false, poids: PRO_H },
  { cle: 'doubles-femme', nom: 'Doubles Femme', femme: true, doubles: true, poids: OPEN_F },
  { cle: 'doubles-homme', nom: 'Doubles Homme', femme: false, doubles: true, poids: OPEN_H },
  { cle: 'doubles-mixte', nom: 'Doubles Mixte', femme: false, doubles: true, poids: OPEN_H },
  { cle: 'doubles-pro-femme', nom: 'Doubles Pro Femme', femme: true, doubles: true, poids: OPEN_H },
  { cle: 'doubles-pro-homme', nom: 'Doubles Pro Homme', femme: false, doubles: true, poids: PRO_H },
];

export interface EtapeHyrox { nom: string; description: string; distance_m: number | null; reps: number | null; poids: number | null }

export function etapesHyrox(d: Division): EtapeHyrox[] {
  const p = d.poids;
  const deux = d.doubles ? ' À deux : la station se partage, la course se fait ensemble.' : '';
  const cible = d.femme ? '2,70 m' : '3 m';
  const stations: EtapeHyrox[] = [
    { nom: 'SkiErg', description: `Tire les poignées du SkiErg avec les bras et le buste jusqu'à 1 000 m.${deux}`, distance_m: 1000, reps: null, poids: null },
    { nom: 'Sled push', description: `Pousse le traîneau (${p.sledPush} kg, traîneau compris) sur 4 longueurs de 12,5 m.${deux}`, distance_m: 50, reps: null, poids: p.sledPush },
    { nom: 'Sled pull', description: `Tire le traîneau (${p.sledPull} kg) à la corde, en reculant dans la zone, sur 4 longueurs de 12,5 m.${deux}`, distance_m: 50, reps: null, poids: p.sledPull },
    { nom: 'Burpees sauts en longueur', description: `Burpee poitrine au sol, puis saut en longueur pieds joints. 80 m au total.${deux}`, distance_m: 80, reps: null, poids: null },
    { nom: 'Rameur', description: `Rame jusqu'à 1 000 m.${deux}`, distance_m: 1000, reps: null, poids: null },
    { nom: 'Farmers carry', description: `Porte deux kettlebells de ${p.farmers} kg sur 200 m.${deux}`, distance_m: 200, reps: null, poids: p.farmers },
    { nom: 'Fentes avec sac', description: `Fentes marchées avec le sac de ${p.sandbag} kg sur les épaules, le genou touche le sol. 100 m.${deux}`, distance_m: 100, reps: null, poids: p.sandbag },
    { nom: 'Wall balls', description: `Squat complet puis lance la balle de ${p.wallBall} kg sur la cible à ${cible}. 100 répétitions.${deux}`, distance_m: null, reps: 100, poids: p.wallBall },
  ];
  return stations.flatMap((s, i) => [
    { nom: `Course ${i + 1}`, description: '1 km de course avant la station.', distance_m: 1000, reps: null, poids: null },
    s,
  ]);
}
