import { it, expect } from 'vitest';
import { trierAliments } from '../../src/domain/aliments';

const a = (id: string, nom: string) => ({ id, nom });

it('favoris d’abord, puis mes aliments, puis les noms les plus courts', () => {
  const rows = [a('1', 'Riz blanc, cuit'), a('2', 'Riz complet, cuit, non salé'), a('3', 'Riz'), a('4', 'Riz au lait, rayon frais')];
  const mes = new Map([['2', true], ['4', false]]);
  expect(trierAliments(rows, mes).map((x) => x.id)).toEqual(['2', '4', '3', '1']);
});

it('marque chaque aliment comme favori ou non', () => {
  const r = trierAliments([a('1', 'Pomme'), a('2', 'Poire')], new Map([['2', true]]));
  expect(r.find((x) => x.id === '2')?.favori).toBe(true);
  expect(r.find((x) => x.id === '1')?.favori).toBe(false);
});
