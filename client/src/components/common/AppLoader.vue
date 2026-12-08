<script setup lang="ts">
import { onMounted, ref } from 'vue';
import gsap from 'gsap';
import { prefersReducedMotion } from '@/composables/useLenis';

const visible = ref(true);
const loader = ref<HTMLElement | null>(null);

onMounted(() => {
  if (prefersReducedMotion()) { visible.value = false; return; }
  const tl = gsap.timeline({
    onComplete: () => { visible.value = false; },
  });
  tl.fromTo('.loader-line', { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'power2.inOut' })
    .to('.loader-word', { opacity: 0, y: -14, duration: 0.5, ease: 'power2.in' }, '+=0.15')
    .to(loader.value, { yPercent: -100, duration: 0.8, ease: 'power3.inOut' }, '-=0.2');
});
</script>

<template>
  <div v-if="visible" ref="loader" class="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-forest-deep">
    <p class="loader-word font-serif text-3xl tracking-[0.3em] text-ivory uppercase">The Gir Retreat</p>
    <div class="mt-6 h-px w-40 overflow-hidden bg-ivory/20">
      <div class="loader-line h-full w-full origin-left bg-gold" />
    </div>
    <p class="loader-word mt-4 text-[10px] uppercase tracking-luxe text-ivory/50">Sasan Gir · Gujarat</p>
  </div>
</template>
