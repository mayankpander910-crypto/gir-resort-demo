<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Menu, X, Phone, CalendarDays } from 'lucide-vue-next';
import { scrollToTarget } from '@/composables/useLenis';

const scrolled = ref(false);
const menuOpen = ref(false);
const route = useRoute();
const homeHeaderLight = computed(() => route.path === '/' && !scrolled.value && !menuOpen.value);

const nav = [
  { label: 'The Resort', to: '/about' },
  { label: 'Stay', to: '/rooms' },
  { label: 'Dining', to: '/dining' },
  { label: 'Experiences', to: '/experiences' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
];

function onScroll() { scrolled.value = window.scrollY > 60; }
onMounted(() => { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); });
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));

function handleNav(item: { to: string }) {
  menuOpen.value = false;
  if (item.to.startsWith('/#')) {
    const id = item.to.slice(1);
    if (route.path === '/') scrollToTarget(id);
    else window.location.href = item.to;
  }
}
</script>

<template>
  <header
    class="fixed inset-x-0 top-0 z-[100] transition-all duration-500"
    :class="scrolled || menuOpen ? 'bg-forest-deep/95 py-3 backdrop-blur-md shadow-lg' : 'py-6'"
  >
    <div class="container-luxe flex items-center justify-between">
      <router-link to="/" class="group flex items-center gap-3">
        <svg width="34" height="34" viewBox="0 0 40 40" fill="none" class="shrink-0">
          <circle cx="20" cy="20" r="18.5" stroke="#B08D4F" stroke-width="1.2" />
          <path d="M12 26c2-6 4.5-10 8-10s6 4 8 10" :stroke="homeHeaderLight ? '#3d2c20' : '#F7F3EC'" stroke-width="1.4" stroke-linecap="round" />
          <circle cx="20" cy="14" r="2.2" fill="#B08D4F" />
        </svg>
        <div class="leading-tight">
          <p class="font-serif text-[17px] tracking-[0.22em] uppercase" :class="homeHeaderLight ? 'text-[#3d2c20]' : 'text-ivory'">Gir Retreat</p>
          
        </div>
      </router-link>

      <nav class="hidden items-center gap-7 lg:flex">
        <router-link
          v-for="item in nav" :key="item.label"
          :to="item.to"
          class="text-[11px] uppercase tracking-[0.18em] transition-colors"
          :class="homeHeaderLight ? 'text-[#3d2c20]/80 hover:text-[#8b6735]' : 'text-ivory/80 hover:text-gold'"
          @click="handleNav(item)"
        >{{ item.label }}</router-link>
      </nav>

      <div class="flex items-center gap-3">
        <router-link to="/booking" class="btn-primary !px-6 !py-3">
          <CalendarDays :size="14" />
          <span class="hidden sm:inline">Book Now</span>
        </router-link>
        <button class="lg:hidden" :class="homeHeaderLight ? 'text-[#3d2c20]' : 'text-ivory'" aria-label="Menu" @click="menuOpen = !menuOpen">
          <Menu v-if="!menuOpen" :size="26" />
          <X v-else :size="26" />
        </button>
      </div>
    </div>

    <!-- Mobile menu -->
    <transition name="menu">
      <div v-if="menuOpen" class="mt-4 border-t border-ivory/10 bg-forest-deep/98 lg:hidden">
        <nav class="container-luxe flex flex-col gap-1 py-6">
          <router-link
            v-for="item in nav" :key="item.label" :to="item.to"
            class="border-b border-ivory/5 py-3 text-sm uppercase tracking-[0.2em] text-ivory/85"
            @click="handleNav(item)"
          >{{ item.label }}</router-link>
          <a href="tel:+919876543210" class="py-3 text-sm uppercase tracking-[0.2em] text-gold">Call Us</a>
        </nav>
      </div>
    </transition>
  </header>
</template>

<style scoped>
.menu-enter-active, .menu-leave-active { transition: all 0.35s ease; }
.menu-enter-from, .menu-leave-to { opacity: 0; transform: translateY(-10px); }
</style>
