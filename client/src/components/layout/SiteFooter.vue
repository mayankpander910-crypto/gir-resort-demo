<script setup lang="ts">
import { Instagram, Facebook, Youtube, Mail, Phone, MapPin } from 'lucide-vue-next';
const year = new Date().getFullYear();
</script>

<template>
  <footer class="bg-forest-deep text-ivory/80">
    <div class="container-luxe grid gap-12 py-20 md:grid-cols-2 lg:grid-cols-4">
      <div>
        <p class="font-serif text-2xl uppercase tracking-[0.22em] text-ivory">The Gir Retreat</p>
        <p class="mt-2 text-[10px] uppercase tracking-luxe text-gold">Luxury Wildlife Resort · Sasan Gir</p>
        <p class="mt-6 max-w-xs text-sm leading-relaxed font-light">
          A quiet luxury lodge on the edge of Gir National Park — the last wild home of the Asiatic lion.
          Placeholder branding — replace with the hotel's official identity.
        </p>
        <div class="mt-6 flex gap-4">
          <a href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram" class="rounded-full border border-ivory/20 p-2.5 transition hover:border-gold hover:text-gold"><Instagram :size="16" /></a>
          <a href="https://facebook.com" target="_blank" rel="noopener" aria-label="Facebook" class="rounded-full border border-ivory/20 p-2.5 transition hover:border-gold hover:text-gold"><Facebook :size="16" /></a>
          <a href="https://youtube.com" target="_blank" rel="noopener" aria-label="YouTube" class="rounded-full border border-ivory/20 p-2.5 transition hover:border-gold hover:text-gold"><Youtube :size="16" /></a>
        </div>
      </div>

      <div>
        <p class="eyebrow !text-gold">Explore</p>
        <ul class="mt-5 space-y-3 text-sm">
          <li><router-link to="/about" class="transition hover:text-gold">The Resort</router-link></li>
          <li><router-link to="/rooms" class="transition hover:text-gold">Rooms & Villas</router-link></li>
          <li><router-link to="/dining" class="transition hover:text-gold">Dining</router-link></li>
          <li><router-link to="/experiences" class="transition hover:text-gold">Experiences</router-link></li>
          <li><router-link to="/gallery" class="transition hover:text-gold">Gallery</router-link></li>
          <li><router-link to="/booking" class="transition hover:text-gold">Book Your Stay</router-link></li>
        </ul>
      </div>

      <div>
        <p class="eyebrow !text-gold">Guest Information</p>
        <ul class="mt-5 space-y-3 text-sm">
          <li><router-link to="/contact" class="transition hover:text-gold">Contact Us</router-link></li>
          <li><a href="#" class="transition hover:text-gold">Privacy Policy</a></li>
          <li><a href="#" class="transition hover:text-gold">Terms & Conditions</a></li>
          <li><a href="#" class="transition hover:text-gold">Cancellation Policy</a></li>
          <li><router-link to="/booking/manage" class="transition hover:text-gold">Manage Booking</router-link></li>
        </ul>
      </div>

      <div>
        <p class="eyebrow !text-gold">Reach Us</p>
        <ul class="mt-5 space-y-4 text-sm">
          <li class="flex items-start gap-3"><MapPin :size="16" class="mt-0.5 shrink-0 text-gold" /><span>Sasan Gir, Gujarat 362135, India<br /><span class="text-ivory/50 text-xs">(Placeholder address)</span></span></li>
          <li class="flex items-center gap-3"><Phone :size="16" class="shrink-0 text-gold" /><a href="tel:+919876543210" class="transition hover:text-gold">+91 98765 43210</a></li>
          <li class="flex items-center gap-3"><Mail :size="16" class="shrink-0 text-gold" /><a href="mailto:stay@girretreat.example" class="transition hover:text-gold">stay@girretreat.example</a></li>
        </ul>
        <p class="mt-6 text-xs leading-relaxed text-ivory/50">
          Safari permits in Gir are issued by the Gujarat Forest Department through official channels.
          The resort assists with booking guidance and does not guarantee wildlife sightings.
        </p>
      </div>
    </div>

    <div class="border-t border-ivory/10">
      <div class="container-luxe flex flex-col items-center justify-between gap-4 py-6 text-xs text-ivory/50 md:flex-row">
        <p>© {{ year }} The Gir Retreat. All rights reserved.</p>
        <p>Designed with original branding · Inspired, not copied.</p>
      </div>
    </div>
  </footer>
</template>
