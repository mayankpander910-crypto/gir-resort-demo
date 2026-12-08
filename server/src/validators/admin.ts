import { z } from 'zod';

export const roomUpsertSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2).max(120),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'BLOCKED']).default('ACTIVE'),
});

export const categoryUpsertSchema = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  maxOccupancy: z.number().int().min(1).max(20),
  bedConfig: z.string().min(2).max(120),
  sizeSqft: z.number().int().min(50).max(5000).optional(),
  basePricePaise: z.number().int().min(100),
});

export const refundSchema = z.object({
  amountPaise: z.number().int().min(1),
  reason: z.string().max(500).optional(),
});

export const galleryCreateSchema = z.object({
  url: z.string().min(1).max(500),
  alt: z.string().max(200).optional(),
  caption: z.string().max(300).optional(),
  categoryId: z.string().optional(),
  sortOrder: z.number().int().min(0).default(0),
});

export const testimonialCreateSchema = z.object({
  guestName: z.string().min(2).max(120),
  location: z.string().max(120).nullable().optional(),
  rating: z.number().int().min(1).max(5),
  text: z.string().min(10).max(2000),
  photoUrl: z.string().max(500).nullable().optional(),
  isPublished: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});
