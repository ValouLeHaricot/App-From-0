import { describe, it, expect } from 'vitest';
import { age, facteurActivite, besoins, objectifs, pourGrammes, totaux, profilDepuis, parPortion, seancesSemaine, cibleRepas, totalPlan, MOMENTS } from '../../src/domain/nutrition';

describe('nutrition', () => {
  it("l'âge en années révolues", () => {
    expect(age('1995-12-22', new Date('2026-12-21T12:00:00'))).toBe(30);
    expect(age('1995-12-21', new Date('2026-12-21T12:00:00'))).toBe(31);
  });

  it("le facteur d'activité suit le nombre de séances de la semaine type", () => {
    expect(facteurActivite(0)).toBe(1.2);
    expect(facteurActivite(2)).toBe(1.375);
    expect(facteurActivite(4)).toBe(1.55);
    expect(facteurActivite(6)).toBe(1.725);
  });

  it('Mifflin-St Jeor + activité + objectif, arrondi à 10 kcal', () => {
    // Homme 80 kg, 180 cm, 30 ans : 10*80 + 6,25*180 - 150 + 5 = 1780 ; ×1,55 = 2759 ; perdre −15 % = 2345,15 → 2350
    expect(besoins({ sexe: 'homme', poids: 80, taille: 180, age: 30, seances: 3, objectif: 'perdre' })).toBe(2350);
    // Femme 60 kg, 165 cm, 25 ans : 600 + 1031,25 - 125 - 161 = 1345,25 ; ×1,375 = 1849,7 ; maintenir → 1850
    expect(besoins({ sexe: 'femme', poids: 60, taille: 165, age: 25, seances: 1, objectif: 'maintenir' })).toBe(1850);
    // Prendre +10 %
    expect(besoins({ sexe: 'femme', poids: 60, taille: 165, age: 25, seances: 1, objectif: 'prendre' })).toBe(2030);
  });

  it('macros : protéines 2 g/kg, lipides 1 g/kg, glucides = le reste', () => {
    expect(objectifs({ sexe: 'homme', poids: 80, taille: 180, age: 30, seances: 3, objectif: 'perdre' }, {}))
      .toEqual({ kcal: 2350, proteines: 160, lipides: 80, glucides: 248, auto: true });
  });

  it('les ajustements s’ajoutent au calcul (glucides = le reste, puis leur propre ajustement)', () => {
    const o = objectifs({ sexe: 'homme', poids: 80, taille: 180, age: 30, seances: 3, objectif: 'perdre' }, { kcal: 150, proteines: 20, lipides: -10, glucides: 5 });
    // kcal 2500 ; P 180 ; L 70 ; G = (2500 - 720 - 630) / 4 = 287,5 → 288, + 5
    expect(o).toEqual({ kcal: 2500, proteines: 180, lipides: 70, glucides: 293, auto: false });
  });

  it('séances prévues cette semaine : semaine type + jours modifiés du calendrier', () => {
    // Mardi 22/12/2026 : semaine du lundi 21 au dimanche 27.
    const prog = ['a', null, null, 'b', null, null, null];
    const ex = new Map<string, string | null>([['2026-12-23', 'act:course'], ['2026-12-24', null], ['2026-12-30', 'c']]);
    expect(seancesSemaine(prog, ex, new Date(2026, 11, 22, 9))).toBe(2);
  });

  it('cible d’un repas = sa part de l’objectif', () => {
    expect(cibleRepas({ kcal: 2000, proteines: 150, glucides: 210, lipides: 70 }, 25)).toEqual({ kcal: 500, proteines: 38, glucides: 53, lipides: 18 });
    expect(totalPlan([{ moment: 'petit_dejeuner', pct: 25 }, { moment: 'dejeuner', pct: 50 }, { moment: 'diner', pct: 25 }])).toBe(100);
    expect(MOMENTS.map((m) => m.cle)).toEqual(['petit_dejeuner', 'collation_matin', 'dejeuner', 'collation', 'diner']);
  });

  it('valeurs pour une quantité en grammes', () => {
    expect(pourGrammes({ kcal: 350, proteines: 7, glucides: 77, lipides: 1 }, 150))
      .toEqual({ kcal: 525, proteines: 10.5, glucides: 115.5, lipides: 1.5 });
  });

  it('totaux d’une liste', () => {
    expect(totaux([{ kcal: 100, proteines: 1, glucides: 2, lipides: 3 }, { kcal: 50.4, proteines: 1, glucides: 0, lipides: 0.5 }]))
      .toEqual({ kcal: 150.4, proteines: 2, glucides: 2, lipides: 3.5 });
  });
});

describe('profil nutrition depuis le profil', () => {
  const base = { sexe: 'homme' as const, date_naissance: '1996-01-01', taille_cm: 180, objectif_nutrition: 'perdre' as const };
  it('compte les séances de la semaine type et prend le poids donné', () => {
    expect(profilDepuis(base, 80, 3, new Date('2026-12-21')))
      .toEqual({ sexe: 'homme', poids: 80, taille: 180, age: 30, seances: 3, objectif: 'perdre' });
  });
  it("rend null tant que l'âge ou la taille manque", () => {
    expect(profilDepuis({ ...base, taille_cm: null }, 80, 0, new Date())).toBeNull();
    expect(profilDepuis({ ...base, date_naissance: null }, 80, 0, new Date())).toBeNull();
  });
  it('sans pesée : 70 kg', () => {
    expect(profilDepuis(base, null, 0, new Date('2026-12-21'))?.poids).toBe(70);
  });
});

describe('recette', () => {
  it('valeurs et poids d’une portion', () => {
    const ings = [{ grammes: 300, kcal: 444, proteines: 9.9, glucides: 94.8, lipides: 1.5 }, { grammes: 200, kcal: 242, proteines: 46, glucides: 0, lipides: 6 }];
    expect(parPortion(ings, 2)).toEqual({ poids: 250, kcal: 343, proteines: 28, glucides: 47.4, lipides: 3.8 });
  });
  it('recette vide', () => {
    expect(parPortion([], 4)).toEqual({ poids: 0, kcal: 0, proteines: 0, glucides: 0, lipides: 0 });
  });
});
