<!--
  web/src/undangan/sections/NoticeSection.vue — bagian keenam: (1) Pemberitahuan Penting — "Konsep Walimah"
  (Arab, transliterasi, dua paragraf, butir "yang perlu diketahui", penutup; teks mengikuti website referensi
  klien — Revisi Client 2), (2) Adab Menghadiri Walimah (tetap seperti sebelumnya).
  Dipanggil oleh: App.vue.
  Memanggil: invitation.ts (konten undangan) (notice, etiquette), ikon lucide, Lantern, SectionLabel.
-->
<script setup lang="ts">
import { CameraOff, Clock, HandHeart, Shirt, Star, Utensils } from 'lucide-vue-next';
import { event } from '../invitation.ts';
import type { EtiquetteItem } from '../../../../shared/invitation.ts';
import BandSection from '../components/BandSection.vue';
import SideFlower from '../components/SideFlower.vue';
import ParallaxBackdrop from '../components/ParallaxBackdrop.vue';
import ParallaxLayer from '../components/ParallaxLayer.vue';
import Motes from '../components/Motes.vue';
import Lantern from '../components/Lantern.vue';
import Butterfly from '../components/Butterfly.vue';
import OrnamentDivider from '../components/OrnamentDivider.vue';
import SectionLabel from '../components/SectionLabel.vue';
import { art } from '../art.ts';
const sparkle = art('sparkle');

const ICONS: Record<EtiquetteItem['icon'], unknown> = {
  utensils: Utensils,
  clock: Clock,
  'hand-heart': HandHeart,
  shirt: Shirt,
  'camera-off': CameraOff,
};
const { notice, etiquette } = event;
const card = 'relative rounded-[2rem] bg-paper/95 px-6 shadow-[0_14px_44px_rgba(30,32,34,0.14)] ring-1 ring-line/35';
</script>

<template>
  <BandSection id="pemberitahuan" tone="cream" from="paper" labelledby="pemberitahuan-judul">
    <SideFlower side="left" top="6%" variant="leaf" :cycle="12" :phase="1" />
    <SideFlower side="right" top="26%" variant="hydrangea" :cycle="15" :phase="6" />
    <SideFlower side="left" top="52%" variant="rose" :cycle="13" :phase="10" />
    <SideFlower side="right" top="74%" variant="leaf" :cycle="11" :phase="3" />
    <ParallaxBackdrop>
      
      <ParallaxLayer :speed="0.2"><div class="absolute -right-20 top-[46%] size-80 rounded-full bg-haze-cool/50 blur-3xl" /><div class="absolute -left-12 top-[78%] size-72 rounded-full bg-haze-warm/60 blur-3xl" /></ParallaxLayer>
      <ParallaxLayer :speed="-0.16">
        <img :src="sparkle" alt="" class="twinkle absolute right-[22%] top-[26%] w-4" />
        <img :src="sparkle" alt="" class="twinkle absolute left-[14%] top-[60%] w-5" style="animation-delay: -1.2s" />
      </ParallaxLayer>
    </ParallaxBackdrop>
    <Motes :count="12" :seed="11" />
    <Butterfly class="right-[12%] top-[230px] z-[8]" :size="22" :fx="-50" :fy="-50" :duration="13" />
    <Lantern class="left-[4%] top-[70px] z-10" :size="38" />

    <div class="relative z-[5] mx-auto flex max-w-[380px] flex-col gap-10 px-4 pb-28 pt-[150px] text-center">
      <!-- Pemberitahuan penting -->
      <div v-if="notice" :class="[card, 'pb-10 pt-8']">
        <SectionLabel :text="notice.title" />
        <p id="pemberitahuan-judul" class="sr-only">{{ notice.title }}</p>
        <p v-reveal="150" class="font-display text-[1.25rem] font-bold text-ink">{{ notice.concept }}</p>
        <p v-reveal:blur="250" lang="ar" dir="rtl" class="mt-2 font-arabic text-[2.2rem] font-bold leading-[1.7] text-ink">{{ notice.arabic }}</p>
        <p v-reveal="350" class="font-display text-[1.05rem] italic text-ink-soft">{{ notice.transliteration }}</p>
        <OrnamentDivider v-reveal="450" class="my-5" />
        <div class="flex flex-col gap-3 text-[14.5px] leading-relaxed text-ink">
          <p v-for="(para, i) in notice.paragraphs" :key="i" v-reveal="550 + i * 100">{{ para }}</p>
        </div>
        <p v-reveal="700" class="mt-6 text-[12px] font-bold uppercase tracking-[0.22em] text-ink">{{ notice.pointsTitle }}</p>
        <ul class="mx-auto mt-3 flex max-w-[290px] flex-col gap-2.5 text-left text-[14px] leading-snug text-ink">
          <li v-for="(pt, i) in notice.points" :key="pt" v-reveal="780 + i * 120" class="flex gap-2.5">
            <Star class="mt-0.5 size-3.5 shrink-0 fill-ink" aria-hidden="true" />
            <span>{{ pt }}</span>
          </li>
        </ul>
        <p v-reveal="1100" class="mt-6 text-[14px] italic leading-relaxed text-ink-soft">{{ notice.closing }}</p>
        <img :src="sparkle" alt="" aria-hidden="true" class="twinkle absolute right-5 top-5 w-4" />
      </div>

      <!-- Adab -->
      <div v-if="etiquette" :class="[card, 'pb-10 pt-9']">
        <h2 v-reveal:mask class="font-display text-[1.45rem] font-bold leading-snug text-ink">{{ etiquette.title }}</h2>
        <OrnamentDivider v-reveal="200" class="my-5" />
        <ul class="mx-auto flex max-w-[270px] flex-col gap-4 text-left">
          <li v-for="(item, i) in etiquette.items" :key="item.text" v-reveal="300 + i * 150" class="flex items-center gap-4">
            <span
              class="grid size-11 shrink-0 place-items-center rounded-full"
              :class="item.emphasis ? 'border-2 border-ink bg-paper text-ink' : 'bg-ink text-paper'"
              aria-hidden="true"
            >
              <component :is="ICONS[item.icon]" class="size-5" />
            </span>
            <span class="text-[15px] leading-snug text-ink" :class="item.emphasis ? 'font-bold' : ''">{{ item.text }}</span>
          </li>
        </ul>
      </div>
    </div>

  </BandSection>
</template>
