import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { enquiryReference } from '../utils/reference';
import { sendEmail, hotelFooter } from '../integrations/email/mailer';
import { env } from '../config/env';
import { audit } from '../middleware/auth';

export async function createEnquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const { type, name, email, phone, subject, message, website } = (req as any).validated;
    if (website) return res.status(201).json({ success: true, data: { reference: 'received' } }); // honeypot: silently accept
    const reference = enquiryReference();
    const enquiry = await prisma.enquiry.create({ data: { reference, type, name, email, phone, subject, message } });
    await prisma.contactMessage.create({ data: { enquiryId: enquiry.id, name, email, message } }).catch(() => {});
    await sendEmail(email, `We received your enquiry — ${reference}`, `<p>Thank you, ${name}. Our team will reply within 24 hours.</p><p><b>Message:</b> ${message}</p>${hotelFooter}`).catch(() => {});
    await sendEmail(env.hotelAdminEmail, `New enquiry ${reference} (${type})`, `<p>From: ${name} &lt;${email}&gt;${phone ? ` · ${phone}` : ''}</p><p>${message}</p>`).catch(() => {});
    res.status(201).json({ success: true, data: { reference, id: enquiry.id } });
  } catch (e) { next(e); }
}

export async function adminListEnquiries(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, search, status } = (req as any).validated ?? {};
    const where: any = {};
    if (status) where.status = status;
    if (search) where.OR = [{ reference: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }, { name: { contains: search, mode: 'insensitive' } }];
    const enquiries = await prisma.enquiry.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (Number(page) - 1) * Number(limit), take: Number(limit) });
    const total = await prisma.enquiry.count({ where });
    res.json({ success: true, data: { enquiries, total, page: Number(page), limit: Number(limit) } });
  } catch (e) { next(e); }
}

export async function updateEnquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const enquiry = await prisma.enquiry.update({ where: { id }, data: (req as any).validated });
    await audit(req, 'ENQUIRY_UPDATE', 'Enquiry', id);
    res.json({ success: true, data: enquiry });
  } catch (e) { next(e); }
}
