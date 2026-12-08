<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { CalendarCheck, CalendarClock, BedDouble, Wallet, MessageSquare, TrendingUp, Hourglass } from 'lucide-vue-next';
import api from '@/services/api';
import { formatINR } from '@/utils/money';
import type { DashboardStats } from '@/types';

const stats = ref<DashboardStats | null>(null);
const loading = ref(true);

onMounted(async () => {
  try {
    const { data } = await api.get('/admin/dashboard');
    stats.value = data.data;
  } finally { loading.value = false; }
});

function cards(s: DashboardStats) {
  return [
    { label: 'Total bookings', value: String(s.totalBookings), icon: TrendingUp },
    { label: "Today's check-ins", value: String(s.todaysCheckIns), icon: CalendarCheck },
    { label: "Today's check-outs", value: String(s.todaysCheckOuts), icon: CalendarClock },
    { label: 'Occupied rooms', value: `${s.occupiedRooms}/${s.totalRooms}`, icon: BedDouble },
    { label: 'Available rooms', value: String(s.availableRooms), icon: BedDouble },
    { label: 'Total revenue', value: formatINR(s.totalRevenuePaise), icon: Wallet },
    { label: 'Pending payments', value: formatINR(s.pendingPaymentsPaise), icon: Hourglass },
    { label: 'New enquiries', value: String(s.newEnquiries), icon: MessageSquare },
  ];
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-serif text-forest">Dashboard</h1>
    <p class="mt-1 text-sm text-charcoal/60">Operational overview · live from the database</p>

    <div v-if="loading" class="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <div v-for="i in 8" :key="i" class="h-28 animate-pulse rounded-2xl bg-white" />
    </div>
    <div v-else-if="stats" class="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <div v-for="c in cards(stats)" :key="c.label" class="rounded-2xl border border-forest/10 bg-white p-6">
        <component :is="c.icon" :size="20" class="text-gold" />
        <p class="mt-3 text-2xl text-forest">{{ c.value }}</p>
        <p class="mt-1 text-xs uppercase tracking-luxe text-charcoal/55">{{ c.label }}</p>
      </div>
    </div>
  </div>
</template>
