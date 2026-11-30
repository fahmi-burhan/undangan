<!--
  web/src/undangan/sections/FamilySection.vue — bagian "keluarga": kotak "Kami yang Berbahagia" (Revisi Client 4).
  Dua kolom dipisah garis tegak di tengah: keluarga pihak mempelai yang ditulis lebih dulu di KIRI (rata kanan),
  pihak satunya di KANAN (rata kiri) — bawaan: wanita kiri, pria kanan. Di bawahnya nama kedua mempelai.
  Latar sama dengan bagian waktu & tempat (paper) sehingga tampak menyambung di bawah kartu tausiyah.
  Dipanggil oleh: App.vue (bila konten `family` diisi).
  Memanggil: invitation.ts (konten undangan), BandSection, SectionLabel, OrnamentDivider, SideFlower.
-->
<script setup lang="ts">
import { couplePair, event } from '../invitation.ts';
import BandSection from '../components/BandSection.vue';
import SideFlower from '../components/SideFlower.vue';
import SectionLabel from '../components/SectionLabel.vue';
import OrnamentDivider from '../components/OrnamentDivider.vue';
import { art } from '../art.ts';
const sprig = art('sprig');

const family = event.family!;
const left = event.couple.groomFirst ? family.groom : family.bride;
const right = event.couple.groomFirst ? family.bride : family.groom;
</script>

<template>
  <BandSection id="keluarga" tone="paper" from="paper" labelledby="keluarga-judul">
    <SideFlower side="left" top="18%" variant="leaf" :cycle="13" :phase="6" />
    <SideFlower side="right" top="52%" variant="hydrangea" :cycle="15" :phase="1" />

    <div class="relative z-[5] mx-auto max-w-[380px] px-4 pb-24 pt-16 text-center">
      <div class="relative rounded-[2rem] bg-paper/90 px-5 pb-9 pt-8 shadow-[0_14px_44px_rgba(30,32,34,0.14)] ring-1 ring-line/35">
        <SectionLabel :text="family.title || 'Kami yang Berbahagia'" />
        <h2 id="keluarga-judul" class="sr-only">{{ family.title || 'Kami yang Berbahagia' }}</h2>

        <div class="relative grid grid-cols-2">
          <span class="absolute inset-y-1 left-1/2 w-px -translate-x-1/2 bg-line/80" aria-hidden="true" />
          <ul class="flex flex-col gap-2.5 pr-4 text-right" :aria-label="`Keluarga ${couplePair[0].shortName}`">
            <li v-for="(n, i) in left" :key="i" v-reveal="150 + i * 120" class="text-[14px] leading-snug text-ink">{{ n }}</li>
          </ul>
          <ul class="flex flex-col gap-2.5 pl-4 text-left" :aria-label="`Keluarga ${couplePair[1].shortName}`">
            <li v-for="(n, i) in right" :key="i" v-reveal="200 + i * 120" class="text-[14px] leading-snug text-ink">{{ n }}</li>
          </ul>
        </div>

        <OrnamentDivider v-reveal="300" class="my-6" />
        <p v-reveal:mask="400" class="font-script text-[2.6rem] leading-tight text-ink">
          {{ couplePair[0].shortName }}
          <span class="font-display text-[0.5em] italic text-ink-soft">&amp;</span>
          {{ couplePair[1].shortName }}
        </p>
        <img :src="sprig" alt="" aria-hidden="true" v-reveal="600" class="mx-auto mt-4 w-36" loading="lazy" />
      </div>
    </div>
  </BandSection>
</template>
