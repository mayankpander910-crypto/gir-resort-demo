<script setup lang="ts">
/**
 * Cinematic Gujarat map experience.
 * - Real projected Gujarat geometry (see assets/map/gujaratPaths.ts)
 * - GSAP stroke-draw outline, terrain detail, camera zoom on real viewBox values
 * - Interactive markers with info panel; simplified behaviour on mobile
 */
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MapPin, Plus, Minus, RotateCcw, X, Compass } from 'lucide-vue-next';
import { GUJARAT_OUTLINE, GUJARAT_DISTRICTS, PLACES, GIR_REGION_PATH, VIEWBOX } from '@/assets/map/gujaratPaths';
import { MAP_PLACES, type MapPlace } from '@/assets/map/places';
import { prefersReducedMotion } from '@/composables/useLenis';

gsap.registerPlugin(ScrollTrigger);

const props = withDefaults(defineProps<{
  mode?: 'intro' | 'inline';
  autoPlay?: boolean;
}>(), { mode: 'intro', autoPlay: true });

const emit = defineEmits<{ (e: 'intro-complete'): void; (e: 'select', place: MapPlace): void }>();

const svgEl = ref<SVGSVGElement | null>(null);
const activePlace = ref<MapPlace | null>(null);
const hovered = ref<string | null>(null);
const introDone = ref(false);
const isMobile = ref(false);
const camera = ref({ x: 0, y: 0, w: 1000, h: 800 });
let camTween: gsap.core.Tween | null = null;
let markerTrigger: ReturnType<typeof ScrollTrigger.create> | null = null;

const districtPaths = computed(() =>
  Object.entries(GUJARAT_DISTRICTS).flatMap(([name, paths]) => paths.map((d, i) => ({ key: `${name}-${i}`, d }))),
);
const markerList = computed(() =>
  Object.entries(PLACES).map(([name, pos]) => ({
    name, x: pos[0], y: pos[1],
    place: MAP_PLACES[name],
    isHotel: MAP_PLACES[name]?.kind === 'hotel',
    isPark: MAP_PLACES[name]?.kind === 'park',
  })),
);

function setViewBox(x: number, y: number, w: number, h: number, duration = 1.6, ease = 'power2.inOut') {
  if (!svgEl.value) return;
  camTween?.kill();
  camTween = gsap.to(camera.value, {
    x, y, w, h, duration, ease,
    onUpdate: () => {
      svgEl.value?.setAttribute('viewBox', `${camera.value.x} ${camera.value.y} ${camera.value.w} ${camera.value.h}`);
    },
  });
}

function zoomBy(factor: number) {
  const { x, y, w, h } = camera.value;
  const nw = Math.min(1200, Math.max(180, w * factor));
  const nh = nw * 0.8;
  setViewBox(x + (w - nw) / 2, y + (h - nh) / 2, nw, nh, 0.7, 'power2.out');
}

function resetView() {
  activePlace.value = null;
  setViewBox(0, 0, 1000, 800, 1.1);
}

function selectPlace(name: string) {
  const place = MAP_PLACES[name];
  if (!place) return;
  activePlace.value = place;
  if (place.zoomTo) setViewBox(...place.zoomTo, 1.4);
  emit('select', place);
}

/** Intro timeline: draw outline → terrain → Gir region → markers → camera to Gir. */
function playIntro() {
  if (!svgEl.value) return;
  if (prefersReducedMotion() || isMobile.value) {
    gsap.set(svgEl.value.querySelectorAll('.map-stroke'), { strokeDashoffset: 0, opacity: 1 });
    gsap.set(svgEl.value.querySelectorAll('.map-district, .map-region, .map-marker'), { opacity: 1 });
    introDone.value = true;
    emit('intro-complete');
    return;
  }
  const strokes = svgEl.value.querySelectorAll<SVGPathElement>('.map-stroke');
  const mapGrid = svgEl.value.querySelector('.map-grid');
  const districts = svgEl.value.querySelector('.map-district');
  const region = svgEl.value.querySelector('.map-region');
  const markers = svgEl.value.querySelectorAll('.map-marker');
  strokes.forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = String(len);
    p.style.strokeDashoffset = String(len);
  });

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    onComplete: () => { introDone.value = true; emit('intro-complete'); },
  });
  tl.to(mapGrid, { opacity: 1, duration: 1.0 })
    .to(strokes, { strokeDashoffset: 0, duration: 2.4, stagger: 0.25, ease: 'power1.inOut' }, 0.3)
    .to(districts, { opacity: 0.28, duration: 1.2, stagger: 0.012 }, '-=1.2')
    .to(region, { opacity: 1, duration: 1.0 }, '-=0.8')
    .to(markers, { opacity: 1, y: 0, duration: 0.55, stagger: 0.07, ease: 'back.out(1.8)' }, '-=0.6')
    .add(() => { setViewBox(180, 380, 420, 336, 2.2, 'power2.inOut'); });
}

