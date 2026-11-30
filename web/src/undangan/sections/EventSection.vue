<!--
  web/src/undangan/sections/EventSection.vue — bagian kelima: waktu & tempat acara + pengisi tausiyah dalam SATU bagian
  berlatar PARALAKS (lapisan kabut warna, masjid, bulan sabit & bintang bergeser dengan kecepatan berbeda saat scroll),
  latarnya berbeda dari bagian mempelai. Akad Nikah dan Walimah dalam SATU kapsul panjang bergaris ganda
  (judul Arab عقد الزواج / وليمة العرس, huruf kapital di awal kata saja, tanpa tombol kalender — Revisi Client 2),
  alamat & tombol Google Maps sekali di bawahnya (tempatnya sama); di bawahnya kartu rangkaian acara (jam + kegiatan
  bergaris waktu, acara inti ditebalkan, catatan — Revisi Client 3, opsional) lalu kartu pengisi tausiyah.
  Dipanggil oleh: App.vue.
  Memanggil: invitation.ts (konten undangan) (sessions, venue, rundown, speakers), shared/date.ts, ParallaxLayer, SideFlower.
-->
<script setup lang="ts">
import { MapPin } from 'lucide-vue-next';
import { event } from '../invitation.ts';
import { formatTime, partsInZone } from '../../../../shared/date.ts';
import BandSection from '../components/BandSection.vue';
import Motes from '../components/Motes.vue';
import Lantern from '../components/Lantern.vue';
import Butterfly from '../components/Butterfly.vue';
import ParallaxLayer from '../components/ParallaxLayer.vue';
import SideFlower from '../components/SideFlower.vue';
import ArchFrame from '../components/ArchFrame.vue';
import OrnamentDivider from '../components/OrnamentDivider.vue';
import SectionLabel from '../components/SectionLabel.vue';
import { art } from '../art.ts';
const sprig = art('sprig');
const mosque = art('mosque');
const crescent = art('crescent');
const sparkle = art('sparkle');

// Semua sesi di hari yang sama → tanggal diambil dari sesi pertama; jam ditulis "07.00 - 09.30 WIB".
const date = partsInZone(event.sessions[0].start, event.timezone);
const sessions = event.sessions.map((s) => {
  const start = formatTime(s.start, event.timezone, event.timezoneLabel).replace(` ${event.timezoneLabel}`, '');
  const end = formatTime(s.end, event.timezone, event.timezoneLabel);
  return { ...s, range: `${start} - ${end}` };
});
/** Lebar kolom jam rangkaian acara (muat "07.30 - 08.00"). */
const TIME_COL = '6.2rem';
</script>

