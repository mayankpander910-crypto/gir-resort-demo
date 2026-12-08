import { Router } from 'express';
import multer from 'multer';
import { validate } from '../middleware/validate';
import { requireAuth, requireRole } from '../middleware/auth';
import { authLimiter, enquiryLimiter, bookingLimiter } from '../middleware/rateLimit';
import { loginSchema, registerSchema, refreshSchema } from '../validators/auth';
import { availabilityQuerySchema, createBookingSchema, cancelBookingSchema, paymentOrderSchema, paymentVerifySchema, paginationSchema } from '../validators/booking';
import { createEnquirySchema, updateEnquirySchema } from '../validators/enquiry';
import { roomUpsertSchema, categoryUpsertSchema, refundSchema, galleryCreateSchema, testimonialCreateSchema } from '../validators/admin';
import { z } from 'zod';
import * as auth from '../controllers/authController';
import * as rooms from '../controllers/roomController';
import * as bookings from '../controllers/bookingController';
import * as payments from '../controllers/paymentController';
import * as enquiries from '../controllers/enquiryController';
import * as content from '../controllers/contentController';
import { env } from '../config/env';
import { expireStaleHolds } from '../services/bookingService';

const router = Router();
const adminOnly = [requireAuth, requireRole('SUPER_ADMIN', 'ADMIN', 'STAFF')];
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Auth
router.post('/auth/register', authLimiter, validate(registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.post('/auth/refresh', validate(refreshSchema.optional().or(z.object({}).passthrough())), auth.refresh);
router.get('/auth/me', requireAuth, auth.me);

// Rooms (public read)
router.get('/rooms', rooms.listRooms);
router.get('/rooms/:id', rooms.getRoom);

// Availability
router.get('/availability', validate(availabilityQuerySchema, 'query'), bookings.checkAvailabilityHandler);
router.post('/availability/check', validate(availabilityQuerySchema), bookings.checkAvailabilityHandler);

// Bookings
router.post('/bookings', bookingLimiter, validate(createBookingSchema), bookings.createBookingHandler);
router.get('/bookings/history', requireAuth, validate(paginationSchema, 'query'), bookings.bookingHistory);
router.get('/bookings/:reference', bookings.getBookingByReference);
router.post('/bookings/:id/cancel', requireAuth, validate(cancelBookingSchema), bookings.cancelBookingHandler);

// Payments
router.post('/payments/create-order', bookingLimiter, validate(paymentOrderSchema), payments.createOrder);
router.post('/payments/verify', bookingLimiter, validate(paymentVerifySchema), payments.verify);
router.post('/payments/webhook', payments.webhook); // raw body handled in app

// Enquiries
router.post('/enquiries', enquiryLimiter, validate(createEnquirySchema), enquiries.createEnquiry);

// Gallery / testimonials (public read)
router.get('/gallery', content.listGallery);
router.get('/testimonials', content.listTestimonials);

router.get('/internal/expire-holds', async (req, res, next) => {
  if (!env.cronSecret || req.get('authorization') !== `Bearer ${env.cronSecret}`) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } });
  }
  try {
    const expired = await expireStaleHolds();
    return res.json({ success: true, data: { expired } });
  } catch (error) {
    return next(error);
  }
});

// Admin
router.post('/admin/rooms', ...adminOnly, validate(roomUpsertSchema), rooms.createRoom);
router.patch('/admin/rooms/:id', ...adminOnly, validate(roomUpsertSchema.partial()), rooms.updateRoom);
router.delete('/admin/rooms/:id', ...adminOnly, rooms.deleteRoom);
router.post('/admin/categories', ...adminOnly, validate(categoryUpsertSchema), rooms.upsertCategory);
router.patch('/admin/categories/:id', ...adminOnly, validate(categoryUpsertSchema.partial()), rooms.upsertCategory);
router.get('/admin/bookings', ...adminOnly, validate(paginationSchema, 'query'), bookings.adminListBookings);
router.patch('/admin/bookings/:id/status', ...adminOnly, validate(z.object({ status: z.enum(['PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']) })), bookings.adminUpdateBookingStatus);
router.get('/admin/payments', ...adminOnly, validate(paginationSchema, 'query'), payments.adminListPayments);
router.post('/admin/payments/:id/refund', ...adminOnly, validate(refundSchema), payments.refund);
router.get('/admin/enquiries', ...adminOnly, validate(paginationSchema, 'query'), enquiries.adminListEnquiries);
router.patch('/admin/enquiries/:id', ...adminOnly, validate(updateEnquirySchema), enquiries.updateEnquiry);
router.post('/admin/gallery', ...adminOnly, validate(galleryCreateSchema), content.createGallery);
router.delete('/admin/gallery/:id', ...adminOnly, content.deleteGallery);
router.post('/admin/upload', ...adminOnly, upload.single('file'), content.uploadImage);
router.post('/admin/testimonials', ...adminOnly, validate(testimonialCreateSchema), content.adminCreateTestimonial);
router.get('/admin/testimonials', ...adminOnly, content.adminListTestimonials);
router.delete('/admin/testimonials/:id', ...adminOnly, content.adminDeleteTestimonial);
router.get('/admin/dashboard', ...adminOnly, content.dashboard);

export default router;
