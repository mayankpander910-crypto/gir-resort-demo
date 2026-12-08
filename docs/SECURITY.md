# Security Notes — OWASP Top 10 Mapping & Residual Risks

No system is completely loophole-free. This document maps implemented controls and lists residual
risks with remediation guidance.

## OWASP Top 10 (2021) mapping

| Risk | Controls implemented |
|---|---|
| **A01 Broken Access Control** | Role-based access (`requireAuth` + `requireRole`) on every `/admin/*` route; ownership checks on booking cancellation/history; server-side payment verification (frontend cannot confirm anything) |
| **A02 Cryptographic Failures** | bcrypt (cost 12) password hashing; JWT secrets from env (≥32 chars enforced with dev fallback warnings); refresh tokens stored **hashed** (SHA-256) and rotated on every use; HTTPS enforced at the proxy; no card data stored (Razorpay handles PCI scope) |
| **A03 Injection** | Prisma parameterized queries everywhere; raw SQL only for the guarded inventory update with bound parameters; Zod validation whitelists all inputs; mass-assignment blocked by Zod schemas (unknown keys stripped) |
| **A04 Insecure Design** | Inventory hold model with expiry (15 min) prevents overselling AND abandoned holds; idempotency keys on payment creation; webhook idempotency; capacity validation before pricing |
| **A05 Security Misconfiguration** | Helmet with CSP; strict CORS allowlist from env; stack traces stripped centrally; `X-Content-Type-Options: nosniff`; uploads never executed; error objects carry safe codes only |
| **A06 Vulnerable Components** | Pinned major versions; `npm audit` in CI recommended; Prisma/Express/Zod actively maintained |
| **A07 Auth Failures** | Login rate limiting (5/min/IP) + API rate limiting + booking/enquiry limits; generic 401 messages (no user enumeration); token rotation detects reuse; account lockout hook documented below |
| **A08 Data Integrity Failures** | Razorpay HMAC-SHA256 signature verification (timing-safe compare) + webhook header signature over raw body; payments immutable except controlled refunds; audit log for admin mutations |
| **A09 Logging & Monitoring Failures** | `AuditLog` rows for admin actions; notifications table records mail delivery; logs never contain passwords/tokens/secrets; extend with a SIEM/monitoring agent in production |
| **A10 SSRF** | No server-side URL fetching of user-provided URLs; storage driver writes only to local/S3 with validated MIME types |

## Payment security detail

- Card numbers/CVV are **never** handled by our servers (Razorpay Checkout iframe).
- `POST /payments/verify` recomputes `HMAC-SHA256(order_id|payment_id, key_secret)` and compares
  with `crypto.timingSafeEqual`.
- The webhook endpoint verifies `x-razorpay-signature` over the **raw body** (captured in the JSON
  parser's `verify` hook) and processes each `payment.captured` idempotently.
- Amounts are cross-checked against the order when Razorpay API is reachable.
- Refunds require admin role + are recorded with actor id in `Refund.createdBy`.

## File upload security

- Allowlist: `image/jpeg|png|webp|avif` only; extension allowlist enforced; 5MB cap (multer + app).
- Randomized filenames (`timestamp-randomhex.ext`) prevent guessing/overwrite.
- Static handler sets `nosniff` and forces `Content-Disposition: attachment` for risky extensions.
- `.sh/.php/.html/.svg/.js` uploads rejected.

## Input validation

Every mutating endpoint validates through Zod (`src/validators/*`) with `req.validated` as the
only data source — raw `req.body` is never trusted. Enquiry form has a honeypot field; filled
honeypots are rejected.

## Residual risks & recommended remediation

1. **Refresh-token theft (XSS)** — mitigated by HttpOnly/SameSite cookies + CSP; add
   `__Host-` cookie prefix and per-token device tracking as an upgrade.
2. **Brute-force lockout** — rate limiting slows attacks; add per-account lockout with exponential
   backoff and admin unlock for stronger protection.
3. **Email enumeration on register** — currently returns `EMAIL_EXISTS`; consider generic response
   + out-of-band notice in production.
4. **Webhook replay window** — signatures are verified but timestamps are not; add Razorpay
   `created_at` freshness checks (±5 min) to harden against replay.
5. **S3 driver stub** — the S3 path intentionally throws until configured; implement with bucket
   policies, encryption at rest and least-privilege IAM.
6. **Notification body retention** — prune `Notification` rows on a schedule to limit PII at rest.
7. **Dependency drift** — run `npm audit` / Dependabot continuously; pin exact versions in CI.
8. **Multi-instance hold expiry** — the cron release job is safe to run on multiple nodes
   (guarded SQL), but add a distributed lock (Redis SETNX) to avoid duplicate cron work.

## Test coverage (automated)

`server/tests/` covers: auth failures, RBAC (guest vs admin), input validation & honeypot,
availability from live inventory, full booking→payment→confirm flow, **concurrent booking
contention (double-booking prevention)**, forged-signature rejection, duplicate webhook
idempotency, hold expiry, cancellation inventory release, refunds incl. over-refund rejection,
upload type rejection + randomized names, and error responses without stack traces.
