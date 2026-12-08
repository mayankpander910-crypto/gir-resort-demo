import { z } from 'zod';

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

export const availabilityQuerySchema = z.object({
  checkIn: dateStr,
  checkOut: dateStr,
  adults: z.coerce.number().int().min(1).max(20).default(2),
  children: z.coerce.number().int().min(0).max(10).default(0),
  rooms: z.coerce.number().int().min(1).max(5).default(1),
});

export const createBookingSchema = z.object({
  checkIn: dateStr,
  checkOut: dateStr,
  adults: z.number().int().min(1).max(20),
  children: z.number().int().min(0).max(10).default(0),
  roomsCount: z.number().int().min(1).max(5).default(1),
  roomCategoryId: z.string().min(1),
  guest: z.object({
    fullName: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().regex(/^[+\d][\d\s-]{7,20}$/, 'Invalid phone'),
  }),
  specialRequests: z.string().max(1000).optional(),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const paymentOrderSchema = z.object({
  bookingId: z.string().min(1),
  payType: z.enum(['ADVANCE', 'FULL', 'BALANCE']),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export const paymentVerifySchema = z.object({
  razorpayOrderId: z.string().min(5),
  razorpayPaymentId: z.string().min(5),
  razorpaySignature: z.string().min(10),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
  status: z.string().max(50).optional(),
});
