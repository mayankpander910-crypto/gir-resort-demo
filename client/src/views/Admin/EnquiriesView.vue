<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { Search, ChevronLeft, ChevronRight, Mail, Phone, Loader2 } from 'lucide-vue-next';
import api from '@/services/api';
import type { Enquiry } from '@/types';

const enquiries = ref<Enquiry[]>([]);
const total = ref(0);
const loading = ref(true);
const page = ref(1);
const limit = 12;
const search = ref('');
const status = ref('');
const open = ref<Enquiry | null>(null);
const saving = ref(false);
const message = ref('');

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get('/admin/enquiries', { params: { page: page.value, limit, search: search.value || undefined, status: status.value || undefined } });
    enquiries.value = data.data.enquiries;
    total.value = data.data.total;
  } finally { loading.value = false; }
}
onMounted(load);
watch([page, status], load);
let t: ReturnType<typeof setTimeout>;
watch(search, () => { clearTimeout(t); t = setTimeout(() => { page.value = 1; load(); }, 350); });

async function save() {
  if (!open.value) return;
  saving.value = true;
  try {
    await api.patch(`/admin/enquiries/${open.value.id}`, { status: open.value.status, internalNotes: open.value.internalNotes ?? undefined });
    message.value = `Enquiry ${open.value.reference} updated`;
    open.value = null;
    await load();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Update failed'; }
  finally { saving.value = false; }
}

const statusCls = (s: string) => ({
  NEW: 'bg-sky-50 text-sky-700', IN_PROGRESS: 'bg-amber-50 text-amber-700',
  RESOLVED: 'bg-emerald-50 text-emerald-700', CLOSED: 'bg-gray-100 text-gray-600',
}[s] ?? 'bg-gray-100 text-gray-600');
</script>

<template>
  <div>
    <h1 class="text-2xl font-serif text-forest">Enquiries</h1>
    <div class="mt-6 flex flex-wrap items-center gap-3">
      <div class="flex items-center gap-2 rounded-xl border border-forest/15 bg-white px-4 py-2.5">
        <Search :size="15" class="text-charcoal/50" />
        <input v-model="search" placeholder="Reference, name or email…" class="w-64 bg-transparent text-sm outline-none" />
      </div>
      <select v-model="status" class="rounded-xl border border-forest/15 bg-white px-4 py-2.5 text-sm outline-none">
        <option value="">All statuses</option>
        <option value="NEW">New</option>
        <option value="IN_PROGRESS">In progress</option>
        <option value="RESOLVED">Resolved</option>
        <option value="CLOSED">Closed</option>
      </select>
      <p v-if="message" class="rounded-lg bg-forest/5 px-4 py-2 text-xs text-forest">{{ message }}</p>
    </div>

    <div v-if="loading" class="mt-8 space-y-3"><div v-for="i in 6" :key="i" class="h-20 animate-pulse rounded-2xl bg-white" /></div>
    <div v-else class="mt-8 space-y-3">
      <button
        v-for="e in enquiries" :key="e.id"
        class="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-white p-6 text-left transition hover:border-gold/50"
        @click="open = { ...e }"
      >
        <div>
          <p class="font-medium text-forest">{{ e.name }} <span class="ml-2 text-xs text-charcoal/50">{{ e.reference }} · {{ e.type }}</span></p>
          <p class="mt-1 line-clamp-1 text-sm text-charcoal/65">{{ e.subject || e.message }}</p>
          <p class="mt-1 text-xs text-charcoal/50">{{ new Date(e.createdAt).toLocaleString() }}</p>
        </div>
        <span class="rounded-full px-3 py-1 text-[11px] uppercase tracking-wider" :class="statusCls(e.status)">{{ e.status }}</span>
      </button>
      <p v-if="!enquiries.length" class="rounded-2xl bg-white p-10 text-center text-charcoal/55">No enquiries found.</p>
    </div>

    <div class="mt-6 flex items-center justify-between text-sm text-charcoal/60">
      <p>{{ total }} enquiries</p>
      <div class="flex gap-2">
        <button class="rounded-full border border-forest/15 p-2 disabled:opacity-40" :disabled="page <= 1" @click="page--"><ChevronLeft :size="16" /></button>
        <span class="px-3 py-2">Page {{ page }}</span>
        <button class="rounded-full border border-forest/15 p-2 disabled:opacity-40" :disabled="page * limit >= total" @click="page++"><ChevronRight :size="16" /></button>
      </div>
    </div>

    <!-- detail modal -->
    <transition name="fade">
      <div v-if="open" class="fixed inset-0 z-[150] flex items-center justify-center bg-black/55 p-4" @click.self="open = null">
        <div class="w-full max-w-lg rounded-2xl bg-white p-8">
          <h2 class="font-serif text-2xl text-forest">{{ open.name }}</h2>
          <p class="mt-1 text-xs uppercase tracking-luxe text-bark">{{ open.reference }} · {{ open.type }}</p>
          <div class="mt-4 flex gap-4 text-sm">
            <a :href="`mailto:${open.email}`" class="flex items-center gap-1.5 text-forest hover:text-gold"><Mail :size="14" /> {{ open.email }}</a>
            <a v-if="open.phone" :href="`tel:${open.phone}`" class="flex items-center gap-1.5 text-forest hover:text-gold"><Phone :size="14" /> {{ open.phone }}</a>
          </div>
          <p class="mt-5 rounded-xl bg-ivory-warm p-4 text-sm leading-relaxed text-charcoal/75">{{ open.message }}</p>

          <label class="mt-6 block">
            <span class="text-xs uppercase tracking-luxe text-bark">Status</span>
            <select v-model="open.status" class="mt-1.5 w-full rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none">
              <option value="NEW">New</option><option value="IN_PROGRESS">In progress</option>
              <option value="RESOLVED">Resolved</option><option value="CLOSED">Closed</option>
            </select>
          </label>
          <label class="mt-4 block">
            <span class="text-xs uppercase tracking-luxe text-bark">Internal notes</span>
            <textarea v-model="open.internalNotes" rows="3" class="mt-1.5 w-full rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" placeholder="Notes visible only to staff…" />
          </label>
          <div class="mt-7 flex justify-end gap-3">
            <button class="btn-outline !px-6 !py-3" @click="open = null">Close</button>
            <button class="btn-primary !px-6 !py-3" :disabled="saving" @click="save">
              <Loader2 v-if="saving" :size="14" class="animate-spin" /> Save
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
