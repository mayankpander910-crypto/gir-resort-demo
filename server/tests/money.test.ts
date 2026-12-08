import { describe, it, expect } from 'vitest';
import { toPaise, fromPaise, formatINR } from '../src/utils/money';

describe('money utils (integer paise, no floats)', () => {
  it('converts rupees to paise exactly', () => {
    expect(toPaise(12.5)).toBe(1250);
    expect(toPaise(0.01)).toBe(1);
    expect(toPaise(9999)).toBe(999900);
  });
  it('converts paise back to display values', () => {
    expect(fromPaise(1250)).toBe(12.5);
  });
  it('formats INR for Indian locale', () => {
    expect(formatINR(125000)).toContain('1,250');
    expect(formatINR(125000)).toContain('₹');
  });
  it('multiplies without floating point drift', () => {
    // 3 nights x 2 rooms x ₹1,250.50/night = ₹7,503.00 exactly
    const nightly = toPaise(1250.5);
    const total = nightly * 3 * 2;
    expect(total).toBe(750300);
    expect(formatINR(total)).toContain('7,503');
  });
});
