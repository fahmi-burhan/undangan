<!--
  web/src/undangan/sections/FooterSection.vue — penutup singkat: logo + nama pasangan + tanggal, agar halaman tidak
  berakhir mendadak; paling bawah cap pembuat berbentuk lencana "Undangan digital oleh Namla" yang menautkan ke
  landing page (tab baru, agar musik & undangan tamu tidak tertutup).
  Dipanggil oleh: App.vue.  Memanggil: invitation.ts (konten undangan), shared/date.ts, shared/brand.ts, BrandMark,
  OrnamentDivider.
-->
<script setup lang="ts">
import { event } from '../invitation.ts';
import { formatLongDate } from '../../../../shared/date.ts';
import { BRAND } from '../../../../shared/brand.ts';
import BandSection from '../components/BandSection.vue';
import BrandMark from '../components/BrandMark.vue';
import OrnamentDivider from '../components/OrnamentDivider.vue';

const date = formatLongDate(event.sessions[0].start, event.timezone);
</script>

<template>
  <BandSection tone="paper" from="cream">
    <footer class="mx-auto max-w-[380px] px-6 pb-12 pt-14 text-center">
      <BrandMark v-reveal:zoom class="bob mx-auto h-20 w-auto" />
      <p v-reveal="200" class="mt-4 font-script text-[2.2rem] leading-tight text-ink">{{ event.couple.short }}</p>
      <p v-reveal="300" class="mt-1 text-xs tracking-[0.2em] text-ink-soft">{{ date }}</p>

      <!-- Cap pembuat -->
      <OrnamentDivider v-reveal="200" width="sm" class="mt-14" />
      <a
        v-reveal="300"
        href="/"
        target="_blank"
        rel="noopener"
        :aria-label="`Undangan digital oleh ${BRAND.name} (buka di tab baru)`"
        class="mt-5 inline-flex flex-col items-center gap-1 rounded-full border border-line/70 bg-paper/70 px-7 pb-2.5 pt-2 shadow-[0_6px_20px_-12px_rgba(30,32,34,0.35)] transition hover:border-ink/40 hover:bg-paper"
      >
        <span class="text-[9px] font-bold uppercase tracking-[0.36em] text-ink-soft">Undangan digital oleh</span>
        <span class="font-script text-[1.75rem] leading-none text-ink">{{ BRAND.name }}</span>
      </a>
    </footer>
  </BandSection>
</template>
