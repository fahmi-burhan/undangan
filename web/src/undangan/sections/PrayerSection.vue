<!--
  web/src/undangan/sections/PrayerSection.vue — bagian "doa": doa untuk kedua mempelai (Arab + terjemahan + sumber),
  kartu bergaya sama dengan bagian ayat. Menggantikan posisi hitung mundur pada Revisi Client 4.
  Dipanggil oleh: App.vue (bila konten `prayer` diisi).
  Memanggil: invitation.ts (konten undangan), BandSection, SideFlower, SectionLabel, OrnamentDivider, Motes, ornamen tema.
-->
<script setup lang="ts">
import { event } from '../invitation.ts';
import BandSection from '../components/BandSection.vue';
import SideFlower from '../components/SideFlower.vue';
import Motes from '../components/Motes.vue';
import Butterfly from '../components/Butterfly.vue';
import SectionLabel from '../components/SectionLabel.vue';
import OrnamentDivider from '../components/OrnamentDivider.vue';
import { art } from '../art.ts';
const crescent = art('crescent');
const sparkle = art('sparkle');
const sprig = art('sprig');

const prayer = event.prayer!;
</script>

<template>
  <BandSection id="doa" tone="cream" from="paper" labelledby="doa-judul">
    <SideFlower side="left" top="10%" variant="hydrangea" :cycle="15" :phase="3" />
    <SideFlower side="right" top="46%" variant="rose" :cycle="13" :phase="8" />
    <Motes :count="10" :seed="41" />
    <Butterfly class="right-[12%] top-[120px] z-[8]" :size="20" :fx="-40" :fy="-50" :duration="12" />
    <img :src="sparkle" alt="" aria-hidden="true" class="twinkle pointer-events-none absolute left-[22%] top-[110px] z-10 w-4" />
    <img :src="crescent" alt="" aria-hidden="true" class="bob pointer-events-none absolute right-[16%] top-[70px] z-10 w-11 opacity-80" />

    <div class="relative z-[5] mx-auto max-w-[400px] px-5 pb-24 pt-[150px] text-center">
      <SectionLabel script="Doa" :text="prayer.label || 'Doa untuk kedua mempelai'" as="p" />
      <h2 id="doa-judul" class="sr-only">{{ prayer.label || 'Doa untuk kedua mempelai' }}</h2>

      <div class="relative rounded-[2rem] bg-paper/95 px-6 pb-9 pt-10 shadow-[0_14px_44px_rgba(30,32,34,0.14)] ring-1 ring-line/35">
        <div class="pointer-events-none absolute inset-[7px] rounded-[1.6rem] border border-line/40" aria-hidden="true" />
        <div class="relative">
          <p v-if="prayer.arabic" lang="ar" dir="rtl" v-reveal:blur="150" class="font-arabic-text text-[clamp(1.3rem,6vw,1.6rem)] leading-[2.1] text-ink">
            {{ prayer.arabic }}
          </p>
          <OrnamentDivider v-if="prayer.arabic && prayer.translation" v-reveal="400" class="my-5" />
          <p v-if="prayer.translation" v-reveal="500" class="text-[15px] italic leading-relaxed text-ink">“{{ prayer.translation }}”</p>
          <p v-if="prayer.source" v-reveal="700" class="mt-5 text-xs font-bold tracking-wide text-ink">{{ prayer.source }}</p>
          <img :src="sprig" alt="" aria-hidden="true" v-reveal="850" class="mx-auto mt-6 w-36" loading="lazy" />
        </div>
      </div>
    </div>
  </BandSection>
</template>
