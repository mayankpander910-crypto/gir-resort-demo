<script setup lang="ts">
import RevealText from '@/components/animations/RevealText.vue';
import ImageReveal from '@/components/animations/ImageReveal.vue';
import { Compass, Binoculars, Bird, Footprints, Landmark, Flame } from 'lucide-vue-next';
import { useSeo } from '@/composables/useSeo';
useSeo({ title: 'Experiences — The Gir Retreat', description: 'Safari guidance, birdwatching, nature walks, cultural visits and stargazing in Gir, Gujarat.' });

const items = [
  { icon: Binoculars, title: 'Gir Safari Guidance', text: 'Gir’s jungle safaris are permitted and operated by the Gujarat Forest Department through its official booking system. Our desk helps you plan timings, routes and paperwork — permits are subject to government availability and fees.', img: '/images/safari.jpg' },
  { icon: Bird, title: 'Birdwatching', text: 'Over 300 species in the greater Gir landscape — from the Indian pitta to crested serpent eagles. Guided walks at first light with our resident birder.', img: '/images/nature-walk.jpg' },
  { icon: Footprints, title: 'Nature Walks', text: 'Interpretive walks along the seasonal riverbed and teak trails within our estate boundary, with tracked wildlife signs and medicinal plants.', img: '/images/nature-walk.jpg' },
  { icon: Landmark, title: 'Culture & Heritage', text: 'Day trips to Junagadh’s forts and stepwells, Mount Girnar, Somnath temple and the craft villages of Saurashtra — arranged with private drivers.', img: '/images/safari.jpg' },
  { icon: Flame, title: 'Evenings at the Retreat', text: 'Bonfire evenings, Kathiawadi folk performance nights and stargazing under Gir’s dark skies with a telescope on the lawn.', img: '/images/dining.jpg' },
  { icon: Compass, title: 'Wellness', text: 'Yoga at dawn on the deck, and Ayurvedic treatments in the spa pavilion using locally sourced oils and herbs.', img: '/images/pool.jpg' },
];
</script>

<template>
  <div>
    <section class="relative flex min-h-[58vh] items-end overflow-hidden bg-forest-deep">
      <img src="/images/safari.jpg" alt="Safari in Gir" class="absolute inset-0 h-full w-full object-cover opacity-75" />
      <div class="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/40 to-transparent" />
      <div class="container-luxe relative z-10 pb-20">
        <p class="eyebrow !text-gold">Wildlife & Experiences</p>
        <h1 class="heading-xl mt-5 max-w-4xl text-ivory">Days shaped around the wild</h1>
      </div>
    </section>

    <section class="py-24">
      <div class="container-luxe">
        <div class="rounded-2xl border border-gold/30 bg-ivory-warm p-8">
          <p class="text-sm leading-relaxed text-charcoal/75">
            <b class="text-forest">Please note:</b> The Gir Retreat is an independent resort. We do not operate
            official safari permits and cannot guarantee wildlife sightings. Safaris are conducted by the
            Gujarat Forest Department within its rules, quotas and seasonal closures.
          </p>
        </div>

        <div class="mt-16 space-y-20">
          <div v-for="(item, i) in items" :key="item.title" class="grid items-center gap-12 lg:grid-cols-2" :class="i % 2 ? 'lg:[&>*:first-child]:order-2' : ''">
            <ImageReveal :src="item.img" :alt="item.title" aspect="aspect-[4/3]" />
            <div>
              <component :is="item.icon" :size="30" class="text-gold" />
              <RevealText as="h2" class="heading-md mt-5 text-forest" :text="item.title" />
              <p class="mt-5 body-lg">{{ item.text }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