function onMarkerEnter(name: string) { hovered.value = name; }
function onMarkerLeave() { hovered.value = null; }

onMounted(() => {
  isMobile.value = window.matchMedia('(max-width: 767px)').matches;
  if (props.autoPlay && props.mode === 'intro') {
    gsap.delayedCall(0.4, playIntro);
  } else if (props.autoPlay && props.mode === 'inline' && svgEl.value) {
    const markers = svgEl.value.querySelectorAll('.map-marker');
    markerTrigger = ScrollTrigger.create({
      trigger: svgEl.value,
      start: 'top 75%',
      once: true,
      onEnter: () => {
        gsap.fromTo(markers, { scale: 0.72 }, {
          scale: 1,
          duration: 0.55,
          stagger: 0.045,
          ease: 'back.out(1.5)',
          clearProps: 'scale',
        });
      },
    });
  } else {
    if (!svgEl.value) return;
    gsap.set(svgEl.value.querySelectorAll('.map-stroke'), { strokeDashoffset: 0, opacity: 1 });
    gsap.set(svgEl.value.querySelectorAll('.map-district, .map-region, .map-marker, .map-grid'), { opacity: 1 });
    introDone.value = true;
  }
});

onBeforeUnmount(() => {
  markerTrigger?.kill();
  camTween?.kill();
});

defineExpose({ playIntro, resetView, selectPlace });
</script>

