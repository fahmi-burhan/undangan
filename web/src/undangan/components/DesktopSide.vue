<!--
  web/src/undangan/components/DesktopSide.vue — panel kiri TETAP untuk layar lebar (≥ 1024 px), seperti tampilan
  desktop website referensi: kolom undangan menempel di kanan, sisi kiri diisi ilustrasi tema + logo, kaligrafi
  "دعوة زفاف", nama pasangan, tanggal & tempat. Di ponsel/tablet tidak dirender (hidden).
  Dipanggil oleh: App.vue.
  Memanggil: invitation.ts, art.ts (gambar tema), shared/date.ts, BrandMark, SideFlower, Lantern, Butterfly, Motes.
-->
<script setup lang="ts">
import { couplePair, event } from '../invitation.ts';
import { art } from '../art.ts';
import { formatLongDate } from '../../../../shared/date.ts';
import BrandMark from './BrandMark.vue';
import SideFlower from './SideFlower.vue';
import Lantern from './Lantern.vue';
import Butterfly from './Butterfly.vue';
import Motes from './Motes.vue';

defineProps<{ opened: boolean }>();

const backdrop = art('backdrop');
const swagTop = art('swag-top');
const mosque = art('mosque');
const crescent = art('crescent');
const sparkle = art('sparkle');
const first = event.sessions[0];
const dateLong = formatLongDate(first.start, event.timezone);
</script>

<template>
  <aside class="desk-side pointer-events-none fixed inset-y-0 left-0 z-[1] hidden overflow-hidden lg:block" aria-hidden="true">
    <!-- Latar tema: cat air bergerak sangat pelan (ken-burns) + kabut warna -->
    <img :src="backdrop" alt="" class="kenburns absolute inset-0 size-full object-cover" />
    <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_45%,color-mix(in_srgb,var(--color-paper)_92%,transparent)_0%,color-mix(in_srgb,var(--color-paper)_55%,transparent)_45%,transparent_75%)]" />
    <div class="absolute -left-24 top-[12%] size-[28rem] rounded-full bg-haze-cool/40 blur-3xl" />
    <div class="absolute -right-10 bottom-[8%] size-[24rem] rounded-full bg-haze-warm/50 blur-3xl" />
    <img :src="mosque" alt="" class="absolute inset-x-[8%] bottom-0 w-[84%] opacity-55" />
    <img :src="swagTop" alt="" class="sway-t absolute -top-6 left-1/2 w-[min(110%,1100px)] max-w-none -translate-x-1/2" />

    <Motes :count="22" :seed="23" />
    <Lantern class="left-[8%] top-[70px]" :size="56" />
    <Lantern class="right-[10%] top-[90px]" :size="48" :delay="-2.4" />
    <img :src="crescent" alt="" class="bob absolute right-[22%] top-[16%] w-16" />
    <img :src="sparkle" alt="" class="twinkle absolute left-[22%] top-[26%] w-5" />
    <img :src="sparkle" alt="" class="twinkle absolute right-[30%] top-[40%] w-4" style="animation-delay: -1.2s" />
    <img :src="sparkle" alt="" class="twinkle absolute left-[14%] top-[64%] w-4" style="animation-delay: -2s" />
    <Butterfly class="left-[18%] top-[48%]" :size="30" :fx="90" :fy="-60" :duration="15" />
    <Butterfly class="right-[16%] top-[66%]" :size="24" :fx="-80" :fy="-70" :duration="12" :delay="-5" />
    <SideFlower side="left" top="22%" variant="hydrangea" :width="120" :cycle="15" always />
    <SideFlower side="left" top="58%" variant="rose" :width="110" :cycle="13" :phase="6" always />

    <!-- Isi: tengah panel, sedikit ke atas -->
    <div class="absolute inset-0 flex flex-col items-center justify-center px-12 pb-[8vh] text-center">
      <BrandMark decorative class="side-in w-[clamp(84px,8vw,120px)]" style="--d: 0.2s" />
      <p lang="ar" dir="rtl" class="side-in mt-6 whitespace-nowrap font-arabic text-[clamp(3.4rem,4.6vw,5.2rem)] font-bold leading-[1.4] text-ink" style="--d: 0.45s; text-shadow: 0 2px 10px rgba(248, 247, 244, 0.95)">دعوة زفاف</p>
      <p class="side-in mt-10 text-xs font-bold uppercase tracking-[0.5em] text-ink-soft" style="--d: 0.7s">The Wedding of</p>
      <p class="side-in mt-3 whitespace-nowrap font-script text-[clamp(3.4rem,6.2vw,6rem)] leading-[1.2] text-ink" style="--d: 0.85s">
        {{ couplePair[0].shortName }}
        <span class="font-display text-[0.45em] italic text-ink-soft">&amp;</span>
        {{ couplePair[1].shortName }}
      </p>
      <div class="side-in mt-5 flex items-center gap-4 text-ink-soft" style="--d: 1s">
        <span class="h-px w-14 bg-line" />
        <span class="text-sm font-bold uppercase tracking-[0.3em]">{{ dateLong }}</span>
        <span class="h-px w-14 bg-line" />
      </div>
      <p class="side-in mt-3 font-display text-lg italic text-ink-soft" style="--d: 1.1s">{{ event.venue.name }}</p>
      <p v-if="!opened" class="side-in mt-10 text-sm text-ink-soft" style="--d: 1.4s">Buka undangan di sebelah kanan</p>
    </div>
  </aside>
</template>

<style scoped>
.desk-side {
  right: 480px;
}
.kenburns {
  animation: kenburns 40s ease-in-out infinite alternate;
}
@keyframes kenburns {
  from {
    transform: scale(1.04) translate(0, 0);
  }
  to {
    transform: scale(1.14) translate(-2%, -1.5%);
  }
}
.side-in {
  animation: rise-in 1.1s var(--ease-soft) var(--d, 0s) both;
}
@media (prefers-reduced-motion: reduce) {
  .kenburns,
  .side-in {
    animation: none;
  }
}
</style>
