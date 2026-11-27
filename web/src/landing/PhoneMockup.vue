<!--
  web/src/landing/PhoneMockup.vue — bingkai ponsel sederhana (CSS murni) berisi tangkapan layar undangan.
  Dipanggil oleh: LandingApp.vue.  Memanggil: —.
  Lebar & posisi diatur pemanggil lewat class (mis. "w-56", "absolute …"); tinggi mengikuti rasio layar 390×844.
  Akar sengaja TANPA class position agar "absolute" dari pemanggil tidak kalah oleh "relative".
-->
<script setup lang="ts">
defineProps<{ src?: string; alt: string; eager?: boolean }>();
</script>

<template>
  <figure class="rounded-[2.4rem] bg-ink p-[7px] shadow-[0_30px_60px_-20px_rgba(30,32,34,0.45),0_0_0_1px_rgba(30,32,34,0.6)]">
    <div class="relative aspect-[390/844] overflow-hidden rounded-[1.95rem] bg-paper">
      <img
        v-if="src"
        :src="src"
        :alt="alt"
        :loading="eager ? 'eager' : 'lazy'"
        :fetchpriority="eager ? 'high' : undefined"
        decoding="async"
        class="size-full object-cover object-top"
      />
      <div v-else class="grid size-full place-items-center p-6 text-center text-sm text-ink-soft">{{ alt }}</div>
      <!-- Lubang kamera -->
      <span class="absolute left-1/2 top-2.5 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-ink" aria-hidden="true" />
    </div>
  </figure>
</template>
