import { it, expect } from 'vitest';
import { weekdayIndex, todayTemplateId, isoDay } from '../../src/domain/week';

it('dimanche = 6, lundi = 0', () => {
  expect(weekdayIndex(new Date(2026, 11, 20))).toBe(6);
  expect(weekdayIndex(new Date(2026, 11, 21, 0, 5))).toBe(0);
});
it('séance du jour', () => {
  expect(todayTemplateId(['a', null, null, null, null, null, 'z'], new Date(2026, 11, 20))).toBe('z');
  expect(todayTemplateId(['a', null, null, null, null, null, 'z'], new Date(2026, 11, 22))).toBeNull();
  expect(todayTemplateId([], new Date(2026, 11, 22))).toBeNull();
});
it('isoDay en heure locale', () => {
  expect(isoDay(new Date(2026, 11, 21, 0, 5))).toBe('2026-12-21');
});

import { plannedTemplateId } from '../../src/domain/week';
it('séance prévue : le programme de la semaine, sauf exception ce jour-là', () => {
  const prog = ['a', null, 'b', null, null, null, null];
  const ex = new Map<string, string | null>([['2026-12-21', null], ['2026-12-22', 'c']]);
  expect(plannedTemplateId(prog, ex, new Date(2026, 11, 28))).toBe('a'); // lundi normal
  expect(plannedTemplateId(prog, ex, new Date(2026, 11, 21))).toBeNull(); // lundi passé en repos
  expect(plannedTemplateId(prog, ex, new Date(2026, 11, 22))).toBe('c'); // mardi exceptionnel
  expect(plannedTemplateId(prog, new Map(), new Date(2026, 11, 23))).toBe('b');
});
