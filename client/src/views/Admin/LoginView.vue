<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Lock, Loader2, AlertCircle } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useSeo } from '@/composables/useSeo';

useSeo({ title: 'Admin Login — The Gir Retreat' });
const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const form = reactive({ email: '', password: '' });
const loading = ref(false);
const error = ref<string | null>(null);

async function submit() {
  loading.value = true;
  error.value = null;
  try {
    await auth.login(form.email, form.password);
    router.replace(String(route.query.redirect ?? '/admin'));
  } catch (e: any) {
    error.value = e?.response?.data?.error?.message ?? 'Login failed. Check your credentials.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <section class="flex min-h-screen items-center bg-forest-deep pt-24">
    <div class="container-luxe max-w-md">
      <div class="rounded-2xl border border-ivory/10 bg-forest p-10 text-ivory">
        <Lock :size="30" class="text-gold" />
        <h1 class="heading-md mt-5">Hotel Administration</h1>
        <p class="mt-2 text-sm text-ivory/65">Restricted area — authorised staff only. All access is logged.</p>
        <form class="mt-8 space-y-5" @submit.prevent="submit">
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-gold">Email</span>
            <input v-model="form.email" required type="email" class="mt-1.5 w-full rounded-xl border border-ivory/15 bg-forest-deep/60 px-4 py-3.5 text-sm text-ivory outline-none focus:border-gold" placeholder="admin@…" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-gold">Password</span>
            <input v-model="form.password" required type="password" class="mt-1.5 w-full rounded-xl border border-ivory/15 bg-forest-deep/60 px-4 py-3.5 text-sm text-ivory outline-none focus:border-gold" placeholder="••••••••" />
          </label>
          <p v-if="error" class="flex items-start gap-2 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-300">
            <AlertCircle :size="16" class="mt-0.5 shrink-0" /> {{ error }}
          </p>
          <button type="submit" class="btn-primary w-full !bg-gold !text-forest-deep hover:!bg-gold-light" :disabled="loading">
            <Loader2 v-if="loading" :size="15" class="animate-spin" /> Sign In
          </button>
        </form>
        <p class="mt-6 text-xs text-ivory/45">Seeded demo credentials are documented in README.md — change them before production.</p>
      </div>
    </div>
  </section>
</template>
