import { describe, it, expect } from 'vitest';
import { toISODate, addDaysISO, nightsBetween, prettyDate } from '@/utils/dates';

describe('date utils', () => {
  it('adds days across month boundaries', () => {
    expect(addDaysISO('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDaysISO('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('counts nights', () => {
    expect(nightsBetween('2026-12-25', '2026-12-28')).toBe(3);
    expect(nightsBetween('2026-12-25', '2026-12-25')).toBe(0);
  });
  it('prettyDate renders a readable date', () => {
    expect(prettyDate('2026-12-25')).toContain('25');
    expect(prettyDate('2026-12-25')).toContain('Dec');
  });
  it('toISODate formats YYYY-MM-DD', () => {
    expect(toISODate(new Date(Date.UTC(2026, 0, 5)))).toBe('2026-01-05');
  });
});
