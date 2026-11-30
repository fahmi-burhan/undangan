<!--
  web/src/undangan/components/SectionFrame.vue — pembungkus satu bagian di App: memberi tahu BandSection di dalamnya
  warna latar bagian sebelumnya, agar gradasi peralihan tetap halus walau urutan bagian diubah dari panel.
  Dipanggil oleh: App.vue.  Memanggil: bandContext.ts.
-->
<script setup lang="ts">
import { provide } from 'vue';
import { BAND_FROM } from './bandContext.ts';
import type { Tone } from './bandContext.ts';

const props = defineProps<{ from: Tone }>();
provide(BAND_FROM, props.from);
</script>

<template>
  <slot />
</template>
