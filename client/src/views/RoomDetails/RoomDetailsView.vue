<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Users, BedDouble, Maximize, Check, ChevronLeft, ChevronRight, X } from 'lucide-vue-next';
import { useContentStore } from '@/stores/content';
import { formatINR } from '@/utils/money';
import { useSeo } from '@/composables/useSeo';
import { scrollToTarget } from '@/composables/useLenis';

const route = useRoute();
const router = useRouter();
const content = useContentStore();
const lightbox = ref<number | null>(null);

const category = computed(() => content.categoryBySlug(String(route.params.slug)));
const images = computed(() => {
  const c = category.value;
  if (!c) return [];
  const imgs = c.rooms.flatMap((r) => r.images.map((i) => i.url));
  return imgs.length ? imgs : ['/images/room-1.jpg', '/images/room-2.jpg', '/images/room-3.jpg', '/images/room-4.jpg'];
});
const amenityNames = computed(() => category.value?.amenities.map((a) => a.amenity.name) ?? []);

useSeo({ title: computed(() => `${category.value?.name ?? 'Room'} — The Gir Retreat`).value });

watchEffect(() => {
  if (content.loaded && !category.value) router.replace('/rooms');
});

function moveLightbox(delta: number) {
  if (lightbox.value === null) return;
  const n = images.value.length;
  lightbox.value = (lightbox.value + delta + n) % n;
}
</script>

<template>
  <div v-if="category">
    <section class="relative flex min-h-[58vh] items-end overflow-hidden bg-forest-deep">
      <img :src="images[0]" :alt="category.name" class="absolute inset-0 h-full w-full object-cover opacity-75" />
      <div class="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/35 to-transparent" />
      <div class="container-luxe relative z-10 pb-16">
        <router-link to="/rooms" class="flex items-center gap-2 text-[11px] uppercase tracking-luxe text-gold hover:text-gold-light">
          <ChevronLeft :size="14" /> All Rooms
        </router-link>
        <h1 class="heading-xl mt-4 max-w-4xl text-ivory">{{ category.name }}</h1>
        <div class="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ivory/85">
          <span class="flex items-center gap-2"><Users :size="16" class="text-gold" /> Sleeps {{ category.maxOccupancy }}</span>
          <span class="flex items-center gap-2"><BedDouble :size="16" class="text-gold" /> {{ category.bedConfig }}</span>
          <span class="flex items-center gap-2"><Maximize :size="16" class="text-gold" /> {{ category.sizeSqft }} sq ft</span>
        </div>
      </div>
    </section>

    <section class="py-20">
      <div class="container-luxe grid gap-16 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <p v-if="content.usingSampleRoomCatalog" class="mb-6 rounded-xl bg-ivory-warm p-4 text-sm text-forest">
            Preview listing. Live availability is temporarily unavailable; contact us to enquire.
          </p>
          <p class="body-lg text-[19px]">{{ category.description }}</p>

          <h2 class="heading-md mt-12 text-forest">Amenities</h2>
          <ul class="mt-6 grid grid-cols-2 gap-x-8 gap-y-3">
            <li v-for="a in amenityNames" :key="a" class="flex items-center gap-3 text-[15px] text-charcoal/80">
              <Check :size="16" class="shrink-0 text-gold" /> {{ a }}
            </li>
          </ul>

          <h2 class="heading-md mt-12 text-forest">Gallery</h2>
          <div class="mt-6 grid grid-cols-2 gap-4">
            <button
              v-for="(img, i) in images" :key="i"
              class="group relative aspect-[4/3] overflow-hidden rounded-xl"
              @click="lightbox = i"
            >
              <img :src="img" :alt="`${category.name} photo ${i + 1}`" class="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
            </button>
          </div>

          <div class="mt-12 rounded-2xl border border-gold/30 bg-ivory-warm p-8">
            <p class="text-sm leading-relaxed text-charcoal/75">
              <b class="text-forest">Good to know:</b> Rates vary by season and are computed live against real inventory.
              Safari experiences in Gir are permitted by the Gujarat Forest Department and booked separately.
            </p>
          </div>
        </div>

        <!-- booking card -->
        <aside class="lg:sticky lg:top-28 lg:h-fit">
          <div class="rounded-2xl border border-forest/10 bg-white p-8 shadow-xl">
            <p class="text-xs uppercase tracking-luxe text-bark">From</p>
            <p class="mt-1 font-serif text-4xl text-forest">{{ formatINR(category.basePricePaise) }} <span class="text-base text-charcoal/60">/ night</span></p>
            <p class="mt-1 text-xs text-charcoal/50">Taxes extra · Seasonal pricing applies</p>
            <router-link v-if="!content.usingSampleRoomCatalog" :to="{ path: '/booking', query: { room: category.slug } }" class="btn-primary mt-6 w-full">
              Check Availability & Book
            </router-link>
            <router-link v-else to="/contact" class="btn-primary mt-6 w-full">Enquire about this room</router-link>
            <router-link to="/contact" class="btn-outline mt-3 w-full">Enquire First</router-link>
            <ul class="mt-7 space-y-3 border-t border-forest/10 pt-6 text-sm text-charcoal/70">
              <li>Free cancellation up to 7 days before check-in</li>
              <li>Check-in 14:00 · Check-out 11:00</li>
              <li>Complimentary breakfast included</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>

    <!-- Lightbox -->
    <transition name="fade">
      <div v-if="lightbox !== null" class="fixed inset-0 z-[150] flex items-center justify-center bg-black/92 p-4" @click.self="lightbox = null">
        <button class="absolute right-6 top-6 text-white/70 hover:text-white" aria-label="Close" @click="lightbox = null"><X :size="28" /></button>
        <button class="absolute left-4 md:left-10 text-white/70 hover:text-white" aria-label="Previous" @click="moveLightbox(-1)"><ChevronLeft :size="40" /></button>
        <img :src="images[lightbox]" :alt="category.name" class="max-h-[86vh] max-w-[88vw] rounded-lg object-contain" />
        <button class="absolute right-4 md:right-10 text-white/70 hover:text-white" aria-label="Next" @click="moveLightbox(1)"><ChevronRight :size="40" /></button>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
