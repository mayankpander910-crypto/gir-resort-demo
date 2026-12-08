<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { CalendarDays, Users, BedDouble, Check, ChevronLeft, ChevronRight, CreditCard, ShieldCheck, Loader2, AlertCircle } from 'lucide-vue-next';
import { useBookingStore } from '@/stores/booking';
import { useContentStore } from '@/stores/content';
import { formatINR } from '@/utils/money';
import { nightsBetween, prettyDate, todayISO, addDaysISO } from '@/utils/dates';
import api from '@/services/api';
import { useSeo } from '@/composables/useSeo';

useSeo({ title: 'Book Your Stay — The Gir Retreat', description: 'Check live availability, choose your villa and reserve securely at The Gir Retreat, Sasan Gir.' });

const route = useRoute();
const router = useRouter();
const booking = useBookingStore();
const content = useContentStore();

const step = ref(1);
const steps = ['Dates & Guests', 'Choose Room', 'Guest Details', 'Payment'];
const submitting = ref(false);
const error = ref<string | null>(null);
const devMode = ref(false);

const form = reactive({
  checkIn: String(route.query.checkIn ?? booking.checkIn),
  checkOut: String(route.query.checkOut ?? booking.checkOut),
  adults: Number(route.query.adults ?? booking.adults),
  children: Number(route.query.children ?? booking.children),
  roomsCount: Number(route.query.rooms ?? booking.roomsCount),
});

const nights = computed(() => Math.max(0, nightsBetween(form.checkIn, form.checkOut)));
const selected = computed(() => booking.availability.find((a) => a.category.id === booking.selectedCategoryId));
const priceDetail = computed(() => {
  if (!selected.value) return null;
  const cat = selected.value.category;
  const nightly = cat.basePricePaise;
  const subtotal = nightly * nights.value * form.roomsCount;
  const tax = Math.round(subtotal * 0.12);
  return { nightly, subtotal, tax, total: subtotal + tax, advance: Math.round((subtotal + tax) * 0.3) };
});

onMounted(() => {
  if (route.query.room) {
    const cat = content.categoryBySlug(String(route.query.room));
    if (cat) booking.selectedCategoryId = cat.id;
  }
  syncAndSearch();
});

function syncAndSearch() {
  booking.setDates(form.checkIn, form.checkOut);
  booking.adults = form.adults;
  booking.children = form.children;
  booking.roomsCount = form.roomsCount;
  booking.checkAvailability();
}

watch(() => [form.checkIn, form.checkOut], ([ci, co]) => {
  if (ci && co && nightsBetween(ci, co) <= 0) form.checkOut = addDaysISO(ci, 1);
});

function gotoStep(n: number) {
  if (n < step.value) step.value = n;
}

function chooseRoom(categoryId: string) {
  booking.selectedCategoryId = categoryId;
  step.value = 3;
}

async function goToPayment() {
  error.value = null;
  if (!booking.guest.fullName || !booking.guest.email || !booking.guest.phone) {
    error.value = 'Please complete all guest details.';
    return;
  }
  step.value = 4;
}

/** Create booking → create payment order → open Razorpay (or dev simulator) → verify server-side. */
async function payNow() {
  submitting.value = true;
  error.value = null;
  try {
    booking.guest.fullName = booking.guest.fullName.trim();
    const bk = await booking.createBooking();
    const { data } = await api.post('/payments/create-order', {
      bookingId: bk.id,
      payType: booking.payType === 'ADVANCE' ? 'ADVANCE' : 'FULL',
      idempotencyKey: crypto.randomUUID(),
    });
    const { payment, keyId } = data.data;
    const isRealRazorpay = !!data.data.razorpayOrder;

    if (isRealRazorpay) {
      await openRazorpay(keyId, data.data.razorpayOrder, payment, bk.reference);
    } else {
      // DEV MODE: no Razorpay keys configured. The payment is still created and
      // verified server-side through the same verify endpoint — this is NOT a
      // production confirmation path. Configure RAZORPAY_KEY_ID/SECRET for live mode.
      devMode.value = true;
      const { data: vdata } = await api.post('/payments/verify', {
        razorpayOrderId: payment.razorpayOrderId ?? `dev_order_${payment.id}`,
        razorpayPaymentId: `dev_pay_${payment.id}`,
        razorpaySignature: 'test-signature',
      });
      router.push({ name: 'booking-confirmation', params: { reference: vdata.data.booking.reference }, query: { dev: '1' } });
    }
  } catch (e: any) {
    error.value = e?.response?.data?.error?.message ?? 'Payment could not be processed. Please try again.';
  } finally {
    submitting.value = false;
  }
}

