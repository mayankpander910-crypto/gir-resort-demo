import { prisma } from '../config/db';
import { parseDateOnly, nightsBetween, todayUTC } from '../utils/dates';
import { checkAvailability, holdInventory, releaseHold } from './inventoryService';
import { bookingReference } from '../utils/reference';
import { AppError } from '../middleware/errorHandler';
import { sendEmail, hotelFooter } from '../integrations/email/mailer';
import { env } from '../config/env';
import { formatINR } from '../utils/money';
import { redisSetEx, redisDel } from '../config/redis';

const TAX_RATE = 0.12; // 12% GST — confirm with hotel accountant
const HOLD_TTL_SECONDS = 15 * 60;
const ADVANCE_RATIO = 0.30;

export interface CreateBookingInput {
  checkIn: string; checkOut: string;
  adults: number; children: number; roomsCount: number;
  roomCategoryId: string;
  guest: { fullName: string; email: string; phone: string };
  specialRequests?: string;
  idempotencyKey?: string;
  userId?: string;
}

export async function createBooking(input: CreateBookingInput) {
  const checkIn = parseDateOnly(input.checkIn);
  const checkOut = parseDateOnly(input.checkOut);
  if (checkIn < todayUTC()) throw new AppError(400, 'INVALID_DATES', 'Check-in cannot be in the past');
  const nights = nightsBetween(checkIn, checkOut);
  if (nights <= 0 || nights > 30) throw new AppError(400, 'INVALID_DATES', 'Invalid stay length (1–30 nights)');

  const category = await prisma.roomCategory.findUnique({ where: { id: input.roomCategoryId } });
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Room category not found');
  const guests = input.adults + input.children;
  if (guests > category.maxOccupancy * input.roomsCount) {
    throw new AppError(400, 'CAPACITY_EXCEEDED', `This category sleeps ${category.maxOccupancy} per room`);
  }

  // Pick concrete rooms of this category (ACTIVE only)
  const rooms = await prisma.room.findMany({ where: { categoryId: category.id, status: 'ACTIVE' }, take: input.roomsCount, orderBy: { name: 'asc' } });
  if (rooms.length < input.roomsCount) throw new AppError(409, 'ROOM_UNAVAILABLE', 'Not enough rooms in this category');

  // Pre-check availability (fast fail), then hold atomically in a transaction
  for (const room of rooms) {
    const a = await checkAvailability(room.id, checkIn, checkOut, 1);
    if (!a.available) throw new AppError(409, 'ROOM_UNAVAILABLE', 'Selected room is no longer available for these dates');
  }

  // Seasonal pricing: use latest matching rule else base price
  const seasonal = await prisma.seasonalPricing.findFirst({
    where: { categoryId: category.id, startDate: { lte: checkIn }, endDate: { gte: checkOut } },
    orderBy: { startDate: 'desc' },
  });
  const nightlyPaise = seasonal?.pricePaise ?? category.basePricePaise;
  const subtotal = nightlyPaise * nights * input.roomsCount;
  const taxPaise = Math.round(subtotal * TAX_RATE);
  const totalPaise = subtotal + taxPaise;
  const advancePaise = Math.round(totalPaise * ADVANCE_RATIO);

  const reference = bookingReference();
  const booking = await prisma.$transaction(async (tx) => {
    // Idempotency: same key returns the same booking instead of double-creating
    if (input.idempotencyKey) {
      const existing = await tx.booking.findFirst({ where: { payments: { some: { idempotencyKey: input.idempotencyKey } } } });
      if (existing) return existing;
    }
    const guest = await tx.guest.upsert({
      where: { id: 'unused' }, // placeholder replaced below
      create: { fullName: input.guest.fullName, email: input.guest.email, phone: input.guest.phone },
      update: {},
    }).catch(async () => tx.guest.create({ data: { fullName: input.guest.fullName, email: input.guest.email, phone: input.guest.phone } }));

    const created = await tx.booking.create({
      data: {
        reference, userId: input.userId ?? null, guestId: guest.id,
        checkIn, checkOut, adults: input.adults, children: input.children, roomsCount: input.roomsCount,
        status: 'PENDING_PAYMENT', totalPaise, taxPaise, advancePaise,
        specialRequests: input.specialRequests ?? null,
        rooms: { create: rooms.map(r => ({ roomId: r.id, nights, pricePaise: nightlyPaise })) },
      },
      include: { rooms: true, guest: true },
    });

    for (const room of rooms) await holdInventory(tx, room.id, checkIn, checkOut, 1);

    const expiresAt = new Date(Date.now() + HOLD_TTL_SECONDS * 1000);
    await tx.bookingHold.create({ data: { roomId: rooms[0].id, checkIn, checkOut, status: 'ACTIVE', expiresAt, bookingId: created.id } });
    await redisSetEx(`hold:${created.id}`, HOLD_TTL_SECONDS, '1');
    return created;
  });

  return { booking, nightlyPaise, nights, holdTtlSeconds: HOLD_TTL_SECONDS };
}

