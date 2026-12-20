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
