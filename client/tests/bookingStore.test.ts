import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useBookingStore } from '@/stores/booking';

describe('booking store', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('computes nights from selected dates', () => {
    const store = useBookingStore();
    store.setDates('2026-12-25', '2026-12-28');
    expect(store.nights).toBe(3);
  });
  it('defaults cannot be past-dated relative to today logic', () => {
    const store = useBookingStore();
    expect(store.checkIn >= '2026-12-07').toBe(true);
  });
});
