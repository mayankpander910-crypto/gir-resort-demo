<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { Plus, Loader2, Pencil, Trash2, ImagePlus } from 'lucide-vue-next';
import api from '@/services/api';
import { formatINR } from '@/utils/money';
import type { RoomCategory, Room } from '@/types';
import { useContentStore } from '@/stores/content';

const content = useContentStore();
const saving = ref(false);
const message = ref('');
const editing = ref<RoomCategory | null>(null);
const showForm = ref(false);
const form = reactive({ name: '', slug: '', description: '', basePriceRupees: 12500, maxOccupancy: 2, sizeSqft: 400, bedConfig: '1 king bed' });

onMounted(async () => { await content.loadRooms(); });

function openCreate() {
  editing.value = null;
  Object.assign(form, { name: '', slug: '', description: '', basePriceRupees: 12500, maxOccupancy: 2, sizeSqft: 400, bedConfig: '1 king bed' });
  showForm.value = true;
}

function openEdit(c: RoomCategory) {
  editing.value = c;
  Object.assign(form, {
    name: c.name, slug: c.slug, description: c.description,
    basePriceRupees: Math.round(c.basePricePaise / 100),
    maxOccupancy: c.maxOccupancy, sizeSqft: c.sizeSqft, bedConfig: c.bedConfig,
  });
  showForm.value = true;
}

async function save() {
  saving.value = true;
  message.value = '';
  try {
    const payload = {
      name: form.name, slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '-'),
      description: form.description, basePricePaise: Math.round(form.basePriceRupees * 100),
      maxOccupancy: form.maxOccupancy, sizeSqft: form.sizeSqft, bedConfig: form.bedConfig,
    };
    if (editing.value) await api.patch(`/admin/categories/${editing.value.id}`, payload);
    else await api.post('/admin/categories', payload);
    message.value = 'Category saved';
    showForm.value = false;
    await content.loadRooms();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Save failed'; }
  finally { saving.value = false; }
}

async function addRoom(c: RoomCategory) {
  const name = prompt(`Room name/number for ${c.name}:`, `${c.name.slice(0, 3).toUpperCase()}-01`);
  if (!name) return;
  try {
    await api.post('/admin/rooms', { categoryId: c.id, name, status: 'ACTIVE' });
    message.value = `Room ${name} added`;
    await content.loadRooms();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Failed'; }
}

async function removeRoom(r: Room) {
  if (!confirm(`Delete room ${r.name}?`)) return;
  try {
    await api.delete(`/admin/rooms/${r.id}`);
    message.value = `Room ${r.name} deleted`;
    await content.loadRooms();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Delete failed (rooms with bookings cannot be deleted)'; }
}

async function toggleRoomStatus(r: Room) {
  try {
    await api.patch(`/admin/rooms/${r.id}`, { status: r.status === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE' });
    message.value = `Room ${r.name} → ${r.status === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE'}`;
    await content.loadRooms();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Update failed'; }
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-serif text-forest">Rooms & Categories</h1>
      <button class="btn-primary !px-5 !py-2.5" @click="openCreate"><Plus :size="14" /> Add Category</button>
    </div>
    <p v-if="message" class="mt-4 rounded-lg bg-forest/5 px-4 py-2 text-xs text-forest">{{ message }}</p>

    <!-- category form -->
    <div v-if="showForm" class="mt-6 rounded-2xl border border-gold/40 bg-white p-8">
      <h2 class="font-serif text-xl text-forest">{{ editing ? 'Edit category' : 'New category' }}</h2>
      <div class="mt-5 grid gap-4 md:grid-cols-2">
        <input v-model="form.name" placeholder="Category name" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
        <input v-model="form.slug" placeholder="URL slug (auto if empty)" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
        <textarea v-model="form.description" placeholder="Description" rows="3" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none md:col-span-2" />
        <input v-model.number="form.basePriceRupees" type="number" min="1" placeholder="Base price per night (₹)" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
        <input v-model.number="form.maxOccupancy" type="number" min="1" placeholder="Max occupancy" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
        <input v-model.number="form.sizeSqft" type="number" min="1" placeholder="Size (sq ft)" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
        <input v-model="form.bedConfig" placeholder="Bed configuration" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
      </div>
      <div class="mt-6 flex gap-3">
        <button class="btn-primary !px-6 !py-3" :disabled="saving" @click="save"><Loader2 v-if="saving" :size="14" class="animate-spin" /> Save</button>
        <button class="btn-outline !px-6 !py-3" @click="showForm = false">Cancel</button>
      </div>
    </div>

    <!-- categories -->
    <div class="mt-8 space-y-6">
      <div v-for="c in content.categories" :key="c.id" class="rounded-2xl border border-forest/10 bg-white p-7">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 class="font-serif text-xl text-forest">{{ c.name }}</h2>
            <p class="mt-1 text-sm text-charcoal/65">{{ formatINR(c.basePricePaise) }} / night · sleeps {{ c.maxOccupancy }} · {{ c.sizeSqft }} sq ft</p>
          </div>
          <div class="flex gap-2">
            <button class="flex items-center gap-1.5 rounded-full border border-forest/20 px-4 py-2 text-xs text-forest" @click="openEdit(c)"><Pencil :size="13" /> Edit</button>
            <button class="flex items-center gap-1.5 rounded-full border border-forest/20 px-4 py-2 text-xs text-forest" @click="addRoom(c)"><Plus :size="13" /> Add room</button>
          </div>
        </div>
        <div class="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <div v-for="r in c.rooms" :key="r.id" class="flex items-center justify-between rounded-xl border border-forest/10 px-4 py-3">
            <div>
              <p class="text-sm font-medium text-forest">{{ r.name }}</p>
              <p class="text-xs" :class="r.status === 'ACTIVE' ? 'text-emerald-600' : 'text-amber-600'">{{ r.status }}</p>
            </div>
            <div class="flex gap-1">
              <button class="rounded-full p-2 text-charcoal/60 hover:bg-ivory-warm" :title="r.status === 'ACTIVE' ? 'Block for maintenance' : 'Reactivate'" @click="toggleRoomStatus(r)"><ImagePlus :size="14" /></button>
              <button class="rounded-full p-2 text-red-500 hover:bg-red-50" title="Delete room" @click="removeRoom(r)"><Trash2 :size="14" /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
