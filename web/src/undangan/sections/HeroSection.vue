<!--
  web/src/undangan/sections/HeroSection.vue — bagian pertama: logo inisial (sama dengan sampul), kaligrafi "دعوة زفاف"
  lurus tanpa hiasan hati (Revisi Client 2), lalu nama panggilan (script). Tanpa tanggal. Ramai dan bergerak: lampion berayun, burung melintas,
  bulan sabit melayang, bintang berkelip, kupu-kupu, masjid & hamparan bunga bergoyang di dasar.
  Dipanggil oleh: App.vue.
  Memanggil: invitation.ts (konten undangan), font Aref Ruqaa (kaligrafi دعوة زفاف), Birds, Lantern, Butterfly.
-->
<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next';
import { couplePair, event } from '../invitation.ts';
import BandSection from '../components/BandSection.vue';
import SideFlower from '../components/SideFlower.vue';
import ParallaxBackdrop from '../components/ParallaxBackdrop.vue';
import ParallaxLayer from '../components/ParallaxLayer.vue';
import Birds from '../components/Birds.vue';
import Butterfly from '../components/Butterfly.vue';
import Lantern from '../components/Lantern.vue';
import Motes from '../components/Motes.vue';
import OrnamentDivider from '../components/OrnamentDivider.vue';
import BrandMark from '../components/BrandMark.vue';
import HeroTitle from '../components/HeroTitle.vue';
import { art } from '../art.ts';

/** Judul pembuka untuk pembaca layar (baris digabung). */
const heroLabel =
  (event.heroTitle ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' ') || 'Undangan pernikahan';
const backdrop = art('backdrop');
const swagTop = art('swag-top');
const mosque = art('mosque');
const crescent = art('crescent');
const sparkle = art('sparkle');
</script>

<template>
  <BandSection fade id="beranda" tone="paper" full labelledby="beranda-nama">
    <SideFlower side="left" top="14%" variant="hydrangea" :cycle="13" :phase="0" />
    <SideFlower side="right" top="38%" variant="hydrangea" :cycle="16" :phase="6" />
    <SideFlower side="left" top="62%" variant="leaf" :cycle="11" :phase="3" />
    <SideFlower side="right" top="80%" variant="rose" :cycle="15" :phase="9" />
    <ParallaxBackdrop>
      <ParallaxLayer :speed="0.12"><img :src="backdrop" alt="" class="size-full object-cover" /></ParallaxLayer>
      <ParallaxLayer :speed="0.3"><img :src="mosque" alt="" class="absolute inset-x-0 bottom-[14%] w-full opacity-80" /></ParallaxLayer>
    </ParallaxBackdrop>

    <Birds />
    <Motes :count="18" :seed="7" />
    <img :src="swagTop" alt="" aria-hidden="true" class="sway-t pointer-events-none absolute -top-7 left-1/2 z-10 w-[118%] max-w-none -translate-x-1/2 select-none" />
    <Lantern class="left-[6%] top-[60px] z-10" :size="52" />
    <Lantern class="right-[6%] top-[60px] z-10" :size="44" :delay="-2.4" />
    <img :src="crescent" alt="" aria-hidden="true" class="bob pointer-events-none absolute right-[22%] top-[20%] z-[6] w-14" />
    <img :src="sparkle" alt="" aria-hidden="true" class="twinkle pointer-events-none absolute left-[24%] top-[28%] z-[6] w-5" />
    <img :src="sparkle" alt="" aria-hidden="true" class="twinkle pointer-events-none absolute right-[14%] top-[38%] z-[6] w-4" style="animation-delay: -1s" />
    <img :src="sparkle" alt="" aria-hidden="true" class="twinkle pointer-events-none absolute left-[12%] top-[52%] z-[6] w-3" style="animation-delay: -2s" />
    <Butterfly class="left-[10%] top-[44%] z-[8]" :size="28" :fx="80" :fy="-50" :duration="14" />
    <Butterfly class="right-[10%] top-[58%] z-[8]" :size="22" :fx="-70" :fy="-70" :duration="11" :delay="-4" />

    <div class="relative z-[7] flex flex-1 flex-col items-center px-5 pb-24 pt-[19svh] text-center">
      <!-- Logo inisial (sama dengan sampul) di atas kaligrafi — Revisi Client 2 -->
      <BrandMark v-reveal:zoom decorative class="mb-10 w-[min(30%,118px)]" />
      <!-- Judul pembuka: teks dari konten (Revisi Client 4) atau kaligrafi "دعوة زفاف" bila kosong -->
      <h2 class="sr-only">{{ heroLabel }}</h2>
      <HeroTitle v-reveal:blur="300" aria-hidden="true" class="mb-12" />

      <h1
        id="beranda-nama"
        v-reveal:mask="500"
        class="mt-14 whitespace-nowrap font-script text-[clamp(2.5rem,13.2vw,3.5rem)] leading-[1.3] text-ink"
      >
        {{ couplePair[0].shortName }}
        <span class="font-display text-[0.5em] italic text-ink-soft">&amp;</span>
        {{ couplePair[1].shortName }}
      </h1>
      <OrnamentDivider v-reveal="900" class="mt-3" />

      <a href="#ayat" class="mx-auto mt-10 flex w-fit flex-col items-center text-xs text-ink-soft" aria-label="Gulir ke isi undangan">
        Gulir ke bawah
        <ChevronDown class="mt-1 size-5" style="animation: nudge 1.8s ease-in-out infinite" aria-hidden="true" />
      </a>
    </div>

  </BandSection>
</template>
