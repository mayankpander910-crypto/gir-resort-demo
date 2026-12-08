import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AppError } from '../middleware/errorHandler';
import { audit } from '../middleware/auth';

export async function listRooms(req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await prisma.roomCategory.findMany({
      include: {
        amenities: { include: { amenity: true } },
        rooms: { where: { status: 'ACTIVE' }, include: { images: { orderBy: { sortOrder: 'asc' } } } },
      },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: categories });
  } catch (e) { next(e); }
}

export async function getRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const category = await prisma.roomCategory.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { amenities: { include: { amenity: true } }, rooms: { where: { status: 'ACTIVE' }, include: { images: { orderBy: { sortOrder: 'asc' } } } } },
    });
    if (!category) throw new AppError(404, 'NOT_FOUND', 'Room category not found');
    res.json({ success: true, data: category });
  } catch (e) { next(e); }
}

export async function createRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const { categoryId, name, status } = (req as any).validated;
    const room = await prisma.room.create({ data: { categoryId, name, status } });
    await audit(req, 'ROOM_CREATE', 'Room', room.id);
    res.status(201).json({ success: true, data: room });
  } catch (e) { next(e); }
}

export async function updateRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const room = await prisma.room.update({ where: { id }, data: (req as any).validated });
    await audit(req, 'ROOM_UPDATE', 'Room', id);
    res.json({ success: true, data: room });
  } catch (e) { next(e); }
}

export async function deleteRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    await prisma.room.delete({ where: { id } });
    await audit(req, 'ROOM_DELETE', 'Room', id);
    res.json({ success: true, data: { message: 'Room deleted' } });
  } catch (e) { next(e); }
}

export async function upsertCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const data = (req as any).validated;
    const { id } = req.params;
    const category = id
      ? await prisma.roomCategory.update({ where: { id }, data })
      : await prisma.roomCategory.create({ data });
    await audit(req, id ? 'CATEGORY_UPDATE' : 'CATEGORY_CREATE', 'RoomCategory', category.id);
    res.json({ success: true, data: category });
  } catch (e) { next(e); }
}
