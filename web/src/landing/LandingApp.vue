<!--
  web/src/landing/LandingApp.vue — landing page penjualan jasa undangan online (/), ramah ponsel & desktop.
  Urutan: navigasi → hero (mockup ponsel) → nilai utama → contoh tampilan → pita foto + ayat → fitur → cara pesan
          → paket & harga → add-on → FAQ → ajakan penutup → footer; tombol WhatsApp melayang.
  Dipanggil oleh: web/src/landing-main.ts.
  Memanggil: config/landing.ts (semua teks & paket), GET /api/site (nomor WhatsApp dari panel admin),
             PhoneMockup.vue, foto berlisensi Pexels di assets/landing/ (lihat ATTRIBUTION.md),
             tangkapan layar undangan assets/landing/layar-*.webp (dibuat ulang: lihat TUTORIAL.md).

  Nomor WhatsApp belum diisi → tombol tetap tampil, tetapi menampilkan pesan "nomor belum tersedia"
  (tidak ada tautan wa.me yang rusak).
-->
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import type { Component } from 'vue';
import {
  ArrowRight, BookOpen, Check, ChevronDown, ClipboardList, Gift, Heart, MapPin, Menu, MessageCircle, MessagesSquare,
  Moon, Music, ShieldCheck, Smartphone, Sparkles, Table2, Timer, User, X,
} from 'lucide-vue-next';
import { formatRupiah, landing } from '../../../config/landing.ts';
import { THEMES } from '../../../shared/themes.ts';
import { api } from '../lib/api.ts';
import { startReveals } from '../lib/reveal.ts';
import PhoneMockup from './PhoneMockup.vue';
import NamlaMark from '../lib/NamlaMark.vue';
import anemon720 from '../assets/landing/anemon-720.webp';
import anemon1200 from '../assets/landing/anemon-1200.webp';
import tangan720 from '../assets/landing/cincin-tangan-720.webp';
import tangan1200 from '../assets/landing/cincin-tangan-1200.webp';
import daun720 from '../assets/landing/cincin-daun-720.webp';
import daun1200 from '../assets/landing/cincin-daun-1200.webp';

// Gambar tiap tema (undangan contoh dengan tema tersebut).
const themeShots = import.meta.glob<string>('../assets/landing/tema-*.webp', { eager: true, import: 'default' });
const themeShot = (id: string) => themeShots[`../assets/landing/tema-${id}.webp`];

// Tangkapan layar undangan (opsional: bila berkas belum dibuat, mockup menampilkan teks pengganti).
const shots = import.meta.glob<string>('../assets/landing/layar-*.webp', { eager: true, import: 'default' });
const shot = (name: string) => shots[`../assets/landing/layar-${name}.webp`];

const ICONS: Record<string, Component> = {
  sparkles: Sparkles, moon: Moon, clipboard: ClipboardList, user: User, book: BookOpen, heart: Heart, timer: Timer,
  map: MapPin, check: Check, message: MessagesSquare, music: Music, gift: Gift, shield: ShieldCheck, table: Table2, phone: Smartphone,
};

const SHOWCASE = [
  { key: 'sampul', title: 'Sampul personal', text: 'Nama tamu & logo inisial' },
  { key: 'pembuka', title: 'Kaligrafi pembuka', text: 'دعوة زفاف dan nama panggilan' },
  { key: 'mempelai', title: 'Mempelai', text: 'Narasi dari orang tua' },
  { key: 'acara', title: 'Waktu & tempat', text: 'Akad, walimah, Google Maps' },
  { key: 'adab', title: 'Konsep walimah', text: 'Infishal & adab tamu' },
  { key: 'rsvp', title: 'RSVP & ucapan', text: 'Tersimpan, rekap per sesi' },
];

const NAV = [
  { href: '#keunggulan', label: 'Keunggulan' },
  { href: '#tema', label: 'Tema' },
  { href: '#contoh', label: 'Contoh' },
  { href: '#paket', label: 'Paket' },
  { href: '#tanya', label: 'Tanya jawab' },
];

const whatsapp = ref<string | null>(null);
const toast = ref('');
const menuOpen = ref(false);
const scrolled = ref(false);

