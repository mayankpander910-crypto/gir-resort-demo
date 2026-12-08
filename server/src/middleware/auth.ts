import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/db';
import { AppError } from './errorHandler';

export interface AuthPayload { userId: string; email: string; roles: string[]; }

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new AppError(401, 'UNAUTHORIZED', 'Missing access token');
    const token = header.slice(7);
    const payload = jwt.verify(token, env.jwtAccessSecret) as AuthPayload;
    const user = await prisma.user.findUnique({ where: { id: payload.userId }, include: { roles: { include: { role: true } } } });
    if (!user || !user.isActive) throw new AppError(401, 'UNAUTHORIZED', 'Account inactive or not found');
    (req as any).user = { id: user.id, email: user.email, name: user.name, roles: user.roles.map(r => r.role.name) };
    next();
  } catch (e) {
    if (e instanceof AppError) return next(e);
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token'));
  }
}

export function requireRole(...allowed: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const roles: string[] = (req as any).user?.roles ?? [];
    if (!roles.some(r => allowed.includes(r))) return next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions'));
    next();
  };
}

export async function audit(req: Request, action: string, entity: string, entityId?: string, metadata?: Record<string, unknown>) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: (req as any).user?.id ?? null,
        action, entity, entityId: entityId ?? null,
        metadata: metadata ? JSON.stringify(metadata) : null,
        ip: req.ip ?? null,
      },
    });
  } catch { /* never block the request on audit failure */ }
}
