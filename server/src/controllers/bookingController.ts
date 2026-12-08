import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { createBooking, cancelBooking } from '../services/bookingService';
import { checkAvailability } from '../services/inventoryService';
import { parseDateOnly } from '../utils/dates';
import { AppError } from '../middleware/errorHandler';
import { audit } from '../middleware/auth';

export async function checkAvailabilityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const q = (req as any).validated ?? req.query;
    const checkIn = parseDateOnly(String(q.checkIn));
    const checkOut = parseDateOnly(String(q.checkOut));
    const roomsNeeded = Number(q.rooms ?? 1);
    const categories = await prisma.roomCategory.findMany({ include: { rooms: { where: { status: 'ACTIVE' } } } });
    const results = [];
    for (const cat of categories) {
      let availableRooms = 0;
      for (const room of cat.rooms) {
        const a = await checkAvailability(room.id, checkIn, checkOut, 1);
        if (a.available) availableRooms++;
      }
      results.push({ category: cat, availableRooms, available: availableRooms >= roomsNeeded });
    }
    res.json({ success: true, data: results });
  } catch (e) { next(e); }
}

export async function createBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = (req as any).validated;
    const userId = (req as any).user?.id;
    const { booking, nightlyPaise, nights, holdTtlSeconds } = await createBooking({ ...input, userId });
    res.status(201).json({ success: true, data: { booking, nightlyPaise, nights, holdTtlSeconds } });
  } catch (e) { next(e); }
}

export async function getBookingByReference(req: Request, res: Response, next: NextFunction) {
  try {
    const { reference } = req.params;
    const booking = await prisma.booking.findUnique({
      where: { reference },
      include: { guest: true, rooms: { include: { room: { include: { category: true } } } }, payments: true },
    });
    if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
    // Guests can only view their own booking (or by reference with email match in future); admins see all.
    const user = (req as any).user;
    const isAdmin = user?.roles?.some((r: string) => ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(r));
    if (!isAdmin && user && booking.userId && booking.userId !== user.id) throw new AppError(403, 'FORBIDDEN', 'Not your booking');
    res.json({ success: true, data: booking });
  } catch (e) { next(e); }
}

export async function bookingHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const { page = 1, limit = 20 } = (req as any).validated ?? {};
    const bookings = await prisma.booking.findMany({
      where: { userId: user.id },
      include: { rooms: { include: { room: { include: { category: true } } } }, payments: true },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit), take: Number(limit),
    });
    const total = await prisma.booking.count({ where: { userId: user.id } });
    res.json({ success: true, data: { bookings, total, page: Number(page), limit: Number(limit) } });
  } catch (e) { next(e); }
}

export async function cancelBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { reason } = (req as any).validated ?? {};
    const user = (req as any).user;
    const isAdmin = user?.roles?.some((r: string) => ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(r));
    const booking = await cancelBooking(id, reason, isAdmin ? undefined : user?.id);
    await audit(req, 'BOOKING_CANCEL', 'Booking', id);
    res.json({ success: true, data: booking });
  } catch (e) { next(e); }
}

export async function adminListBookings(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, search, status } = (req as any).validated ?? {};
    const where: any = {};
    if (status) where.status = status;
    if (search) where.OR = [{ reference: { contains: search, mode: 'insensitive' } }, { guest: { email: { contains: search, mode: 'insensitive' } } }, { guest: { fullName: { contains: search, mode: 'insensitive' } } }];
    const bookings = await prisma.booking.findMany({
      where, include: { guest: true, rooms: { include: { room: { include: { category: true } } } }, payments: true },
      orderBy: { createdAt: 'desc' }, skip: (Number(page) - 1) * Number(limit), take: Number(limit),
    });
    const total = await prisma.booking.count({ where });
    res.json({ success: true, data: { bookings, total, page: Number(page), limit: Number(limit) } });
  } catch (e) { next(e); }
}

export async function adminUpdateBookingStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { status } = (req as any).validated;
    const booking = await prisma.booking.update({ where: { id }, data: { status } });
    await audit(req, 'BOOKING_STATUS', 'Booking', id, { status });
    res.json({ success: true, data: booking });
  } catch (e) { next(e); }
}
