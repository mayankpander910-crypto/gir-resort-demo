<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Search, Loader2, AlertCircle, XCircle } from 'lucide-vue-next';
import api from '@/services/api';
import { formatINR } from '@/utils/money';
import { prettyDate } from '@/utils/dates';
import type { Booking } from '@/types';
import { useSeo } from '@/composables/useSeo';

useSeo({ title: 'Manage Booking — The Gir Retreat' });

const form = reactive({ reference: '', email: '' });
const booking = ref<Booking | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const cancelling = ref(false);

async function lookup() {
  loading.value = true;
  error.value = null;
  booking.value = null;
  try {
    const { data } = await api.get(`/bookings/${form.reference.trim().toUpperCase()}`);
    if (form.email && data.data.guest.email.toLowerCase() !== form.email.trim().toLowerCase()) {
      error.value = 'This booking reference does not match the email provided.';
      return;
    }
    booking.value = data.data;
  } catch (e: any) {
    error.value = e?.response?.status === 404 ? 'No booking found with that reference.' : 'Lookup failed. Please try again.';
  } finally {
    loading.value = false;
  }
}

async function cancelBooking() {
  if (!booking.value) return;
  if (!confirm(`Cancel booking ${booking.value.reference}? Refunds follow the hotel's cancellation policy.`)) return;
  cancelling.value = true;
  try {
    await api.post(`/bookings/${booking.value.id}/cancel`, { reason: 'Cancelled by guest via manage booking' });
    const { data } = await api.get(`/bookings/${booking.value.reference}`);
    booking.value = data.data;
  } catch (e: any) {
    error.value = e?.response?.data?.error?.message ?? 'Cancellation failed.';
  } finally {
    cancelling.value = false;
  }
}

const inputCls = 'w-full rounded-xl border border-forest/15 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20';
</script>

<template>
  <div class="pt-32 pb-24">
    <div class="container-luxe max-w-3xl">
      <p class="eyebrow">Reservations</p>
      <h1 class="heading-lg mt-4 text-forest">Manage your booking</h1>
      <p class="mt-4 text-charcoal/70">Enter your booking reference (e.g. GIR-2026-A1B2C3) to view details or cancel.</p>

      <form class="mt-9 grid gap-5 rounded-2xl border border-forest/10 bg-white p-8 md:grid-cols-[1.2fr_1.2fr_auto]" @submit.prevent="lookup">
        <label class="block">
          <span class="text-xs uppercase tracking-luxe text-bark">Booking reference *</span>
          <input v-model="form.reference" required :class="inputCls" class="mt-1.5" placeholder="GIR-2026-XXXXXX" />
        </label>
        <label class="block">
          <span class="text-xs uppercase tracking-luxe text-bark">Email (for verification)</span>
          <input v-model="form.email" type="email" :class="inputCls" class="mt-1.5" placeholder="you@example.com" />
        </label>
        <button type="submit" class="btn-primary h-[50px] self-end" :disabled="loading">
          <Loader2 v-if="loading" :size="15" class="animate-spin" />
          <Search v-else :size="15" /> Look up
        </button>
      </form>

      <p v-if="error" class="mt-6 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
        <AlertCircle :size="16" class="mt-0.5 shrink-0" /> {{ error }}
      </p>

      <div v-if="booking" class="mt-10 rounded-2xl border border-forest/10 bg-white p-9">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 pb-5">
          <div>
            <p class="text-xs uppercase tracking-luxe text-bark">Reference</p>
            <p class="font-serif text-2xl text-forest">{{ booking.reference }}</p>
          </div>
          <p class="rounded-full px-5 py-2 text-xs uppercase tracking-luxe" :class="booking.status === 'CONFIRMED' ? 'bg-gold/15 text-gold' : 'bg-ivory-warm text-charcoal/70'">{{ booking.status }}</p>
        </div>
        <dl class="mt-6 grid gap-5 text-sm md:grid-cols-2">
          <div><dt class="text-xs uppercase tracking-luxe text-bark">Guest</dt><dd class="mt-1 text-forest">{{ booking.guest.fullName }}<br />{{ booking.guest.email }}</dd></div>
          <div><dt class="text-xs uppercase tracking-luxe text-bark">Stay</dt><dd class="mt-1 text-forest">{{ prettyDate(booking.checkIn) }} → {{ prettyDate(booking.checkOut) }}</dd></div>
          <div><dt class="text-xs uppercase tracking-luxe text-bark">Amount</dt><dd class="mt-1 text-forest">{{ formatINR(booking.totalPaise) }} (paid {{ formatINR(booking.paidPaise) }})</dd></div>
        </dl>
        <button
          v-if="['CONFIRMED', 'PENDING_PAYMENT'].includes(booking.status)"
          class="mt-8 flex items-center gap-2 rounded-full border border-red-200 px-7 py-3.5 text-[12px] uppercase tracking-[0.18em] text-red-600 transition hover:bg-red-600 hover:text-white"
          :disabled="cancelling"
          @click="cancelBooking"
        >
          <XCircle :size="15" /> {{ cancelling ? 'Cancelling…' : 'Cancel Booking' }}
        </button>
        <p class="mt-3 text-xs text-charcoal/50">Cancellation policy: free cancellation up to 7 days before check-in. Refunds (if any) are processed by the hotel's finance team.</p>
      </div>
    </div>
  </div>
</template>
