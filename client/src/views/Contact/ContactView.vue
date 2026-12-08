<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Phone, Mail, MapPin, MessageCircle, Send, CheckCircle2, Loader2 } from 'lucide-vue-next';
import api from '@/services/api';
import { useSeo } from '@/composables/useSeo';
useSeo({ title: 'Contact Us — The Gir Retreat', description: 'Reach The Gir Retreat in Sasan Gir, Gujarat — phone, WhatsApp, email and enquiry form.' });

const form = reactive({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
const submitting = ref(false);
const done = ref(false);
const error = ref<string | null>(null);
const reference = ref('');

async function submit() {
  submitting.value = true;
  error.value = null;
  try {
    const { data } = await api.post('/enquiries', {
      type: 'CONTACT', name: form.name, email: form.email, phone: form.phone || undefined,
      subject: form.subject || undefined, message: form.message, website: form.website || undefined,
    });
    reference.value = data.data.reference;
    done.value = true;
  } catch (e: any) {
    error.value = e?.response?.data?.error?.message ?? 'Something went wrong. Please try again.';
  } finally {
    submitting.value = false;
  }
}

const inputCls = 'w-full rounded-xl border border-forest/15 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20';
</script>

<template>
  <div>
    <section class="flex min-h-[42vh] items-end bg-forest-deep pb-16 pt-36">
      <div class="container-luxe">
        <p class="eyebrow !text-gold">Contact</p>
        <h1 class="heading-xl mt-5 max-w-4xl text-ivory">We would love to hear from you</h1>
      </div>
    </section>

    <section class="py-24">
      <div class="container-luxe grid gap-16 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 class="heading-md text-forest">Reach us directly</h2>
          <ul class="mt-9 space-y-7">
            <li class="flex items-start gap-4">
              <span class="rounded-full bg-forest p-3 text-ivory"><Phone :size="18" /></span>
              <div>
                <p class="text-xs uppercase tracking-luxe text-bark">Phone</p>
                <a href="tel:+919876543210" class="mt-1 block text-lg text-forest hover:text-gold">+91 98765 43210</a>
                <p class="text-xs text-charcoal/50">Placeholder number — replace with the hotel's official line</p>
              </div>
            </li>
            <li class="flex items-start gap-4">
              <span class="rounded-full bg-forest p-3 text-ivory"><MessageCircle :size="18" /></span>
              <div>
                <p class="text-xs uppercase tracking-luxe text-bark">WhatsApp</p>
                <a href="https://wa.me/919876543210" target="_blank" rel="noopener" class="mt-1 block text-lg text-forest hover:text-gold">Chat with reservations</a>
              </div>
            </li>
            <li class="flex items-start gap-4">
              <span class="rounded-full bg-forest p-3 text-ivory"><Mail :size="18" /></span>
              <div>
                <p class="text-xs uppercase tracking-luxe text-bark">Email</p>
                <a href="mailto:stay@girretreat.example" class="mt-1 block text-lg text-forest hover:text-gold">stay@girretreat.example</a>
              </div>
            </li>
            <li class="flex items-start gap-4">
              <span class="rounded-full bg-forest p-3 text-ivory"><MapPin :size="18" /></span>
              <div>
                <p class="text-xs uppercase tracking-luxe text-bark">Address</p>
                <p class="mt-1 text-lg text-forest">Sasan Gir, Gujarat 362135, India</p>
                <p class="text-xs text-charcoal/50">Placeholder address</p>
              </div>
            </li>
          </ul>

          <div class="mt-10 overflow-hidden rounded-2xl border border-forest/10">
            <iframe
              title="Map to The Gir Retreat"
              class="h-72 w-full"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              src="https://www.google.com/maps?q=Sasan%20Gir%2C%20Gujarat&z=12&output=embed"
            />
          </div>
        </div>

        <div class="rounded-2xl border border-forest/10 bg-ivory-warm p-9 md:p-11">
          <template v-if="!done">
            <h2 class="heading-md text-forest">Send an enquiry</h2>
            <p class="mt-3 text-sm text-charcoal/70">We reply within 24 hours. Fields marked * are required.</p>
            <form class="mt-8 space-y-5" @submit.prevent="submit">
              <div class="grid gap-5 md:grid-cols-2">
                <label class="block">
                  <span class="text-xs uppercase tracking-luxe text-bark">Name *</span>
                  <input v-model="form.name" required minlength="2" :class="inputCls" class="mt-1.5" placeholder="Your full name" />
                </label>
                <label class="block">
                  <span class="text-xs uppercase tracking-luxe text-bark">Email *</span>
                  <input v-model="form.email" required type="email" :class="inputCls" class="mt-1.5" placeholder="you@example.com" />
                </label>
              </div>
              <div class="grid gap-5 md:grid-cols-2">
                <label class="block">
                  <span class="text-xs uppercase tracking-luxe text-bark">Phone</span>
                  <input v-model="form.phone" type="tel" :class="inputCls" class="mt-1.5" placeholder="+91 ..." />
                </label>
                <label class="block">
                  <span class="text-xs uppercase tracking-luxe text-bark">Subject</span>
                  <input v-model="form.subject" :class="inputCls" class="mt-1.5" placeholder="How can we help?" />
                </label>
              </div>
              <label class="block">
                <span class="text-xs uppercase tracking-luxe text-bark">Message *</span>
                <textarea v-model="form.message" required minlength="10" rows="5" :class="inputCls" class="mt-1.5" placeholder="Tell us about your plans — dates, party size, interests…" />
              </label>
              <!-- honeypot spam guard -->
              <input v-model="form.website" name="website" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true" />
              <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{{ error }}</p>
              <button type="submit" class="btn-primary w-full" :disabled="submitting">
                <Loader2 v-if="submitting" :size="15" class="animate-spin" />
                <Send v-else :size="15" />
                {{ submitting ? 'Sending…' : 'Send Enquiry' }}
              </button>
            </form>
          </template>
          <div v-else class="flex flex-col items-center py-12 text-center">
            <CheckCircle2 :size="54" class="text-gold" />
            <h2 class="heading-md mt-6 text-forest">Enquiry received</h2>
            <p class="mt-3 max-w-sm text-charcoal/70">
              Thank you, {{ form.name }}. Your enquiry reference is
              <b class="text-forest">{{ reference }}</b>. A confirmation email is on its way.
            </p>
            <button class="btn-outline mt-8" @click="done = false; form.message = ''">Send another</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