<template>
  <BandSection id="acara" tone="paper" from="cream" fade labelledby="acara-judul">
    <SideFlower side="left" top="5%" variant="rose" :cycle="14" :phase="0" />
    <SideFlower side="right" top="22%" variant="leaf" :cycle="13" :phase="5" />
    <SideFlower side="left" top="48%" variant="hydrangea" :cycle="16" :phase="9" />
    <SideFlower side="right" top="68%" variant="rose" :cycle="12" :phase="2" />
    <!-- Latar paralaks berlapis: jauh (kabut warna) → tengah (masjid) → dekat (bulan sabit & bintang, lebih cepat dari isi) -->
    <div class="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,#FFFFFF_0%,var(--color-paper)_55%,var(--color-cream-tint)_100%)]" />
      <ParallaxLayer :speed="0.38">
        <div class="absolute -left-16 top-[10%] size-72 rounded-full bg-haze-warm/70 blur-3xl" />
        <div class="absolute -right-20 top-[38%] size-80 rounded-full bg-haze-cool/45 blur-3xl" />
        <div class="absolute -left-12 top-[66%] size-72 rounded-full bg-haze-warm/60 blur-3xl" />
      </ParallaxLayer>
      <ParallaxLayer :speed="0.18">
        <img :src="mosque" alt="" class="absolute inset-x-0 bottom-[22%] w-full opacity-45" />
        <img :src="mosque" alt="" class="absolute inset-x-0 top-[8%] w-full -scale-y-100 opacity-[0.12]" />
      </ParallaxLayer>
      <ParallaxLayer :speed="-0.14">
        <img :src="crescent" alt="" class="bob absolute right-[12%] top-[16%] w-14" />
        <img :src="sparkle" alt="" class="twinkle absolute left-[14%] top-[24%] w-5" />
        <img :src="sparkle" alt="" class="twinkle absolute right-[22%] top-[44%] w-4" style="animation-delay: -1.1s" />
        <img :src="sparkle" alt="" class="twinkle absolute left-[18%] top-[62%] w-4" style="animation-delay: -0.5s" />
        <img :src="sparkle" alt="" class="twinkle absolute right-[10%] top-[78%] w-5" style="animation-delay: -1.8s" />
      </ParallaxLayer>
    </div>

    <Motes :count="14" :seed="19" />
    <Butterfly class="right-[12%] top-[230px] z-[8]" :size="22" :fx="-50" :fy="-50" :duration="13" />
    <Butterfly class="left-[12%] top-[62%] z-[8]" :size="20" :fx="50" :fy="-60" :duration="12" :delay="-4" />
    <Lantern class="left-[6%] top-[70px] z-10" :size="38" :delay="-1" />
    <Lantern class="right-[6%] top-[70px] z-10" :size="42" :delay="-3" />

    <div class="relative z-[5] mx-auto max-w-[380px] px-4 pb-28 pt-[150px] text-center">
      <SectionLabel script="Waktu & Tempat" :text="event.rundown ? 'Waktu Pelaksanaan' : 'Rangkaian Acara'" />
      <h2 id="acara-judul" class="sr-only">Waktu dan tempat acara</h2>

      <!-- Kapsul panjang (format sebelumnya yang disukai klien — Revisi Client 2): tiap sesi berjudul Arab -->
      <ArchFrame filled>
        <img :src="crescent" alt="" aria-hidden="true" class="bob mx-auto -mt-10 mb-6 w-12" />
        <template v-for="(s, i) in sessions" :key="s.key">
          <img v-if="i > 0" :src="sprig" alt="" aria-hidden="true" v-reveal class="mx-auto my-10 w-36" loading="lazy" />
          <article :aria-labelledby="`sesi-${s.key}`">
            <p lang="ar" dir="rtl" v-reveal:blur class="font-arabic text-[1.8rem] font-bold leading-[1.6] text-ink">{{ s.labelArabic }}</p>
            <!-- Nama sesi panjang (mis. "Akad Nikah dan Walimah") dikecilkan agar tetap SATU baris — Revisi Client 3 -->
            <h3
              :id="`sesi-${s.key}`"
              v-reveal:mask="150"
              class="font-display font-bold leading-tight text-ink"
              :class="s.label.length > 14 ? 'whitespace-nowrap text-[clamp(0.95rem,5.2vw,1.3rem)]' : 'text-[2.1rem]'"
            >
              {{ s.label }}
            </h3>
            <OrnamentDivider v-reveal="300" width="sm" class="my-3" />

            <p v-reveal="400" class="text-[11px] font-bold uppercase tracking-[0.34em] text-ink-soft">{{ date.dayName }}</p>
            <div v-reveal:zoom="500" class="mt-1 flex items-center justify-center gap-3">
              <span class="font-display text-[3.4rem] font-bold leading-none text-ink">{{ date.day }}</span>
              <span class="h-11 w-px bg-line" aria-hidden="true" />
              <span class="text-left">
                <span class="block font-display text-xl font-bold leading-tight text-ink">{{ date.monthName }}</span>
                <span class="block text-sm font-bold tracking-[0.3em] text-ink-soft">{{ date.year }}</span>
              </span>
            </div>

            <p v-reveal="650" class="mt-4 text-sm text-ink-soft">Pukul</p>
            <p v-reveal="700" class="font-bold text-ink">{{ s.range }}</p>
          </article>
        </template>

        <OrnamentDivider v-reveal class="my-8" />

        <p v-reveal="100" class="text-sm text-ink-soft">Bertempat di</p>
        <p v-reveal:mask="150" class="font-display text-[1.35rem] font-bold leading-snug text-ink">{{ event.venue.name }}</p>
        <address v-reveal="250" class="mt-2 text-[14px] not-italic leading-relaxed text-ink">
          <span v-for="line in event.venue.addressLines" :key="line" class="block">{{ line }}</span>
        </address>
        <a
          v-reveal="350"
          :href="event.venue.mapsUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold tracking-[0.06em] text-paper shadow-md transition hover:bg-ink/85"
        >
          <MapPin class="size-4" aria-hidden="true" />
          Buka Google Maps
        </a>
      </ArchFrame>

      <!-- Rangkaian acara: jam di kiri, kegiatan di kanan, dihubungkan garis waktu -->
      <div v-if="event.rundown" class="relative mt-14 rounded-[2rem] bg-paper/90 px-5 pb-8 pt-8 shadow-[0_14px_44px_rgba(30,32,34,0.14)] ring-1 ring-line/35">
        <SectionLabel :text="event.rundown.title || 'Rangkaian Acara'" />
        <ol class="relative mx-auto max-w-[300px] text-left">
          <span class="absolute bottom-4 top-4 w-px bg-line" :style="{ left: `calc(${TIME_COL} + 0.75rem)` }" aria-hidden="true" />
          <li
            v-for="(it, i) in event.rundown.items"
            :key="i"
            v-reveal="150 + i * 130"
            class="relative grid items-center gap-x-6 py-3"
            :style="{ gridTemplateColumns: `${TIME_COL} 1fr` }"
          >
            <span class="text-right text-[13px] font-bold tabular-nums tracking-wide text-ink-soft">{{ it.time }}</span>
            <span
              class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              :class="it.emphasis ? 'size-3 bg-ink ring-4 ring-paper' : 'size-2.5 border border-ink-soft bg-paper'"
              :style="{ left: `calc(${TIME_COL} + 0.75rem)` }"
              aria-hidden="true"
            />
            <span :class="it.emphasis ? 'font-display text-[1.22rem] font-bold leading-snug text-ink' : 'text-[15px] leading-snug text-ink'">{{ it.text }}</span>
          </li>
        </ol>
        <p v-if="event.rundown.note" v-reveal="300" class="mt-6 rounded-2xl bg-cream-tint/70 px-4 py-3.5 text-[13.5px] italic leading-relaxed text-ink">
          {{ event.rundown.note }}
        </p>
      </div>

      <!-- Pengisi tausiyah -->
      <div v-if="event.speakers" class="relative mt-14 rounded-[2rem] bg-paper/90 px-6 pb-9 pt-8 shadow-[0_14px_44px_rgba(30,32,34,0.14)] ring-1 ring-line/35">
        <SectionLabel :text="event.speakers.label" />
        <h2 id="tausiyah-judul" class="sr-only">{{ event.speakers.label }}</h2>
        <ul class="flex flex-col gap-3">
          <li v-for="(name, i) in event.speakers.names" :key="i" v-reveal:mask="200 + i * 250" class="font-display text-[1.45rem] font-bold leading-snug text-ink">
            {{ name }}
          </li>
        </ul>
        <img :src="sprig" alt="" aria-hidden="true" v-reveal="700" class="mx-auto mt-6 w-40" loading="lazy" />
      </div>
    </div>

  </BandSection>
</template>