<template>
  <div class="relative h-full w-full select-none">
    <!-- ambient background -->
    <div class="absolute inset-0 bg-gradient-to-b from-forest-deep via-forest to-forest-deep" />
    <div class="absolute inset-0 opacity-[0.05]" style="background-image: radial-gradient(circle at 1px 1px, #F7F3EC 1px, transparent 0); background-size: 44px 44px;" />

    <svg
      ref="svgEl"
      :viewBox="VIEWBOX"
      class="relative z-10 h-full w-full"
      role="img"
      aria-label="Interactive map of Gujarat, India, showing Gir National Park and nearby destinations"
      @click.self="resetView"
    >
      <defs>
        <radialGradient id="girGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#B08D4F" stop-opacity="0.55" />
          <stop offset="100%" stop-color="#B08D4F" stop-opacity="0" />
        </radialGradient>
        <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <!-- subtle grid -->
      <g class="map-grid opacity-0">
        <line v-for="i in 9" :key="'v'+i" :x1="i*100" y1="0" :x2="i*100" y2="800" stroke="#F7F3EC" stroke-opacity="0.05" stroke-width="0.6" />
        <line v-for="i in 7" :key="'h'+i" x1="0" :y1="i*100" x2="1000" :y2="i*100" stroke="#F7F3EC" stroke-opacity="0.05" stroke-width="0.6" />
      </g>

      <!-- district terrain detail -->
      <g class="map-district opacity-0">
        <path v-for="dp in districtPaths" :key="dp.key"
          :d="dp.d" fill="none" stroke="#D9C7A8" stroke-width="0.8" stroke-opacity="0.5" />
      </g>

      <!-- Gir National Park region -->
      <g class="map-region opacity-0">
        <ellipse cx="382" cy="588" rx="95" ry="72" fill="url(#girGlow)" />
        <path :d="GIR_REGION_PATH" fill="#B08D4F" fill-opacity="0.14" stroke="#C9A76A" stroke-width="1.4" stroke-dasharray="6 5" filter="url(#softGlow)" />
        <text x="382" y="672" text-anchor="middle" class="fill-[#C9A76A] font-sans" style="font-size: 13px; letter-spacing: 3px;">GIR FOREST</text>
      </g>

      <!-- Gujarat outline strokes -->
      <g fill="none">
        <path
          v-for="(p, i) in GUJARAT_OUTLINE" :key="'outline'+i"
          class="map-stroke"
          :d="p"
          :stroke="i === 0 ? '#F7F3EC' : '#D9C7A8'"
          :stroke-width="i === 0 ? 2.4 : 1.4"
          stroke-linejoin="round"
          :fill="i === 0 ? '#1B2E23' : 'none'"
          fill-opacity="0.35"
        />
      </g>

      <!-- markers -->
      <g class="map-markers">
        <g
          v-for="m in markerList" :key="m.name"
          class="map-marker cursor-pointer"
          :class="{ 'opacity-0': props.mode === 'intro' }"
          :transform="`translate(${m.x}, ${m.y})`"
          @mouseenter="onMarkerEnter(m.name)"
          @mouseleave="onMarkerLeave"
          @click.stop="selectPlace(m.name)"
          role="button"
          :aria-label="m.place?.label || m.name"
          tabindex="0"
          @keydown.enter="selectPlace(m.name)"
        >
          <circle v-if="m.isHotel || m.isPark" r="16" fill="#B08D4F" fill-opacity="0.18">
            <animate attributeName="r" values="12;20;12" dur="3s" repeatCount="indefinite" />
          </circle>
          <circle
            :r="hovered === m.name ? 9 : m.isHotel ? 8 : 5.5"
            :fill="m.isHotel ? '#C9A76A' : m.isPark ? '#8FB584' : '#F7F3EC'"
            :stroke="m.isHotel ? '#F7F3EC' : '#B08D4F'"
            stroke-width="1.6"
            class="transition-all duration-300"
            :filter="m.isHotel ? 'url(#softGlow)' : undefined"
          />
          <text
            :y="m.isHotel ? -20 : -12"
            text-anchor="middle"
            :class="m.isHotel ? 'fill-[#F7F3EC]' : 'fill-[#F7F3EC]/75'"
            style="font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; pointer-events: none;"
          >{{ m.name }}</text>
        </g>
      </g>
    </svg>

    <!-- zoom controls -->
    <div class="absolute right-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2 md:right-8">
      <button class="rounded-full border border-ivory/20 bg-forest-deep/70 p-3 text-ivory backdrop-blur transition hover:border-gold hover:text-gold" aria-label="Zoom in" @click="zoomBy(0.7)"><Plus :size="16" /></button>
      <button class="rounded-full border border-ivory/20 bg-forest-deep/70 p-3 text-ivory backdrop-blur transition hover:border-gold hover:text-gold" aria-label="Zoom out" @click="zoomBy(1.4)"><Minus :size="16" /></button>
      <button class="rounded-full border border-ivory/20 bg-forest-deep/70 p-3 text-ivory backdrop-blur transition hover:border-gold hover:text-gold" aria-label="Reset view" @click="resetView"><RotateCcw :size="16" /></button>
    </div>

    <!-- legend -->
    <div class="absolute bottom-4 left-4 z-20 hidden gap-4 rounded-full border border-ivory/15 bg-forest-deep/70 px-5 py-2.5 text-[10px] uppercase tracking-[0.16em] text-ivory/70 backdrop-blur md:flex md:bottom-8 md:left-8">
      <span class="flex items-center gap-2"><span class="h-2 w-2 rounded-full bg-gold-light" /> Our Retreat</span>
      <span class="flex items-center gap-2"><span class="h-2 w-2 rounded-full bg-[#8FB584]" /> National Park</span>
      <span class="flex items-center gap-2"><span class="h-2 w-2 rounded-full bg-ivory/80" /> Destinations</span>
    </div>

    <!-- place info panel -->
    <transition name="panel">
      <div
        v-if="activePlace"
        class="absolute bottom-4 right-4 z-30 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-gold/25 bg-forest-deep/95 p-6 text-ivory shadow-2xl backdrop-blur md:bottom-8 md:right-8"
      >
        <button class="absolute right-4 top-4 text-ivory/60 transition hover:text-ivory" aria-label="Close" @click="resetView"><X :size="18" /></button>
        <p class="eyebrow !text-gold">{{ activePlace.kind === 'hotel' ? 'Your destination' : 'Explore Gujarat' }}</p>
        <h3 class="mt-2 font-serif text-2xl">{{ activePlace.label }}</h3>
        <p class="mt-3 text-sm leading-relaxed text-ivory/75">{{ activePlace.blurb }}</p>
        <p v-if="activePlace.distanceKm !== undefined" class="mt-4 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold">
          <Compass :size="14" /> {{ activePlace.distanceKm === 0 ? 'You are here' : `${activePlace.distanceKm} km from the retreat` }}
        </p>
        <router-link
          v-if="activePlace.kind === 'hotel'"
          to="/booking"
          class="btn-primary mt-5 w-full !py-3"
        >Plan Your Stay</router-link>
      </div>
    </transition>

    <!-- hovered tooltip (inline mode on desktop) -->
    <div
      v-if="hovered && !activePlace && !isMobile"
      class="pointer-events-none absolute left-4 top-4 z-20 rounded-lg border border-ivory/15 bg-forest-deep/80 px-4 py-2 text-xs uppercase tracking-[0.18em] text-ivory/85 backdrop-blur"
    >
      {{ MAP_PLACES[hovered]?.label }} — click to explore
    </div>
  </div>
</template>

<style scoped>
.panel-enter-active, .panel-leave-active { transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
.panel-enter-from, .panel-leave-to { opacity: 0; transform: translateY(18px); }
</style>
