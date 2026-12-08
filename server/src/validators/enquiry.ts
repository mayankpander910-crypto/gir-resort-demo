import { z } from 'zod';

export const createEnquirySchema = z.object({
  type: z.enum(['CONTACT', 'BOOKING', 'EVENTS', 'OTHER']).default('CONTACT'),
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().regex(/^[+\d][\d\s-]{7,20}$/, 'Invalid phone').optional(),
  subject: z.string().max(200).optional(),
  message: z.string().min(10).max(5000),
  // Honeypot for spam bots — must stay empty
  website: z.string().max(0).optional(),
});

export const updateEnquirySchema = z.object({
  status: z.enum(['NEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
  assignedTo: z.string().max(120).nullable().optional(),
  internalNotes: z.string().max(2000).nullable().optional(),
});
