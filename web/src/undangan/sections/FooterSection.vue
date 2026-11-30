<!--
  web/src/undangan/sections/FooterSection.vue — penutup singkat: logo + nama pasangan + tanggal, agar halaman tidak
  berakhir mendadak; paling bawah cap pembuat SATU BARIS "Undangan digital oleh Namla" (Namla menautkan ke landing
  page di tab baru, agar musik & undangan tamu tidak tertutup). Disembunyikan bila konten hideCredit = true.
  Dipanggil oleh: App.vue.  Memanggil: invitation.ts (konten undangan), shared/date.ts, shared/brand.ts, BrandMark.
-->
<script setup lang="ts">
import { event } from '../invitation.ts';
import { formatLongDate } from '../../../../shared/date.ts';
import { BRAND } from '../../../../shared/brand.ts';
import BandSection from '../components/BandSection.vue';
import BrandMark from '../components/BrandMark.vue';
import NamlaMark from '../../lib/NamlaMark.vue';

const date = formatLongDate(event.sessions[0].start, event.timezone);
</script>

<template>
  <BandSection tone="paper" from="cream">
    <!-- relative z-[5]: isi di ATAS gradasi peralihan warna BandSection (sebelumnya tertutup → tampak pudar/kotak coklat) -->
    <footer class="relative z-[5] mx-auto max-w-[380px] px-6 pb-16 pt-14 text-center">
      <!-- Logo pudar bergradasi (lebih samar ke atas), meniru tampilan lama saat tertutup gradasi peralihan warna -->
      <BrandMark v-reveal:zoom class="bob mx-auto h-20 w-auto" style="mask-image: linear-gradient(to bottom, rgb(0 0 0 / 0.28), rgb(0 0 0 / 0.58)); -webkit-mask-image: linear-gradient(to bottom, rgb(0 0 0 / 0.28), rgb(0 0 0 / 0.58))" />
      <p v-reveal="200" class="mt-4 font-script text-[2.2rem] leading-tight text-ink">{{ event.couple.short }}</p>
      <p v-reveal="300" class="mt-1 text-xs tracking-[0.2em] text-ink-soft">{{ date }}</p>

      <!-- Cap pembuat: satu baris -->
      <p v-if="!event.hideCredit" v-reveal="300" class="mt-14 text-[10px] uppercase tracking-[0.28em] text-ink-soft">
        Undangan digital oleh
        <a href="/" target="_blank" rel="noopener" class="ml-1 inline-flex items-center gap-1 align-middle font-bold text-ink underline-offset-4 hover:underline"><NamlaMark small class="size-4 text-ink" />{{ BRAND.name }}</a>
      </p>
    </footer>
  </BandSection>
</template>
