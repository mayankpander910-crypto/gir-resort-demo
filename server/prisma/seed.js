"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Seed script — sample data for development.
 * ALL content below is PLACEHOLDER and must be replaced with actual hotel
 * information before production (see docs/PLACEHOLDERS.md).
 */
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
function addDays(days) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() + days);
    return d;
}
async function main() {
    console.log('[seed] Seeding database…');
    // Roles
    const roles = ['SUPER_ADMIN', 'ADMIN', 'STAFF', 'GUEST'];
    for (const name of roles)
        await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    // Admin user (PLACEHOLDER credentials — change immediately in production)
    const passwordHash = await bcryptjs_1.default.hash('Admin@Gir2026!', 12);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@girretreat.example' },
        update: {},
        create: {
            name: 'Hotel Administrator', email: 'admin@girretreat.example',
            phone: '+91-98765-43210', passwordHash,
            roles: { create: [{ role: { connect: { name: 'SUPER_ADMIN' } } }] },
        },
    });
    await prisma.admin.upsert({ where: { userId: admin.id }, update: {}, create: { userId: admin.id, designation: 'General Manager' } });
    // Amenities
    const amenityNames = ['Air conditioning', 'Free Wi-Fi', 'Mini bar', 'Tea / coffee maker', 'Private sit-out', 'Rain shower', 'Writing desk', 'Safe locker', 'Room service', 'Daily housekeeping', 'Forest view', 'Private plunge pool'];
    for (const name of amenityNames)
        await prisma.amenity.upsert({ where: { name }, update: {}, create: { name, category: 'ROOM' } });
    // Room categories (PLACEHOLDER names, prices and copy)
    const categories = [
        { name: 'Verandah Room', slug: 'verandah-room', description: 'A serene ground-floor room opening onto a private verandah with garden views. Warm timber, hand-block textiles and quiet luxury.', basePricePaise: 1250000, maxOccupancy: 2, sizeSqft: 420, bedConfig: '1 king bed', amenities: ['Air conditioning', 'Free Wi-Fi', 'Tea / coffee maker', 'Private sit-out', 'Rain shower', 'Safe locker'] },
        { name: 'Gir Forest Suite', slug: 'gir-forest-suite', description: 'A spacious suite with a separate living area and floor-to-ceiling windows framing the teak forest canopy.', basePricePaise: 2250000, maxOccupancy: 3, sizeSqft: 650, bedConfig: '1 king bed + daybed', amenities: ['Air conditioning', 'Free Wi-Fi', 'Mini bar', 'Writing desk', 'Forest view', 'Room service'] },
        { name: 'Watering Hole Cottage', slug: 'watering-hole-cottage', description: 'A standalone cottage beside the seasonal watering hole — prime territory for birdlife and occasional forest visitors at dawn.', basePricePaise: 3250000, maxOccupancy: 4, sizeSqft: 900, bedConfig: '1 king bed + 2 singles', amenities: ['Air conditioning', 'Free Wi-Fi', 'Mini bar', 'Private sit-out', 'Forest view', 'Daily housekeeping'] },
        { name: 'Royal Lion Villa', slug: 'royal-lion-villa', description: 'Our signature villa with a private plunge pool, sun deck and dedicated naturalist on call. The pinnacle of Gir hospitality.', basePricePaise: 5500000, maxOccupancy: 6, sizeSqft: 1600, bedConfig: '2 king beds + living room', amenities: ['Private plunge pool', 'Air conditioning', 'Free Wi-Fi', 'Mini bar', 'Private sit-out', 'Forest view', 'Room service'] },
    ];
    const createdCategories = {};
    for (const c of categories) {
        const cat = await prisma.roomCategory.upsert({
            where: { slug: c.slug },
            update: { description: c.description, basePricePaise: c.basePricePaise },
            create: {
                name: c.name, slug: c.slug, description: c.description,
                basePricePaise: c.basePricePaise, maxOccupancy: c.maxOccupancy,
                sizeSqft: c.sizeSqft, bedConfig: c.bedConfig,
            },
        });
        createdCategories[c.slug] = cat.id;
        for (const aName of c.amenities) {
            const amenity = await prisma.amenity.findUnique({ where: { name: aName } });
            if (amenity)
                await prisma.roomAmenity.upsert({ where: { categoryId_amenityId: { categoryId: cat.id, amenityId: amenity.id } }, update: {}, create: { categoryId: cat.id, amenityId: amenity.id } });
        }
    }
    // Rooms — 4/2/2/1 per category
    const roomPlan = { 'verandah-room': 4, 'gir-forest-suite': 2, 'watering-hole-cottage': 2, 'royal-lion-villa': 1 };
    for (const [slug, count] of Object.entries(roomPlan)) {
        for (let i = 1; i <= count; i++) {
            const name = `${slug.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ')} ${String(i).padStart(2, '0')}`;
            const existing = await prisma.room.findFirst({ where: { name } });
            if (!existing)
                await prisma.room.create({ data: { name, categoryId: createdCategories[slug], status: 'ACTIVE' } });
        }
    }
    // Seasonal pricing (PLACEHOLDER dates/prices): winter peak + festive
    const seasonRules = [
        { name: 'Winter Peak', startDate: addDays(-30), endDate: addDays(60), multiplierPct: 120 },
        { name: 'Festive Season', startDate: addDays(20), endDate: addDays(35), multiplierPct: 150 },
    ];
    for (const slug of Object.keys(createdCategories)) {
        const cat = await prisma.roomCategory.findUnique({ where: { id: createdCategories[slug] } });
        if (!cat)
            continue;
        for (const s of seasonRules) {
            await prisma.seasonalPricing.create({
                data: { categoryId: cat.id, name: s.name, startDate: s.startDate, endDate: s.endDate, pricePaise: Math.round((cat.basePricePaise * s.multiplierPct) / 100) },
            });
        }
    }
    // Inventory for the next 90 days per room (total=1 per room row)
    const rooms = await prisma.room.findMany();
    for (const room of rooms) {
        for (let d = 0; d < 90; d++) {
            await prisma.roomInventory.upsert({
                where: { roomId_date: { roomId: room.id, date: addDays(d) } },
                update: {},
                create: { roomId: room.id, date: addDays(d), total: 1, booked: 0, held: 0 },
            });
        }
    }
    // Testimonials (PLACEHOLDER — replace with real, authorized guest reviews)
    const testimonials = [
        { guestName: 'Ananya Sharma', guestCity: 'Mumbai', rating: 5, content: 'Three days that felt like a month in the best way. The naturalist team made every game drive unforgettable, and the villa plunge pool at sunset is pure magic.' },
        { guestName: 'Rahul Mehta', guestCity: 'Ahmedabad', rating: 5, content: 'Impeccable hospitality. The booking was seamless, the food outstanding, and waking up to birdsong instead of traffic is priceless.' },
        { guestName: 'Emily & James Carter', guestCity: 'London', rating: 5, content: 'A rare combination of genuine wilderness and true luxury. We have stayed at lodges across Africa — Gir Retreat ranks with the finest.' },
        { guestName: 'Priya Nair', guestCity: 'Bengaluru', rating: 4, content: 'Beautiful property, warm staff, and the guided nature walk was a highlight. Our children still talk about the star-gazing evening.' },
    ];
    for (const t of testimonials) {
        const exists = await prisma.testimonial.findFirst({ where: { guestName: t.guestName } });
        if (!exists)
            await prisma.testimonial.create({ data: { ...t, isPublished: true, sortOrder: testimonials.indexOf(t) } });
    }
    // Gallery categories
    for (const [name, slug] of [['Resort', 'resort'], ['Wildlife', 'wildlife'], ['Dining', 'dining'], ['Rooms', 'rooms'], ['Experiences', 'experiences']]) {
        await prisma.galleryCategory.upsert({ where: { slug }, update: {}, create: { name, slug } });
    }
    // Hotel settings (PLACEHOLDER)
    await prisma.hotelSettings.upsert({
        where: { key: 'general' },
        update: {},
        create: {
            key: 'general',
            value: {
                name: 'The Gir Retreat',
                tagline: 'Where the forest keeps its own quiet luxury',
                phone: '+91-98765-43210',
                email: 'stay@girretreat.example',
                whatsapp: '+91-98765-43210',
                address: 'Sasan Gir, Gujarat 362135, India',
                checkInTime: '14:00', checkOutTime: '11:00',
                gstRatePct: 12,
                cancellationPolicy: 'Free cancellation up to 7 days before check-in. 50% refund between 7 days and 72 hours. Non-refundable within 72 hours.',
            },
        },
    });
    console.log('[seed] Done. Admin login: admin@girretreat.example / Admin@Gir2026! (CHANGE BEFORE PRODUCTION)');
}
main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
//# sourceMappingURL=seed.js.map