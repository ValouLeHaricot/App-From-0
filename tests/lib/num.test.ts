import { it, expect } from 'vitest';
import { parseNum } from '../../src/lib/num';

it('parseNum accepte la virgule et les espaces', () => {
  expect(parseNum('62,5')).toBe(62.5);
  expect(parseNum(' 80 ')).toBe(80);
});
it('parseNum rend null sur vide ou texte', () => {
  expect(parseNum('')).toBeNull();
  expect(parseNum('abc')).toBeNull();
});
