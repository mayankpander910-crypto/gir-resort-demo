<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { LayoutDashboard, BedDouble, CalendarDays, CreditCard, MessageSquare, FileText, LogOut, ArrowLeft } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const links = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/rooms', label: 'Rooms', icon: BedDouble },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarDays },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/admin/content', label: 'Content', icon: FileText },
];

async function logout() {
  await auth.logout();
  router.replace('/admin/login');
}
</script>

<template>
  <div class="flex min-h-screen bg-ivory-warm pt-20">
    <aside class="fixed left-0 top-20 z-40 hidden h-[calc(100vh-5rem)] w-64 flex-col border-r border-forest/10 bg-white p-6 lg:flex">
      <p class="font-serif text-lg uppercase tracking-[0.18em] text-forest">Admin Panel</p>
      <nav class="mt-8 flex-1 space-y-1">
        <router-link
          v-for="l in links" :key="l.to" :to="l.to"
          class="flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition"
          :class="(l.exact ? route.path === l.to : route.path.startsWith(l.to)) ? 'bg-forest text-ivory' : 'text-charcoal/70 hover:bg-ivory-warm'"
        >
          <component :is="l.icon" :size="17" /> {{ l.label }}
        </router-link>
      </nav>
      <div class="space-y-2 border-t border-forest/10 pt-5">
        <p class="px-4 text-xs text-charcoal/55">{{ auth.user?.name }}<br /><span class="text-[10px] uppercase tracking-luxe text-gold">{{ auth.user?.roles?.join(', ') }}</span></p>
        <router-link to="/" class="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-charcoal/70 hover:bg-ivory-warm"><ArrowLeft :size="16" /> View website</router-link>
        <button class="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-red-600 hover:bg-red-50" @click="logout"><LogOut :size="16" /> Sign out</button>
      </div>
    </aside>

    <!-- mobile nav -->
    <div class="fixed inset-x-0 top-16 z-40 flex gap-2 overflow-x-auto border-b border-forest/10 bg-white px-4 py-3 lg:hidden">
      <router-link
        v-for="l in links" :key="l.to" :to="l.to"
        class="whitespace-nowrap rounded-full px-4 py-2 text-xs uppercase tracking-wider"
        :class="(l.exact ? route.path === l.to : route.path.startsWith(l.to)) ? 'bg-forest text-ivory' : 'bg-ivory-warm text-charcoal/70'"
      >{{ l.label }}</router-link>
    </div>

    <main class="flex-1 px-6 pb-16 pt-20 lg:ml-64 lg:px-12 lg:pt-12">
      <router-view />
    </main>
  </div>
</template>
