import dotenv from 'dotenv';
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
const nodeEnv = process.env.NODE_ENV ?? (isProduction ? 'production' : 'development');

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? (isProduction ? undefined : fallback);
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

const storageDriver = process.env.STORAGE_DRIVER ?? (isProduction ? '' : 'local');
if (!storageDriver) throw new Error('Missing required env var: STORAGE_DRIVER');
if (storageDriver !== 'local' && storageDriver !== 's3') {
  throw new Error('STORAGE_DRIVER must be either "local" or "s3"');
}
if (isProduction && storageDriver !== 's3') {
  throw new Error('STORAGE_DRIVER must be "s3" in production');
}

const s3Bucket = process.env.S3_BUCKET ?? '';
const s3Region = process.env.S3_REGION ?? (isProduction ? '' : 'ap-south-1');
const s3Endpoint = process.env.S3_ENDPOINT ?? '';
const s3AccessKeyId = process.env.S3_ACCESS_KEY_ID ?? '';
const s3SecretAccessKey = process.env.S3_SECRET_ACCESS_KEY ?? '';
const s3PublicBaseUrl = process.env.S3_PUBLIC_BASE_URL ?? '';
if (storageDriver === 's3') {
  const missing = [
    ['S3_BUCKET', s3Bucket],
    ['S3_REGION', s3Region],
    ['S3_ACCESS_KEY_ID', s3AccessKeyId],
    ['S3_SECRET_ACCESS_KEY', s3SecretAccessKey],
    ['S3_PUBLIC_BASE_URL', s3PublicBaseUrl],
  ].filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) throw new Error(`Missing required S3 env vars: ${missing.join(', ')}`);
  if (!/^https?:\/\//i.test(s3PublicBaseUrl)) {
    throw new Error('S3_PUBLIC_BASE_URL must be an absolute HTTP(S) URL');
  }
}

const jwtAccessSecret = required('JWT_ACCESS_SECRET', 'dev-access-secret-change-me-32chars!!');
const jwtRefreshSecret = required('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me-32chars!');
if (isProduction && (jwtAccessSecret.length < 32 || jwtRefreshSecret.length < 32)) {
  throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must each be at least 32 characters in production');
}

const cronSecret = isProduction ? required('CRON_SECRET') : (process.env.CRON_SECRET ?? '');
if (isProduction && (cronSecret.length < 16 || /\s/.test(cronSecret))) {
  throw new Error('CRON_SECRET must be at least 16 characters and contain no whitespace in production');
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL', 'postgresql://gir:gir_password_change_me@localhost:5432/gir_hotel?schema=public'),
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  jwtAccessSecret,
  jwtRefreshSecret,
  jwtAccessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
  jwtRefreshTtl: process.env.JWT_REFRESH_TTL ?? '7d',
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  corsOrigins: (process.env.CORS_ORIGINS ?? process.env.CLIENT_URL ?? 'http://localhost:5173').split(',').map(s => s.trim()),
  cronSecret,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? '',
  smtpHost: process.env.SMTP_HOST ?? '',
  smtpPort: Number(process.env.SMTP_PORT ?? 587),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER ?? '',
  smtpPass: process.env.SMTP_PASS ?? '',
  mailFrom: process.env.MAIL_FROM ?? 'Gir Retreat <no-reply@example.com>',
  hotelAdminEmail: process.env.HOTEL_ADMIN_EMAIL ?? 'admin@example.com',
  storageDriver,
  s3Bucket,
  s3Region,
  s3Endpoint,
  s3AccessKeyId,
  s3SecretAccessKey,
  s3PublicBaseUrl,
  hotelName: process.env.HOTEL_NAME ?? 'The Gir Retreat',
  hotelPhone: process.env.HOTEL_PHONE ?? '+91-98765-43210',
  hotelEmail: process.env.HOTEL_EMAIL ?? 'stay@girretreat.example',
  hotelAddress: process.env.HOTEL_ADDRESS ?? 'Sasan Gir, Gujarat 362135, India',
  isProd: isProduction,
};
