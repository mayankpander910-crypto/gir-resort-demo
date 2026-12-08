<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Loader2, CalendarDays } from 'lucide-vue-next';
import api from '@/services/api';
import { formatINR } from '@/utils/money';
import { prettyDate } from '@/utils/dates';
import type { Booking } from '@/types';
import { useAuthStore } from '@/stores/auth';
import { useSeo } from '@/composables/useSeo';

useSeo({ title: 'Booking History — The Gir Retreat' });
const auth = useAuthStore();
const bookings = ref<Booking[]>([]);
const loading = ref(true);

onMounted(async () => {
  try {
    const { data } = await api.get('/bookings/history');
    bookings.value = data.data.bookings;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="pt-32 pb-24">
    <div class="container-luxe max-w-4xl">
      <p class="eyebrow">Welcome back, {{ auth.user?.name }}</p>
      <h1 class="heading-lg mt-4 text-forest">Your booking history</h1>

      <div v-if="loading" class="flex justify-center py-20"><Loader2 :size="32" class="animate-spin text-gold" /></div>
      <div v-else-if="!bookings.length" class="mt-12 rounded-2xl border border-forest/10 bg-white p-12 text-center">
        <CalendarDays :size="40" class="mx-auto text-gold" />
        <p class="mt-4 text-charcoal/70">No bookings yet. Your stays will appear here.</p>
        <router-link to="/booking" class="btn-primary mt-7">Book Your First Stay</router-link>
      </div>
      <div v-else class="mt-10 space-y-5">
        <router-link
          v-for="b in bookings" :key="b.id"
          :to="{ name: 'booking-confirmation', params: { reference: b.reference } }"
          class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-white p-7 transition hover:border-gold/50"
        >
          <div>
            <p class="font-serif text-xl text-forest">{{ b.reference }}</p>
            <p class="mt-1 text-sm text-charcoal/60">{{ prettyDate(b.checkIn) }} → {{ prettyDate(b.checkOut) }} · {{ b.roomsCount }} rooms</p>
          </div>
          <div class="text-right">
            <p class="text-lg text-forest">{{ formatINR(b.totalPaise) }}</p>
            <p class="text-xs uppercase tracking-luxe text-bark">{{ b.status }}</p>
          </div>
        </router-link>
      </div>
    </div>
  </div>
</template>
