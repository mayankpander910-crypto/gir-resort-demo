// Storage abstraction: local (dev) or S3-compatible. Cloudinary can be added behind the same interface.
// Uploaded files are never served as executable content (see index.ts static config).
import fs from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';

export interface StoredFile { url: string; filename: string; }

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  s3Client ??= new S3Client({
    region: env.s3Region,
    endpoint: env.s3Endpoint || undefined,
    credentials: {
      accessKeyId: env.s3AccessKeyId,
      secretAccessKey: env.s3SecretAccessKey,
    },
  });
  return s3Client;
}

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
    const key = `uploads/${filename}`;
    await getS3Client().send(new PutObjectCommand({
      Bucket: env.s3Bucket,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
      CacheControl: 'public, max-age=31536000, immutable',
    }));
    return { url: `${env.s3PublicBaseUrl.replace(/\/+$/, '')}/${key}`, filename };
  }
  if (env.storageDriver !== 'local') throw new AppError(503, 'STORAGE_UNAVAILABLE', 'Image storage is not configured');
  const dir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), buffer);
  return { url: `/uploads/${filename}`, filename };
}
