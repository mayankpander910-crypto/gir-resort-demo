import { describe, it, expect } from 'vitest';
import { createBookingSchema, paymentVerifySchema, availabilityQuerySchema } from '../src/validators/booking';
import { createEnquirySchema } from '../src/validators/enquiry';
import { loginSchema } from '../src/validators/auth';

describe('input validation (Zod)', () => {
  it('rejects booking payloads with past-capacity or missing fields', () => {
    const bad = createBookingSchema.safeParse({
      checkIn: '2026-12-25', checkOut: '2026-12-28', adults: 2, children: 0, roomsCount: 1,
      roomCategoryId: 'x', guest: { fullName: 'A', email: 'not-an-email', phone: '1' },
    });
    expect(bad.success).toBe(false);
    const good = createBookingSchema.safeParse({
      checkIn: '2026-12-25', checkOut: '2026-12-28', adults: 2, children: 0, roomsCount: 1,
      roomCategoryId: 'cat1', guest: { fullName: 'Ananya Sharma', email: 'a@b.com', phone: '+91-98765-43210' },
    });
    expect(good.success).toBe(true);
  });

  it('requires all payment verification fields (no trust of frontend status)', () => {
    const r = paymentVerifySchema.safeParse({ razorpayOrderId: 'order_1', razorpayPaymentId: 'pay_1' });
    expect(r.success).toBe(false);
  });

  it('validates availability query dates', () => {
    expect(availabilityQuerySchema.safeParse({ checkIn: '2026-12-25', checkOut: '2026-12-28' }).success).toBe(true);
    expect(availabilityQuerySchema.safeParse({ checkIn: 'garbage', checkOut: '2026-12-28' }).success).toBe(false);
  });

  it('accepts enquiry but rejects filled honeypot field (spam bots)', () => {
    const human = createEnquirySchema.safeParse({
      name: 'Test Guest', email: 'g@example.com', message: 'I would like to know more about your villas.',
    });
    expect(human.success).toBe(true);
    const bot = createEnquirySchema.safeParse({
      name: 'Bot', email: 'bot@spam.com', message: 'Buy now buy now buy now', website: 'http://spam.example',
    });
    expect(bot.success).toBe(false);
  });

  it('enforces login credential shape', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'longenoughpassword' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(false);
  });
});
