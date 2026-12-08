<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { CheckCircle2, Download, Mail, Loader2 } from 'lucide-vue-next';
import api from '@/services/api';
import { formatINR } from '@/utils/money';
import { prettyDate } from '@/utils/dates';
import type { Booking } from '@/types';
import { useSeo } from '@/composables/useSeo';

const route = useRoute();
const booking = ref<Booking | null>(null);
const loading = ref(true);
useSeo({ title: 'Booking Confirmed — The Gir Retreat' });

onMounted(async () => {
  try {
    const { data } = await api.get(`/bookings/${route.params.reference}`);
    booking.value = data.data;
  } finally {
    loading.value = false;
  }
});

function printSummary() {
  window.print();
}
</script>

<template>
  <div class="pt-32 pb-24">
    <div class="container-luxe max-w-3xl">
      <div v-if="loading" class="flex justify-center py-24"><Loader2 :size="36" class="animate-spin text-gold" /></div>

      <template v-else-if="booking">
        <div class="text-center">
          <CheckCircle2 :size="64" class="mx-auto text-gold" />
          <h1 class="heading-lg mt-6 text-forest">Your stay is confirmed</h1>
          <p class="mt-4 text-charcoal/70">
            A confirmation email is on its way to <b>{{ booking.guest.email }}</b>
            <span v-if="route.query.dev" class="mt-2 block rounded-lg bg-amber-50 px-4 py-2 text-xs text-amber-800">
              Dev-mode payment verification was used for this booking (no Razorpay keys configured).
            </span>
          </p>
        </div>

        <div class="mt-12 rounded-2xl border border-forest/10 bg-white p-9 shadow-lg">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-forest/10 pb-6">
            <div>
              <p class="text-xs uppercase tracking-luxe text-bark">Booking reference</p>
              <p class="mt-1 font-serif text-3xl text-forest">{{ booking.reference }}</p>
            </div>
            <p class="rounded-full bg-gold/15 px-5 py-2 text-xs uppercase tracking-luxe text-gold">{{ booking.status }}</p>
          </div>

          <dl class="mt-6 grid gap-5 text-sm md:grid-cols-2">
            <div><dt class="text-xs uppercase tracking-luxe text-bark">Guest</dt><dd class="mt-1 text-forest">{{ booking.guest.fullName }}<br />{{ booking.guest.email }}<br />{{ booking.guest.phone }}</dd></div>
            <div><dt class="text-xs uppercase tracking-luxe text-bark">Stay</dt><dd class="mt-1 text-forest">{{ prettyDate(booking.checkIn) }} → {{ prettyDate(booking.checkOut) }}<br />{{ booking.adults }} adults · {{ booking.children }} children · {{ booking.roomsCount }} rooms</dd></div>
            <div v-for="br in booking.rooms" :key="br.id"><dt class="text-xs uppercase tracking-luxe text-bark">Room</dt><dd class="mt-1 text-forest">{{ br.room?.category?.name ?? br.room?.name }} · {{ br.nights }} nights</dd></div>
            <div><dt class="text-xs uppercase tracking-luxe text-bark">Payment</dt><dd class="mt-1 text-forest">Paid {{ formatINR(booking.paidPaise) }} of {{ formatINR(booking.totalPaise) }}<br />Balance: {{ formatINR(booking.totalPaise - booking.paidPaise) }}</dd></div>
          </dl>

          <div v-if="booking.specialRequests" class="mt-6 rounded-xl bg-ivory-warm p-5 text-sm text-charcoal/70">
            <b class="text-forest">Special requests:</b> {{ booking.specialRequests }}
          </div>

          <div class="mt-8 flex flex-wrap gap-4">
            <button class="btn-primary" @click="printSummary"><Download :size="15" /> Save / Print Summary</button>
            <router-link to="/" class="btn-outline">Back to Home</router-link>
            <router-link to="/booking/manage" class="btn-outline"><Mail :size="15" /> Manage Booking</router-link>
          </div>
        </div>
      </template>

      <div v-else class="rounded-2xl bg-red-50 p-10 text-center text-red-700">
        We could not find this booking reference. Please contact the resort with your reference number.
      </div>
    </div>
  </div>
</template>
