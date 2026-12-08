# Local Setup Guide

## Prerequisites

- Node.js ≥ 20 (`node -v`)
- npm ≥ 10
- PostgreSQL ≥ 14 (via Docker or native install)
- Redis ≥ 6 (optional — the app degrades gracefully without it)

## 1. Install

```bash
npm install          # installs client + server workspaces
```

## 2. Database & Redis

**Option A — Docker (recommended):**
```bash
docker compose up -d # postgres:14 (db: gir_hotel, user: gir) + redis:7
```

**Option B — local PostgreSQL:**
```sql
CREATE USER gir WITH PASSWORD 'gir_password_change_me';
CREATE DATABASE gir_hotel OWNER gir;
CREATE DATABASE gir_hotel_test OWNER gir;   -- for integration tests
```

## 3. Environment

```bash
cp server/.env.example server/.env
```

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | `postgresql://user:pass@host:5432/gir_hotel?schema=public` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | ✅ | ≥ 32 random chars each (`openssl rand -hex 32`) |
| `CLIENT_URL` / `CORS_ORIGINS` | ✅ | e.g. `http://localhost:5173` |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | prod ✅ | Without them, bookings run in labelled dev-mode |
| `RAZORPAY_WEBHOOK_SECRET` | prod ✅ | For `/api/v1/payments/webhook` |
| `SMTP_HOST/PORT/USER/PASS` | prod ✅ | Without SMTP, emails are logged as `[mail:dev]` |
| `REDIS_URL` | optional | Caching/locks; DB remains source of truth |
| `HOTEL_NAME/PHONE/EMAIL/ADDRESS` | ✅ | Shown in UI + email footers |
| `HOTEL_ADMIN_EMAIL` | ✅ | Receives new enquiry/booking notifications |

## 4. Migrate & seed

```bash
cd server
npm run db:migrate      # prisma migrate dev
npm run db:seed         # sample categories, 9 rooms, 90 days inventory, testimonials
cd ..
```

Seeded admin (change immediately!): `admin@girretreat.example` / `Admin@Gir2026!`

## 5. Run

```bash
npm run dev:all         # API :4000 + client :5173 (Vite proxies /api and /uploads)
```

- Website: http://localhost:5173
- Admin: http://localhost:5173/admin/login
- API health: http://localhost:4000/health

## 6. Tests

```bash
npm test                # server (Vitest + Supertest, needs gir_hotel_test DB) + client (Vitest)
cd server && npx prisma migrate deploy   # apply schema to gir_hotel_test first
```

E2E (needs the full stack running):
```bash
npm install -D @playwright/test && npx playwright install chromium
npx playwright test
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `P1001 Can't reach database server` | Postgres not running / wrong `DATABASE_URL` port |
| `Unique constraint failed` in tests | Re-run `npm run db:migrate` on `gir_hotel_test`; tests self-clean via unique suffixes |
| Razorpay modal doesn't open | Keys missing → dev-mode path used (see README) |
| Emails not arriving | Check SMTP creds; without them the app logs `[mail:dev]` |
| Port 4000/5173 busy | Set `PORT` env (API) or `vite --port` (client) |
