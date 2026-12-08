<script setup lang="ts">
import { onMounted, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '@/composables/useLenis';

gsap.registerPlugin(ScrollTrigger);

const props = withDefaults(defineProps<{
  text: string;
  as?: string;
  delay?: number;
  stagger?: number;
  once?: boolean;
}>(), { as: 'h2', delay: 0, stagger: 0.045, once: true });

const el = ref<HTMLElement | null>(null);

onMounted(() => {
  const words = el.value?.querySelectorAll('.rw-word');
  if (!words?.length) return;
  if (prefersReducedMotion()) { gsap.set(words, { opacity: 1, y: 0 }); return; }
  gsap.fromTo(words,
    { opacity: 0, yPercent: 100, rotateX: -40 },
    {
      opacity: 1, yPercent: 0, rotateX: 0,
      duration: 0.9, stagger: props.stagger, delay: props.delay, ease: 'power3.out',
      scrollTrigger: { trigger: el.value, start: 'top 88%', once: props.once },
    },
  );
});
</script>

<template>
  <component :is="as" ref="el" class="overflow-hidden">
    <span
      v-for="(word, i) in text.split(' ')" :key="i"
      class="rw-word mr-[0.28em] inline-block opacity-0"
    >{{ word }}</span>
  </component>
</template>
