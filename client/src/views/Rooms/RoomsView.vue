<script setup lang="ts">
import RevealText from '@/components/animations/RevealText.vue';
import RoomCard from '@/components/rooms/RoomCard.vue';
import { useContentStore } from '@/stores/content';
import { useSeo } from '@/composables/useSeo';
useSeo({ title: 'Rooms & Villas — The Gir Retreat', description: 'Forest rooms, suites, cottages and a signature villa with private plunge pool at The Gir Retreat, Sasan Gir.' });

const content = useContentStore();
const royalLionPin = { id: '690598924139417234', height: 618 };
</script>

<template>
  <div>
    <section class="relative flex min-h-[52vh] items-end overflow-hidden bg-forest-deep">
      <img src="/images/room-1.jpg" alt="Room at The Gir Retreat" class="absolute inset-0 h-full w-full object-cover opacity-70" />
      <div class="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/40 to-transparent" />
      <div class="container-luxe relative z-10 pb-20">
        <p class="eyebrow !text-gold">Accommodation</p>
        <h1 class="heading-xl mt-5 max-w-4xl text-ivory">Rooms & Villas</h1>
        <p class="mt-6 max-w-2xl text-[15px] leading-relaxed text-ivory/80">
          Four categories, each opening to the forest. Prices shown are indicative base rates —
          live availability and seasonal pricing are calculated during booking.
        </p>
      </div>
    </section>

    <section class="py-24">
      <div class="container-luxe">
        <div v-if="content.categories.length" class="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <RoomCard
            v-for="(cat, i) in content.categories"
            :key="cat.id"
            :category="cat"
            :index="i"
            :sample-catalog="content.usingSampleRoomCatalog"
            :pinterest-pin="cat.slug === 'royal-lion-villa' ? royalLionPin : undefined"
          />
        </div>
        <div v-else class="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <div v-for="i in 4" :key="i" class="h-96 animate-pulse rounded-2xl bg-ivory-warm" />
        </div>
        <div class="mt-16 rounded-2xl border border-forest/10 bg-ivory-warm p-10 text-center">
          <RevealText as="h2" class="heading-md text-forest" text="Not sure which room suits you?" />
          <p class="mx-auto mt-4 max-w-xl text-charcoal/70">Write to our reservations team — we will match your party size, dates and pace to the right space.</p>
          <router-link to="/contact" class="btn-primary mt-7">Talk to Reservations</router-link>
        </div>
      </div>
    </section>
  </div>
</template>
