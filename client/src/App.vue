<script setup lang="ts">
import { onMounted } from 'vue';
import SiteHeader from '@/components/layout/SiteHeader.vue';
import SiteFooter from '@/components/layout/SiteFooter.vue';
import AppLoader from '@/components/common/AppLoader.vue';
import { useLenis } from '@/composables/useLenis';
import { useContentStore } from '@/stores/content';

useLenis();
const content = useContentStore();
onMounted(() => {
  content.loadAll().catch((error: unknown) => {
    console.error('[content] Could not load live website content.', error);
  });
});
</script>

<template>
  <AppLoader />
  <SiteHeader />
  <main>
    <router-view v-slot="{ Component }">
      <transition name="page" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </main>
  <SiteFooter />
</template>

<style>
.page-enter-active, .page-leave-active { transition: opacity 0.45s ease, transform 0.45s ease; }
.page-enter-from { opacity: 0; transform: translateY(12px); }
.page-leave-to { opacity: 0; transform: translateY(-8px); }
</style>
