import { it, expect } from 'vitest';
import { depuisOff } from '../../src/domain/off';

it('lit nom, marque et valeurs pour 100 g d’une fiche Open Food Facts', () => {
  const j = { status: 1, product: { product_name_fr: 'Skyr nature', product_name: 'Skyr', brands: 'Siggi\'s, Arla',
    nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, carbohydrates_100g: 3.9, fat_100g: 0.2 } } };
  expect(depuisOff(j, '3017620422003')).toEqual({ nom: 'Skyr nature', marque: "Siggi's", code: '3017620422003', kcal: 63, proteines: 11, glucides: 3.9, lipides: 0.2 });
});

it('sans kcal, les calcule depuis les kJ', () => {
  const j = { status: 1, product: { product_name: 'Pâtes', nutriments: { energy_100g: 1500, proteins_100g: 12 } } };
  expect(depuisOff(j, '1')).toMatchObject({ nom: 'Pâtes', marque: null, kcal: 358.5, proteines: 12, glucides: 0, lipides: 0 });
});

it('produit introuvable ou sans énergie : null', () => {
  expect(depuisOff({ status: 0 }, '1')).toBeNull();
  expect(depuisOff({ status: 1, product: { product_name: 'X', nutriments: {} } }, '1')).toBeNull();
  expect(depuisOff({ status: 1, product: { nutriments: { 'energy-kcal_100g': 10 } } }, '1')).toBeNull();
});

it('valeurs bornées (fiches mal remplies)', () => {
  const j = { status: 1, product: { product_name: 'Huile', nutriments: { 'energy-kcal_100g': 1200, fat_100g: 130 } } };
  expect(depuisOff(j, '1')).toMatchObject({ kcal: 950, lipides: 100 });
});
