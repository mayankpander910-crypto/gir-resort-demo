# The Gir Retreat — Luxury Wildlife Resort Website & Booking Platform

A complete, production-oriented luxury hotel website for **Gir, Gujarat, India**, inspired by the
visual storytelling and interactive map experience of flyward.com — with fully original branding,
copy, imagery and code.

> **All hotel branding, imagery and content are PLACEHOLDER** and must be replaced with the real
> hotel's identity before launch. See [`docs/PLACEHOLDERS.md`](docs/PLACEHOLDERS.md).

---

## What's inside

| Layer | Stack |
|---|---|
| Frontend | Vue 3 (Composition API) · Vite · TypeScript · Tailwind CSS · Vue Router · Pinia · GSAP + ScrollTrigger · Lenis · Swiper · Lucide · Axios |
| Backend | Node.js · Express · TypeScript · Prisma · PostgreSQL · Redis (optional) · JWT (rotating refresh) · Razorpay · Nodemailer |
| Testing | Vitest (unit + API integration) · Supertest · Playwright (E2E) |

### Feature coverage (33/33)

**Category 1 — Website & Design (12):** Home · About · Room categories & details · Room gallery ·
Facilities & amenities · Dining · Contact · Location & Google Maps · Photo & video gallery ·
Mobile responsive · SEO structure (meta/OG/JSON-LD/sitemap/robots) · Social links

**Category 2 — Enquiry & Communication (5):** Contact form · Booking enquiry · Click-to-call &
WhatsApp · Email notifications (guest + hotel) · Enquiry management (statuses, notes, assignment)

**Category 3 — Online Booking (10):** Live availability from DB · Check-in/out selection ·
Guest & room selection · Booking engine · Confirmation page · Cancellation · Booking history ·
Customer emails · Hotel notifications · Booking reference (`GIR-YYYY-XXXXXX`)

**Category 4 — Payments & Razorpay (6):** Razorpay integration · Advance (30%) or full payment ·
Secure processing (server-side signature verification only) · Payment confirmation ·
Transaction records (immutable) · Refunds via admin

### The map experience

`client/src/assets/map/gujaratPaths.ts` contains **real Gujarat geometry** generated from public
district boundary data (equirectangular projection into a 1000×800 SVG viewBox), including:

- stroke-drawn state outline (GSAP `strokeDashoffset` cinematic draw-on)
- 33 simplified district shapes as subtle terrain detail
- highlighted Gir National Park & Sanctuary region
- interactive markers (Ahmedabad, Rajkot, Junagadh, Sasan Gir, Gir NP, Somnath, Diu, Dwarka,
  Bhuj/Kutch, Gandhinagar, Surat, Vadodara) with hover tooltips, click-to-zoom camera moves
  (animated SVG `viewBox`), info panels and distance-from-resort data
- simplified/performant behaviour on mobile, `prefers-reduced-motion` respected everywhere

---

## Quick start (local)

Prereqs: **Node.js ≥ 20**, **PostgreSQL ≥ 14** (or Docker), npm ≥ 10.

```bash
# 1. Install dependencies (npm workspaces: client + server)
npm install

# 2. Start PostgreSQL + Redis (Docker) — or use your own Postgres
docker compose up -d

# 3. Configure the backend
cp server/.env.example server/.env
#    → edit DATABASE_URL, JWT secrets, Razorpay keys, SMTP (see docs/SETUP.md)

# 4. Create schema + sample data
cd server
npm run db:migrate        # creates tables (prisma migrate dev)
npm run db:seed           # sample rooms, inventory, admin user
cd ..

# 5. Run everything (API on :4000, client on :5173)
npm run dev:all
#  → open http://localhost:5173
```

**Admin login (seeded, CHANGE BEFORE PRODUCTION):**
`admin@girretreat.example` / `Admin@Gir2026!` → http://localhost:5173/admin/login

**Without Razorpay keys** the booking flow runs in clearly-labelled *dev-mode*: the payment is
still created and **verified server-side** through the same verify endpoint (test-signature path).
With real `RAZORPAY_KEY_ID/SECRET`, the live Razorpay checkout opens instead. There are **no fake
payment confirmations** in production mode.

---

## Scripts

