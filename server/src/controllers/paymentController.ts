import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { createPaymentOrder, verifyAndCapture, handleWebhook, processRefund, verifyWebhookSignature } from '../services/paymentService';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { audit } from '../middleware/auth';

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const { bookingId, payType, idempotencyKey } = (req as any).validated;
    const result = await createPaymentOrder(bookingId, payType, idempotencyKey);
    res.json({ success: true, data: { ...result, keyId: env.razorpayKeyId || 'rzp_test_placeholder' } });
  } catch (e) { next(e); }
}

export async function verify(req: Request, res: Response, next: NextFunction) {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = (req as any).validated;
    const result = await verifyAndCapture(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    res.json({ success: true, data: result });
  } catch (e) { next(e); }
}

export async function webhook(req: Request, res: Response, next: NextFunction) {
  try {
    const rawBody = (req as any).rawBody as string;
    const signature = String(req.headers['x-razorpay-signature'] ?? '');
    if (!verifyWebhookSignature(rawBody, signature)) return res.status(400).json({ success: false, error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature' } });
    const event = JSON.parse(rawBody);
    const result = await handleWebhook(event);
    res.json({ success: true, data: result });
  } catch (e) { next(e); }
}

export async function refund(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { amountPaise, reason } = (req as any).validated;
    const refund = await processRefund(id, amountPaise, reason, (req as any).user?.id);
    await audit(req, 'PAYMENT_REFUND', 'Payment', id, { amountPaise });
    res.json({ success: true, data: refund });
  } catch (e) { next(e); }
}

export async function adminListPayments(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, search, status } = (req as any).validated ?? {};
    const where: any = {};
    if (status) where.status = status;
    if (search) where.OR = [{ razorpayPaymentId: { contains: search } }, { razorpayOrderId: { contains: search } }, { booking: { reference: { contains: search, mode: 'insensitive' } } }];
    const payments = await prisma.payment.findMany({ where, include: { booking: { include: { guest: true } }, refunds: true }, orderBy: { createdAt: 'desc' }, skip: (Number(page) - 1) * Number(limit), take: Number(limit) });
    const total = await prisma.payment.count({ where });
    res.json({ success: true, data: { payments, total, page: Number(page), limit: Number(limit) } });
  } catch (e) { next(e); }
}
