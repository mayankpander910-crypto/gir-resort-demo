import { describe, it, expect } from 'vitest';
import { parseDateOnly, nightsBetween, eachNight, todayUTC } from '../src/utils/dates';

describe('date utils', () => {
  it('parses date-only strings as UTC midnight', () => {
    const d = parseDateOnly('2026-12-25');
    expect(d.getUTCFullYear()).toBe(2026);
    expect(d.getUTCMonth()).toBe(11);
    expect(d.getUTCDate()).toBe(25);
  });
  it('rejects invalid dates', () => {
    expect(() => parseDateOnly('not-a-date')).toThrow();
  });
  it('counts nights correctly', () => {
    expect(nightsBetween(parseDateOnly('2026-12-25'), parseDateOnly('2026-12-28'))).toBe(3);
  });
  it('lists each night between dates (exclusive checkout)', () => {
    const nights = eachNight(parseDateOnly('2026-12-25'), parseDateOnly('2026-12-28'));
    expect(nights).toHaveLength(3);
    expect(nights[0].getUTCDate()).toBe(25);
  });
  it('todayUTC returns a date with zeroed time', () => {
    const t = todayUTC();
    expect(t.getUTCHours()).toBe(0);
  });
});
