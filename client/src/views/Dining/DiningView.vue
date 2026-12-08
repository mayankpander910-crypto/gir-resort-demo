<script setup lang="ts">
import RevealText from '@/components/animations/RevealText.vue';
import ImageReveal from '@/components/animations/ImageReveal.vue';
import { useSeo } from '@/composables/useSeo';
useSeo({ title: 'Dining — The Gir Retreat', description: 'Kathiawadi cuisine, wood-fired breads and forest-to-table dining at The Gir Retreat, Sasan Gir.' });

const experiences = [
  { title: 'The Banyan Table', text: 'Our open-air main restaurant under a century-old banyan. Thalis, grills and seasonal menus built around local produce.', note: 'Breakfast · Lunch · Dinner' },
  { title: 'Machaan Evenings', text: 'Elevated dining on the tree deck by lantern light, with a fixed seasonal menu and live folk music on weekends.', note: 'Dinner · By reservation' },
  { title: 'Forest Picnics', text: 'Packed breakfasts and riverside lunches for safari days — served hot from our field kitchen.', note: 'On request' },
  { title: 'Cooking with the Chef', text: 'A hands-on Kathiawadi cooking session in our open kitchen, ending with the meal you helped make.', note: 'Weekly · Chargeable' },
];
</script>

<template>
  <div>
    <section class="relative flex min-h-[58vh] items-end overflow-hidden bg-forest-deep">
      <img src="/images/dining.jpg" alt="Dining pavilion" class="absolute inset-0 h-full w-full object-cover opacity-75" />
      <div class="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/40 to-transparent" />
      <div class="container-luxe relative z-10 pb-20">
        <p class="eyebrow !text-gold">Dining</p>
        <h1 class="heading-xl mt-5 max-w-4xl text-ivory">The forest sets the table</h1>
      </div>
    </section>

    <section class="py-24">
      <div class="container-luxe grid items-center gap-16 lg:grid-cols-2">
        <div>
          <p class="eyebrow">Our Cuisine</p>
          <RevealText as="h2" class="heading-lg mt-5 text-forest" text="Kathiawadi heart, seasonal mind" />
          <p class="mt-7 body-lg">
            Our kitchen celebrates the food of Saurashtra — ringan no olo, bajra rotlas, garlic chutneys and
            slow-cooked daals — alongside a continental menu for long-stay guests. Vegetables come from
            farms within fifty kilometres; the masalas are ground in-house.
          </p>
          <p class="mt-5 body-lg">
            Meal packages (MAP: breakfast + dinner, or FAP: all meals) can be added during booking.
            Allergies and dietary preferences are handled with care — just tell us in advance.
          </p>
        </div>
        <ImageReveal src="/images/room-3.jpg" alt="Forest cottage by the water" aspect="aspect-[4/5]" />
      </div>
    </section>

    <section class="bg-ivory-warm py-24">
      <div class="container-luxe">
        <p class="eyebrow">Experiences</p>
        <RevealText as="h2" class="heading-lg mt-5 max-w-2xl text-forest" text="Four ways to dine with us" />
        <div class="mt-14 grid gap-8 md:grid-cols-2">
          <div v-for="e in experiences" :key="e.title" class="rounded-2xl border border-forest/10 bg-white p-9">
            <p class="text-[10px] uppercase tracking-luxe text-gold">{{ e.note }}</p>
            <h3 class="mt-3 font-serif text-2xl text-forest">{{ e.title }}</h3>
            <p class="mt-4 text-[15px] leading-relaxed text-charcoal/70">{{ e.text }}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
