<!--
  web/src/undangan/components/HeroTitle.vue — judul bagian pembuka (di bawah logo inisial).
  - Konten `heroTitle` diisi (Revisi Client 4: "Undangan / Akad Nikah dan Walimatul Urs"): baris pertama = label kecil
    berhuruf kapital renggang, baris berikutnya = judul besar ber-font Cormorant Garamond (serif klasik, anggun).
  - Kosong: kaligrafi Arab "دعوة زفاف" (font Aref Ruqaa, huruf tersambung) seperti sebelumnya.
  Dipanggil oleh: HeroSection.vue (ponsel), DesktopSide.vue (panel kiri desktop).
  Memanggil: invitation.ts (konten undangan).
-->
<script setup lang="ts">
import { computed } from 'vue';
import { event } from '../invitation.ts';

const props = withDefaults(defineProps<{ size?: 'md' | 'lg' }>(), { size: 'md' });

const lines = computed(() =>
  (event.heroTitle ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean),
);
const eyebrow = computed(() => (lines.value.length > 1 ? lines.value[0] : ''));
const title = computed(() => (lines.value.length > 1 ? lines.value.slice(1) : lines.value));
const big = computed(() => props.size === 'lg');
</script>

<template>
  <div v-if="title.length" class="flex flex-col items-center text-center">
    <p v-if="eyebrow" class="font-bold uppercase text-ink-soft" :class="big ? 'text-sm tracking-[0.55em]' : 'text-[12px] tracking-[0.5em]'">
      {{ eyebrow }}
    </p>
    <span class="mt-2 block h-px bg-line/80" :class="big ? 'w-16' : 'w-12'" aria-hidden="true" />
    <p
      class="mt-2 font-elegant font-semibold italic leading-[1.08] text-ink [text-wrap:balance]"
      :class="big ? 'text-[clamp(2.6rem,3.6vw,3.6rem)]' : 'text-[clamp(2.2rem,10.4vw,2.75rem)]'"
      style="text-shadow: 0 2px 10px rgba(248, 247, 244, 0.95)"
    >
      <span v-for="(l, i) in title" :key="i" class="block">{{ l }}</span>
    </p>
  </div>
  <p
    v-else
    lang="ar"
    dir="rtl"
    class="select-none whitespace-nowrap font-arabic font-bold leading-[1.4] text-ink"
    :class="big ? 'text-[clamp(3.4rem,4.6vw,5.2rem)]' : 'text-[clamp(3rem,15vw,4.1rem)]'"
    style="text-shadow: 0 2px 8px rgba(248, 247, 244, 0.9)"
  >
    دعوة زفاف
  </p>
</template>
