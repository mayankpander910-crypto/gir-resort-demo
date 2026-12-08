import { defineStore } from 'pinia';
import api from '@/services/api';
import type { Booking, AvailabilityResult } from '@/types';
import { nightsBetween, todayISO, addDaysISO } from '@/utils/dates';

interface BookingState {
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  roomsCount: number;
  selectedCategoryId: string | null;
  guest: { fullName: string; email: string; phone: string; specialRequests: string };
  payType: 'ADVANCE' | 'FULL';
  currentBooking: Booking | null;
  availability: AvailabilityResult[];
  loading: boolean;
  error: string | null;
}

export const useBookingStore = defineStore('booking', {
  state: (): BookingState => ({
    checkIn: addDaysISO(todayISO(), 7),
    checkOut: addDaysISO(todayISO(), 10),
    adults: 2, children: 0, roomsCount: 1,
    selectedCategoryId: null,
    guest: { fullName: '', email: '', phone: '', specialRequests: '' },
    payType: 'FULL',
    currentBooking: null,
    availability: [],
    loading: false,
    error: null,
  }),
  getters: {
    nights: (s) => Math.max(0, nightsBetween(s.checkIn, s.checkOut)),
    selectedCategory(): AvailabilityResult | undefined {
      return this.availability.find((a) => a.category.id === this.selectedCategoryId);
    },
  },
  actions: {
    setDates(checkIn: string, checkOut: string) { this.checkIn = checkIn; this.checkOut = checkOut; },
    async checkAvailability() {
      this.loading = true; this.error = null;
      try {
        const { data } = await api.get('/availability', {
          params: { checkIn: this.checkIn, checkOut: this.checkOut, rooms: this.roomsCount },
        });
        this.availability = data.data;
      } catch (e: any) {
        this.error = e?.response?.data?.error?.message ?? 'Unable to check availability';
      } finally { this.loading = false; }
    },
    async createBooking(): Promise<Booking> {
      this.loading = true; this.error = null;
      try {
        const { data } = await api.post('/bookings', {
          checkIn: this.checkIn, checkOut: this.checkOut,
          adults: this.adults, children: this.children, roomsCount: this.roomsCount,
          roomCategoryId: this.selectedCategoryId,
          guest: { fullName: this.guest.fullName, email: this.guest.email, phone: this.guest.phone },
          specialRequests: this.guest.specialRequests || undefined,
          idempotencyKey: crypto.randomUUID(),
        });
        this.currentBooking = data.data.booking;
        return this.currentBooking!;
      } catch (e: any) {
        this.error = e?.response?.data?.error?.message ?? 'Unable to create booking';
        throw e;
      } finally { this.loading = false; }
    },
  },
});
