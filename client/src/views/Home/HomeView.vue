<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Swiper, SwiperSlide } from 'swiper/vue';
import { Autoplay, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import { ArrowRight, MapPin, Star, Quote, ChevronDown } from 'lucide-vue-next';
import RevealText from '@/components/animations/RevealText.vue';
import ImageReveal from '@/components/animations/ImageReveal.vue';
import CounterUp from '@/components/animations/CounterUp.vue';
import MapIntro from '@/components/map/MapIntro.vue';
import BookingBar from '@/components/booking/BookingBar.vue';
import RoomCard from '@/components/rooms/RoomCard.vue';
import RoomImageOrbit from '@/components/rooms/RoomImageOrbit.vue';
import { useContentStore } from '@/stores/content';
import { useSeo } from '@/composables/useSeo';
import { prefersReducedMotion, scrollToTarget } from '@/composables/useLenis';
import { GUJARAT_OUTLINE } from '@/assets/map/gujaratPaths';

gsap.registerPlugin(ScrollTrigger);
useSeo({
  title: 'The Gir Retreat — Luxury Wildlife Resort in Gir, Gujarat',
  description: 'A luxury wildlife resort on the edge of Gir National Park. Forest villas, curated wilderness experiences and quiet luxury in Sasan Gir, Gujarat.',
});

const content = useContentStore();
const modules = [Autoplay, Pagination];
const heroSection = ref<HTMLElement | null>(null);
let homeAnimations: gsap.Context | null = null;
let heroMedia: gsap.MatchMedia | null = null;

const journey = [
  { num: '01', title: 'Arrive into the forest', text: 'A quiet welcome, a cool towel, and the scent of teak. The city falls away within minutes of the gate.' },
  { num: '02', title: 'Track the wild at dawn', text: 'Our naturalists brief you before first light. Safaris in Gir are permitted and operated by the Forest Department — we help you plan.' },
  { num: '03', title: 'Long lunches, slow afternoons', text: 'Kathiawadi thalis, wood-fired breads and seasonal produce, served under the shade of a banyan.' },
  { num: '04', title: 'Evenings under a dark sky', text: 'Gir has little light pollution. Stargazing, bonfires and the distant call of the nightjar.' },
];

const stats = [
  { value: 1410, suffix: '+', label: 'Sq km of protected Gir landscape' },
  { value: 300, suffix: '+', label: 'Bird species recorded in the region' },
  { value: 4, suffix: '', label: 'Distinct villa & cottage categories' },
  { value: 98, suffix: '%', label: 'Guests who rate their stay excellent' },
];

const roomPinterestPins = [
  { id: '91057223713102048', height: 498 },
  { id: '690598924139417234', height: 498 },
  { id: '779474648059918245', height: 498 },
];

function onIntroDone() {
  setupHomeAnimations();
}

function setupHomeAnimations() {
  if (!heroSection.value || homeAnimations) return;
  homeAnimations = gsap.context(() => {
    if (prefersReducedMotion()) {
      gsap.set('.hero-copy', { autoAlpha: 1, y: 0 });
      return;
    }

    heroMedia = gsap.matchMedia();
    heroMedia.add(
      {
        desktop: '(min-width: 768px)',
        mobile: '(max-width: 767px)',
      },
      ({ conditions }) => {
        const isMobile = conditions?.mobile ?? false;
        gsap.set('.hero-copy', { xPercent: 120, autoAlpha: 0 });

        gsap.timeline({
          scrollTrigger: {
            trigger: heroSection.value,
            start: 'top top',
            end: '+=140%',
            pin: true,
            scrub: 1,
            anticipatePin: 1,
          },
        })
          .to('.hero-map', isMobile
            ? { xPercent: -16, yPercent: -36, scale: 0.62, duration: 0.68, ease: 'none' }
            : { xPercent: -30, scale: 0.68, duration: 0.68, ease: 'none' })
          .to('.hero-copy', { autoAlpha: 1, xPercent: 0, duration: 0.32, ease: 'power2.out' }, 0.68);
      },
    );

    gsap.fromTo('.booking-lift', { opacity: 0, y: 50 }, {
      opacity: 1, y: 0, duration: 1, ease: 'power2.out',
      scrollTrigger: { trigger: '.booking-lift', start: 'top 92%', once: true },
    });

    gsap.utils.toArray<HTMLElement>('.journey-item').forEach((el) => {
      gsap.fromTo(el, { opacity: 0, y: 60 }, {
        opacity: 1, y: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      });
    });
  }, heroSection.value);
}

onMounted(() => {
  const played = sessionStorage.getItem('gir-intro-played') === '1';
  if (played || prefersReducedMotion()) setupHomeAnimations();
});

onBeforeUnmount(() => {
  heroMedia?.revert();
  homeAnimations?.revert();
});
</script>

<template>
  <div>
    <MapIntro @done="onIntroDone" />

    <!-- ══════════ HERO ══════════ -->
    <section ref="heroSection" class="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#f7f5f0]">
      <svg
        class="hero-map absolute left-1/2 top-[52%] z-0 h-auto w-[min(96vw,128svh)] -translate-x-1/2 -translate-y-1/2"
        viewBox="0 0 1000 800"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="home-gujarat-clip" clipPathUnits="userSpaceOnUse">
            <path v-for="(outline, index) in GUJARAT_OUTLINE" :key="`clip-${index}`" :d="outline" />
          </clipPath>
          <linearGradient id="home-gujarat-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#24170f" stop-opacity=".48" />
            <stop offset=".52" stop-color="#24170f" stop-opacity=".22" />
            <stop offset="1" stop-color="#24170f" stop-opacity=".4" />
          </linearGradient>
        </defs>
        <image
          href="https://gos3.ibcdn.com/3f284e88-6448-462a-b34b-1efe527f22cd.jpeg"
          x="0"
          y="0"
          width="1000"
          height="800"
          preserveAspectRatio="xMidYMid slice"
          clip-path="url(#home-gujarat-clip)"
        />
        <rect
          width="1000"
          height="800"
          fill="url(#home-gujarat-shade)"
          clip-path="url(#home-gujarat-clip)"
        />
        <path
          v-for="(outline, index) in GUJARAT_OUTLINE"
          :key="`edge-${index}`"
          :d="outline"
          fill="none"
          stroke="#fff9ef"
          stroke-opacity=".8"
          stroke-width="2"
          vector-effect="non-scaling-stroke"
        />
      </svg>

      <div class="pointer-events-none absolute inset-x-0 top-1/2 z-[1] h-px bg-white/20" />
      <div class="hero-copy invisible absolute right-6 top-[59%] z-10 flex w-[calc(100%-3rem)] flex-col items-center text-center text-forest opacity-0 md:right-[8%] md:top-1/2 md:w-[min(34vw,440px)] md:-translate-y-1/2 md:items-start md:text-left">
        <p class="flex items-center gap-2.5 text-[9px] uppercase tracking-[0.24em] text-forest md:text-[11px]">
          <MapPin :size="13" /> Sasan Gir · Gujarat · India
        </p>
        <h1 class="mt-5 max-w-4xl font-serif text-[clamp(1.8rem,4.5vw,3.8rem)] font-light uppercase leading-[.95] tracking-[.015em] text-forest">
          <span class="block">Where the forest</span>
          <span class="block">meets the horizon</span>
        </h1>
        <p class="mt-5 max-w-lg text-[13px] leading-relaxed text-forest/85 md:mt-6 md:text-[15px]">
          A wilderness retreat at the edge of Gir National Park. Slow down, find your own horizon, and let the forest set the pace.
        </p>
        <router-link
          to="/about"
          class="mt-7 inline-flex items-center gap-3 rounded-full bg-[#f7f5f0] px-7 py-3 text-[10px] uppercase tracking-[0.18em] text-forest shadow-lg transition hover:bg-white md:mt-8"
        >
          Discover the retreat <ArrowRight :size="14" />
        </router-link>
      </div>

      <button class="absolute bottom-7 left-1/2 z-10 -translate-x-1/2 text-[#4c3929]/55 transition hover:text-[#4c3929]" aria-label="Scroll down" @click="scrollToTarget('#about')">
        <ChevronDown :size="26" class="animate-bounce" />
      </button>
    </section>

    <!-- ══════════ BOOKING BAR ══════════ -->
    <section class="relative z-20 -mt-12">
      <div class="container-luxe booking-lift opacity-0">
        <BookingBar />
      </div>
    </section>

    <!-- ══════════ ABOUT / PHILOSOPHY ══════════ -->
    <section id="about" class="py-28 md:py-36">
      <div class="container-luxe grid items-center gap-16 lg:grid-cols-2">
        <div>
          <p class="eyebrow">The Resort</p>
          <RevealText as="h2" class="heading-lg mt-5 text-forest" text="An address the forest wrote first" />
          <div class="mt-8 space-y-5 body-lg">
            <p>
              The Gir Retreat sits where the teak thickens and the Girnar hills hold the horizon.
              We built low, we planted more than we felled, and we let the seasons set the pace.
            </p>
            <p>
              Days here follow the wild: first light on safari tracks, long lunches under a banyan,
              evenings that end with a dark sky full of stars. This is luxury measured in quiet.
            </p>
          </div>
          <div class="mt-10 flex items-center gap-6">
            <router-link to="/about" class="btn-primary">Our Story <ArrowRight :size="14" /></router-link>
            <router-link to="/experiences" class="btn-outline">Experiences</router-link>
          </div>
        </div>
        <div class="relative">
          <div class="aspect-[4/5] w-full overflow-hidden">
            <iframe
              src="https://assets.pinterest.com/ext/embed.html?id=787496684877744298"
              class="h-full w-full"
              frameborder="0"
              scrolling="no"
              title="Gir forest safari inspiration on Pinterest"
              loading="lazy"
              allowfullscreen
            />
          </div>
          <div class="absolute -bottom-8 -left-4 hidden rounded-2xl bg-forest p-7 text-ivory shadow-2xl md:block lg:-left-10">
            <p class="font-serif text-4xl text-gold-light">Est.</p>
            <p class="mt-1 text-xs uppercase tracking-luxe text-ivory/70">A placeholder year —<br />replace with the hotel's founding</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ══════════ STATS ══════════ -->
    <section class="bg-forest py-20 text-ivory">
      <div class="container-luxe grid grid-cols-2 gap-12 lg:grid-cols-4">
        <div v-for="s in stats" :key="s.label" class="text-center">
          <p class="font-serif text-5xl text-gold-light md:text-6xl">
            <CounterUp :value="s.value" :suffix="s.suffix" />
          </p>
          <p class="mt-3 text-xs uppercase tracking-luxe text-ivory/70">{{ s.label }}</p>
        </div>
      </div>
    </section>

    <!-- ══════════ ACCOMMODATION ══════════ -->
    <section class="py-28 md:py-36">
      <div class="container-luxe">
        <div class="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <p class="eyebrow">Accommodation</p>
            <RevealText as="h2" class="heading-lg mt-5 max-w-2xl text-forest" text="Rooms that open to the wild" />
          </div>
          <router-link to="/rooms" class="btn-outline">All Rooms & Villas <ArrowRight :size="14" /></router-link>
        </div>

        <div v-if="content.categories.length" class="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <RoomCard
            v-for="(cat, i) in content.categories.slice(0, 3)"
            :key="cat.id"
            :category="cat"
            :index="i"
            :sample-catalog="content.usingSampleRoomCatalog"
            :pinterest-pin="roomPinterestPins[i]"
          />
        </div>
        <div v-else class="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <div v-for="i in 3" :key="i" class="h-96 animate-pulse rounded-2xl bg-ivory-warm" />
        </div>
      </div>
    </section>

    <!-- ══════════ RETREAT IMAGE ORBIT ══════════ -->
    <!-- <section class="overflow-hidden bg-[#f7f5f0] py-20 md:py-28">
      <div class="container-luxe text-center">
        <p class="eyebrow">The Retreat</p>
        <RevealText as="h2" class="heading-lg mx-auto mt-5 max-w-3xl text-forest" text="A closer look at life in Gir" />
      </div>
      <RoomImageOrbit class="mt-10 md:mt-14" />
    </section> -->

    <!-- ══════════ EXPERIENCES TEASER ══════════ -->
    <section class="py-28 md:py-36">
      <div class="container-luxe grid items-center gap-16 lg:grid-cols-2">
        <ImageReveal src="https://cf.bstatic.com/xdata/images/hotel/max1024x768/303759278.jpg?k=d71dd3a711b7f93223aa856a04d2545520ed2cca5954027d7ea3d6bea1bb5eb5&o=" alt="Safari track in Gir forest" aspect="aspect-[4/3]" />
        <div>
          <p class="eyebrow">Wildlife & Experiences</p>
          <RevealText as="h2" class="heading-lg mt-5 text-forest" text="The wild, on its own terms" />
          <p class="mt-7 body-lg">
            Gir is home to the Asiatic lion, along with leopard, sambar, chital and over three hundred bird species.
            Safaris are permitted and operated by the Gujarat Forest Department; our naturalists help you plan
            every outing. We never guarantee sightings — the forest writes its own script.
          </p>
          <router-link to="/experiences" class="btn-primary mt-9">Explore Experiences <ArrowRight :size="14" /></router-link>
        </div>
      </div>
    </section>

    <!-- ══════════ TESTIMONIALS ══════════ -->
    <section class="overflow-hidden bg-forest py-28 text-ivory md:py-36">
      <div class="container-luxe">
        <div class="text-center">
          <p class="eyebrow !text-gold">Guest Stories</p>
          <RevealText as="h2" class="heading-lg mx-auto mt-5 max-w-2xl text-ivory" text="Words from those who stayed" />
        </div>
        <Swiper
          :modules="modules"
          :slides-per-view="1"
          :space-between="32"
          :loop="content.testimonials.length > 2"
          :autoplay="{ delay: 6500, disableOnInteraction: true }"
          :pagination="{ clickable: true }"
          :breakpoints="{ 768: { slidesPerView: 2 }, 1200: { slidesPerView: 3 } }"
          class="mt-14 pb-14"
        >
          <SwiperSlide v-for="t in content.testimonials" :key="t.id">
            <figure class="flex h-full flex-col rounded-2xl border border-ivory/10 bg-forest-deep/50 p-9">
              <Quote :size="28" class="text-gold" />
              <blockquote class="mt-5 flex-1 text-[15px] leading-relaxed text-ivory/85">“{{ t.text }}”</blockquote>
              <figcaption class="mt-7">
                <div class="flex gap-1 text-gold">
                  <Star v-for="i in 5" :key="i" :size="13" :fill="i <= t.rating ? 'currentColor' : 'none'" />
                </div>
                <p class="mt-2 text-sm text-ivory">{{ t.guestName }}</p>
                <p class="text-xs uppercase tracking-luxe text-ivory/50">{{ t.location }}</p>
              </figcaption>
            </figure>
          </SwiperSlide>
        </Swiper>
      </div>
    </section>

    <!-- ══════════ FINAL CTA ══════════ -->
    <section class="relative overflow-hidden">
      <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRKwThdylZ4JKHl-GYbO-oVYQ_4hEHDz--nosgyCur7ASI1-mX2BHbUMQ4&s=10" alt="Dining at the retreat" class="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      <div class="absolute inset-0 bg-forest-deep/75" />
      <div class="container-luxe relative z-10 py-28 text-center md:py-36">
        <p class="eyebrow !text-gold">Your stay awaits</p>
        <RevealText as="h2" class="heading-lg mx-auto mt-5 max-w-3xl text-ivory" text="Beyond the reach of ordinary holidays" />
        <p class="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/80">
          Tell us your dates and we will shape the rest — villas, safaris, dining and the small things that matter.
        </p>
        <div class="mt-10 flex flex-wrap justify-center gap-4">
          <router-link to="/booking" class="btn-primary !bg-gold !text-forest-deep hover:!bg-gold-light">Book Your Stay</router-link>
          <router-link to="/contact" class="btn-light">Make an Enquiry</router-link>
        </div>
      </div>
    </section>
  </div>
</template>
