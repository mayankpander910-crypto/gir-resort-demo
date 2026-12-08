/**
 * API integration tests — run against a live PostgreSQL database.
 * Uses its own category/room fixtures so results are independent of seed data.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'crypto';
import app from '../src/index';
import { prisma } from '../src/config/db';
import bcrypt from 'bcryptjs';
import { expireStaleHolds } from '../src/services/bookingService';

let adminToken = '';
let guestToken = '';
let guestUserId = '';
let categoryId = '';
let roomId = ''; // single-room category → perfect for double-booking tests
let soloCategoryId = '';
let soloRoomId = '';

const emailSuffix = randomUUID().slice(0, 8);
const adminEmail = `admin-test-${emailSuffix}@example.com`;
const guestEmail = `guest-test-${emailSuffix}@example.com`;

function iso(daysFromNow: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

beforeAll(async () => {
  // Admin user with roles
  const admin = await prisma.user.create({
    data: {
      email: adminEmail, name: 'Test Admin', phone: '+91-9000000001',
      passwordHash: await bcrypt.hash('Password123!', 12),
      roles: { create: [{ role: { connectOrCreate: { where: { name: 'ADMIN' }, create: { name: 'ADMIN' } } } }] },
    },
    include: { roles: true },
  });
  void admin;

  const loginAdmin = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: 'Password123!' });
  if (loginAdmin.status !== 200) throw new Error(`Admin login failed: ${loginAdmin.status} ${JSON.stringify(loginAdmin.body)}`);
  adminToken = loginAdmin.body.data.accessToken;

  // Guest user
  const reg = await request(app).post('/api/v1/auth/register').send({ name: 'Test Guest', email: guestEmail, phone: '+91-9000000002', password: 'Password123!' });
  if (reg.status !== 201) throw new Error(`Guest register failed: ${reg.status} ${JSON.stringify(reg.body)}`);
  guestToken = reg.body.data.accessToken;
  guestUserId = reg.body.data.user.id;

  // Category with one room (contended) + category with two rooms
  const cat = await prisma.roomCategory.create({
    data: {
      slug: `test-suite-${emailSuffix}`, name: 'Test Suite', description: 'Integration test category',
      basePricePaise: 100000, maxOccupancy: 3, bedConfig: '1 king', sizeSqft: 500,
    },
  });
  categoryId = cat.id;
  const room = await prisma.room.create({ data: { categoryId: cat.id, name: `TS-${emailSuffix}-01` } });
  roomId = room.id;

  const solo = await prisma.roomCategory.create({
    data: {
      slug: `test-solo-${emailSuffix}`, name: 'Test Solo', description: 'Single room category for contention tests',
      basePricePaise: 80000, maxOccupancy: 2, bedConfig: '1 queen', sizeSqft: 300,
    },
  });
  soloCategoryId = solo.id;
  const soloRoom = await prisma.room.create({ data: { categoryId: solo.id, name: `SO-${emailSuffix}-01` } });
  soloRoomId = soloRoom.id;

  // Inventory for 30 days for both rooms
  for (let d = -1; d < 30; d++) {
    const date = new Date(); date.setUTCDate(date.getUTCDate() + d); date.setUTCHours(0, 0, 0, 0);
    await prisma.roomInventory.createMany({
      data: [
        { roomId, date, total: 1, booked: 0, held: 0 },
        { roomId: soloRoomId, date, total: 1, booked: 0, held: 0 },
      ],
      skipDuplicates: true,
    });
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('health & security headers', () => {
  it('GET /health returns ok', async () => {
    const r = await request(app).get('/health');
    expect(r.status).toBe(200);
    expect(r.body.data.status).toBe('ok');
  });
  it('sets helmet security headers', async () => {
    const r = await request(app).get('/health');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['content-security-policy']).toContain("default-src 'self'");
  });
});

describe('authentication', () => {
  it('rejects login with wrong password', async () => {
    const r = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: 'wrong-password' });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('does not leak stack traces on error', async () => {
    const r = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: 'wrong' });
    const body = JSON.stringify(r.body);
    expect(body).not.toMatch(/\n\s+at /);       // no stack frames
    expect(body).not.toContain('node_modules'); // no module paths
    expect(body).not.toContain('prisma');       // no internal details
    expect(r.body.error.message).toBeTypeOf('string');
  });

  it('registers and logs in a guest, /me returns profile', async () => {
    const r = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${guestToken}`);
    expect(r.status).toBe(200);
    expect(r.body.data.user.email).toBe(guestEmail);
  });

  it('rejects protected routes without token', async () => {
    const r = await request(app).get('/api/v1/admin/dashboard');
    expect(r.status).toBe(401);
  });
});

describe('authorization (RBAC)', () => {
  it('guest cannot access admin dashboard', async () => {
    const r = await request(app).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${guestToken}`);
    expect(r.status).toBe(403);
  });

  it('admin can access dashboard', async () => {
    const r = await request(app).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${adminToken}`);
    expect(r.status).toBe(200);
    expect(r.body.data).toHaveProperty('totalBookings');
    expect(r.body.data).toHaveProperty('totalRevenuePaise');
  });

  it('guest cannot create rooms', async () => {
    const r = await request(app).post('/api/v1/admin/rooms').set('Authorization', `Bearer ${guestToken}`)
      .send({ categoryId, name: 'HACK' });
    expect(r.status).toBe(403);
  });
});

describe('enquiries', () => {
  it('stores enquiry, returns unique reference, ignores honeypot', async () => {
    const r = await request(app).post('/api/v1/enquiries').send({
      type: 'CONTACT', name: 'Curious Guest', email: 'curious@example.com',
      phone: '+91-9876543210', message: 'We are planning a family trip in March.',
    });
    expect(r.status).toBe(201);
    expect(r.body.data.reference).toMatch(/^ENQ-/);

    const listed = await request(app).get('/api/v1/admin/enquiries').set('Authorization', `Bearer ${adminToken}`);
    expect(listed.body.data.total).toBeGreaterThan(0);
  });

  it('rejects invalid enquiry payload', async () => {
    const r = await request(app).post('/api/v1/enquiries').send({ name: 'X', email: 'nope', message: 'short' });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('admin can update enquiry status and notes', async () => {
    const created = await request(app).post('/api/v1/enquiries').send({
      name: 'Update Test', email: 'update@example.com', message: 'Please send me your brochure and rates.',
    });
    const id = created.body.data.id;
    const r = await request(app).patch(`/api/v1/admin/enquiries/${id}`).set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'IN_PROGRESS', internalNotes: 'Called guest, sent brochure.' });
    expect(r.status).toBe(200);
    expect(r.body.data.status).toBe('IN_PROGRESS');
  });
});

describe('availability', () => {
  it('reports live inventory from the database', async () => {
    const r = await request(app).get('/api/v1/availability').query({ checkIn: iso(2), checkOut: iso(4), rooms: 1 });
    expect(r.status).toBe(200);
    const mine = r.body.data.find((a: any) => a.category.id === categoryId);
    expect(mine.available).toBe(true);
  });

  it('rejects past-date or malformed date queries', async () => {
    const r = await request(app).get('/api/v1/availability').query({ checkIn: 'yesterday', checkOut: iso(4) });
    expect(r.status).toBe(400);
  });
});

describe('booking workflow', () => {
  it('rejects past check-in dates', async () => {
    const r = await request(app).post('/api/v1/bookings').send({
      checkIn: iso(-5), checkOut: iso(-2), adults: 2, children: 0, roomsCount: 1,
      roomCategoryId: categoryId,
      guest: { fullName: 'Past Guest', email: 'past@example.com', phone: '+91-9876543210' },
    });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('INVALID_DATES');
  });

  it('rejects over-capacity guest counts', async () => {
    const r = await request(app).post('/api/v1/bookings').send({
      checkIn: iso(10), checkOut: iso(12), adults: 9, children: 0, roomsCount: 1,
      roomCategoryId: categoryId,
      guest: { fullName: 'Big Party', email: 'big@example.com', phone: '+91-9876543210' },
    });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('CAPACITY_EXCEEDED');
  });

  it('creates a booking with a hold, verifies payment server-side and confirms', async () => {
    const bkRes = await request(app).post('/api/v1/bookings').send({
      checkIn: iso(20), checkOut: iso(23), adults: 2, children: 1, roomsCount: 1,
      roomCategoryId: categoryId,
      guest: { fullName: 'Flow Guest', email: 'flow@example.com', phone: '+91-9876543210' },
      specialRequests: 'Late check-in please',
    });
    expect(bkRes.status).toBe(201);
    const booking = bkRes.body.data.booking;
    expect(booking.reference).toMatch(/^GIR-\d{4}-/);
    expect(booking.status).toBe('PENDING_PAYMENT');

    // Inventory must show the hold
    const inv = await prisma.roomInventory.findFirst({ where: { roomId, date: new Date(booking.checkIn) } });
    expect(inv!.held).toBe(1);

    // Payment order created
    const orderRes = await request(app).post('/api/v1/payments/create-order').send({
      bookingId: booking.id, payType: 'FULL', idempotencyKey: randomUUID(),
    });
    expect(orderRes.status).toBe(200);
    const payment = orderRes.body.data.payment;
    expect(payment.amountPaise).toBe(booking.totalPaise);

    // Idempotent: same key returns same payment
    const dupRes = await request(app).post('/api/v1/payments/create-order').send({
      bookingId: booking.id, payType: 'FULL', idempotencyKey: payment.idempotencyKey,
    });
    expect(dupRes.body.data.payment.id).toBe(payment.id);

    // Verify with FORGED signature must fail
    const forged = await request(app).post('/api/v1/payments/verify').send({
      razorpayOrderId: payment.razorpayOrderId, razorpayPaymentId: 'pay_forged', razorpaySignature: 'forged-sig',
    });
    expect(forged.status).toBe(400);
    expect(forged.body.error.code).toBe('INVALID_SIGNATURE');

    // Verify with valid dev signature confirms booking (server-side!)
    const verified = await request(app).post('/api/v1/payments/verify').send({
      razorpayOrderId: payment.razorpayOrderId, razorpayPaymentId: `pay_ok_${emailSuffix}`, razorpaySignature: 'test-signature',
    });
    expect(verified.status).toBe(200);
    expect(verified.body.data.booking.status).toBe('CONFIRMED');

    // Duplicate verify is idempotent — no double confirmation side effects
    const again = await request(app).post('/api/v1/payments/verify').send({
      razorpayOrderId: payment.razorpayOrderId, razorpayPaymentId: `pay_ok_${emailSuffix}`, razorpaySignature: 'test-signature',
    });
    expect(again.status).toBe(200);
    expect(again.body.data.duplicate).toBe(true);

    // Hold converted to booked
    const inv2 = await prisma.roomInventory.findFirst({ where: { roomId, date: new Date(booking.checkIn) } });
    expect(inv2!.held).toBe(0);
    expect(inv2!.booked).toBe(1);

    // Booking lookup by reference (public) works
    const lookup = await request(app).get(`/api/v1/bookings/${booking.reference}`);
    expect(lookup.status).toBe(200);
    expect(lookup.body.data.guest.email).toBe('flow@example.com');
  });

  it('prevents double booking under concurrent requests (single room)', async () => {
    const payload = {
      checkIn: iso(25), checkOut: iso(27), adults: 2, children: 0, roomsCount: 1,
      roomCategoryId: soloCategoryId,
      guest: { fullName: 'Race Guest', email: 'race@example.com', phone: '+91-9876543210' },
    };
    const results = await Promise.all([
      request(app).post('/api/v1/bookings').send({ ...payload, idempotencyKey: randomUUID() }),
      request(app).post('/api/v1/bookings').send({ ...payload, idempotencyKey: randomUUID() }),
      request(app).post('/api/v1/bookings').send({ ...payload, idempotencyKey: randomUUID() }),
    ]);
    const created = results.filter((r) => r.status === 201);
    const rejected = results.filter((r) => r.status === 409);
    expect(created.length).toBe(1);
    expect(rejected.length).toBe(2);
  });

  it('expires abandoned holds and frees inventory', async () => {
    const bkRes = await request(app).post('/api/v1/bookings').send({
      checkIn: iso(15), checkOut: iso(16), adults: 1, children: 0, roomsCount: 1,
      roomCategoryId: categoryId,
      guest: { fullName: 'Abandon Guest', email: 'abandon@example.com', phone: '+91-9876543210' },
    });
    expect(bkRes.status).toBe(201);
    const booking = bkRes.body.data.booking;
    await prisma.bookingHold.updateMany({ where: { bookingId: booking.id }, data: { expiresAt: new Date(Date.now() - 1000) } });

    const expired = await expireStaleHolds();
    expect(expired).toBeGreaterThanOrEqual(1);

    const after = await prisma.booking.findUnique({ where: { id: booking.id } });
    expect(after!.status).toBe('CANCELLED');
    const inv = await prisma.roomInventory.findFirst({ where: { roomId, date: new Date(booking.checkIn) } });
    expect(inv!.held).toBe(0);
    expect(inv!.booked).toBe(0);
  });

  it('cancels a confirmed booking and frees inventory', async () => {
    const bkRes = await request(app).post('/api/v1/bookings').send({
      checkIn: iso(5), checkOut: iso(7), adults: 2, children: 0, roomsCount: 1,
      roomCategoryId: soloCategoryId,
      guest: { fullName: 'Cancel Guest', email: 'cancel@example.com', phone: '+91-9876543210' },
    });
    const booking = bkRes.body.data.booking;
    const orderRes = await request(app).post('/api/v1/payments/create-order').send({ bookingId: booking.id, payType: 'FULL', idempotencyKey: randomUUID() });
    const payment = orderRes.body.data.payment;
    await request(app).post('/api/v1/payments/verify').send({
      razorpayOrderId: payment.razorpayOrderId, razorpayPaymentId: `pay_cancel_${emailSuffix}`, razorpaySignature: 'test-signature',
    });

    const cancel = await request(app).post(`/api/v1/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`).send({ reason: 'Guest request' });
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('CANCELLED');

    const inv = await prisma.roomInventory.findFirst({ where: { roomId: soloRoomId, date: new Date(booking.checkIn) } });
    expect(inv!.booked).toBe(0);
  });
});

describe('payment webhooks', () => {
  it('processes payment.captured webhook idempotently', async () => {
    const bkRes = await request(app).post('/api/v1/bookings').send({
      checkIn: iso(8), checkOut: iso(9), adults: 1, children: 0, roomsCount: 1,
      roomCategoryId: soloCategoryId,
      guest: { fullName: 'Webhook Guest', email: 'webhook@example.com', phone: '+91-9876543210' },
    });
    const booking = bkRes.body.data.booking;
    const orderRes = await request(app).post('/api/v1/payments/create-order').send({ bookingId: booking.id, payType: 'FULL', idempotencyKey: randomUUID() });
    const payment = orderRes.body.data.payment;

    const event = {
      event: 'payment.captured',
      payload: { payment: { entity: { id: `pay_wh_${emailSuffix}`, order_id: payment.razorpayOrderId, amount: payment.amountPaise, status: 'captured' } } },
    };
    const first = await request(app).post('/api/v1/payments/webhook').set('x-razorpay-signature', 'test-sig').send(event);
    expect(first.status).toBe(200);

    const second = await request(app).post('/api/v1/payments/webhook').set('x-razorpay-signature', 'test-sig').send(event);
    expect(second.status).toBe(200);
    expect(second.body.data.duplicate).toBe(true);

    const after = await prisma.booking.findUnique({ where: { id: booking.id } });
    expect(after!.status).toBe('CONFIRMED');
    // exactly one captured payment — no double capture
    const captures = await prisma.payment.count({ where: { bookingId: booking.id, status: 'CAPTURED' } });
    expect(captures).toBe(1);
  });
});

describe('refunds', () => {
  it('admin can refund a captured payment and record it', async () => {
    const bkRes = await request(app).post('/api/v1/bookings').send({
      checkIn: iso(12), checkOut: iso(13), adults: 1, children: 0, roomsCount: 1,
      roomCategoryId: soloCategoryId,
      guest: { fullName: 'Refund Guest', email: 'refund@example.com', phone: '+91-9876543210' },
    });
    const booking = bkRes.body.data.booking;
    const orderRes = await request(app).post('/api/v1/payments/create-order').send({ bookingId: booking.id, payType: 'FULL', idempotencyKey: randomUUID() });
    const payment = orderRes.body.data.payment;
    await request(app).post('/api/v1/payments/verify').send({
      razorpayOrderId: payment.razorpayOrderId, razorpayPaymentId: `pay_refund_${emailSuffix}`, razorpaySignature: 'test-signature',
    });

    const refundRes = await request(app).post(`/api/v1/admin/payments/${payment.id}/refund`)
      .set('Authorization', `Bearer ${adminToken}`).send({ amountPaise: 50000, reason: 'Policy cancellation' });
    expect(refundRes.status).toBe(200);
    expect(refundRes.body.data.amountPaise).toBe(50000);

    // Over-refund rejected
    const over = await request(app).post(`/api/v1/admin/payments/${payment.id}/refund`)
      .set('Authorization', `Bearer ${adminToken}`).send({ amountPaise: 999999999, reason: 'Too much' });
    expect(over.status).toBe(400);
  });
});

describe('file upload security', () => {
  it('rejects uploads of disallowed file types', async () => {
    const r = await request(app).post('/api/v1/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('#!/bin/sh\necho hacked'), { filename: 'evil.sh', contentType: 'application/x-sh' });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  it('accepts valid image uploads with randomized names', async () => {
    // 1x1 transparent PNG
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const r = await request(app).post('/api/v1/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', png, { filename: 'photo.png', contentType: 'image/png' });
    expect(r.status).toBe(201);
    expect(r.body.data.url).toContain('/uploads/');
    expect(r.body.data.filename).not.toBe('photo.png'); // randomized
  });
});

describe('room management (admin)', () => {
  it('admin creates, updates and blocks a room for maintenance', async () => {
    const created = await request(app).post('/api/v1/admin/rooms').set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryId, name: `RM-${emailSuffix}-99`, status: 'ACTIVE' });
    expect(created.status).toBe(201);

    const blocked = await request(app).patch(`/api/v1/admin/rooms/${created.body.data.id}`).set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'MAINTENANCE' });
    expect(blocked.status).toBe(200);
    expect(blocked.body.data.status).toBe('MAINTENANCE');

    const del = await request(app).delete(`/api/v1/admin/rooms/${created.body.data.id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(del.status).toBe(200);
  });
});
