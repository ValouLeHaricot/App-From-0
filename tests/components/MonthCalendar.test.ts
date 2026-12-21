import { it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import MonthCalendar from '../../src/components/MonthCalendar.svelte';

it('marque les jours de séance et de règles', () => {
  const { container } = render(MonthCalendar, { year: 2026, month0: 11,
    seances: new Set(['2026-12-12']), regles: new Set(['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07']) });
  expect(container.querySelectorAll('[data-regles]')).toHaveLength(5);
  const dots = [...container.querySelectorAll('[data-seance]')].map((e) => e.getAttribute('data-day'));
  expect(dots).toEqual(['2026-12-12']);
  expect(container.querySelectorAll('[data-day]')).toHaveLength(31);
});

it("affiche l'emoji de la séance à la place du point", () => {
  const { container } = render(MonthCalendar, { year: 2026, month0: 11,
    seances: new Set(['2026-12-12', '2026-12-14']), regles: new Set<string>(), emojis: new Map([['2026-12-12', '🦵']]) });
  expect(container.querySelector('[data-day="2026-12-12"]')?.textContent).toContain('🦵');
  expect(container.querySelector('[data-day="2026-12-12"] .dot')).toBeNull();
  expect(container.querySelector('[data-day="2026-12-14"] .dot')).not.toBeNull();
});
