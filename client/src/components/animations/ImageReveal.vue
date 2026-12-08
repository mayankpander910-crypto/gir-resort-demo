<script setup lang="ts">
import { onMounted, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '@/composables/useLenis';

gsap.registerPlugin(ScrollTrigger);

withDefaults(defineProps<{
  src: string;
  alt?: string;
  aspect?: string;
  parallax?: boolean;
}>(), { alt: '', aspect: 'aspect-[4/5]', parallax: false });

const el = ref<HTMLElement | null>(null);

onMounted(() => {
  if (prefersReducedMotion()) return;
  const img = el.value?.querySelector('img');
  const mask = el.value?.querySelector('.ir-mask');
  if (!img || !mask) return;
  const tl = gsap.timeline({ scrollTrigger: { trigger: el.value, start: 'top 85%', once: true } });
  tl.fromTo(mask, { scaleX: 1 }, { scaleX: 0, duration: 1.1, ease: 'power3.inOut', transformOrigin: 'right center' })
    .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'power3.out' }, 0);
  if ((window as any).__parallaxEnabled !== false) {
    gsap.fromTo(img, { yPercent: -6 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: el.value, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
});
</script>

<template>
  <div ref="el" class="relative overflow-hidden" :class="aspect">
    <img :src="src" :alt="alt" class="h-full w-full object-cover" loading="lazy" />
    <div class="ir-mask absolute inset-0 bg-forest-deep" />
  </div>
</template>
