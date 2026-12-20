import { it, expect } from 'vitest';
import { paceSecPerKm, formatPace, formatDuree } from '../../src/domain/pace';

it('allure', () => {
  expect(paceSecPerKm(5000, 1500)).toBe(300);
  expect(paceSecPerKm(0, 600)).toBeNull();
  expect(paceSecPerKm(5000, 0)).toBeNull();
  expect(formatPace(330)).toBe('5:30 /km');
  expect(formatPace(329.4)).toBe('5:29 /km');
});
it('durée', () => {
  expect(formatDuree(52 * 60)).toBe('52 min');
  expect(formatDuree(3900)).toBe('1 h 05');
  expect(formatDuree(45)).toBe('45 s');
});
