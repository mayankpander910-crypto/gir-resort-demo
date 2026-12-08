<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { Search, Loader2, ChevronLeft, ChevronRight, XCircle, CheckCircle2 } from 'lucide-vue-next';
import api from '@/services/api';
import { formatINR } from '@/utils/money';
import { prettyDate } from '@/utils/dates';
import type { Booking } from '@/types';

const bookings = ref<Booking[]>([]);
const total = ref(0);
const loading = ref(true);
const page = ref(1);
const limit = 12;
const search = ref('');
const status = ref('');
const message = ref('');

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get('/admin/bookings', { params: { page: page.value, limit, search: search.value || undefined, status: status.value || undefined } });
    bookings.value = data.data.bookings;
    total.value = data.data.total;
  } finally { loading.value = false; }
}

onMounted(load);
watch([page, status], load);
let t: ReturnType<typeof setTimeout>;
watch(search, () => { clearTimeout(t); t = setTimeout(() => { page.value = 1; load(); }, 350); });

async function setStatus(b: Booking, s: string) {
  message.value = '';
  try {
    await api.patch(`/admin/bookings/${b.id}/status`, { status: s });
    message.value = `Booking ${b.reference} → ${s}`;
    await load();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Update failed'; }
}

const statusCls = (s: string) => ({
  CONFIRMED: 'bg-emerald-50 text-emerald-700', PENDING_PAYMENT: 'bg-amber-50 text-amber-700',
  CANCELLED: 'bg-red-50 text-red-600', COMPLETED: 'bg-sky-50 text-sky-700',
}[s] ?? 'bg-gray-100 text-gray-600');
</script>

<template>
  <div>
    <h1 class="text-2xl font-serif text-forest">Bookings</h1>
    <div class="mt-6 flex flex-wrap items-center gap-3">
      <div class="flex items-center gap-2 rounded-xl border border-forest/15 bg-white px-4 py-2.5">
        <Search :size="15" class="text-charcoal/50" />
        <input v-model="search" placeholder="Reference, guest name or email…" class="w-64 bg-transparent text-sm outline-none" />
      </div>
      <select v-model="status" class="rounded-xl border border-forest/15 bg-white px-4 py-2.5 text-sm outline-none">
        <option value="">All statuses</option>
        <option value="PENDING_PAYMENT">Pending payment</option>
        <option value="CONFIRMED">Confirmed</option>
        <option value="CANCELLED">Cancelled</option>
        <option value="COMPLETED">Completed</option>
      </select>
      <p v-if="message" class="rounded-lg bg-forest/5 px-4 py-2 text-xs text-forest">{{ message }}</p>
    </div>

    <div v-if="loading" class="mt-8 space-y-3">
      <div v-for="i in 6" :key="i" class="h-20 animate-pulse rounded-2xl bg-white" />
    </div>
    <div v-else class="mt-8 overflow-x-auto rounded-2xl border border-forest/10 bg-white">
      <table class="w-full min-w-[860px] text-left text-sm">
        <thead class="border-b border-forest/10 text-xs uppercase tracking-luxe text-charcoal/55">
          <tr><th class="px-6 py-4">Reference</th><th class="px-4 py-4">Guest</th><th class="px-4 py-4">Stay</th><th class="px-4 py-4">Amount</th><th class="px-4 py-4">Status</th><th class="px-4 py-4">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="b in bookings" :key="b.id" class="border-b border-forest/5">
            <td class="px-6 py-4 font-medium text-forest">{{ b.reference }}</td>
            <td class="px-4 py-4">{{ b.guest.fullName }}<br /><span class="text-xs text-charcoal/55">{{ b.guest.email }}</span></td>
            <td class="px-4 py-4">{{ prettyDate(b.checkIn) }} → {{ prettyDate(b.checkOut) }}</td>
            <td class="px-4 py-4">{{ formatINR(b.totalPaise) }}<br /><span class="text-xs text-charcoal/55">paid {{ formatINR(b.paidPaise) }}</span></td>
            <td class="px-4 py-4"><span class="rounded-full px-3 py-1 text-[11px] uppercase tracking-wider" :class="statusCls(b.status)">{{ b.status }}</span></td>
            <td class="px-4 py-4">
              <div class="flex gap-2">
                <button v-if="b.status === 'PENDING_PAYMENT'" class="flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] text-white" @click="setStatus(b, 'CONFIRMED')"><CheckCircle2 :size="12" /> Confirm</button>
                <button v-if="['CONFIRMED', 'PENDING_PAYMENT'].includes(b.status)" class="flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-[11px] text-red-600" @click="setStatus(b, 'CANCELLED')"><XCircle :size="12" /> Cancel</button>
                <button v-if="b.status === 'CONFIRMED'" class="rounded-full border border-forest/20 px-3 py-1.5 text-[11px] text-forest" @click="setStatus(b, 'COMPLETED')">Complete</button>
              </div>
            </td>
          </tr>
          <tr v-if="!bookings.length"><td colspan="6" class="px-6 py-10 text-center text-charcoal/55">No bookings found.</td></tr>
        </tbody>
      </table>
    </div>

    <div class="mt-6 flex items-center justify-between text-sm text-charcoal/60">
      <p>{{ total }} bookings total</p>
      <div class="flex gap-2">
        <button class="rounded-full border border-forest/15 p-2 disabled:opacity-40" :disabled="page <= 1" @click="page--"><ChevronLeft :size="16" /></button>
        <span class="px-3 py-2">Page {{ page }}</span>
        <button class="rounded-full border border-forest/15 p-2 disabled:opacity-40" :disabled="page * limit >= total" @click="page++"><ChevronRight :size="16" /></button>
      </div>
    </div>
  </div>
</template>
