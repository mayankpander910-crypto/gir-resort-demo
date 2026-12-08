import dotenv from 'dotenv';
dotenv.config();

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL', 'postgresql://gir:gir_password_change_me@localhost:5432/gir_hotel?schema=public'),
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  jwtAccessSecret: required('JWT_ACCESS_SECRET', 'dev-access-secret-change-me-32chars!!'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me-32chars!'),
  jwtAccessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
  jwtRefreshTtl: process.env.JWT_REFRESH_TTL ?? '7d',
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  corsOrigins: (process.env.CORS_ORIGINS ?? process.env.CLIENT_URL ?? 'http://localhost:5173').split(',').map(s => s.trim()),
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
  storageDriver: process.env.STORAGE_DRIVER ?? 'local',
  hotelName: process.env.HOTEL_NAME ?? 'The Gir Retreat',
  hotelPhone: process.env.HOTEL_PHONE ?? '+91-98765-43210',
  hotelEmail: process.env.HOTEL_EMAIL ?? 'stay@girretreat.example',
  hotelAddress: process.env.HOTEL_ADDRESS ?? 'Sasan Gir, Gujarat 362135, India',
  isProd: process.env.NODE_ENV === 'production',
};
