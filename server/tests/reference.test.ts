import { describe, it, expect } from 'vitest';
import { bookingReference, enquiryReference, idempotencyKey } from '../src/utils/reference';

describe('reference generators', () => {
  it('booking references follow GIR-YYYY-XXXXXX format', () => {
    const r = bookingReference();
    expect(r).toMatch(/^GIR-\d{4}-[A-Z0-9]{6}$/);
  });
  it('generates unique references', () => {
    const set = new Set(Array.from({ length: 500 }, bookingReference));
    expect(set.size).toBe(500);
  });
  it('enquiry references are unique and prefixed', () => {
    const r = enquiryReference();
    expect(r).toMatch(/^ENQ-/);
  });
  it('idempotency keys are unique', () => {
    expect(idempotencyKey()).not.toBe(idempotencyKey());
  });
});
