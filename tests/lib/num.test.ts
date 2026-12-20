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
import { parseChrono } from '../../src/lib/num';
it('parseChrono lit mm:ss, h:mm:ss ou des secondes', () => {
  expect(parseChrono('1:30')).toBe(90);
  expect(parseChrono('45')).toBe(45);
  expect(parseChrono('1:02:03')).toBe(3723);
  expect(parseChrono('')).toBeNull();
  expect(parseChrono('a:b')).toBeNull();
});
