import { describe, it, expect } from 'vitest';
import { formatINR, formatINRDecimal } from '@/utils/money';

describe('formatINR', () => {
  it('formats integer paise as Indian rupees', () => {
    expect(formatINR(125000)).toBe('₹1,250');
    expect(formatINR(5500000)).toBe('₹55,000');
  });
  it('handles zero and large values', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(99999900)).toBe('₹9,99,999');
  });
  it('formatINRDecimal keeps paise', () => {
    expect(formatINRDecimal(125050)).toContain('1,250.50');
  });
});
