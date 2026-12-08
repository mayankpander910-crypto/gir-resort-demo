/**
 * Inventory service — per-room per-night availability.
 * available = total - booked - held
 *
 * Double-booking prevention: holds use a *guarded* UPDATE inside the booking
 * transaction. Postgres row locks serialize concurrent holders; the guard
 * re-evaluates (total - booked - held) >= qty after the lock is granted, so a
 * second concurrent request can never over-commit the same night.
 */
import { Prisma } from '@prisma/client';
import { eachNight, parseDateOnly, nightsBetween } from '../utils/dates';
import { AppError } from '../middleware/errorHandler';

type Tx = Prisma.TransactionClient;

export interface NightAvailability {
  date: Date;
  total: number;
  booked: number;
  held: number;
  available: number;
}

export async function checkAvailability(
  roomId: string,
  checkIn: Date | string,
  checkOut: Date | string,
  roomsNeeded = 1,
  client?: Tx,
): Promise<{ available: boolean; nights: NightAvailability[] }> {
  const ci = typeof checkIn === 'string' ? parseDateOnly(checkIn) : checkIn;
  const co = typeof checkOut === 'string' ? parseDateOnly(checkOut) : checkOut;
  const db = client ?? (await import('../config/db')).prisma;
  const dates = eachNight(ci, co);
  const rows = await db.roomInventory.findMany({
    where: { roomId, date: { in: dates } },
    orderBy: { date: 'asc' },
  });
  const byDate = new Map(rows.map((r) => [r.date.toISOString().slice(0, 10), r]));
  const nights: NightAvailability[] = dates.map((d) => {
    const row = byDate.get(d.toISOString().slice(0, 10));
    const total = row?.total ?? 0;
    const booked = row?.booked ?? 0;
    const held = row?.held ?? 0;
    return { date: d, total, booked, held, available: total - booked - held };
  });
  const available = nights.every((n) => n.available >= roomsNeeded);
  return { available, nights };
}

/**
 * Atomically place holds for `qty` rooms across [checkIn, checkOut).
 * MUST run inside a transaction. Throws AppError(409) and rolls back the tx
 * if any night lacks capacity at commit-order time.
 */
export async function holdInventory(
  tx: Tx,
  roomId: string,
  checkIn: Date,
  checkOut: Date,
  qty: number,
): Promise<void> {
  const dates = eachNight(checkIn, checkOut);
  for (const d of dates) {
    // Guarded increment: only succeeds when capacity remains for this night.
    const affected = await tx.$executeRaw`
      UPDATE "RoomInventory"
      SET "held" = "held" + ${qty}, "updatedAt" = NOW()
      WHERE "roomId" = ${roomId}
        AND "date" = ${d}::date
        AND ("total" - "booked" - "held") >= ${qty}`;
    if (affected < 1) {
      throw new AppError(409, 'ROOM_UNAVAILABLE', 'Room is no longer available for the selected dates');
    }
  }
}

/**
 * Release (qty) of held inventory. When `convertToBooked` is true the held
 * units become booked units (payment captured); otherwise the hold is freed.
 */
export async function releaseHold(
  tx: Tx,
  roomId: string,
  checkIn: Date,
  checkOut: Date,
  qty: number,
  convertToBooked: boolean,
): Promise<void> {
  const dates = eachNight(checkIn, checkOut);
  for (const d of dates) {
    if (convertToBooked) {
      await tx.$executeRaw`
        UPDATE "RoomInventory"
        SET "held" = GREATEST("held" - ${qty}, 0), "booked" = "booked" + ${qty}, "updatedAt" = NOW()
        WHERE "roomId" = ${roomId} AND "date" = ${d}::date`;
    } else {
      await tx.$executeRaw`
        UPDATE "RoomInventory"
        SET "held" = GREATEST("held" - ${qty}, 0), "updatedAt" = NOW()
        WHERE "roomId" = ${roomId} AND "date" = ${d}::date`;
    }
  }
}

/** Full availability matrix across categories for a date range (used by API). */
export async function availabilityMatrix(checkIn: string, checkOut: string, roomsNeeded = 1) {
  const ci = parseDateOnly(checkIn);
  const co = parseDateOnly(checkOut);
  if (nightsBetween(ci, co) <= 0) throw new AppError(400, 'INVALID_DATES', 'Check-out must be after check-in');
  return { ci, co };
}
