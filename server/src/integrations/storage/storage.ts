// Storage abstraction: local (dev) or S3-compatible. Cloudinary can be added behind the same interface.
// Uploaded files are never served as executable content (see index.ts static config).
import fs from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';

export interface StoredFile { url: string; filename: string; }

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export function validateUpload(mimetype: string, size: number): void {
  if (!ALLOWED_MIME.includes(mimetype)) throw new AppError(400, 'INVALID_FILE_TYPE', 'Only JPG, PNG, WebP or AVIF images are allowed');
  if (size > 5 * 1024 * 1024) throw new AppError(400, 'FILE_TOO_LARGE', 'File exceeds 5MB limit');
}

export async function saveUpload(buffer: Buffer, originalName: string, mimetype: string): Promise<StoredFile> {
  validateUpload(mimetype, buffer.length);
  const ext = path.extname(originalName).toLowerCase() || '.jpg';
  if (!['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(ext)) throw new AppError(400, 'INVALID_FILE_TYPE', 'Invalid file extension');
  const filename = `${Date.now()}-${randomBytes(8).toString('hex')}${ext}`;
  if (env.storageDriver === 's3') {
    // S3 path: use AWS SDK in production. Placeholder keeps interface stable.
    throw new AppError(501, 'S3_NOT_CONFIGURED', 'S3 storage requires AWS SDK configuration — see docs/DEPLOYMENT.md');
  }
  const dir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), buffer);
  return { url: `/uploads/${filename}`, filename };
}
