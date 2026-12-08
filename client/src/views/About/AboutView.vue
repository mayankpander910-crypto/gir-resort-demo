<script setup lang="ts">
import RevealText from '@/components/animations/RevealText.vue';
import ImageReveal from '@/components/animations/ImageReveal.vue';
import CounterUp from '@/components/animations/CounterUp.vue';
import { useSeo } from '@/composables/useSeo';
useSeo({ title: 'Our Story — The Gir Retreat', description: 'The philosophy, architecture and people behind The Gir Retreat, a luxury wildlife lodge in Sasan Gir, Gujarat.' });

const pillars = [
  { title: 'Light on the land', text: 'Built low with local stone and reclaimed timber. Rainwater harvesting, solar assist and a strict no-single-use-plastic policy.' },
  { title: 'Rooted in Saurashtra', text: 'Our kitchen and craft programme works with villages around Sasan Gir — from Kutchi textiles to Kathiawadi recipes.' },
  { title: 'Guided by naturalists', text: 'A resident team of trained naturalists and birders who brief, accompany and interpret every wild outing.' },
  { title: 'Hospitality, unhurried', text: 'No queues, no rush. Check-in with a cool towel and a plan made around your pace, not ours.' },
];
</script>

<template>
  <div>
    <section class="relative flex min-h-[62vh] items-end overflow-hidden bg-forest-deep">
      <img src="/images/forest-aerial.jpg" alt="Aerial of the Gir forest" class="absolute inset-0 h-full w-full object-cover opacity-70" />
      <div class="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/40 to-transparent" />
      <div class="container-luxe relative z-10 pb-20">
        <p class="eyebrow !text-gold">Our Story</p>
        <h1 class="heading-xl mt-5 max-w-4xl text-ivory">A lodge the forest grew around</h1>
      </div>
    </section>

    <section class="py-28">
      <div class="container-luxe grid items-center gap-16 lg:grid-cols-2">
        <div>
          <p class="eyebrow">Philosophy</p>
          <RevealText as="h2" class="heading-lg mt-5 text-forest" text="We measure luxury in quiet" />
          <div class="mt-8 space-y-5 body-lg">
            <p class="text-forest">
              The Gir Retreat began with a simple conviction: that the finest hospitality feels like
              being a guest of the landscape itself. Every verandah faces the trees. Every path follows
              the ground's own contours.
            </p>
            <p class="text-forest">
              We are a placeholder identity — a demonstration of what your hotel's story can look like online.
              The copy, imagery and branding here are original stand-ins, ready to be replaced with your
              property's real history, photographs and accreditations.
            </p>
          </div>
        </div>
        <ImageReveal src="/images/room-2.jpg" alt="Suite interior" aspect="aspect-[4/5]" />
      </div>
    </section>

    <section class="bg-ivory-warm py-24">
      <div class="container-luxe">
        <p class="eyebrow">What we stand for</p>
        <RevealText as="h2" class="heading-lg mt-5 max-w-2xl text-forest" text="Four commitments" />
        <div class="mt-14 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div v-for="(p, i) in pillars" :key="p.title">
            <p class="font-serif text-4xl text-gold/70">0{{ i + 1 }}</p>
            <h3 class="mt-4 font-serif text-xl text-forest">{{ p.title }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-forest/80">{{ p.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="bg-forest py-20 text-ivory">
      <div class="container-luxe grid grid-cols-2 gap-12 text-center lg:grid-cols-4">
        <div><p class="font-serif text-5xl text-gold-light"><CounterUp :value="42" /></p><p class="mt-2 text-xs uppercase tracking-luxe text-ivory/70">Rooms, cottages & villas</p></div>
        <div><p class="font-serif text-5xl text-gold-light"><CounterUp :value="16" /></p><p class="mt-2 text-xs uppercase tracking-luxe text-ivory/70">Acres of restored forest</p></div>
        <div><p class="font-serif text-5xl text-gold-light"><CounterUp :value="24" suffix="/7" /></p><p class="mt-2 text-xs uppercase tracking-luxe text-ivory/70">Naturalist desk</p></div>
        <div><p class="font-serif text-5xl text-gold-light"><CounterUp :value="300" suffix="+" /></p><p class="mt-2 text-xs uppercase tracking-luxe text-ivory/70">Bird species nearby</p></div>
      </div>
    </section>
  </div>
</template>
