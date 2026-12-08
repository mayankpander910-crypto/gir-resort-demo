<script setup lang="ts">
import { computed } from 'vue';
import { Users, BedDouble, Maximize, ArrowUpRight } from 'lucide-vue-next';
import type { RoomCategory } from '@/types';
import { formatINR } from '@/utils/money';

const props = withDefaults(defineProps<{
  category: RoomCategory;
  index?: number;
  sampleCatalog?: boolean;
  pinterestPin?: { id: string; height: number };
}>(), {
  sampleCatalog: false,
});
const fallbackCover = computed(() => `/images/room-${(props.index ?? 0) % 4 + 1}.jpg`);
const cover = computed(() => props.category.rooms[0]?.images[0]?.url || fallbackCover.value);
const pinterestEmbedUrl = computed(() => props.pinterestPin
  ? `https://assets.pinterest.com/ext/embed.html?id=${encodeURIComponent(props.pinterestPin.id)}`
  : '');
const amenityNames = computed(() => props.category.amenities.slice(0, 4).map((a) => a.amenity.name));

function onCoverError(event: Event) {
  const image = event.currentTarget;
  if (image instanceof HTMLImageElement && image.getAttribute('src') !== fallbackCover.value) {
    image.src = fallbackCover.value;
  }
}
</script>

<template>
  <article class="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-shadow duration-500 hover:shadow-2xl">
    <div v-if="pinterestPin" class="relative overflow-hidden bg-ivory-warm" :style="{ height: `${pinterestPin.height}px` }">
      <iframe
        :src="pinterestEmbedUrl"
        :title="`${category.name} inspiration on Pinterest`"
        class="h-full w-full border-0"
        frameborder="0"
        scrolling="no"
        loading="lazy"
        allowfullscreen
      />
    </div>
    <div v-else class="relative aspect-[4/3] overflow-hidden">
      <img :src="cover" :alt="category.name" class="h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" loading="lazy" @error="onCoverError" />
      <div class="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-forest-deep/70 to-transparent" />
      <p class="absolute bottom-4 left-4 text-[10px] uppercase tracking-luxe text-ivory/90">From {{ formatINR(category.basePricePaise) }} / night</p>
      <p v-if="sampleCatalog" class="absolute right-4 top-4 rounded-full bg-ivory/90 px-3 py-1 text-[9px] uppercase tracking-wider text-forest">Preview listing</p>
    </div>
    <div class="flex flex-1 flex-col p-7">
      <p v-if="pinterestPin" class="text-[10px] uppercase tracking-luxe text-bark">From {{ formatINR(category.basePricePaise) }} / night</p>
      <p v-if="sampleCatalog && pinterestPin" class="mb-3 mt-2 w-fit rounded-full bg-ivory-warm px-3 py-1 text-[9px] uppercase tracking-wider text-forest">Preview listing</p>
      <h3 class="font-serif text-2xl text-forest">{{ category.name }}</h3>
      <div class="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-charcoal/60">
        <span class="flex items-center gap-1.5"><Users :size="14" class="text-gold" /> Sleeps {{ category.maxOccupancy }}</span>
        <span class="flex items-center gap-1.5"><BedDouble :size="14" class="text-gold" /> {{ category.bedConfig }}</span>
        <span class="flex items-center gap-1.5"><Maximize :size="14" class="text-gold" /> {{ category.sizeSqft }} sq ft</span>
      </div>
      <p class="mt-4 line-clamp-3 text-sm leading-relaxed text-charcoal/70">{{ category.description }}</p>
      <ul class="mt-4 flex flex-wrap gap-2">
        <li v-for="a in amenityNames" :key="a" class="rounded-full bg-ivory-warm px-3 py-1 text-[10px] uppercase tracking-wider text-bark">{{ a }}</li>
      </ul>
      <div class="mt-6 flex items-center gap-3 pt-2">
        <router-link :to="`/rooms/${category.slug}`" class="btn-outline !px-6 !py-3">View Details</router-link>
        <router-link v-if="sampleCatalog" to="/contact" class="btn-primary !px-6 !py-3">
          Enquire <ArrowUpRight :size="14" />
        </router-link>
        <router-link v-else :to="{ path: '/booking', query: { room: category.slug } }" class="btn-primary !px-6 !py-3">
          Book Now <ArrowUpRight :size="14" />
        </router-link>
      </div>
    </div>
  </article>
</template>
