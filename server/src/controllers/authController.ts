import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

function signAccess(userId: string, email: string, roles: string[]) {
  return jwt.sign({ userId, email, roles }, env.jwtAccessSecret, { expiresIn: env.jwtAccessTtl as any });
}
async function issueRefresh(userId: string) {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 86400000);
  await prisma.refreshToken.create({ data: { tokenHash: hash, userId, expiresAt } });
  return raw;
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, phone, password } = (req as any).validated;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, phone, passwordHash, roles: { create: [{ role: { connectOrCreate: { where: { name: 'GUEST' }, create: { name: 'GUEST' } } } }] } },
      include: { roles: { include: { role: true } } },
    });
    const roles = user.roles.map(r => r.role.name);
    const accessToken = signAccess(user.id, user.email, roles);
    const refreshToken = await issueRefresh(user.id);
    res.cookie('refresh_token', refreshToken, { httpOnly: true, secure: env.isProd, sameSite: 'lax', maxAge: 7 * 86400000, path: '/api/v1/auth' });
    res.status(201).json({ success: true, data: { user: { id: user.id, name: user.name, email: user.email, roles }, accessToken } });
  } catch (e) { next(e); }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = (req as any).validated;
    const user = await prisma.user.findUnique({ where: { email }, include: { roles: { include: { role: true } } } });
    if (!user || !user.isActive) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const roles = user.roles.map(r => r.role.name);
    const accessToken = signAccess(user.id, user.email, roles);
    const refreshToken = await issueRefresh(user.id);
    res.cookie('refresh_token', refreshToken, { httpOnly: true, secure: env.isProd, sameSite: 'lax', maxAge: 7 * 86400000, path: '/api/v1/auth' });
    res.json({ success: true, data: { user: { id: user.id, name: user.name, email: user.email, roles }, accessToken } });
  } catch (e) { next(e); }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const raw = (req as any).validated?.refreshToken ?? req.cookies?.refresh_token;
    if (!raw) throw new AppError(401, 'UNAUTHORIZED', 'Missing refresh token');
    const hash = crypto.createHash('sha256').update(raw).digest('hex');
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) throw new AppError(401, 'UNAUTHORIZED', 'Refresh token expired or revoked');
    // Rotate: revoke old, issue new
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    const user = await prisma.user.findUnique({ where: { id: stored.userId }, include: { roles: { include: { role: true } } } });
    if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User not found');
    const roles = user.roles.map(r => r.role.name);
    const accessToken = signAccess(user.id, user.email, roles);
    const newRefresh = await issueRefresh(user.id);
    res.cookie('refresh_token', newRefresh, { httpOnly: true, secure: env.isProd, sameSite: 'lax', maxAge: 7 * 86400000, path: '/api/v1/auth' });
    res.json({ success: true, data: { accessToken } });
  } catch (e) { next(e); }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const raw = req.cookies?.refresh_token;
    if (raw) {
      const hash = crypto.createHash('sha256').update(raw).digest('hex');
      await prisma.refreshToken.updateMany({ where: { tokenHash: hash }, data: { revokedAt: new Date() } });
    }
    res.clearCookie('refresh_token', { path: '/api/v1/auth' });
    res.json({ success: true, data: { message: 'Logged out' } });
  } catch (e) { next(e); }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    res.json({ success: true, data: { user } });
  } catch (e) { next(e); }
}
