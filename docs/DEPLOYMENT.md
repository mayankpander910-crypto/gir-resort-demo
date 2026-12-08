# Production Deployment

## Build

```bash
npm install
npm run build           # client → client/dist · server → server/dist
```

Serve the built client from any static host/CDN (Netlify, Vercel, Nginx, S3+CloudFront).
The client expects the API at `/api/v1` (same origin) — set `VITE_API_URL` at build time if the
API lives elsewhere.

## Vercel multi-service deployment

The root `vercel.json` defines two Vercel Services (currently in Beta):

- `client`: Vite app rooted at `client/`; its service rewrite sends SPA deep links to `index.html`.
- `server`: Express API rooted at `server/`.
- Public routing: `/api/*` goes to `server`; all other paths go to `client`. The backend receives the original path, so `/api/v1/...` matches the Express mount.
- No service binding is configured: the browser calls the same-origin `/api/v1` route. Bindings are only for server-side service-to-service requests.

Keep the Vercel project root at the repository root so Vercel can read `vercel.json`. Do not set `client/` or `server/` as the Vercel project root. The client uses `/api/v1` by default; leave `VITE_API_URL` unset for same-origin production calls. For local Vite development, `VITE_API_PROXY_TARGET` can override the default API proxy target `http://localhost:4000`.

### Vercel environment variables

Set secrets in Vercel Project Settings for every environment that needs them; do not commit real credentials.

Required by the production API:

- `DATABASE_URL`: reachable PostgreSQL connection string, preferably pooled/TLS-enabled.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`: independent random values, at least 32 characters each.
- `CRON_SECRET`: random value of at least 16 characters, with no whitespace.
- `STORAGE_DRIVER=s3`
- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and `S3_PUBLIC_BASE_URL`.
- `S3_ENDPOINT` only for an S3-compatible provider that requires a custom endpoint (for example, Cloudflare R2).

Uploaded images are stored under the `uploads/` object prefix and returned as public URLs under `S3_PUBLIC_BASE_URL`. Configure the bucket or CDN to serve those objects publicly. Vercel's function filesystem is not persistent, so `STORAGE_DRIVER=local` is deliberately rejected in production. Copy any existing local uploads to the bucket and update stored image URLs when migrating existing data.

Optional integrations:

- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` to enable payments and authenticated webhooks. Payment orders return `503` until gateway keys are configured; webhook requests fail closed without a webhook secret.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, and `HOTEL_ADMIN_EMAIL` to send email.
- `REDIS_URL` is optional; the database remains the source of truth if Redis is unavailable.
- `CLIENT_URL` and `CORS_ORIGINS` are only needed when the browser accesses the API from a different origin. Same-origin `/api/v1` calls do not require CORS.

Apply database migrations to the configured PostgreSQL database before serving traffic:

```bash
npm run db:migrate:deploy --workspace=server
```

The booking-hold cleanup is configured as a Vercel Cron every five minutes and calls the protected `/api/v1/internal/expire-holds` route. Vercel sends `CRON_SECRET` as a Bearer authorization header. Cron jobs run on production deployments; verify the first invocation in the Vercel Schedules/Cron Jobs logs.

Use `vercel dev` (or `vercel dev --local`) from the repository root to exercise the service routing locally.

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

## Object storage (S3-compatible)

The server supports local disk for development and S3-compatible object storage for production.
The S3 driver uses `@aws-sdk/client-s3`; it preserves the existing MIME, size, and randomized-name
validation. Uploaded objects are returned as URLs rooted at `S3_PUBLIC_BASE_URL`. Do not use the
Vercel function filesystem for uploads because it is ephemeral and not shared across instances.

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
