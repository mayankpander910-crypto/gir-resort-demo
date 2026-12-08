import { randomBytes } from 'crypto';

export function bookingReference(): string {
  const rand = randomBytes(3).toString('hex').toUpperCase();
  return `GIR-${new Date().getFullYear()}-${rand}`;
}
export function enquiryReference(): string {
  const rand = randomBytes(3).toString('hex').toUpperCase();
  return `ENQ-${new Date().getFullYear()}-${rand}`;
}
export function idempotencyKey(): string {
  return randomBytes(16).toString('hex');
}
