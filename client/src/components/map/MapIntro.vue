<script setup lang="ts">
/**
 * Full-screen cinematic map intro — plays once per session on the home page.
 * Draws Gujarat, introduces markers, pushes the camera toward Gir,
 * then dissolves into the hero. Skippable; bypassed for reduced motion.
 */
import { onMounted, ref } from 'vue';
import gsap from 'gsap';
import { SkipForward } from 'lucide-vue-next';
import GujaratMap from './GujaratMap.vue';
import { prefersReducedMotion } from '@/composables/useLenis';

const emit = defineEmits<{ (e: 'done'): void }>();

const visible = ref(false);
const overlay = ref<HTMLElement | null>(null);
let finished = false;

function finish() {
  if (finished) return;
  finished = true;
  sessionStorage.setItem('gir-intro-played', '1');
  gsap.to(overlay.value, {
    opacity: 0,
    scale: 1.06,
    duration: 1.1,
    ease: 'power2.inOut',
    onComplete: () => {
      visible.value = false;
      emit('done');
    },
  });
}

onMounted(() => {
  const played = sessionStorage.getItem('gir-intro-played') === '1';
  if (played || prefersReducedMotion()) {
    emit('done');
    return;
  }
  visible.value = true;
});
</script>

<template>
  <div
    v-if="visible"
    ref="overlay"
    class="fixed inset-0 z-[150] overflow-hidden bg-forest-deep"
    role="dialog"
    aria-label="Introduction: map of Gujarat"
  >
    <GujaratMap mode="intro" @intro-complete="finish" />

    <button
      class="absolute right-5 top-5 z-30 flex items-center gap-2 rounded-full border border-ivory/25 bg-forest-deep/70 px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-ivory/85 backdrop-blur transition hover:border-gold hover:text-gold"
      @click="finish"
    >
      <SkipForward :size="14" /> Skip intro
    </button>

    <p class="absolute bottom-7 left-1/2 z-30 -translate-x-1/2 text-[10px] uppercase tracking-luxe text-ivory/55">
      Scroll or click markers to explore · The Retreat awaits in Sasan Gir
    </p>
  </div>
</template>