export async function confirmBookingAfterPayment(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { rooms: true, guest: true } });
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (booking.status === 'CONFIRMED') return booking; // idempotent
  if (booking.status === 'CANCELLED') throw new AppError(409, 'BOOKING_CANCELLED', 'Booking was cancelled');

  const updated = await prisma.$transaction(async (tx) => {
    for (const br of booking.rooms) {
      await releaseHold(tx, br.roomId, booking.checkIn, booking.checkOut, 1, true);
    }
    await tx.bookingHold.updateMany({ where: { bookingId: booking.id }, data: { status: 'CONSUMED' } });
    const paid = await tx.payment.aggregate({ where: { bookingId: booking.id, status: 'CAPTURED' }, _sum: { amountPaise: true } });
    return tx.booking.update({
      where: { id: booking.id },
      data: { status: 'CONFIRMED', paidPaise: paid._sum.amountPaise ?? 0 },
      include: { rooms: true, guest: true },
    });
  });
  await redisDel(`hold:${booking.id}`);

  // Emails: customer confirmation + hotel notification + receipt summary
  const summary = `<p>Reference: <b>${updated.reference}</b><br/>Check-in: ${updated.checkIn.toISOString().slice(0, 10)} · Check-out: ${updated.checkOut.toISOString().slice(0, 10)}<br/>Guests: ${updated.adults} adult(s), ${updated.children} child(ren) · Rooms: ${updated.roomsCount}<br/>Total: ${formatINR(updated.totalPaise)} · Paid: ${formatINR(updated.paidPaise)} · Balance: ${formatINR(updated.totalPaise - updated.paidPaise)}</p>${hotelFooter}`;
  await sendEmail(updated.guest.email, `Booking confirmed — ${updated.reference} at ${env.hotelName}`, `<h2>Thank you, ${updated.guest.fullName}</h2><p>Your stay at ${env.hotelName} is confirmed.</p>${summary}`).catch(() => {});
  await sendEmail(env.hotelAdminEmail, `New confirmed booking ${updated.reference}`, `<p>Guest: ${updated.guest.fullName} (${updated.guest.email}, ${updated.guest.phone})</p>${summary}`).catch(() => {});
  return updated;
}

export async function cancelBooking(bookingId: string, reason?: string, actorUserId?: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { rooms: true, guest: true } });
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (booking.status === 'CANCELLED') return booking;
  if (booking.status === 'COMPLETED') throw new AppError(409, 'INVALID_STATE', 'Completed bookings cannot be cancelled');

  // Ownership check for guests
  if (actorUserId && booking.userId && booking.userId !== actorUserId) {
    throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own bookings');
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (booking.status === 'PENDING_PAYMENT') {
      for (const br of booking.rooms) await releaseHold(tx, br.roomId, booking.checkIn, booking.checkOut, 1, false);
      await tx.bookingHold.updateMany({ where: { bookingId: booking.id }, data: { status: 'RELEASED' } });
    } else if (booking.status === 'CONFIRMED') {
      for (const br of booking.rooms) {
        const dates = eachNightLocal(booking.checkIn, booking.checkOut);
        for (const d of dates) await tx.roomInventory.updateMany({ where: { roomId: br.roomId, date: d }, data: { booked: { decrement: 1 } } });
      }
    }
    return tx.booking.update({ where: { id: booking.id }, data: { status: 'CANCELLED', cancelledAt: new Date(), cancellationReason: reason ?? null }, include: { rooms: true, guest: true } });
  });
  await redisDel(`hold:${booking.id}`);
  await sendEmail(updated.guest.email, `Booking cancelled — ${updated.reference}`, `<p>Your booking ${updated.reference} has been cancelled.</p>${hotelFooter}`).catch(() => {});
  return updated;
}

function eachNightLocal(checkIn: Date, checkOut: Date): Date[] {
  const out: Date[] = [];
  const cur = new Date(checkIn);
  while (cur < checkOut) { out.push(new Date(cur)); cur.setUTCDate(cur.getUTCDate() + 1); }
  return out;
}

/** Expire abandoned holds (runs on a cron job). */
export async function expireStaleHolds() {
  const stale = await prisma.bookingHold.findMany({ where: { status: 'ACTIVE', expiresAt: { lt: new Date() } }, include: { booking: { include: { rooms: true } } } });
  for (const hold of stale) {
    if (!hold.booking || hold.booking.status !== 'PENDING_PAYMENT') continue;
    await prisma.$transaction(async (tx) => {
      for (const br of hold.booking!.rooms) await releaseHold(tx, br.roomId, hold.checkIn, hold.checkOut, 1, false);
      await tx.bookingHold.update({ where: { id: hold.id }, data: { status: 'EXPIRED' } });
      await tx.booking.update({ where: { id: hold.booking!.id }, data: { status: 'CANCELLED', cancellationReason: 'Payment hold expired' } });
    });
    await redisDel(`hold:${hold.booking.id}`);
  }
  return stale.length;
}
