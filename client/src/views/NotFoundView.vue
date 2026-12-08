<script setup lang="ts">
import { useSeo } from '@/composables/useSeo';
useSeo({ title: 'Page Not Found — The Gir Retreat' });
</script>

<template>
  <section class="flex min-h-[80vh] items-center bg-forest-deep pt-24">
    <div class="container-luxe text-center">
      <p class="font-serif text-[7rem] leading-none text-gold/60">404</p>
      <h1 class="heading-lg mt-4 text-ivory">This trail ends here</h1>
      <p class="mx-auto mt-5 max-w-md text-ivory/70">The page you are looking for has wandered back into the forest.</p>
      <router-link to="/" class="btn-light mt-9">Return Home</router-link>
    </div>
  </section>
</template>
