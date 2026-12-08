<script setup lang="ts">
import { computed, ref } from 'vue';
import { X, ChevronLeft, ChevronRight, PlayCircle } from 'lucide-vue-next';
import { useContentStore } from '@/stores/content';
import { useSeo } from '@/composables/useSeo';

useSeo({ title: 'Gallery — The Gir Retreat', description: 'Photographs of the resort, wildlife, dining and experiences at The Gir Retreat, Gir, Gujarat.' });

const content = useContentStore();
const lightbox = ref<number | null>(null);

// Fallback sample imagery when the CMS gallery is empty (placeholder images)
const fallbackImages = [
  '/images/hero.jpg', '/images/forest-aerial.jpg', '/images/safari.jpg', '/images/room-1.jpg',
  '/images/room-2.jpg', '/images/room-3.jpg', '/images/room-4.jpg', '/images/dining.jpg',
  '/images/pool.jpg', '/images/nature-walk.jpg',
];
const images = computed(() => content.gallery.length ? content.gallery.map((g) => g.url) : fallbackImages);

function move(delta: number) {
  if (lightbox.value === null) return;
  const n = images.value.length;
  lightbox.value = (lightbox.value + delta + n) % n;
}
</script>

<template>
  <div>
    <section class="flex min-h-[42vh] items-end bg-forest-deep pb-16 pt-36">
      <div class="container-luxe">
        <p class="eyebrow !text-gold">Gallery</p>
        <h1 class="heading-xl mt-5 max-w-4xl text-ivory">Moments from the forest</h1>
      </div>
    </section>

    <section class="py-16">
      <div class="container-luxe columns-1 gap-5 md:columns-2 lg:columns-3 [&>button]:mb-5">
        <button
          v-for="(img, i) in images" :key="i"
          class="group relative block w-full overflow-hidden rounded-xl break-inside-avoid"
          :class="i % 3 === 0 ? 'aspect-[3/4]' : i % 3 === 1 ? 'aspect-[4/3]' : 'aspect-square'"
          @click="lightbox = i"
        >
          <img :src="img" :alt="`Gallery image ${i + 1}`" class="h-full w-full object-cover transition-transform duration-[1.1s] group-hover:scale-[1.06]" loading="lazy" />
          <div class="absolute inset-0 flex items-center justify-center bg-forest-deep/0 opacity-0 transition-all duration-500 group-hover:bg-forest-deep/35 group-hover:opacity-100">
            <PlayCircle :size="38" class="text-ivory" />
          </div>
        </button>
      </div>
    </section>

    <transition name="fade">
      <div v-if="lightbox !== null" class="fixed inset-0 z-[150] flex items-center justify-center bg-black/92 p-4" @click.self="lightbox = null">
        <button class="absolute right-6 top-6 text-white/70 hover:text-white" aria-label="Close" @click="lightbox = null"><X :size="28" /></button>
        <button class="absolute left-4 md:left-10 text-white/70 hover:text-white" aria-label="Previous" @click="move(-1)"><ChevronLeft :size="40" /></button>
        <img :src="images[lightbox]" alt="Gallery" class="max-h-[86vh] max-w-[88vw] rounded-lg object-contain" />
        <button class="absolute right-4 md:right-10 text-white/70 hover:text-white" aria-label="Next" @click="move(1)"><ChevronRight :size="40" /></button>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
