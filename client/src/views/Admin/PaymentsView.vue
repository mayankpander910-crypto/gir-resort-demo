<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { Search, ChevronLeft, ChevronRight, Undo2, Download } from 'lucide-vue-next';
import api from '@/services/api';
import { formatINR } from '@/utils/money';
import type { Payment } from '@/types';

interface PaymentRow extends Payment { booking: { reference: string; guest: { fullName: string; email: string } }; refunds: { amountPaise: number }[] }

const payments = ref<PaymentRow[]>([]);
const total = ref(0);
const loading = ref(true);
const page = ref(1);
const limit = 12;
const search = ref('');
const message = ref('');

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get('/admin/payments', { params: { page: page.value, limit, search: search.value || undefined } });
    payments.value = data.data.payments;
    total.value = data.data.total;
  } finally { loading.value = false; }
}
onMounted(load);
watch(page, load);
let t: ReturnType<typeof setTimeout>;
watch(search, () => { clearTimeout(t); t = setTimeout(() => { page.value = 1; load(); }, 350); });

async function refund(p: PaymentRow) {
  const amt = prompt(`Refund amount for ${p.booking.reference} (max ${formatINR(p.amountPaise)}) — enter rupees, e.g. 4500`);
  if (!amt) return;
  const paise = Math.round(Number(amt) * 100);
  if (!Number.isFinite(paise) || paise <= 0 || paise > p.amountPaise) { message.value = 'Invalid refund amount'; return; }
  const reason = prompt('Refund reason?') ?? 'Admin refund';
  try {
    await api.post(`/admin/payments/${p.id}/refund`, { amountPaise: paise, reason });
    message.value = `Refund of ${formatINR(paise)} processed for ${p.booking.reference}`;
    await load();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Refund failed'; }
}

function exportCSV() {
  const rows = [['reference', 'guest', 'type', 'amount', 'status', 'created']].concat(
    payments.value.map((p) => [p.booking.reference, p.booking.guest.fullName, p.type, String(p.amountPaise), p.status, p.createdAt]),
  );
  const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'gir-retreat-transactions.csv';
  a.click();
}

const statusCls = (s: string) => ({
  CAPTURED: 'bg-emerald-50 text-emerald-700', CREATED: 'bg-amber-50 text-amber-700',
  FAILED: 'bg-red-50 text-red-600', REFUNDED: 'bg-purple-50 text-purple-700',
}[s] ?? 'bg-gray-100 text-gray-600');
</script>

<template>
  <div>
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-serif text-forest">Payments & Transactions</h1>
      <button class="btn-outline !px-5 !py-2.5" @click="exportCSV"><Download :size="14" /> Export CSV</button>
    </div>
    <div class="mt-6 flex items-center gap-3">
      <div class="flex items-center gap-2 rounded-xl border border-forest/15 bg-white px-4 py-2.5">
        <Search :size="15" class="text-charcoal/50" />
        <input v-model="search" placeholder="Payment id, order id or booking reference…" class="w-72 bg-transparent text-sm outline-none" />
      </div>
      <p v-if="message" class="rounded-lg bg-forest/5 px-4 py-2 text-xs text-forest">{{ message }}</p>
    </div>

    <div v-if="loading" class="mt-8 space-y-3"><div v-for="i in 6" :key="i" class="h-16 animate-pulse rounded-2xl bg-white" /></div>
    <div v-else class="mt-8 overflow-x-auto rounded-2xl border border-forest/10 bg-white">
      <table class="w-full min-w-[820px] text-left text-sm">
        <thead class="border-b border-forest/10 text-xs uppercase tracking-luxe text-charcoal/55">
          <tr><th class="px-6 py-4">Booking</th><th class="px-4 py-4">Type</th><th class="px-4 py-4">Amount</th><th class="px-4 py-4">Status</th><th class="px-4 py-4">Reference</th><th class="px-4 py-4">Action</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in payments" :key="p.id" class="border-b border-forest/5">
            <td class="px-6 py-4"><span class="font-medium text-forest">{{ p.booking.reference }}</span><br /><span class="text-xs text-charcoal/55">{{ p.booking.guest.fullName }}</span></td>
            <td class="px-4 py-4">{{ p.type }}</td>
            <td class="px-4 py-4">{{ formatINR(p.amountPaise) }}</td>
            <td class="px-4 py-4"><span class="rounded-full px-3 py-1 text-[11px] uppercase tracking-wider" :class="statusCls(p.status)">{{ p.status }}</span></td>
            <td class="px-4 py-4 text-xs text-charcoal/55">{{ p.razorpayPaymentId ?? '—' }}</td>
            <td class="px-4 py-4">
              <button v-if="p.status === 'CAPTURED'" class="flex items-center gap-1 rounded-full border border-purple-200 px-3 py-1.5 text-[11px] text-purple-600" @click="refund(p)"><Undo2 :size="12" /> Refund</button>
            </td>
          </tr>
          <tr v-if="!payments.length"><td colspan="6" class="px-6 py-10 text-center text-charcoal/55">No transactions found.</td></tr>
        </tbody>
      </table>
    </div>
    <div class="mt-6 flex items-center justify-between text-sm text-charcoal/60">
      <p>{{ total }} transactions</p>
      <div class="flex gap-2">
        <button class="rounded-full border border-forest/15 p-2 disabled:opacity-40" :disabled="page <= 1" @click="page--"><ChevronLeft :size="16" /></button>
        <span class="px-3 py-2">Page {{ page }}</span>
        <button class="rounded-full border border-forest/15 p-2 disabled:opacity-40" :disabled="page * limit >= total" @click="page++"><ChevronRight :size="16" /></button>
      </div>
    </div>
  </div>
</template>