const waHref = (pkg?: string) =>
  whatsapp.value ? `https://wa.me/${whatsapp.value}?text=${encodeURIComponent(landing.waMessage(pkg))}` : '#hubungi';

function contact(e: MouseEvent) {
  if (whatsapp.value) return; // tautan wa.me berjalan normal
  e.preventDefault();
  toast.value = 'Nomor WhatsApp admin belum tersedia. Silakan coba lagi nanti.';
  setTimeout(() => (toast.value = ''), 3500);
}

const onScroll = () => (scrolled.value = window.scrollY > 12);
onMounted(async () => {
  startReveals();
  window.addEventListener('scroll', onScroll, { passive: true });
  try {
    whatsapp.value = (await api<{ whatsapp: string | null }>('/api/site')).whatsapp;
  } catch {
    whatsapp.value = null;
  }
});
onUnmounted(() => window.removeEventListener('scroll', onScroll));

const year = new Date().getFullYear();
const hasShots = computed(() => Object.keys(shots).length > 0);
</script>

<template>
  <div class="min-h-svh overflow-x-clip bg-paper text-ink">
    <!-- ── Navigasi ─────────────────────────────────────────────────────────── -->
    <header
      class="sticky top-0 z-40 transition-[background-color,box-shadow] duration-300"
      :class="scrolled || menuOpen ? 'bg-paper/92 shadow-[0_1px_0_rgba(30,32,34,0.08)] backdrop-blur' : 'bg-transparent'"
    >
      <nav class="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3.5 sm:px-6" aria-label="Navigasi utama">
        <a href="#" class="mr-auto flex items-center gap-2.5" :aria-label="`${landing.brand}, ${landing.brandSub} — beranda`">
          <NamlaMark class="size-10 text-ink" />
          <span class="flex flex-col">
            <span class="font-elegant text-[1.9rem] font-semibold leading-[0.9] tracking-[0.01em]">{{ landing.brand }}</span>
            <span class="mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.3em] text-ink-soft">{{ landing.brandSub }}</span>
          </span>
        </a>
        <ul class="hidden items-center gap-6 text-sm font-bold md:flex">
          <li v-for="n in NAV" :key="n.href"><a :href="n.href" class="hover:underline hover:underline-offset-4">{{ n.label }}</a></li>
        </ul>
        <a :href="waHref()" target="_blank" rel="noopener" class="hidden rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-paper transition hover:bg-ink/85 md:inline-flex" @click="contact">
          Hubungi Admin
        </a>
        <button
          type="button"
          class="grid size-10 place-items-center rounded-full border border-ink/20 md:hidden"
          :aria-expanded="menuOpen"
          aria-controls="menu-ponsel"
          :aria-label="menuOpen ? 'Tutup menu' : 'Buka menu'"
          @click="menuOpen = !menuOpen"
        >
          <X v-if="menuOpen" class="size-5" aria-hidden="true" /><Menu v-else class="size-5" aria-hidden="true" />
        </button>
      </nav>
      <div v-if="menuOpen" id="menu-ponsel" class="border-t border-ink/10 px-4 pb-5 pt-2 md:hidden">
        <ul class="flex flex-col text-base font-bold">
          <li v-for="n in NAV" :key="n.href"><a :href="n.href" class="block py-3" @click="menuOpen = false">{{ n.label }}</a></li>
        </ul>
        <a :href="waHref()" target="_blank" rel="noopener" class="mt-2 flex justify-center rounded-full bg-ink py-3 font-bold text-paper" @click="contact">Hubungi Admin</a>
      </div>
    </header>

    <main>
      <!-- ── Hero ───────────────────────────────────────────────────────────── -->
      <section class="relative" aria-labelledby="judul-utama">
        <div class="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(ellipse_at_80%_10%,#EFE7DD_0%,transparent_55%),radial-gradient(ellipse_at_0%_90%,#E6ECEF_0%,transparent_50%)]" aria-hidden="true" />
        <div class="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-8 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-28 lg:pt-14">
          <div>
            <p v-reveal class="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/60 px-3.5 py-1.5 text-xs font-bold tracking-wide text-ink-soft">
              <Moon class="size-3.5" aria-hidden="true" /> {{ landing.hero.eyebrow }}
            </p>
            <h1 id="judul-utama" v-reveal="100" class="mt-5 font-display text-[clamp(2.3rem,7vw,4.1rem)] font-bold leading-[1.08] tracking-tight">
              {{ landing.hero.title }}
            </h1>
            <p v-reveal="200" class="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-soft">{{ landing.hero.lead }}</p>
            <div v-reveal="300" class="mt-8 flex flex-wrap gap-3">
              <a :href="waHref()" target="_blank" rel="noopener" class="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 font-bold text-paper shadow-lg shadow-ink/15 transition hover:bg-ink/85" @click="contact">
                <MessageCircle class="size-5" aria-hidden="true" /> Hubungi Admin
              </a>
              <a href="/contoh" target="_blank" rel="noopener" class="inline-flex items-center gap-2 rounded-full border border-ink px-6 py-3.5 font-bold transition hover:bg-ink hover:text-paper">
                Lihat Contoh <ArrowRight class="size-4" aria-hidden="true" />
              </a>
            </div>
            <ul v-reveal="400" class="mt-8 flex flex-col gap-2.5 text-[15px] sm:flex-row sm:flex-wrap sm:gap-x-6">
              <li v-for="p in landing.hero.points" :key="p" class="flex items-center gap-2">
                <span class="grid size-5 place-items-center rounded-full bg-ink text-paper"><Check class="size-3" aria-hidden="true" /></span>{{ p }}
              </li>
            </ul>
          </div>

          <!-- Visual: lengkung foto + dua ponsel berisi undangan asli -->
          <div class="relative mx-auto w-full max-w-[460px] lg:max-w-none">
            <div class="relative mx-auto aspect-[4/5] w-[82%] overflow-hidden rounded-t-full rounded-b-[2rem] shadow-[0_30px_70px_-30px_rgba(30,32,34,0.35)]">
              <img :src="anemon1200" :srcset="`${anemon720} 720w, ${anemon1200} 1200w`" sizes="(min-width: 1024px) 420px, 80vw" alt="" class="size-full object-cover" fetchpriority="high" />
              <div class="absolute inset-0 bg-gradient-to-t from-paper/30 to-transparent" aria-hidden="true" />
            </div>
            <PhoneMockup
              :src="shot('sampul')"
              alt="Sampul undangan dengan nama tamu"
              eager
              class="float-a absolute -left-1 bottom-[-6%] w-[44%] sm:left-0"
            />
            <PhoneMockup
              :src="shot('pembuka')"
              alt="Bagian pembuka undangan dengan kaligrafi"
              eager
              class="float-b absolute -right-1 top-[10%] w-[40%] sm:right-0"
            />
          </div>
        </div>
      </section>

      <!-- ── Nilai utama ────────────────────────────────────────────────────── -->
      <section id="keunggulan" class="scroll-mt-20 bg-cream-tint/60 py-20 lg:py-24" aria-labelledby="judul-keunggulan">
        <div class="mx-auto max-w-6xl px-4 sm:px-6">
          <p v-reveal class="text-center font-script text-3xl text-ink-soft">Mengapa kami</p>
          <h2 id="judul-keunggulan" v-reveal="100" class="mx-auto mt-1 max-w-2xl text-center font-display text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold leading-tight">
            Indah dilihat, tenang dipakai keluarga
          </h2>
          <div class="mt-12 grid gap-5 md:grid-cols-3">
            <article v-for="(v, i) in landing.values" :key="v.title" v-reveal="150 + i * 120" class="rounded-[1.75rem] bg-paper p-7 shadow-[0_10px_30px_-18px_rgba(30,32,34,0.3)] ring-1 ring-ink/5">
              <span class="grid size-12 place-items-center rounded-2xl bg-ink text-paper"><component :is="ICONS[v.icon]" class="size-6" aria-hidden="true" /></span>
              <h3 class="mt-5 font-display text-xl font-bold">{{ v.title }}</h3>
              <p class="mt-2 leading-relaxed text-ink-soft">{{ v.text }}</p>
            </article>
          </div>
        </div>
      </section>

      <!-- ── Contoh tampilan ────────────────────────────────────────────────── -->
      <section id="contoh" class="scroll-mt-20 py-20 lg:py-24" aria-labelledby="judul-contoh">
        <div class="mx-auto max-w-6xl px-4 sm:px-6">
          <div class="flex flex-col items-start justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p v-reveal class="font-script text-3xl text-ink-soft">Contoh nyata</p>
              <h2 id="judul-contoh" v-reveal="100" class="mt-1 font-display text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold leading-tight">Satu tautan, perjalanan yang utuh</h2>
              <p v-reveal="200" class="mt-3 max-w-xl text-ink-soft">Tangkapan layar dari undangan yang kami buat. Geser untuk melihat bagian lainnya.</p>
            </div>
            <a v-reveal="250" href="/contoh" target="_blank" rel="noopener" class="inline-flex shrink-0 items-center gap-2 rounded-full border border-ink px-5 py-3 font-bold transition hover:bg-ink hover:text-paper">
              Coba undangan contoh <ArrowRight class="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
        <ul class="no-scrollbar mx-auto mt-10 flex max-w-6xl snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 sm:px-6 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible">
          <li v-for="(s, i) in SHOWCASE" :key="s.key" v-reveal="i * 90" class="w-[62%] shrink-0 snap-center sm:w-[38%] lg:w-auto">
            <PhoneMockup :src="shot(s.key)" :alt="`Tampilan ${s.title}`" />
            <p class="mt-4 text-center font-bold">{{ s.title }}</p>
            <p class="text-center text-sm text-ink-soft" :lang="/[؀-ۿ]/.test(s.text) ? undefined : 'id'">{{ s.text }}</p>
          </li>
        </ul>
        <p v-if="!hasShots" class="mt-2 text-center text-sm text-ink-soft">Tangkapan layar belum dibuat (jalankan langkah di TUTORIAL.md).</p>
      </section>

      <!-- ── Pita foto + ayat ───────────────────────────────────────────────── -->
      <section class="relative isolate overflow-hidden py-24 text-paper lg:py-32" aria-label="Kutipan ayat">
        <img :src="tangan1200" :srcset="`${tangan720} 720w, ${tangan1200} 1200w`" sizes="100vw" alt="" loading="lazy" class="absolute inset-0 -z-10 size-full object-cover object-[50%_35%]" />
        <div class="absolute inset-0 -z-10 bg-[#1E2022]/62" aria-hidden="true" />
        <figure class="mx-auto max-w-3xl px-6 text-center">
          <p v-reveal lang="ar" dir="rtl" class="font-arabic-text text-[clamp(1.6rem,4.5vw,2.4rem)] leading-[1.9]">وَجَعَلَ بَيْنَكُمْ مَوَدَّةً وَرَحْمَةً</p>
          <blockquote v-reveal="150" class="mt-4 font-display text-[clamp(1.25rem,3.4vw,1.75rem)] italic leading-snug">
            “…dan Dia menjadikan di antaramu rasa kasih dan sayang.”
          </blockquote>
          <figcaption v-reveal="250" class="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-paper/80">QS. Ar-Rum: 21</figcaption>
        </figure>
      </section>

      <!-- ── Fitur ──────────────────────────────────────────────────────────── -->
      <section class="py-20 lg:py-24" aria-labelledby="judul-fitur">
        <div class="mx-auto max-w-6xl px-4 sm:px-6">
          <p v-reveal class="text-center font-script text-3xl text-ink-soft">Lengkap</p>
          <h2 id="judul-fitur" v-reveal="100" class="mt-1 text-center font-display text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold leading-tight">Yang Anda dapatkan</h2>
          <ul class="mt-12 grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            <li v-for="(f, i) in landing.features" :key="f.title" v-reveal="(i % 4) * 80" class="flex gap-4">
              <span class="grid size-11 shrink-0 place-items-center rounded-full border border-ink/15 bg-white"><component :is="ICONS[f.icon]" class="size-5" aria-hidden="true" /></span>
              <div>
                <h3 class="font-bold">{{ f.title }}</h3>
                <p class="mt-0.5 text-[15px] leading-snug text-ink-soft">{{ f.text }}</p>
              </div>
            </li>
          </ul>
        </div>
      </section>

      <!-- ── Cara pesan ─────────────────────────────────────────────────────── -->
      <section class="bg-ink py-20 text-paper lg:py-24" aria-labelledby="judul-cara">
        <div class="mx-auto max-w-6xl px-4 sm:px-6">
          <p v-reveal class="font-script text-3xl text-paper/70">Mudah</p>
          <h2 id="judul-cara" v-reveal="100" class="mt-1 font-display text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold leading-tight">Empat langkah, undangan siap disebar</h2>
          <ol class="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <li v-for="(s, i) in landing.steps" :key="s.title" v-reveal="i * 110" class="relative border-t border-paper/20 pt-6">
              <span class="font-display text-5xl font-bold text-paper/25" aria-hidden="true">0{{ i + 1 }}</span>
              <h3 class="mt-2 text-lg font-bold">{{ s.title }}</h3>
              <p class="mt-1 text-paper/75">{{ s.text }}</p>
            </li>
          </ol>
        </div>
      </section>

      <!-- ── Katalog tema ───────────────────────────────────────────────────── -->
      <section id="tema" class="scroll-mt-20 bg-cream-tint/60 py-20 lg:py-24" aria-labelledby="judul-tema">
        <div class="mx-auto max-w-6xl px-4 sm:px-6">
          <p v-reveal class="text-center font-script text-3xl text-ink-soft">Pilih tema</p>
          <h2 id="judul-tema" v-reveal="100" class="mt-1 text-center font-display text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold leading-tight">Lima tema, satu rasa: tenang & syar'i</h2>
          <p v-reveal="150" class="mx-auto mt-3 max-w-xl text-center text-ink-soft">Ornamen bunga & animasinya kami gambar sendiri. Ketuk "Lihat contoh" untuk membuka undangan sungguhan dengan tema tersebut.</p>
        </div>
        <ul class="no-scrollbar mx-auto mt-10 flex max-w-6xl snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 sm:px-6 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible">
          <li v-for="(t, i) in THEMES" :key="t.id" v-reveal="i * 90" class="flex w-[62%] shrink-0 snap-center flex-col sm:w-[36%] lg:w-auto">
            <PhoneMockup :src="themeShot(t.id)" :alt="`Tema ${t.name}`" />
            <div class="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
              <span v-for="c in [t.art.bloom[0], t.art.bloom[2], t.art.bloom[4], t.css.creamTint]" :key="c" class="size-4 rounded-full ring-1 ring-ink/10" :style="{ background: c }" />
            </div>
            <p class="mt-2 text-center font-bold">{{ t.name }}</p>
            <p class="flex-1 text-center text-sm text-ink-soft">{{ t.description }}</p>
            <a :href="`/contoh?tema=${t.id}`" target="_blank" rel="noopener" class="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full border border-ink px-4 py-2 text-sm font-bold transition hover:bg-ink hover:text-paper">
              Lihat contoh <ArrowRight class="size-3.5" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </section>

      <!-- ── Paket ──────────────────────────────────────────────────────────── -->
      <section id="paket" class="scroll-mt-20 py-20 lg:py-24" aria-labelledby="judul-paket">
        <div class="mx-auto max-w-6xl px-4 sm:px-6">
          <p v-reveal class="text-center font-script text-3xl text-ink-soft">Paket</p>
          <h2 id="judul-paket" v-reveal="100" class="mt-1 text-center font-display text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold leading-tight">Pilih yang paling pas</h2>
          <p v-reveal="150" class="mx-auto mt-3 max-w-xl text-center text-ink-soft">Semua paket sudah termasuk nama tamu tanpa batas serta RSVP & ucapan yang tersimpan aman.</p>

          <div class="mx-auto mt-12 grid max-w-md items-stretch gap-6 lg:max-w-none lg:grid-cols-3">
            <article
              v-for="(p, i) in landing.packages"
              :key="p.id"
              v-reveal="i * 120"
              class="relative flex h-full flex-col rounded-[2rem] p-7 sm:p-8"
              :class="p.highlight ? 'bg-ink text-paper shadow-[0_30px_60px_-25px_rgba(30,32,34,0.6)]' : 'bg-white ring-1 ring-ink/10'"
              :aria-labelledby="`paket-${p.id}`"
            >
              <span v-if="p.highlight" class="absolute -top-3.5 left-8 rounded-full bg-cream px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-ink">Paling disarankan</span>
              <h3 :id="`paket-${p.id}`" class="font-display text-2xl font-bold">{{ p.name }}</h3>
              <p class="mt-3 text-[15px]" :class="p.highlight ? 'text-paper/85' : 'text-ink-soft'">{{ p.tagline }}</p>

              <div class="mt-6">
                <template v-if="p.introPrice">
                  <p class="text-sm line-through" :class="p.highlight ? 'text-paper/60' : 'text-ink-soft'">{{ formatRupiah(p.price) }}</p>
                  <p class="font-display text-3xl font-bold">{{ formatRupiah(p.introPrice) }}</p>
                  <p class="mt-1 text-xs font-bold" :class="p.highlight ? 'text-cream' : 'text-ink'">{{ p.introNote }}</p>
                </template>
                <p v-else class="font-display text-4xl font-bold">{{ formatRupiah(p.price) }}</p>
              </div>

              <ul class="mt-6 flex flex-col gap-2.5 text-[15px]">
                <li v-for="f in p.features" :key="f" class="flex gap-2.5">
                  <Check class="mt-1 size-4 shrink-0" :class="p.highlight ? 'text-cream' : ''" aria-hidden="true" />
                  <span>{{ f }}</span>
                </li>
              </ul>
              <dl class="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t pt-5 text-sm" :class="p.highlight ? 'border-paper/15' : 'border-ink/10'">
                <template v-for="d in p.details" :key="d.label">
                  <dt :class="p.highlight ? 'text-paper/65' : 'text-ink-soft'">{{ d.label }}</dt>
                  <dd class="font-bold">{{ d.value }}</dd>
                </template>
              </dl>
              <a
                :href="waHref(p.name)"
                target="_blank"
                rel="noopener"
                class="mt-7 inline-flex items-center justify-center gap-2 rounded-full py-3.5 font-bold transition"
                :class="p.highlight ? 'bg-paper text-ink hover:bg-cream-tint' : 'bg-ink text-paper hover:bg-ink/85'"
                @click="contact"
              >
                <MessageCircle class="size-5" aria-hidden="true" /> Pesan {{ p.name }}
              </a>
            </article>
          </div>
          <p v-reveal class="mt-6 text-center text-sm text-ink-soft">{{ landing.packagesNote }}</p>

          <div v-reveal class="mx-auto mt-12 max-w-2xl rounded-[1.75rem] bg-cream-tint/60 p-6 sm:p-8">
            <h3 class="font-display text-xl font-bold">Tambahan (opsional)</h3>
            <ul class="mt-4 divide-y divide-ink/10">
              <li v-for="a in landing.addons" :key="a.name" class="flex items-baseline justify-between gap-4 py-2.5 text-[15px]">
                <span>{{ a.name }}</span><span class="shrink-0 font-bold">{{ a.price }}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <!-- ── Tanya jawab ────────────────────────────────────────────────────── -->
      <section id="tanya" class="scroll-mt-20 bg-cream-tint/60 py-20 lg:py-24" aria-labelledby="judul-tanya">
        <div class="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p v-reveal class="font-script text-3xl text-ink-soft">Tanya jawab</p>
            <h2 id="judul-tanya" v-reveal="100" class="mt-1 font-display text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold leading-tight">Yang sering ditanyakan</h2>
            <p v-reveal="150" class="mt-3 text-ink-soft">Belum terjawab? Tanyakan langsung ke admin — kami balas secepatnya.</p>
            <img v-reveal:zoom="200" :src="daun720" alt="" loading="lazy" class="mt-8 hidden aspect-[4/5] w-full max-w-[320px] rounded-t-full rounded-b-[1.75rem] object-cover lg:block" />
          </div>
          <div class="flex flex-col gap-3">
            <details v-for="(f, i) in landing.faq" :key="f.q" v-reveal="i * 70" class="group rounded-2xl bg-paper px-5 py-1 ring-1 ring-ink/5 open:shadow-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-bold [&::-webkit-details-marker]:hidden">
                {{ f.q }}
                <ChevronDown class="size-5 shrink-0 transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p class="pb-5 leading-relaxed text-ink-soft">{{ f.a }}</p>
            </details>
          </div>
        </div>
      </section>

      <!-- ── Ajakan penutup ─────────────────────────────────────────────────── -->
      <section id="hubungi" class="scroll-mt-20 py-20 lg:py-28" aria-labelledby="judul-hubungi">
        <div class="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 md:grid-cols-[1fr_0.8fr]">
          <div>
            <h2 id="judul-hubungi" v-reveal class="font-display text-[clamp(2rem,5vw,3rem)] font-bold leading-tight">Siap menyebar kabar bahagia?</h2>
            <p v-reveal="100" class="mt-4 max-w-lg text-[17px] text-ink-soft">Ceritakan rencana acara Anda. Kami bantu pilihkan paket, lalu undangan siap dalam hitungan hari.</p>
            <div v-reveal="200" class="mt-8 flex flex-wrap gap-3">
              <a :href="waHref()" target="_blank" rel="noopener" class="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-4 font-bold text-paper shadow-lg shadow-ink/15 transition hover:bg-ink/85" @click="contact">
                <MessageCircle class="size-5" aria-hidden="true" /> Chat Admin di WhatsApp
              </a>
            </div>
          </div>
          <img v-reveal:zoom :src="daun1200" :srcset="`${daun720} 720w, ${daun1200} 1200w`" sizes="(min-width: 768px) 40vw, 90vw" alt="" loading="lazy" class="mx-auto aspect-[4/5] w-full max-w-[380px] rounded-t-full rounded-b-[2rem] object-cover shadow-[0_30px_60px_-30px_rgba(30,32,34,0.4)] lg:hidden" />
          <img v-reveal:zoom :src="tangan1200" :srcset="`${tangan720} 720w, ${tangan1200} 1200w`" sizes="40vw" alt="" loading="lazy" class="mx-auto hidden aspect-[4/5] w-full max-w-[380px] rounded-t-full rounded-b-[2rem] object-cover shadow-[0_30px_60px_-30px_rgba(30,32,34,0.4)] lg:block" />
        </div>
      </section>
    </main>

    <footer class="border-t border-ink/10 py-10">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-ink-soft sm:flex-row sm:px-6">
        <div class="flex items-center gap-2.5">
          <NamlaMark class="size-9 text-ink" />
          <div class="flex flex-col">
            <span class="font-elegant text-[1.6rem] font-semibold leading-[0.9] text-ink">{{ landing.brand }}</span>
            <span class="mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.3em]">{{ landing.brandSub }}</span>
          </div>
        </div>
        <p>© {{ year }} {{ landing.company }} · Foto: Pexels</p>
      </div>
    </footer>

    <!-- Tombol WhatsApp melayang -->
    <a
      :href="waHref()"
      target="_blank"
      rel="noopener"
      class="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-ink text-paper shadow-[0_12px_30px_-8px_rgba(30,32,34,0.55)] transition hover:scale-105"
      aria-label="Hubungi admin lewat WhatsApp"
      @click="contact"
    >
      <MessageCircle class="size-6" aria-hidden="true" />
    </a>

    <p v-if="toast" class="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-2xl bg-ink px-5 py-3.5 text-center text-sm font-bold text-paper shadow-xl" role="status">{{ toast }}</p>
  </div>
</template>

<style scoped>
.no-scrollbar {
  scrollbar-width: none;
}
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.float-a {
  animation: lp-float 7s ease-in-out infinite;
}
.float-b {
  animation: lp-float 8s ease-in-out -3s infinite;
}
@keyframes lp-float {
  50% {
    translate: 0 -10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .float-a,
  .float-b {
    animation: none;
  }
}
</style>
