<script setup lang="ts">
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import { CalendarDays, Users, BedDouble, Search } from 'lucide-vue-next';
import { todayISO, addDaysISO } from '@/utils/dates';

const router = useRouter();
const form = reactive({
  checkIn: addDaysISO(todayISO(), 7),
  checkOut: addDaysISO(todayISO(), 10),
  adults: 2,
  children: 0,
  rooms: 1,
});

function search() {
  router.push({
    path: '/booking',
    query: {
      checkIn: form.checkIn, checkOut: form.checkOut,
      adults: String(form.adults), children: String(form.children), rooms: String(form.rooms),
    },
  });
}
</script>

<template>
  <form
    class="grid grid-cols-2 gap-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-xl md:grid-cols-5 md:items-end"
    @submit.prevent="search"
  >
    <label class="flex flex-col gap-1.5">
      <span class="text-[10px] uppercase tracking-luxe text-bark">Check-in</span>
      <span class="flex items-center gap-2 rounded-xl border border-forest/15 px-3.5 py-3">
        <CalendarDays :size="16" class="text-gold" />
        <input v-model="form.checkIn" type="date" :min="todayISO()" required class="w-full bg-transparent text-sm outline-none" />
      </span>
    </label>
    <label class="flex flex-col gap-1.5">
      <span class="text-[10px] uppercase tracking-luxe text-bark">Check-out</span>
      <span class="flex items-center gap-2 rounded-xl border border-forest/15 px-3.5 py-3">
        <CalendarDays :size="16" class="text-gold" />
        <input v-model="form.checkOut" type="date" :min="form.checkIn" required class="w-full bg-transparent text-sm outline-none" />
      </span>
    </label>
    <label class="flex flex-col gap-1.5">
      <span class="text-[10px] uppercase tracking-luxe text-bark">Guests</span>
      <span class="flex items-center gap-2 rounded-xl border border-forest/15 px-3.5 py-3">
        <Users :size="16" class="text-gold" />
        <select v-model.number="form.adults" class="w-full bg-transparent text-sm outline-none">
          <option v-for="n in 8" :key="n" :value="n">{{ n }} adult{{ n > 1 ? 's' : '' }}</option>
        </select>
      </span>
    </label>
    <label class="flex flex-col gap-1.5">
      <span class="text-[10px] uppercase tracking-luxe text-bark">Rooms</span>
      <span class="flex items-center gap-2 rounded-xl border border-forest/15 px-3.5 py-3">
        <BedDouble :size="16" class="text-gold" />
        <select v-model.number="form.rooms" class="w-full bg-transparent text-sm outline-none">
          <option v-for="n in 5" :key="n" :value="n">{{ n }} room{{ n > 1 ? 's' : '' }}</option>
        </select>
      </span>
    </label>
    <button type="submit" class="btn-primary col-span-2 h-full !py-4 md:col-span-1">
      <Search :size="15" /> Check Availability
    </button>
  </form>
</template>
