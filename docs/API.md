# REST API Reference — v1

Base URL: `/api/v1` · JSON in/out · Auth: `Authorization: Bearer <accessToken>`
Errors: `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

## Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Create guest account → `{ user, accessToken }` + refresh cookie |
| POST | `/auth/login` | — | Login (rate-limited) |
| POST | `/auth/refresh` | cookie/`refreshToken` | Rotate refresh token → new access token |
| POST | `/auth/logout` | — | Revoke refresh token, clear cookie |
| GET | `/auth/me` | ✅ | Current user profile + roles |

## Rooms & availability
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/rooms` | — | All categories with amenities, rooms, images, base prices |
| GET | `/rooms/:idOrSlug` | — | Single category detail |
| GET | `/availability?checkIn&checkOut&rooms` | — | Live per-category availability matrix |
| POST | `/availability/check` | — | Same, via POST body |

## Bookings
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/bookings` | optional | Create booking + inventory hold (idempotencyKey supported). 409 `ROOM_UNAVAILABLE` on contention |
| GET | `/bookings/:reference` | — | Booking by reference (guest details included) |
| GET | `/bookings/history` | ✅ | Current user's bookings (paginated) |
| POST | `/bookings/:id/cancel` | ✅ | Cancel (ownership-checked; admins any) |

## Payments
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/payments/create-order` | — | Create payment record + Razorpay order (`payType`: ADVANCE/FULL/BALANCE, idempotent) |
| POST | `/payments/verify` | — | **Server-side** HMAC verification → confirms booking |
| POST | `/payments/webhook` | signature | Razorpay events (`payment.captured`, `payment.failed`), idempotent |

## Enquiries
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/enquiries` | — | Create enquiry (honeypot-protected) → unique `ENQ-` reference + emails |

## Content
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/gallery` | — | Published gallery images |
| GET | `/testimonials` | — | Published testimonials |

## Admin (roles: SUPER_ADMIN, ADMIN, STAFF)
| Method | Path | Description |
|---|---|---|
| GET | `/admin/dashboard` | Bookings, check-ins/outs, rooms, revenue (paise), pending payments, new enquiries |
| POST/PATCH/DELETE | `/admin/rooms[/:id]` | Room CRUD + status (ACTIVE/MAINTENANCE/BLOCKED) |
| POST/PATCH | `/admin/categories[/:id]` | Category upsert (price in paise) |
| GET | `/admin/bookings` | Search/filter/paginate bookings |
| PATCH | `/admin/bookings/:id/status` | Status transitions |
| GET | `/admin/payments` | Transaction list + filters |
| POST | `/admin/payments/:id/refund` | Refund (amount paise, reason) |
| GET | `/admin/enquiries` | Enquiry inbox |
| PATCH | `/admin/enquiries/:id` | Update status / internal notes / assignment |
| POST | `/admin/gallery` / DELETE `/admin/gallery/:id` | Manage gallery |
| POST | `/admin/upload` | Image upload (MIME/size-validated, randomized names) |
| POST/GET/DELETE | `/admin/testimonials[/:id]` | Manage testimonials |

All admin mutations write `AuditLog` entries with actor id. Pagination params: `page`, `limit`;
list endpoints accept `search`, `status` where applicable.
