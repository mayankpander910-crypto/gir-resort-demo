import crypto from 'crypto';
import { prisma } from '../config/db';
import { getRazorpay } from '../config/razorpay';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { idempotencyKey } from '../utils/reference';
import { confirmBookingAfterPayment } from './bookingService';

export async function createPaymentOrder(bookingId: string, payType: 'ADVANCE' | 'FULL' | 'BALANCE', clientIdempotencyKey?: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payments: true } });
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (booking.status === 'CANCELLED') throw new AppError(409, 'BOOKING_CANCELLED', 'Booking was cancelled');

  const alreadyPaid = booking.payments.filter(p => p.status === 'CAPTURED').reduce((s, p) => s + p.amountPaise, 0);
  const balance = booking.totalPaise - alreadyPaid;
  let amountPaise = 0;
  if (payType === 'ADVANCE') amountPaise = Math.min(booking.advancePaise - alreadyPaid, balance);
  else if (payType === 'FULL') amountPaise = balance;
  else amountPaise = balance;
  if (amountPaise <= 0) throw new AppError(400, 'NOTHING_DUE', 'No balance due for this booking');

  const key = clientIdempotencyKey ?? idempotencyKey();
  const existing = await prisma.payment.findUnique({ where: { idempotencyKey: key } });
  if (existing) return { payment: existing, razorpayOrder: null, reused: true };

  const rzp = getRazorpay();
  let razorpayOrderId: string | null = null;
  if (rzp) {
    const order = await rzp.orders.create({
      amount: amountPaise, currency: 'INR',
      receipt: `booking_${booking.reference}_${Date.now()}`,
      notes: { bookingId: booking.id, reference: booking.reference, payType },
    });
    razorpayOrderId = order.id;
  } else if (env.isProd) {
    throw new AppError(503, 'PAYMENTS_UNAVAILABLE', 'Payment gateway is not configured');
  }
  // In dev without Razorpay keys, order id is simulated and verify accepts test signatures.
  if (!razorpayOrderId) razorpayOrderId = `dev_order_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const payment = await prisma.payment.create({
    data: { bookingId: booking.id, type: payType, amountPaise, status: 'CREATED', razorpayOrderId, idempotencyKey: key },
  });
  const realOrder = razorpayOrderId && !razorpayOrderId.startsWith('dev_order_');
  return { payment, razorpayOrder: realOrder ? { id: razorpayOrderId!, amount: amountPaise, currency: 'INR' } : null, reused: false };
}

export function verifySignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!env.razorpayKeySecret) return signature === 'test-signature'; // dev only
  const expected = crypto.createHmac('sha256', env.razorpayKeySecret).update(`${orderId}|${paymentId}`).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature)); } catch { return false; }
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  if (!env.razorpayWebhookSecret) return true; // dev only — never in prod
  const expected = crypto.createHmac('sha256', env.razorpayWebhookSecret).update(rawBody).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature)); } catch { return false; }
}

/**
 * Server-side verification — the ONLY path that confirms a booking.
 * Idempotent: duplicate verifies/webhooks for the same payment id are no-ops.
 */
export async function verifyAndCapture(razorpayOrderId: string, razorpayPaymentId: string, razorpaySignature: string, opts?: { viaWebhook?: boolean }) {
  // Checkout callbacks must carry a valid HMAC; webhook calls were already authenticated
  // by the X-Razorpay-Signature header over the raw body (verified in the controller).
  if (!opts?.viaWebhook && !verifySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    throw new AppError(400, 'INVALID_SIGNATURE', 'Payment signature verification failed');
  }
  const payment = await prisma.payment.findFirst({ where: { razorpayOrderId, razorpayPaymentId } })
    ?? await prisma.payment.findFirst({ where: { razorpayOrderId } });
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment record not found');
  if (payment.status === 'CAPTURED') return { payment, booking: await prisma.booking.findUnique({ where: { id: payment.bookingId } }), duplicate: true };

  // Optional: fetch payment from Razorpay to confirm amount/status server-side
  const rzp = getRazorpay();
  if (rzp && razorpayPaymentId.startsWith('pay_')) {
    try {
      const fetched: any = await (rzp.payments as any).fetch(razorpayPaymentId);
      if (fetched.amount !== payment.amountPaise) throw new AppError(400, 'AMOUNT_MISMATCH', 'Payment amount does not match order');
      if (!['captured', 'authorized'].includes(fetched.status)) throw new AppError(400, 'PAYMENT_NOT_CAPTURED', 'Payment is not captured');
    } catch (e) {
      if (e instanceof AppError) throw e;
      // If fetch fails due to network, signature already proves authenticity; continue.
    }
  }

  await prisma.payment.update({ where: { id: payment.id }, data: { status: 'CAPTURED', razorpayPaymentId, razorpaySignature } });
  const booking = await confirmBookingAfterPayment(payment.bookingId);
  return { payment: { ...payment, status: 'CAPTURED' }, booking, duplicate: false };
}

export async function handleWebhook(event: any) {
  const entity = event?.payload?.payment?.entity;
  if (!entity?.id || !entity?.order_id) return { handled: false };
  const existing = await prisma.payment.findFirst({ where: { razorpayPaymentId: entity.id } });
  if (existing?.status === 'CAPTURED') return { handled: true, duplicate: true }; // idempotent
  if (event.event === 'payment.captured' || event.event === 'payment.authorized') {
    // Webhook has no signature param in body — signature was verified on raw body before this call.
    return verifyAndCapture(entity.order_id, entity.id, 'webhook-verified', { viaWebhook: true });
  }
  if (event.event === 'payment.failed') {
    await prisma.payment.updateMany({ where: { razorpayOrderId: entity.order_id }, data: { status: 'FAILED', failureReason: entity.error_description ?? 'Payment failed' } });
    return { handled: true };
  }
  return { handled: false };
}

export async function processRefund(paymentId: string, amountPaise: number, reason?: string, adminId?: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status !== 'CAPTURED') throw new AppError(400, 'INVALID_STATE', 'Only captured payments can be refunded');
  if (amountPaise > payment.amountPaise) throw new AppError(400, 'AMOUNT_EXCEEDS', 'Refund exceeds payment amount');
  const rzp = getRazorpay();
  let refundId: string | null = null;
  if (rzp && payment.razorpayPaymentId) {
    const refund: any = await (rzp.payments as any).refund(payment.razorpayPaymentId, { amount: amountPaise, notes: { reason: reason ?? 'Admin refund' } });
    refundId = refund.id;
  }
  const refund = await prisma.refund.create({ data: { paymentId, amountPaise, reason, razorpayRefundId: refundId, status: 'PROCESSED', createdBy: adminId ?? null } });
  await prisma.payment.update({ where: { id: paymentId }, data: { status: amountPaise === payment.amountPaise ? 'REFUNDED' : 'PARTIALLY_REFUNDED' } });
  return refund;
}
