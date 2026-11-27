<!--
  web/src/undangan/components/BrandMark.vue — logo inisial undangan. Memakai gambar logo klien bila ada
  (event.brand.logo), atau monogram teks (event.brand.initials, huruf script dalam lingkaran garis ganda).
  Dipanggil oleh: CoverSection, HeroSection, FooterSection.
  Memanggil: invitation.ts (konten undangan).
  Ukuran diatur pemanggil lewat class (mis. "h-20" atau "w-28"); monogram menyesuaikan tinggi/lebar itu.
-->
<script setup lang="ts">
import { event, fileUrl } from '../invitation.ts';

defineProps<{ decorative?: boolean }>();
const label = `Logo ${event.couple.short.replace('&', 'dan')}`;
</script>

<template>
  <img
    v-if="event.brand.logo"
    :src="fileUrl(event.brand.logo)"
    :alt="decorative ? '' : label"
    :aria-hidden="decorative ? 'true' : undefined"
    class="select-none object-contain"
  />
  <span
    v-else
    class="relative grid aspect-square place-items-center rounded-full border border-ink/70 font-script text-ink"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : label"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <span class="pointer-events-none absolute inset-[5px] rounded-full border border-line" aria-hidden="true" />
    <span class="whitespace-nowrap px-2 text-[1.7rem] leading-none" aria-hidden="true">{{ event.brand.initials }}</span>
  </span>
</template>
