# Production Deployment

## Build

```bash
npm install
npm run build           # client → client/dist · server → server/dist
```

Serve the built client from any static host/CDN (Netlify, Vercel, Nginx, S3+CloudFront).
The client expects the API at `/api/v1` (same origin) — set `VITE_API_URL` at build time if the
API lives elsewhere.

## Server

```bash
cd server
NODE_ENV=production node dist/index.js    # or PM2: pm2 start dist/index.js -i max
```

### Checklist

- [ ] `NODE_ENV=production`
- [ ] Strong unique `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- [ ] Real `RAZORPAY_KEY_ID/SECRET` + `RAZORPAY_WEBHOOK_SECRET`
- [ ] Real SMTP credentials (`SMTP_*`, `MAIL_FROM`)
- [ ] `CORS_ORIGINS=https://your-domain.com`
- [ ] `DATABASE_URL` with least-privilege DB user, TLS, connection pooling (PgBouncer recommended)
- [ ] `REDIS_URL` for rate limiting + hold caching
- [ ] HTTPS terminator (Nginx/Caddy/ALB) with HSTS; the app sets Helmet headers + CSP
- [ ] `prisma migrate deploy` in the release pipeline (never `migrate dev` in prod)
- [ ] Log shipping + error monitoring (the API logs without secrets)
- [ ] Automated Postgres backups + tested restores

## Razorpay webhooks

1. Dashboard → Webhooks → `https://api.your-domain.com/api/v1/payments/webhook`
2. Events: `payment.captured`, `payment.failed`
3. Set the same value in `RAZORPAY_WEBHOOK_SECRET` — the endpoint rejects mismatched signatures
4. Webhook processing is **idempotent** (duplicate deliveries are no-ops)

## Object storage (S3)

`storage.ts` ships a local driver (`uploads/`) and an S3 interface stub. To go live on S3:
implement `saveUpload`'s S3 branch with `@aws-sdk/client-s3` (bucket with private ACL + CloudFront
signed URLs, or public-read for gallery assets), keeping the existing MIME/size/randomized-name
validation. Uploaded files are always served with `X-Content-Type-Options: nosniff` and never
executed (HTML/JS/SVG uploads are blocked or forced to download).

## Reverse proxy sketch (Nginx)

```nginx
server {
  listen 443 ssl http2;
  server_name girretreat.example;
  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

  location / { root /var/www/gir-hotel/client/dist; try_files $uri /index.html; }
  location /api/ { proxy_pass http://127.0.0.1:4000; proxy_set_header X-Forwarded-For $remote_addr; }
  location /uploads/ { proxy_pass http://127.0.0.1:4000; }
}
```

## Data retention & privacy

- Refresh tokens are hashed and rotated; revoke-all on password change (see SECURITY.md roadmap)
- Enquiry/booking personal data should follow the hotel's privacy policy + DPDP Act (India) posture
- `Notification` rows contain email bodies — prune periodically (a cron prune is a documented extension point)
- Audit logs (`AuditLog`) are append-only via the app; restrict DB write access
