import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import RoomCard from '@/components/rooms/RoomCard.vue';
import type { RoomCategory } from '@/types';

const category: RoomCategory = {
  id: 'c1', name: 'Verandah Room', slug: 'verandah-room', description: 'A serene room.',
  basePricePaise: 1250000, maxOccupancy: 2, sizeSqft: 420, bedConfig: '1 king bed',
  amenities: [{ amenity: { id: 'a1', name: 'Free Wi-Fi' } }],
  rooms: [{ id: 'r1', name: 'VR-01', status: 'ACTIVE', images: [{ id: 'i1', url: '/images/room-1.jpg', sortOrder: 0 }] }],
};

const global = {
  stubs: {
    'router-link': { template: '<a><slot /></a>' },
  },
};

describe('RoomCard', () => {
  it('renders category name and pricing from paise', () => {
    const wrapper = mount(RoomCard, { props: { category, index: 0 }, global });
    expect(wrapper.text()).toContain('Verandah Room');
    expect(wrapper.text()).toContain('₹12,500');
    expect(wrapper.text()).toContain('Sleeps 2');
    expect(wrapper.text()).toContain('1 king bed');
  });
  it('exposes View Details and Book Now actions', () => {
    const wrapper = mount(RoomCard, { props: { category, index: 0 }, global });
    expect(wrapper.text()).toContain('View Details');
    expect(wrapper.text()).toContain('Book Now');
  });
});
