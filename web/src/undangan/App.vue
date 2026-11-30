<!--
  web/src/undangan/App.vue — kerangka halaman undangan: sampul → hero → bagian-bagian SESUAI SUSUNAN KONTEN
  (`layout`, diatur di panel: urutan & tampil/sembunyi — lihat shared/sections.ts) → footer → tombol musik.
  Bagian yang datanya kosong (mis. doa, keluarga, gift) tidak dirender walau "tampil".
  Dipanggil oleh: web/src/undangan/main.ts.
  Memanggil: semua komponen di web/src/undangan/sections/, useGuest.ts, reveal.ts, MusicToggle, PetalBurst, PatternStrip.

  Antar bagian TIDAK ada garis pemisah: warna latar putih ↔ cream berpindah lewat gradasi halus. Karena urutan bisa
  diubah, warna bagian sebelumnya dihitung di sini dan diberikan lewat SectionFrame (bukan ditulis tetap di tiap bagian).

  Alur buka undangan:
  1. Klik "Buka Undangan" → onOpen(): kunci scroll dilepas, MUSIK DIPUTAR (masih dalam klik = diizinkan browser),
     kelopak berjatuhan, animasi scroll mulai aktif, sampul naik keluar layar.
  2. Setelah transisi selesai, sampul dihapus dari DOM (onGone) dan fokus pindah ke isi undangan.
  Setiap halaman dimuat ulang, sampul SELALU tampil lagi (tidak ada yang diingat), dan scroll kembali ke atas.
-->
<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import type { Component } from 'vue';
import { resolveLayout } from '../../../shared/sections.ts';
import type { SectionKey } from '../../../shared/sections.ts';
import type { Tone } from './components/bandContext.ts';
import SectionFrame from './components/SectionFrame.vue';
import PrayerSection from './sections/PrayerSection.vue';
import FamilySection from './sections/FamilySection.vue';
import { event, fileUrl } from './invitation.ts';
import { loadGuest } from './composables/useGuest.ts';
import { startReveals } from '../lib/reveal.ts';
import { invitationOpen } from './composables/openState.ts';
import CoverSection from './sections/CoverSection.vue';
import HeroSection from './sections/HeroSection.vue';
import VerseSection from './sections/VerseSection.vue';
import CoupleSection from './sections/CoupleSection.vue';
import EventSection from './sections/EventSection.vue';
import CountdownSection from './sections/CountdownSection.vue';
import NoticeSection from './sections/NoticeSection.vue';
import GiftSection from './sections/GiftSection.vue';
import RsvpSection from './sections/RsvpSection.vue';
import FooterSection from './sections/FooterSection.vue';
import MusicToggle from './components/MusicToggle.vue';
import PetalBurst from './components/PetalBurst.vue';
import AmbientPetals from './components/AmbientPetals.vue';
import DesktopSide from './components/DesktopSide.vue';

/** Tiap bagian: komponen, warna latarnya, dan syarat data agar layak tampil. */
const REGISTRY: Record<SectionKey, { component: Component; tone: Tone; ready: () => boolean }> = {
  ayat: { component: VerseSection, tone: 'cream', ready: () => true },
  mempelai: { component: CoupleSection, tone: 'paper', ready: () => true },
  doa: { component: PrayerSection, tone: 'cream', ready: () => !!(event.prayer?.arabic.trim() || event.prayer?.translation.trim()) },
  hitung: { component: CountdownSection, tone: 'cream', ready: () => true },
  acara: { component: EventSection, tone: 'paper', ready: () => true },
  keluarga: { component: FamilySection, tone: 'paper', ready: () => !!event.family && [...event.family.bride, ...event.family.groom].some((n) => n.trim()) },
  pemberitahuan: { component: NoticeSection, tone: 'cream', ready: () => !!(event.notice || event.etiquette) },
  gift: { component: GiftSection, tone: 'paper', ready: () => !!event.gift && (event.gift.bankAccounts.length > 0 || event.gift.lines.some((l) => l.trim())) },
  rsvp: { component: RsvpSection, tone: 'cream', ready: () => true },
};
const HERO_TONE: Tone = 'paper';
const shown = resolveLayout(event.layout)
  .filter((s) => s.visible && REGISTRY[s.key].ready())
  .map((s, i, all) => ({ key: s.key, ...REGISTRY[s.key], from: i === 0 ? HERO_TONE : REGISTRY[all[i - 1].key].tone }));
const footerFrom: Tone = shown.at(-1)?.tone ?? HERO_TONE;

const opened = ref(false);
const coverVisible = ref(true);
const showPetals = ref(false);
const main = ref<HTMLElement | null>(null);
const music = ref<InstanceType<typeof MusicToggle> | null>(null);

// Parallax ringan: posisi scroll disimpan sebagai variabel CSS --sy (px) yang dipakai hiasan latar.
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    document.documentElement.style.setProperty('--sy', String(Math.round(window.scrollY)));
    ticking = false;
  });
}

// Setiap muat ulang SELALU mulai dari sampul, di paling atas (bukan posisi scroll lama).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

onMounted(() => {
  window.scrollTo(0, 0);
  window.addEventListener('scroll', onScroll, { passive: true });
  loadGuest();
});

onUnmounted(() => window.removeEventListener('scroll', onScroll));

function onOpen() {
  opened.value = true;
  music.value?.play(); // harus sinkron di dalam klik agar diizinkan browser
  showPetals.value = true;
  document.documentElement.classList.remove('is-locked');
  window.scrollTo(0, 0);
  // Mulai animasi saat sampul mulai naik, agar tamu melihat bagian pertama "hidup".
  window.setTimeout(startReveals, 500);
  window.setTimeout(() => (invitationOpen.value = true), 600);
  window.setTimeout(() => (showPetals.value = false), 4500);
}

async function onGone() {
  coverVisible.value = false;
  await nextTick();
  main.value?.focus({ preventScroll: true });
}
</script>

<template>
  <CoverSection v-if="coverVisible" @open="onOpen" @gone="onGone" />
  <PetalBurst v-if="showPetals" />
  <AmbientPetals v-if="opened" />
  <DesktopSide :opened="opened" />

  <main
    ref="main"
    tabindex="-1"
    :inert="!opened"
    :aria-hidden="!opened"
    class="relative z-[2] mx-auto w-full max-w-[480px] overflow-x-clip shadow-[0_0_60px_rgba(30,32,34,0.08)] outline-none lg:mr-0 lg:shadow-[-24px_0_60px_rgba(30,32,34,0.14)]"
  >
    <HeroSection />
    <SectionFrame v-for="s in shown" :key="s.key" :from="s.from">
      <component :is="s.component" />
    </SectionFrame>
    <SectionFrame :from="footerFrom">
      <FooterSection />
    </SectionFrame>
  </main>

  <MusicToggle v-if="event.music" ref="music" :src="fileUrl(event.music.file)" :title="event.music.title" :visible="opened" />
</template>
