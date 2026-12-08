<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Upload, Trash2, Loader2, Plus, Star } from 'lucide-vue-next';
import api from '@/services/api';
import { useContentStore } from '@/stores/content';
import type { GalleryImage, Testimonial } from '@/types';

const content = useContentStore();
const uploading = ref(false);
const message = ref('');
const newTestimonial = ref({ guestName: '', location: '', rating: 5, text: '' });

onMounted(async () => {
  await Promise.all([content.loadGallery(), content.loadTestimonials()]);
});

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  uploading.value = true;
  message.value = '';
  try {
    const fd = new FormData();
    fd.append('file', file);
    const { data } = await api.post('/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    await api.post('/admin/gallery', { url: data.data.url, alt: file.name, sortOrder: content.gallery.length, categorySlug: 'resort' });
    message.value = 'Image uploaded to gallery';
    await content.loadGallery();
  } catch (e: any) {
    message.value = e?.response?.data?.error?.message ?? 'Upload failed (only jpg/png/webp up to 5MB)';
  } finally {
    uploading.value = false;
    input.value = '';
  }
}

async function removeImage(img: GalleryImage) {
  if (!confirm('Remove this gallery image?')) return;
  try {
    await api.delete(`/admin/gallery/${img.id}`);
    message.value = 'Image removed';
    await content.loadGallery();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Delete failed'; }
}

async function publishTestimonial() {
  if (!newTestimonial.value.guestName || !newTestimonial.value.text) { message.value = 'Name and review text are required'; return; }
  try {
    await api.post('/admin/testimonials', {
      guestName: newTestimonial.value.guestName,
      location: newTestimonial.value.location || null,
      rating: newTestimonial.value.rating,
      text: newTestimonial.value.text,
      isPublished: true,
      sortOrder: content.testimonials.length,
    });
    message.value = 'Testimonial published';
    newTestimonial.value = { guestName: '', location: '', rating: 5, text: '' };
    await content.loadTestimonials();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Failed'; }
}

async function deleteTestimonial(t: Testimonial) {
  if (!confirm(`Remove testimonial by ${t.guestName}?`)) return;
  try {
    await api.delete(`/admin/testimonials/${t.id}`);
    message.value = 'Testimonial removed';
    await content.loadTestimonials();
  } catch (e: any) { message.value = e?.response?.data?.error?.message ?? 'Delete failed'; }
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-serif text-forest">Content Management</h1>
    <p class="mt-1 text-sm text-charcoal/60">Manage gallery imagery and view guest testimonials.</p>
    <p v-if="message" class="mt-4 rounded-lg bg-forest/5 px-4 py-2 text-xs text-forest">{{ message }}</p>

    <!-- gallery -->
    <section class="mt-8 rounded-2xl border border-forest/10 bg-white p-8">
      <div class="flex items-center justify-between">
        <h2 class="font-serif text-xl text-forest">Gallery</h2>
        <label class="btn-primary cursor-pointer !px-5 !py-2.5">
          <Upload v-if="!uploading" :size="14" />
          <Loader2 v-else :size="14" class="animate-spin" />
          {{ uploading ? 'Uploading…' : 'Upload image' }}
          <input type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="onFileChange" />
        </label>
      </div>
      <div class="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
        <div v-for="img in content.gallery" :key="img.id" class="group relative aspect-square overflow-hidden rounded-xl">
          <img :src="img.url" :alt="img.alt ?? 'Gallery'" class="h-full w-full object-cover" loading="lazy" />
          <button class="absolute right-2 top-2 rounded-full bg-black/55 p-2 text-white opacity-0 transition group-hover:opacity-100" @click="removeImage(img)"><Trash2 :size="13" /></button>
        </div>
        <p v-if="!content.gallery.length" class="col-span-full py-8 text-center text-sm text-charcoal/50">
          Gallery is empty — the public gallery falls back to the bundled sample imagery. Upload real photos here.
        </p>
      </div>
    </section>

    <!-- testimonials -->
    <section class="mt-8 rounded-2xl border border-forest/10 bg-white p-8">
      <h2 class="font-serif text-xl text-forest">Testimonials</h2>
      <div class="mt-5 space-y-4">
        <div v-for="t in content.testimonials" :key="t.id" class="rounded-xl border border-forest/10 p-5">
          <div class="flex items-center justify-between">
            <p class="font-medium text-forest">{{ t.guestName }} <span class="text-xs text-charcoal/55">· {{ t.location }}</span></p>
            <div class="flex items-center gap-3">
              <div class="flex gap-0.5 text-gold">
                <Star v-for="i in 5" :key="i" :size="13" :fill="i <= t.rating ? 'currentColor' : 'none'" />
              </div>
              <button class="rounded-full p-1.5 text-red-500 hover:bg-red-50" title="Remove" @click="deleteTestimonial(t)"><Trash2 :size="13" /></button>
            </div>
          </div>
          <p class="mt-2 text-sm text-charcoal/70">{{ t.text }}</p>
        </div>
      </div>
      <div class="mt-7 rounded-xl bg-ivory-warm p-6">
        <p class="text-xs uppercase tracking-luxe text-bark">Add testimonial</p>
        <div class="mt-3 grid gap-3 md:grid-cols-3">
          <input v-model="newTestimonial.guestName" placeholder="Guest name" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
          <input v-model="newTestimonial.location" placeholder="City (optional)" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
          <select v-model.number="newTestimonial.rating" class="rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none">
            <option v-for="r in 5" :key="r" :value="r">{{ r }} star{{ r > 1 ? 's' : '' }}</option>
          </select>
        </div>
        <textarea v-model="newTestimonial.text" rows="3" placeholder="Review text…" class="mt-3 w-full rounded-xl border border-forest/15 px-4 py-3 text-sm outline-none" />
        <button class="btn-primary mt-4 !px-6 !py-3" @click="publishTestimonial"><Plus :size="14" /> Publish</button>
        <p class="mt-2 text-xs text-charcoal/50">Only publish reviews you have permission to use. Placeholder seed reviews must be replaced with real guest feedback.</p>
      </div>
    </section>

    <!-- hotel settings info -->
    <section class="mt-8 rounded-2xl border border-forest/10 bg-white p-8">
      <h2 class="font-serif text-xl text-forest">Hotel Information</h2>
      <p class="mt-3 text-sm leading-relaxed text-charcoal/70">
        Hotel name, contact details, policies and tax rate are configured through environment variables and the
        <code class="rounded bg-ivory-warm px-1.5 py-0.5 text-xs">HotelSettings</code> table (seeded by
        <code class="rounded bg-ivory-warm px-1.5 py-0.5 text-xs">npm run db:seed</code>). Update
        <code class="rounded bg-ivory-warm px-1.5 py-0.5 text-xs">server/.env</code> and the seed values, then re-run the seed
        or edit the row via Prisma Studio.
      </p>
    </section>
  </div>
</template>