function openRazorpay(keyId: string, order: { id: string; amount: number; currency: string }, payment: any, reference: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onerror = () => reject(new Error('Razorpay SDK failed to load'));
    script.onload = () => {
      const rzp = new (window as any).Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'The Gir Retreat',
        description: `Booking ${reference}`,
        order_id: order.id,
        prefill: { name: booking.guest.fullName, email: booking.guest.email, contact: booking.guest.phone },
        theme: { color: '#1B2E23' },
        handler: async (resp: any) => {
          try {
            const { data } = await api.post('/payments/verify', {
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            router.push({ name: 'booking-confirmation', params: { reference: data.data.booking.reference } });
            resolve();
          } catch (e) { reject(e); }
        },
        modal: { ondismiss: () => reject(new Error('Payment window closed before completion')) },
      });
      rzp.open();
    };
    document.head.appendChild(script);
  });
}

const inputCls = 'w-full rounded-xl border border-forest/15 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20';
</script>

<template>
  <div class="pt-28 pb-24">
    <div class="container-luxe max-w-5xl">
      <!-- Stepper -->
      <nav class="flex items-center justify-between gap-2" aria-label="Booking steps">
        <template v-for="(s, i) in steps" :key="s">
          <button class="flex items-center gap-3" :disabled="i + 1 > step" @click="gotoStep(i + 1)">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-full text-xs font-medium transition"
              :class="step > i + 1 ? 'bg-gold text-forest-deep' : step === i + 1 ? 'bg-forest text-ivory' : 'bg-ivory-warm text-charcoal/50'"
            >
              <Check v-if="step > i + 1" :size="14" />
              <template v-else>{{ i + 1 }}</template>
            </span>
            <span class="hidden text-xs uppercase tracking-luxe md:block" :class="step === i + 1 ? 'text-forest' : 'text-charcoal/50'">{{ s }}</span>
          </button>
          <div v-if="i < steps.length - 1" class="mx-2 h-px flex-1 bg-forest/15" />
        </template>
      </nav>

      <!-- STEP 1: dates & guests -->
      <section v-if="step === 1" class="mt-12 rounded-2xl border border-forest/10 bg-white p-8 md:p-10">
        <h1 class="heading-md text-forest">When will you join us?</h1>
        <p class="mt-3 text-sm text-charcoal/70">Availability is checked live against our room inventory.</p>
        <div class="mt-8 grid gap-5 md:grid-cols-3">
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Check-in</span>
            <span class="mt-1.5 flex items-center gap-2 rounded-xl border border-forest/15 px-4 py-3.5">
              <CalendarDays :size="16" class="text-gold" />
              <input v-model="form.checkIn" type="date" :min="todayISO()" class="w-full bg-transparent text-sm outline-none" />
            </span>
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Check-out</span>
            <span class="mt-1.5 flex items-center gap-2 rounded-xl border border-forest/15 px-4 py-3.5">
              <CalendarDays :size="16" class="text-gold" />
              <input v-model="form.checkOut" type="date" :min="form.checkIn" class="w-full bg-transparent text-sm outline-none" />
            </span>
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Rooms</span>
            <span class="mt-1.5 flex items-center gap-2 rounded-xl border border-forest/15 px-4 py-3.5">
              <BedDouble :size="16" class="text-gold" />
              <select v-model.number="form.roomsCount" class="w-full bg-transparent text-sm outline-none">
                <option v-for="n in 5" :key="n" :value="n">{{ n }}</option>
              </select>
            </span>
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Adults</span>
            <span class="mt-1.5 flex items-center gap-2 rounded-xl border border-forest/15 px-4 py-3.5">
              <Users :size="16" class="text-gold" />
              <select v-model.number="form.adults" class="w-full bg-transparent text-sm outline-none">
                <option v-for="n in 10" :key="n" :value="n">{{ n }}</option>
              </select>
            </span>
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Children</span>
            <span class="mt-1.5 flex items-center gap-2 rounded-xl border border-forest/15 px-4 py-3.5">
              <Users :size="16" class="text-gold" />
              <select v-model.number="form.children" class="w-full bg-transparent text-sm outline-none">
                <option v-for="n in 7" :key="n - 1" :value="n - 1">{{ n - 1 }}</option>
              </select>
            </span>
          </label>
        </div>
        <div class="mt-8 flex items-center justify-between">
          <p class="text-sm text-charcoal/60">{{ nights }} night{{ nights === 1 ? '' : 's' }} · {{ form.adults + form.children }} guest{{ form.adults + form.children === 1 ? '' : 's' }}</p>
          <button class="btn-primary" @click="syncAndSearch(); step = 2">
            Search Availability <ChevronRight :size="15" />
          </button>
        </div>
      </section>

      <!-- STEP 2: choose room -->
      <section v-if="step === 2" class="mt-12">
        <div class="flex items-center justify-between">
          <h1 class="heading-md text-forest">Available for {{ prettyDate(form.checkIn) }} — {{ prettyDate(form.checkOut) }}</h1>
          <button class="btn-outline !px-5 !py-2.5" @click="step = 1"><ChevronLeft :size="14" /> Edit dates</button>
        </div>

        <div v-if="booking.loading" class="mt-10 grid gap-6 md:grid-cols-2">
          <div v-for="i in 4" :key="i" class="h-52 animate-pulse rounded-2xl bg-ivory-warm" />
        </div>
        <div v-else-if="booking.error" class="mt-10 rounded-2xl bg-red-50 p-8 text-red-700">{{ booking.error }}</div>
        <div v-else class="mt-10 space-y-5">
          <article
            v-for="a in booking.availability" :key="a.category.id"
            class="flex flex-col gap-5 rounded-2xl border p-6 transition md:flex-row md:items-center"
            :class="a.available ? 'border-forest/10 bg-white hover:border-gold/50' : 'border-forest/5 bg-ivory-warm/50 opacity-60'"
          >
            <img :src="a.category.rooms?.[0]?.images?.[0]?.url ?? '/images/room-1.jpg'" :alt="a.category.name" class="h-36 w-full rounded-xl object-cover md:w-52" loading="lazy" />
            <div class="flex-1">
              <h3 class="font-serif text-2xl text-forest">{{ a.category.name }}</h3>
              <p class="mt-1 text-xs uppercase tracking-luxe text-bark">
                Sleeps {{ a.category.maxOccupancy }} · {{ a.category.bedConfig }} · {{ a.category.sizeSqft }} sq ft
              </p>
              <p class="mt-2 line-clamp-2 text-sm text-charcoal/65">{{ a.category.description }}</p>
              <p v-if="!a.available" class="mt-2 text-xs font-medium text-red-600">Fully booked for these dates</p>
              <p v-else class="mt-2 text-xs text-forest-light">{{ a.availableRooms }} room{{ a.availableRooms === 1 ? '' : 's' }} left</p>
            </div>
            <div class="text-right">
              <p class="font-serif text-2xl text-forest">{{ formatINR(a.category.basePricePaise) }}</p>
              <p class="text-xs text-charcoal/50">per night + taxes</p>
              <p class="mt-1 text-sm text-charcoal/70">{{ formatINR(Math.round(a.category.basePricePaise * 1.12) * nights * form.roomsCount) }} total incl. tax</p>
              <button class="btn-primary mt-3 !px-6 !py-3" :disabled="!a.available" @click="chooseRoom(a.category.id)">
                {{ a.available ? 'Select' : 'Unavailable' }}
              </button>
            </div>
          </article>
        </div>
      </section>

      <!-- STEP 3: guest details -->
      <section v-if="step === 3" class="mt-12 rounded-2xl border border-forest/10 bg-white p-8 md:p-10">
        <h1 class="heading-md text-forest">Who will be staying?</h1>
        <div class="mt-8 grid gap-5 md:grid-cols-2">
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Full name *</span>
            <input v-model="booking.guest.fullName" required minlength="2" :class="inputCls" class="mt-1.5" placeholder="Guest name as on ID" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Email *</span>
            <input v-model="booking.guest.email" required type="email" :class="inputCls" class="mt-1.5" placeholder="you@example.com" />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Phone *</span>
            <input v-model="booking.guest.phone" required type="tel" :class="inputCls" class="mt-1.5" placeholder="+91 ..." />
          </label>
          <label class="block">
            <span class="text-xs uppercase tracking-luxe text-bark">Special requests</span>
            <input v-model="booking.guest.specialRequests" :class="inputCls" class="mt-1.5" placeholder="Anniversary, dietary needs, airport transfer…" />
          </label>
        </div>
        <div class="mt-8 flex justify-between">
          <button class="btn-outline" @click="step = 2"><ChevronLeft :size="14" /> Back</button>
          <button class="btn-primary" @click="goToPayment">Review & Pay <ChevronRight :size="15" /></button>
        </div>
      </section>

      <!-- STEP 4: summary + payment -->
      <section v-if="step === 4" class="mt-12 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div class="rounded-2xl border border-forest/10 bg-white p-8 md:p-10">
          <h1 class="heading-md text-forest">Booking summary</h1>
          <dl class="mt-7 space-y-4 text-sm">
            <div class="flex justify-between border-b border-forest/10 pb-3"><dt class="text-charcoal/60">Room</dt><dd class="font-medium text-forest">{{ selected?.category.name }} × {{ form.roomsCount }}</dd></div>
            <div class="flex justify-between border-b border-forest/10 pb-3"><dt class="text-charcoal/60">Dates</dt><dd class="font-medium text-forest">{{ prettyDate(form.checkIn) }} → {{ prettyDate(form.checkOut) }} ({{ nights }} nights)</dd></div>
            <div class="flex justify-between border-b border-forest/10 pb-3"><dt class="text-charcoal/60">Guests</dt><dd class="font-medium text-forest">{{ form.adults }} adults, {{ form.children }} children</dd></div>
            <div class="flex justify-between border-b border-forest/10 pb-3"><dt class="text-charcoal/60">Guest name</dt><dd class="font-medium text-forest">{{ booking.guest.fullName }}</dd></div>
            <div class="flex justify-between border-b border-forest/10 pb-3"><dt class="text-charcoal/60">Contact</dt><dd class="font-medium text-forest">{{ booking.guest.email }} · {{ booking.guest.phone }}</dd></div>
          </dl>

          <div v-if="priceDetail" class="mt-8 rounded-xl bg-ivory-warm p-6">
            <div class="flex justify-between text-sm"><span class="text-charcoal/70">{{ formatINR(priceDetail.nightly) }} × {{ nights }} nights × {{ form.roomsCount }} rooms</span><span>{{ formatINR(priceDetail.subtotal) }}</span></div>
            <div class="mt-2 flex justify-between text-sm"><span class="text-charcoal/70">Taxes (GST 12%)</span><span>{{ formatINR(priceDetail.tax) }}</span></div>
            <div class="mt-4 flex justify-between border-t border-forest/15 pt-4 text-lg font-medium text-forest"><span>Total</span><span>{{ formatINR(priceDetail.total) }}</span></div>
            <p class="mt-2 text-xs text-charcoal/55">Amounts in integer paise — no floating-point rounding. GST rate is placeholder (12%); confirm with the hotel's tax advisor.</p>
          </div>

          <div class="mt-8">
            <p class="text-xs uppercase tracking-luxe text-bark">Payment option</p>
            <div class="mt-3 grid gap-3 md:grid-cols-2">
              <button
                class="rounded-xl border p-5 text-left transition"
                :class="booking.payType === 'FULL' ? 'border-gold bg-gold/10' : 'border-forest/15 hover:border-forest/40'"
                @click="booking.payType = 'FULL'"
              >
                <p class="font-medium text-forest">Pay in full</p>
                <p class="mt-1 text-xs text-charcoal/60">{{ priceDetail ? formatINR(priceDetail.total) : '' }} now — nothing at check-in</p>
              </button>
              <button
                class="rounded-xl border p-5 text-left transition"
                :class="booking.payType === 'ADVANCE' ? 'border-gold bg-gold/10' : 'border-forest/15 hover:border-forest/40'"
                @click="booking.payType = 'ADVANCE'"
              >
                <p class="font-medium text-forest">Pay 30% advance</p>
                <p class="mt-1 text-xs text-charcoal/60">{{ priceDetail ? formatINR(priceDetail.advance) : '' }} now — balance at check-in</p>
              </button>
            </div>
          </div>

          <p v-if="error" class="mt-6 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle :size="16" class="mt-0.5 shrink-0" /> {{ error }}
          </p>

          <div class="mt-8 flex items-center justify-between">
            <button class="btn-outline" @click="step = 3"><ChevronLeft :size="14" /> Back</button>
            <button class="btn-primary" :disabled="submitting" @click="payNow">
              <Loader2 v-if="submitting" :size="15" class="animate-spin" />
              <CreditCard v-else :size="15" />
              {{ submitting ? 'Processing…' : `Pay ${booking.payType === 'ADVANCE' && priceDetail ? formatINR(priceDetail.advance) : priceDetail ? formatINR(priceDetail.total) : ''}` }}
            </button>
          </div>
          <p class="mt-4 flex items-center gap-2 text-xs text-charcoal/55">
            <ShieldCheck :size="14" class="text-gold" />
            Payments are verified server-side. Your booking is confirmed only after verified payment.
          </p>
          <p v-if="devMode" class="mt-3 rounded-lg bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
            Dev mode: Razorpay keys are not configured. This run used the documented test-signature path — configure real keys for production.
          </p>
        </div>

        <aside class="h-fit rounded-2xl bg-forest p-8 text-ivory lg:sticky lg:top-28">
          <p class="eyebrow !text-gold">Your selection</p>
          <img :src="selected?.category.rooms?.[0]?.images?.[0]?.url ?? '/images/room-1.jpg'" :alt="selected?.category.name" class="mt-5 h-40 w-full rounded-xl object-cover" />
          <h3 class="mt-5 font-serif text-2xl">{{ selected?.category.name }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-ivory/75">{{ selected?.category.bedConfig }} · Sleeps {{ selected?.category.maxOccupancy }}</p>
          <div class="mt-6 space-y-2 border-t border-ivory/15 pt-5 text-sm">
            <p class="flex justify-between"><span class="text-ivory/60">Free cancellation</span><span>Until 7 days before</span></p>
            <p class="flex justify-between"><span class="text-ivory/60">Check-in / out</span><span>14:00 / 11:00</span></p>
            <p class="flex justify-between"><span class="text-ivory/60">Breakfast</span><span>Included</span></p>
          </div>
        </aside>
      </section>
    </div>
  </div>
</template>
