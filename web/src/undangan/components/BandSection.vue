<!--
  web/src/undangan/components/BandSection.vue — pembungkus satu bagian undangan: latar putih berkertas atau cream.
  Dipanggil oleh: semua section di web/src/undangan/sections/.
  Memanggil: kelas .paper / .paper-band di main.css.

  Peralihan HALUS antar bagian (tanpa garis/potongan):
    • prop `from` = warna bagian sebelumnya → bagian ini dibuka dengan gradasi 320 px berkurva halus ke warnanya sendiri;
    • prop `fade` = bagian ini berlatar gambar → ujung bawahnya dipudarkan ke warnanya sendiri, supaya gradasi
      bagian berikutnya menyambung tanpa sambungan terlihat.
  Hiasan bunga ditaruh di SAMPING (SideFlower), bukan di batas antar bagian.
  Tinggi gradasi dibatasi setinggi bagian itu sendiri (min(320px,100%)): bagian pendek seperti footer tanpa cap
  tidak boleh "menjulur" ke bawah halaman — dulu memunculkan pita coklat di dasar undangan.

  overflow-x-clip (bukan overflow-hidden): menahan dekorasi agar tidak menimbulkan scroll horizontal TANPA
  menjadikan section sebagai scroll container (dibutuhkan oleh latar `sticky` di bagian panjang).
-->
<script setup lang="ts">
import { computed, inject } from 'vue';
import { BAND_FROM } from './bandContext.ts';
import { activeTheme } from '../art.ts';

// Warna latar sesuai tema (sama dengan .paper / .paper-band di main.css lewat variabel CSS tema).
const COLORS = { paper: activeTheme.css.paper, cream: activeTheme.css.hazeWarm } as const;
// Kurva "ease": perubahan transparansi melandai di kedua ujung, tidak linear.
const STOPS = [
  [0, 'ff'], [10, 'f4'], [22, 'dc'], [36, 'b8'], [50, '8c'], [64, '5e'], [78, '36'], [90, '14'], [100, '00'],
] as const;

const props = withDefaults(
  defineProps<{ id?: string; tone?: 'paper' | 'cream'; from?: 'paper' | 'cream'; labelledby?: string; full?: boolean; fade?: boolean }>(),
  { tone: 'paper', full: false, fade: false },
);

const ramp = (color: string, dir: 'to bottom' | 'to top') =>
  `linear-gradient(${dir}, ${STOPS.map(([p, a]) => `${color}${a} ${p}%`).join(', ')})`;
// Urutan bagian bisa diatur di panel → warna bagian SEBELUMNYA diberikan App lewat provide (SectionFrame); prop `from` hanya cadangan.
const injectedFrom = inject(BAND_FROM, undefined);
const from = computed(() => injectedFrom ?? props.from);
const topGradient = computed(() => (from.value && from.value !== props.tone ? ramp(COLORS[from.value], 'to bottom') : ''));
const bottomGradient = computed(() => (props.fade ? ramp(COLORS[props.tone], 'to top') : ''));
</script>

<template>
  <section
    :id="id"
    :aria-labelledby="labelledby"
    class="relative isolate overflow-x-clip"
    :class="[tone === 'cream' ? 'paper-band' : 'paper', full ? 'flex min-h-svh flex-col' : '']"
  >
    <div v-if="topGradient" class="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[min(320px,100%)]" :style="{ background: topGradient }" aria-hidden="true" />
    <div v-if="bottomGradient" class="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[min(300px,100%)]" :style="{ background: bottomGradient }" aria-hidden="true" />
    <slot />
  </section>
</template>
