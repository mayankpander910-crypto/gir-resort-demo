import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { env } from './config/env';
import { prisma } from './config/db';
import router from './routes';
import { errorHandler, notFound } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimit';
import { startJobs } from './jobs/expireHolds';

const app = express();

// Security headers (CSP allows Razorpay checkout + Google Maps embeds)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com', 'https://maps.googleapis.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.razorpay.com'],
      frameSrc: ['https://www.google.com', 'https://maps.google.com'],
    },
  },
  crossOriginResourcePolicy: { policy: 'same-site' },
}));

app.use(cors({ origin: env.corsOrigins, credentials: true }));
app.use(cookieParser());

// Raw body capture for Razorpay webhook signature verification
app.use(express.json({
  limit: '1mb',
  verify: (req: any, _res, buf) => { req.rawBody = buf.toString('utf8'); },
}));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Uploaded files: serve with safe headers, never as executable content
if (env.storageDriver === 'local') {
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(uploadsDir, {
    setHeaders: (res, filePath) => {
      if (/\.(html|js|svg|php)$/i.test(filePath)) res.setHeader('Content-Disposition', 'attachment');
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  }));
}

app.get('/health', (_req, res) => res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } }));
app.use('/api/v1', apiLimiter, router);
app.use(notFound);
app.use(errorHandler);

async function main() {
  await prisma.$connect().catch(() => console.warn('[db] Could not connect — check DATABASE_URL. API will retry per-request.'));
  startJobs();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[server] Gir Hotel API listening on :${env.port} (${env.nodeEnv})`);
  });
}

// Start only when executed directly (not when imported by tests)
if (require.main === module) main();
export default app;
