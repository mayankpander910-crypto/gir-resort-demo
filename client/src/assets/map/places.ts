export interface MapPlace {
  name: string;
  label: string;
  kind: 'hotel' | 'park' | 'city' | 'attraction';
  blurb: string;
  distanceKm?: number;
  zoomTo?: [number, number, number, number]; // target viewBox
}

/** Original copy — distances are approximate road distances from Sasan Gir. */
export const MAP_PLACES: Record<string, MapPlace> = {
  'Gir National Park': {
    name: 'Gir National Park',
    label: 'Gir National Park & Sanctuary',
    kind: 'park',
    blurb: 'The last wild home of the Asiatic lion. Dry deciduous forest, teak and rivers that shelter lions, leopards, sambar and over 300 bird species. Safari permits are issued by the Gujarat Forest Department.',
    distanceKm: 5,
    zoomTo: [180, 380, 420, 336],
  },
  'Sasan Gir': {
    name: 'Sasan Gir',
    label: 'Sasan Gir — Our Home',
    kind: 'hotel',
    blurb: 'The gateway settlement to Gir, where our retreat sits among teak and flame-of-the-forest trees. This is where your stay begins.',
    distanceKm: 0,
    zoomTo: [180, 380, 420, 336],
  },
  'Junagadh': {
    name: 'Junagadh',
    label: 'Junagadh',
    kind: 'city',
    blurb: 'An ancient city at the foot of Mount Girnar — stepwells, medieval forts and the sacred Girnar hills beloved of pilgrims and trekkers alike.',
    distanceKm: 65,
    zoomTo: [220, 360, 500, 400],
  },
  'Somnath': {
    name: 'Somnath',
    label: 'Somnath',
    kind: 'attraction',
    blurb: 'One of the twelve Jyotirlinga shrines, standing where the Arabian Sea meets the Kathiawar coast. Sunsets here are quietly spectacular.',
    distanceKm: 45,
    zoomTo: [200, 420, 500, 400],
  },
  'Diu': {
    name: 'Diu',
    label: 'Diu Island',
    kind: 'attraction',
    blurb: 'A laid-back island off the southern tip of Saurashtra — Portuguese-era forts, palm-fringed beaches and the Naida Caves.',
    distanceKm: 95,
    zoomTo: [260, 440, 520, 416],
  },
  'Ahmedabad': {
    name: 'Ahmedabad',
    label: 'Ahmedabad',
    kind: 'city',
    blurb: 'Gujarat’s largest city and a UNESCO World Heritage textile capital — the usual arrival hub for guests flying into the state.',
    distanceKm: 340,
    zoomTo: [500, 140, 560, 448],
  },
  'Rajkot': {
    name: 'Rajkot',
    label: 'Rajkot',
    kind: 'city',
    blurb: 'The commercial heart of Saurashtra, with a charming colonial quarter and the nearest major airport to Gir.',
    distanceKm: 160,
    zoomTo: [300, 240, 520, 416],
  },
  'Dwarka': {
    name: 'Dwarka',
    label: 'Dwarka',
    kind: 'attraction',
    blurb: 'One of the four sacred Char Dham pilgrimage sites, perched on the western tip of the Kathiawar peninsula where the Gomti river meets the sea.',
    distanceKm: 230,
    zoomTo: [60, 240, 560, 448],
  },
  'Bhuj': {
    name: 'Bhuj',
    label: 'Bhuj & the Rann of Kutch',
    kind: 'city',
    blurb: 'Gateway to the white salt desert of the Great Rann of Kutch, with craft villages, textile traditions and stark desert beauty.',
    distanceKm: 350,
    zoomTo: [120, 80, 640, 512],
  },
  'Gandhinagar': {
    name: 'Gandhinagar',
    label: 'Gandhinagar',
    kind: 'city',
    blurb: 'The state capital, planned and green — and home to the Akshardham temple complex.',
    distanceKm: 350,
    zoomTo: [500, 140, 560, 448],
  },
  'Surat': {
    name: 'Surat',
    label: 'Surat',
    kind: 'city',
    blurb: 'Gujarat’s glittering diamond and silk city on the banks of the Tapi river, in the south of the state.',
    distanceKm: 560,
    zoomTo: [540, 380, 560, 448],
  },
  'Vadodara': {
    name: 'Vadodara',
    label: 'Vadodara',
    kind: 'city',
    blurb: 'The royal city of the Gaekwads — Laxmi Vilas Palace, fine museums and a graceful cultural life.',
    distanceKm: 420,
    zoomTo: [560, 260, 560, 448],
  },
  'Kutch': {
    name: 'Kutch',
    label: 'The Rann',
    kind: 'attraction',
    blurb: 'The vast white seasonal salt marsh of the Great Rann — surreal under moonlight during the winter Rann Utsav.',
    distanceKm: 380,
    zoomTo: [120, 60, 680, 544],
  },
};
