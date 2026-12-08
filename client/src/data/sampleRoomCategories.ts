import type { RoomCategory } from '@/types';

const amenity = (name: string) => ({
  amenity: { id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name },
});

export const SAMPLE_ROOM_CATEGORIES: RoomCategory[] = [
  {
    id: 'preview-verandah-room',
    name: 'Verandah Room',
    slug: 'verandah-room',
    description: 'A serene ground-floor room opening onto a private verandah with garden views. Warm timber, hand-block textiles and quiet luxury.',
    basePricePaise: 1250000,
    maxOccupancy: 2,
    sizeSqft: 420,
    bedConfig: '1 king bed',
    amenities: ['Air conditioning', 'Free Wi-Fi', 'Tea / coffee maker', 'Private sit-out', 'Rain shower', 'Safe locker'].map(amenity),
    rooms: [],
  },
  {
    id: 'preview-gir-forest-suite',
    name: 'Gir Forest Suite',
    slug: 'gir-forest-suite',
    description: 'A spacious suite with a separate living area and floor-to-ceiling windows framing the teak forest canopy.',
    basePricePaise: 2250000,
    maxOccupancy: 3,
    sizeSqft: 650,
    bedConfig: '1 king bed + daybed',
    amenities: ['Air conditioning', 'Free Wi-Fi', 'Mini bar', 'Writing desk', 'Forest view', 'Room service'].map(amenity),
    rooms: [],
  },
  {
    id: 'preview-watering-hole-cottage',
    name: 'Watering Hole Cottage',
    slug: 'watering-hole-cottage',
    description: 'A standalone cottage beside the seasonal watering hole — prime territory for birdlife and occasional forest visitors at dawn.',
    basePricePaise: 3250000,
    maxOccupancy: 4,
    sizeSqft: 900,
    bedConfig: '1 king bed + 2 singles',
    amenities: ['Air conditioning', 'Free Wi-Fi', 'Mini bar', 'Private sit-out', 'Forest view', 'Daily housekeeping'].map(amenity),
    rooms: [],
  },
  {
    id: 'preview-royal-lion-villa',
    name: 'Royal Lion Villa',
    slug: 'royal-lion-villa',
    description: 'Our signature villa with a private plunge pool, sun deck and dedicated naturalist on call. The pinnacle of Gir hospitality.',
    basePricePaise: 5500000,
    maxOccupancy: 6,
    sizeSqft: 1600,
    bedConfig: '2 king beds + living room',
    amenities: ['Private plunge pool', 'Air conditioning', 'Free Wi-Fi', 'Mini bar', 'Private sit-out', 'Forest view', 'Room service'].map(amenity),
    rooms: [],
  },
];
