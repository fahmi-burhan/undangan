<!--
  web/src/lib/NamlaMark.vue — logo Namla (kepala semut) sebagai SVG. Bentuk dari shared/brand.ts (satu sumber).
  Warna kepala & antena = warna teks (currentColor) → atur dengan kelas text-*; ujung antena selalu emas.
  `small` untuk ukuran ≤ 32 px (garis lebih tebal, mata lebih besar). Tanpa `title` = dekoratif (aria-hidden).
  Dipanggil oleh: LandingApp.vue, AdminApp.vue, undangan/sections/FooterSection.vue.
  Memanggil: shared/brand.ts.
-->
<script setup lang="ts">
import { computed } from 'vue';
import { BRAND_COLORS, MARK } from '../../../shared/brand.ts';

const props = withDefaults(defineProps<{ small?: boolean; title?: string }>(), { small: false });
const m = computed(() => (props.small ? MARK.small : MARK.full));
</script>

<template>
  <svg viewBox="0 0 64 64" :role="title ? 'img' : undefined" :aria-label="title" :aria-hidden="title ? undefined : 'true'" focusable="false">
    <path :d="m.antennae" fill="none" stroke="currentColor" :stroke-width="m.stroke" stroke-linecap="round" stroke-linejoin="round" />
    <path :d="m.head" fill="currentColor" fill-rule="evenodd" />
    <circle v-for="([x, y], i) in m.tips" :key="i" :cx="x" :cy="y" :r="m.tipR" :fill="BRAND_COLORS.gold" />
  </svg>
</template>
