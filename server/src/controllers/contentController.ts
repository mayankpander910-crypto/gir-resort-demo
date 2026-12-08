import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { audit } from '../middleware/auth';
import { saveUpload } from '../integrations/storage/storage';

export async function listGallery(req: Request, res: Response, next: NextFunction) {
  try {
    const images = await prisma.gallery.findMany({ include: { category: true }, orderBy: { sortOrder: 'asc' } });
    res.json({ success: true, data: images });
  } catch (e) { next(e); }
}

export async function createGallery(req: Request, res: Response, next: NextFunction) {
  try {
    const image = await prisma.gallery.create({ data: (req as any).validated });
    await audit(req, 'GALLERY_CREATE', 'Gallery', image.id);
    res.status(201).json({ success: true, data: image });
  } catch (e) { next(e); }
}

export async function deleteGallery(req: Request, res: Response, next: NextFunction) {
  try {
    await prisma.gallery.delete({ where: { id: req.params.id } });
    await audit(req, 'GALLERY_DELETE', 'Gallery', req.params.id);
    res.json({ success: true, data: { message: 'Deleted' } });
  } catch (e) { next(e); }
}

export async function listTestimonials(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await prisma.testimonial.findMany({ where: { isPublished: true }, orderBy: { sortOrder: 'asc' } });
    res.json({ success: true, data: items });
  } catch (e) { next(e); }
}

export async function uploadImage(req: Request, res: Response, next: NextFunction) {
  try {
    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) return res.status(400).json({ success: false, error: { code: 'NO_FILE', message: 'No file uploaded' } });
    const stored = await saveUpload(file.buffer, file.originalname, file.mimetype);
    res.status(201).json({ success: true, data: stored });
  } catch (e) { next(e); }
}

export async function dashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const [totalBookings, checkIns, checkOuts, revenueAgg, pendingAgg, newEnquiries, totalRooms, occupied] = await Promise.all([
      prisma.booking.count(),
      prisma.booking.count({ where: { checkIn: { gte: today, lt: tomorrow }, status: 'CONFIRMED' } }),
      prisma.booking.count({ where: { checkOut: { gte: today, lt: tomorrow }, status: 'CONFIRMED' } }),
      prisma.payment.aggregate({ where: { status: 'CAPTURED' }, _sum: { amountPaise: true } }),
      prisma.payment.aggregate({ where: { status: 'CREATED' }, _sum: { amountPaise: true } }),
      prisma.enquiry.count({ where: { status: 'NEW' } }),
      prisma.room.count({ where: { status: 'ACTIVE' } }),
      prisma.roomInventory.aggregate({ where: { date: { gte: today, lt: tomorrow } }, _sum: { booked: true } }),
    ]);
    const occupiedCount = occupied._sum.booked ?? 0;
    res.json({
      success: true,
      data: {
        totalBookings, todaysCheckIns: checkIns, todaysCheckOuts: checkOuts,
        totalRooms, occupiedRooms: occupiedCount, availableRooms: Math.max(0, totalRooms - occupiedCount),
        totalRevenuePaise: revenueAgg._sum.amountPaise ?? 0,
        pendingPaymentsPaise: pendingAgg._sum.amountPaise ?? 0,
        newEnquiries,
      },
    });
  } catch (e) { next(e); }
}

export async function adminCreateTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await prisma.testimonial.create({ data: (req as any).validated });
    await audit(req, 'TESTIMONIAL_CREATE', 'Testimonial', item.id);
    res.status(201).json({ success: true, data: item });
  } catch (e) { next(e); }
}

export async function adminListTestimonials(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await prisma.testimonial.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ success: true, data: items });
  } catch (e) { next(e); }
}

export async function adminDeleteTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    await prisma.testimonial.delete({ where: { id: req.params.id } });
    await audit(req, 'TESTIMONIAL_DELETE', 'Testimonial', req.params.id);
    res.json({ success: true, data: { message: 'Deleted' } });
  } catch (e) { next(e); }
}
