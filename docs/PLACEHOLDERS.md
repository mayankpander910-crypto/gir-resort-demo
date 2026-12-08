# Placeholder Data — Replace Before Launch

Everything marked below is realistic **sample content** created for this project. None of it is
the real hotel's data.

## Branding & content
- Hotel name **"The Gir Retreat"**, tagline, logo mark (SVG in `SiteHeader.vue`/`SiteFooter.vue`)
- All photography in `client/public/images/` (AI-generated stand-ins: hero, forest aerial, safari,
  rooms 1–4, dining, pool, nature walk) — replace with the property's real photography
- About/dining/experiences/rooms copy and the four "commitments"
- Est. year card on the About section ("A placeholder year")
- Testimonial quotes and guest names (seed data) — replace with **authorized** real reviews

## Contact & identity (search for `example.com` / `98765`)
- Phone `+91 98765 43210`, WhatsApp link, email `stay@girretreat.example`
- Address `Sasan Gir, Gujarat 362135` (placeholder street line)
- Social media links (Instagram/Facebook/YouTube point to generic domains)
- Google Maps embed uses a generic "Sasan Gir" query — pin the exact property coordinates

## Commercial
- Room categories, descriptions, sizes, bed configs, amenities (seed.ts) — amenities must be
  confirmed by the hotel administrator before publishing
- Prices (₹12,500–₹55,000/night) and seasonal multipliers
- GST rate `12%` (`TAX_RATE` in `server/src/services/bookingService.ts`, `gstRatePct` in seed) —
  confirm with the hotel's tax advisor
- Advance ratio `30%` (`ADVANCE_RATIO`) and hold TTL `15 min` — set to the hotel's policy
- Cancellation policy text (HotelSettings seed + RoomDetails/ManageBooking copy)

## Credentials & config
- Seeded admin `admin@girretreat.example` / `Admin@Gir2026!` — change immediately
- All `server/.env.example` secrets: JWT secrets, Razorpay keys, SMTP, DB password
- `sitemap.xml`/`robots.txt`/JSON-LD use `https://girretreat.example` — set the real domain

## Legal statements to keep accurate
- Safari copy states permits are issued by the Gujarat Forest Department and sightings are never
  guaranteed — keep this (or equivalent) language
- Privacy policy / terms / cancellation policy pages are linked in the footer but need real
  documents from the hotel
