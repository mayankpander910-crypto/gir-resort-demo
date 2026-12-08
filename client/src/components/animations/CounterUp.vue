<script setup lang="ts">
import { onMounted, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '@/composables/useLenis';

gsap.registerPlugin(ScrollTrigger);

const props = withDefaults(defineProps<{ value: number; suffix?: string; prefix?: string; duration?: number }>(),
  { suffix: '', prefix: '', duration: 1.8 });

const display = ref(0);
const el = ref<HTMLElement | null>(null);

onMounted(() => {
  if (prefersReducedMotion()) { display.value = props.value; return; }
  const obj = { v: 0 };
  gsap.to(obj, {
    v: props.value, duration: props.duration, ease: 'power2.out',
    onUpdate: () => { display.value = Math.round(obj.v); },
    scrollTrigger: { trigger: el.value, start: 'top 88%', once: true },
  });
});
</script>

<template>
  <span ref="el">{{ prefix }}{{ display.toLocaleString('en-IN') }}{{ suffix }}</span>
</template>