| Command | Where | Purpose |
|---|---|---|
| `npm run dev:all` | root | Run API + client concurrently |
| `npm run build` | root | Production build of both packages |
| `npm run test` | root | All unit + integration tests |
| `npm run dev` | client/server | Dev server (Vite / tsx watch) |
| `npm run db:migrate` | server | Create/apply migrations |
| `npm run db:seed` | server | Seed sample data |
| `npm run db:studio` | server | Prisma Studio |
| `npm test` | client | Frontend Vitest suite |
| `npx playwright test` | root | E2E suite (needs running stack) |

---

## Project structure

```
gir-hotel/
├── client/                  # Vue 3 SPA
│   ├── public/images/       # Generated placeholder photography (replace!)
│   └── src/
│       ├── assets/map/      # Generated Gujarat SVG geometry + place content
│       ├── components/      # common · layout · animations · map · booking · rooms · gallery
│       ├── views/           # Home · About · Rooms · RoomDetails · Dining · Experiences
│       │                    # Gallery · Contact · Booking · Admin
│       ├── composables/     # useLenis (GSAP+Lenis sync) · useSeo
│       ├── stores/          # Pinia: auth · content · booking
│       ├── services/        # Axios instance + token refresh interceptor
│       └── router/          # Lazy routes + auth/admin guards
├── server/
│   ├── prisma/              # schema.prisma · migrations · seed.ts
│   ├── src/
│   │   ├── config/          # env · db · redis · razorpay
│   │   ├── controllers/     # thin HTTP layer
│   │   ├── services/        # booking · inventory · payment (business logic)
│   │   ├── routes/          # /api/v1 versioned router
│   │   ├── middleware/      # auth (JWT+RBAC) · validate (Zod) · rateLimit · errors
│   │   ├── validators/      # Zod schemas for every input
│   │   ├── integrations/    # email (Nodemailer) · storage (local/S3)
│   │   ├── jobs/            # hold-expiry cron (every 5 min)
│   │   └── utils/           # money (integer paise) · dates · references
│   └── tests/               # Vitest unit + API integration (46 tests)
├── e2e/                     # Playwright specs
├── docs/                    # SETUP · DEPLOYMENT · SECURITY · API · PLACEHOLDERS
└── docker-compose.yml       # PostgreSQL 16 + Redis 7
```

## Key design decisions

- **Money is integer paise everywhere** (DB `Int`, API, UI) — never floats.
- **Double booking is impossible by construction**: inventory holds use guarded, row-locked SQL
  updates inside the booking transaction (verified by a concurrent-request integration test).
- **Bookings are confirmed only after server-side payment verification** (HMAC-SHA256 signature or
  authenticated webhook). Frontend "success" callbacks never confirm anything.
- **Abandoned checkouts auto-expire** (cron job releases holds after 15 minutes).
- **Security**: Helmet + CSP, strict CORS allowlist, Zod validation on every endpoint, rate
  limiting + login throttling, bcrypt(12) passwords, rotating refresh tokens (hashed at rest),
  RBAC on all admin routes, upload MIME/extension/signature checks with randomized filenames,
  audit logging, no stack traces to clients. See [`docs/SECURITY.md`](docs/SECURITY.md) for the
  full OWASP mapping and residual risks.
- **Emails**: Nodemailer via SMTP env config; without SMTP the mailer logs
  `[mail:dev] …` and records notifications as sent (dev fallback only).

## Documentation

| Doc | Contents |
|---|---|
| [`docs/SETUP.md`](docs/SETUP.md) | Step-by-step local setup, env vars, troubleshooting |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production deployment, HTTPS, S3, Razorpay webhooks |
| [`docs/SECURITY.md`](docs/SECURITY.md) | OWASP mapping, threat notes, residual risks |
| [`docs/API.md`](docs/API.md) | REST API reference (v1) |
| [`docs/PLACEHOLDERS.md`](docs/PLACEHOLDERS.md) | Everything that must be replaced with real hotel data |

## Legal notes

- Safari permits in Gir National Park are issued exclusively by the **Gujarat Forest Department**
  through its official booking system. This website **does not operate permits** and **never
  guarantees wildlife sightings** (enforced in the Experiences copy and footer).
- Testimonials, prices, amenities and photography in the seed are illustrative placeholders.
