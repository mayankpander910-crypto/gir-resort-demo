import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onMounted, onBeforeUnmount, ref } from 'vue';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let lenisInstance: Lenis | null = null;

export function useLenis() {
  const ready = ref(false);
  onMounted(() => {
    if (prefersReducedMotion()) { ready.value = true; return; }
    lenisInstance = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.4 });
    lenisInstance.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => { lenisInstance?.raf(time * 1000); };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    (window as any).__lenisRaf = raf;
    ready.value = true;
    // Refresh triggers after layout settles
    requestAnimationFrame(() => ScrollTrigger.refresh());
  });
  onBeforeUnmount(() => {
    if ((window as any).__lenisRaf) gsap.ticker.remove((window as any).__lenisRaf);
    lenisInstance?.destroy();
    lenisInstance = null;
  });
  return { ready };
}

export function scrollToTarget(target: string | HTMLElement) {
  if (lenisInstance) lenisInstance.scrollTo(target as any, { offset: -80 });
  else if (typeof target === 'string') document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
  else target.scrollIntoView({ behavior: 'smooth' });
}
