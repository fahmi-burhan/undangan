<!--
  web/src/admin/ContentEditor.vue — tab "Konten": SEMUA teks undangan diatur dari sini (disimpan di database).
  Bagian: Susunan bagian (urutan & tampil — SectionsEditor) · Umum & sampul · Mempelai · Jadwal acara · Rangkaian acara · Tempat · Pembuka · Ayat · Tausiyah · Konsep walimah ·
          Adab · Wedding gift · Musik.  Bagian opsional bisa dimatikan (tidak tampil di undangan).
  Dipanggil oleh: InvitationView.vue (hanya admin utama).
  Memanggil: session.ts (GET/PUT /api/admin/invitations/:id/content, GET …/files), LinesField.vue,
             shared/invitation.ts (tipe & daftar ikon adab).
  Validasi akhir ada di server (shared/invitation.ts); pesan error server ditampilkan di atas.
-->
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { Plus, Trash2 } from 'lucide-vue-next';
import { ETIQUETTE_ICONS } from '../../../shared/invitation-text.ts';
import type { InvitationContent } from '../../../shared/invitation.ts';
import { api, btn, card, guard, input } from './session.ts';
import type { FileInfo } from './session.ts';
import LinesField from './LinesField.vue';
import SectionsEditor from './SectionsEditor.vue';
import { resolveLayout } from '../../../shared/sections.ts';
import type { SectionKey } from '../../../shared/sections.ts';

const props = defineProps<{ base: string }>();
const emit = defineEmits<{ saved: [msg: string]; error: [msg: string] }>();

const TIMEZONES = [
  { tz: 'Asia/Jakarta', label: 'WIB', offset: '+07:00' },
  { tz: 'Asia/Makassar', label: 'WITA', offset: '+08:00' },
  { tz: 'Asia/Jayapura', label: 'WIT', offset: '+09:00' },
];
const ICON_LABEL: Record<(typeof ETIQUETTE_ICONS)[number], string> = {
  utensils: 'Makan & minum',
  clock: 'Waktu / sholat',
  'hand-heart': 'Doa',
  shirt: 'Pakaian',
  'camera-off': 'Larangan foto',
};

const c = ref<InvitationContent | null>(null);
const files = ref<FileInfo[]>([]);
const saving = ref(false);
const error = ref('');
/** Jam sesi diedit sebagai tanggal + jam lokal, lalu disusun ulang ke ISO saat simpan. */
const times = ref<{ date: string; start: string; end: string }[]>([]);

const images = computed(() => files.value.filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f.name)).map((f) => f.name));
const audios = computed(() => files.value.filter((f) => /\.(mp3|m4a|ogg|weba|wav|aac)$/i.test(f.name)).map((f) => f.name));
const tzInfo = computed(() => TIMEZONES.find((t) => t.tz === c.value?.timezone) ?? TIMEZONES[0]);

// Cadangan isi bagian opsional saat dimatikan, agar menyalakannya lagi tidak menghapus teks.
const stash = reactive<Record<string, unknown>>({});

async function load() {
  const r = await guard(() => Promise.all([api<{ content: InvitationContent }>(`${props.base}/content`), api<{ publik: FileInfo[] }>(`${props.base}/files`)]));
  if (!r.ok) return emit('error', r.error);
  c.value = normalize(r.value[0].content);
  files.value = r.value[1].publik;
  times.value = c.value.sessions.map((s) => ({ date: s.start.slice(0, 10), start: s.start.slice(11, 16), end: s.end.slice(11, 16) }));
}
onMounted(load);

/**
 * Tampil/sembunyi diatur di SATU tempat: Susunan bagian (SectionsEditor).
 * - Bagian doa, keluarga & wedding gift: isinya selalu bisa diedit; tampil atau tidaknya dari `layout`.
 *   Konten lama yang isinya null (= dulu disembunyikan) dibuka dengan isi contoh dan ditandai tersembunyi.
 * - Isi opsional di dalam bagian (rangkaian acara, tausiyah, pemberitahuan, adab): null = tidak tampil,
 *   dinyalakan dari sub-baris di Susunan bagian (toggle di bawah).
 */
const SECTION_DATA = { doa: 'prayer', keluarga: 'family', gift: 'gift' } as const;
function normalize(content: InvitationContent): InvitationContent {
  const layout = resolveLayout(content.layout);
  for (const [key, field] of Object.entries(SECTION_DATA) as [SectionKey, keyof typeof DEFAULTS][]) {
    const obj = content as unknown as Record<string, unknown>;
    if (obj[field]) continue;
    obj[field] = DEFAULTS[field]();
    const item = layout.find((x) => x.key === key);
    if (item) item.visible = false;
  }
  content.layout = layout;
  return content;
}
/** Gulir ke fieldset `isi-<id>` (mis. 'susunan'). */
function jump(id: string) {
  document.getElementById(`isi-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const hidden = (key: SectionKey) => !!c.value?.layout?.find((x) => x.key === key && !x.visible);

type Optional = 'prayer' | 'family' | 'rundown' | 'speakers' | 'notice' | 'etiquette' | 'gift' | 'music';
const DEFAULTS: Record<Optional, () => unknown> = {
  prayer: () => ({
    label: 'Doa untuk Kedua Mempelai',
    arabic: 'بَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ',
    translation: 'Semoga Allah memberkahimu (dalam suka) dan memberkahimu (dalam duka), serta mengumpulkan kalian berdua dalam kebaikan.',
    source: 'HR. Abu Dawud no. 2130 & At-Tirmidzi no. 1091',
  }),
  family: () => ({ title: 'Kami yang Berbahagia', bride: [''], groom: [''] }),
  rundown: () => ({ title: 'Rangkaian Acara', items: [{ time: '', text: '' }], note: '' }),
  speakers: () => ({ label: 'Pengisi Tausiyah', names: [''] }),
  notice: () => ({ title: 'Pemberitahuan Penting', concept: 'Konsep Walimah', arabic: '', transliteration: '', paragraphs: [''], pointsTitle: 'Yang perlu diketahui:', points: [], closing: '' }),
  etiquette: () => ({ title: 'Adab Menghadiri Walimah', items: [{ icon: 'utensils', text: '' }] }),
  gift: () => ({ title: 'Wedding Gift', lines: [''], bankAccounts: [{ bank: '', image: '', accountNumber: '', accountName: '' }] }),
  music: () => ({ file: audios.value[0] ?? '', title: 'Musik latar', credit: '' }),
};
function toggle(key: Optional, on: boolean) {
  if (!c.value) return;
  const obj = c.value as unknown as Record<Optional, unknown>;
  if (on) obj[key] = stash[key] ?? DEFAULTS[key]();
  else {
    stash[key] = obj[key];
    obj[key] = null;
  }
}

function addSession() {
  if (!c.value) return;
  const last = times.value.at(-1) ?? { date: '', start: '10:00', end: '12:00' };
  c.value.sessions.push({ key: `sesi-${c.value.sessions.length + 1}`, label: 'Sesi baru', labelArabic: '', start: '', end: '' });
  times.value.push({ ...last });
}
function removeSession(i: number) {
  c.value?.sessions.splice(i, 1);
  times.value.splice(i, 1);
}
/** Kunci sesi dari nama (dipakai di RSVP & rekap); sesi pertama/kedua lama dipertahankan. */
const keyFrom = (label: string, i: number) => label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || `sesi-${i + 1}`;

async function save() {
  if (!c.value) return;
  error.value = '';
  const tz = tzInfo.value;
  c.value.timezoneLabel = tz.label;
  c.value.sessions.forEach((s, i) => {
    const t = times.value[i];
    s.start = `${t.date}T${t.start}:00${tz.offset}`;
    s.end = `${t.date}T${t.end}:00${tz.offset}`;
    if (!/^[a-z0-9-]{1,30}$/.test(s.key)) s.key = keyFrom(s.label, i);
  });
  const gift = c.value.gift;
  if (gift) {
    const blank = (a: { bank: string; accountNumber: string; accountName: string }) => !a.bank.trim() && !a.accountNumber.trim() && !a.accountName.trim();
    const complete = (a: { bank: string; accountNumber: string; accountName: string }) => !!(a.bank.trim() && a.accountNumber.trim() && a.accountName.trim());
    gift.bankAccounts = gift.bankAccounts.filter((a) => !blank(a) && (!hidden('gift') || complete(a)));
  }
  saving.value = true;
  const r = await guard(() => api(`${props.base}/content`, { method: 'PUT', json: { content: c.value } }));
  saving.value = false;
  if (r.ok) emit('saved', 'Konten disimpan. Tekan "Buka" di atas untuk melihat hasilnya.');
  else {
    error.value = r.error;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function addRundownItem() {
  c.value?.rundown?.items.push({ time: '', text: '' });
}
function removeRundownItem(i: number) {
  c.value?.rundown?.items.splice(i, 1);
}

const fieldset = [card, 'min-w-0 p-5 scroll-mt-6']; // min-w-0: fieldset bawaan selebar isinya (teks terpotong ikut melebarkan)
const label = 'block text-sm font-bold';
const row = 'mt-3 grid gap-3 sm:grid-cols-2';
</script>

<template>
  <form v-if="c" class="mt-6 flex flex-col gap-4" novalidate @submit.prevent="save">
    <p v-if="error" class="rounded-lg border border-ink/30 bg-cream-tint px-4 py-3 text-sm font-bold" role="alert">{{ error }}</p>

    <!-- Susunan bagian -->
    <fieldset id="isi-susunan" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Susunan bagian</legend>
      <SectionsEditor v-model="c.layout" :content="c" @toggle-part="(k, on) => toggle(k, on)" />
    </fieldset>

    <!-- Umum -->
    <fieldset :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Umum & sampul</legend>
      <div :class="row">
        <label :class="label">Nama pasangan (tampil di judul & footer)<input name="c-couple-short" v-model="c.couple.short" :class="[input, 'mt-1.5']" placeholder="Zahroh & Husein" /></label>
        <label :class="label">Label sampul<input name="c-title" v-model="c.title" :class="[input, 'mt-1.5']" placeholder="Wedding Invitation" /></label>
        <label :class="label">Jenis undangan (pratinjau & pesan WA)<input name="c-titleId" v-model="c.titleId" :class="[input, 'mt-1.5']" placeholder="Undangan Walimah" /></label>
        <label class="flex items-center gap-2 self-end pb-2.5 text-sm font-bold"><input name="c-couple-groomFirst" v-model="c.couple.groomFirst" type="checkbox" class="accent-ink" /> Nama mempelai pria ditulis lebih dulu</label>
        <label :class="label">Inisial monogram<input name="c-brand-initials" v-model="c.brand.initials" maxlength="12" :class="[input, 'mt-1.5']" placeholder="Z & H" /></label>
        <label :class="label">
          Logo inisial
          <select name="c-brand-logo" v-model="c.brand.logo" :class="[input, 'mt-1.5']">
            <option :value="null">— Monogram teks (tanpa gambar) —</option>
            <option v-for="n in images" :key="n" :value="n">{{ n }}</option>
          </select>
          <span class="mt-1 block text-xs font-normal text-ink-soft">Unggah gambar di tab Tema & Berkas.</span>
        </label>
        <label :class="label">Permintaan maaf di sampul<input name="c-cover-apology" v-model="c.cover.apology" :class="[input, 'mt-1.5']" /></label>
      </div>
      <label :class="[label, 'mt-3']">
        Judul bagian pembuka (di bawah logo)
        <textarea name="c-heroTitle" v-model="c.heroTitle" rows="2" :class="[input, 'mt-1.5']" placeholder="Undangan&#10;Akad Nikah dan Walimatul Urs" />
        <span class="mt-1 block text-xs font-normal text-ink-soft">Baris pertama = label kecil berhuruf kapital, baris berikutnya = judul besar. Kosongkan untuk kaligrafi Arab دعوة زفاف.</span>
      </label>
      <div :class="row">
        <label :class="label">Judul pratinjau WhatsApp<input name="c-og-title" v-model="c.og.title" :class="[input, 'mt-1.5']" /></label>
        <label :class="label">Deskripsi pratinjau<input name="c-og-description" v-model="c.og.description" :class="[input, 'mt-1.5']" placeholder="Ahad, 27 Desember 2026 · Masjid …" /></label>
      </div>
    </fieldset>

    <!-- Mempelai -->
    <fieldset id="isi-mempelai" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Mempelai</legend>
      <div class="grid gap-6 lg:grid-cols-2">
        <div v-for="[k, who] in ([['groom', 'Pria'], ['bride', 'Wanita']] as const)" :key="k">
          <p class="font-bold">Mempelai {{ who }}</p>
          <div class="mt-2 grid gap-3">
            <label :class="label">Nama panggilan<input name="c-couple-k-shortName" v-model="c.couple[k].shortName" :class="[input, 'mt-1.5']" /></label>
            <label :class="label">Nama Arab (sampul)<input name="c-couple-k-arabicName" v-model="c.couple[k].arabicName" dir="rtl" lang="ar" :class="[input, 'mt-1.5 font-arabic-text text-lg']" /></label>
            <label :class="label">Nama lengkap<input name="c-couple-k-fullName" v-model="c.couple[k].fullName" :class="[input, 'mt-1.5']" /></label>
            <label :class="label">Orang tua<textarea name="c-couple-k-parents" v-model="c.couple[k].parents" rows="2" :class="[input, 'mt-1.5']" /></label>
          </div>
        </div>
      </div>
    </fieldset>

    <!-- Jadwal -->
    <fieldset id="isi-jadwal" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Jadwal acara</legend>
      <label :class="[label, 'max-w-xs']">
        Zona waktu
        <select name="c-timezone" v-model="c.timezone" :class="[input, 'mt-1.5']">
          <option v-for="t in TIMEZONES" :key="t.tz" :value="t.tz">{{ t.label }} ({{ t.tz }})</option>
        </select>
      </label>
      <div v-for="(s, i) in c.sessions" :key="i" class="mt-4 rounded-xl border border-line/60 p-4">
        <div class="flex items-center justify-between gap-2">
          <p class="font-bold">Sesi {{ i + 1 }}</p>
          <button v-if="c.sessions.length > 1" type="button" :class="btn.ghost" @click="removeSession(i)"><Trash2 class="size-3.5" aria-hidden="true" /> Hapus sesi</button>
        </div>
        <div class="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label :class="[label, 'lg:col-span-2']">Nama sesi<input name="s-label" v-model="s.label" :class="[input, 'mt-1.5']" placeholder="Akad Nikah" /></label>
          <label :class="[label, 'lg:col-span-3']">Judul Arab<input name="s-labelArabic" v-model="s.labelArabic" dir="rtl" lang="ar" :class="[input, 'mt-1.5 font-arabic-text text-lg']" placeholder="عقد الزواج" /></label>
          <label :class="label">Tanggal<input name="times-i-date" v-model="times[i].date" type="date" :class="[input, 'mt-1.5']" /></label>
          <label :class="label">Mulai ({{ tzInfo.label }})<input name="times-i-start" v-model="times[i].start" type="time" :class="[input, 'mt-1.5']" /></label>
          <label :class="label">Selesai<input name="times-i-end" v-model="times[i].end" type="time" :class="[input, 'mt-1.5']" /></label>
        </div>
      </div>
      <button v-if="c.sessions.length < 4" type="button" :class="[btn.outline, 'mt-3']" @click="addSession"><Plus class="size-4" aria-hidden="true" /> Tambah sesi</button>
    </fieldset>

    <!-- Rangkaian acara (susunan kegiatan per jam) -->
    <fieldset :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Rangkaian acara</legend>
      <p v-if="!c.rundown"><p class="text-sm text-ink-soft">Rangkaian acara tidak ditampilkan — nyalakan dari <button type="button" class="font-bold text-ink underline underline-offset-2" @click="jump('susunan')">Susunan bagian</button>.</p></p>
      <template v-else>
        <label :class="[label, 'mt-3 max-w-sm']">Judul<input name="c-rundown-title" v-model="c.rundown.title" :class="[input, 'mt-1.5']" placeholder="Rangkaian Acara" /></label>
        <div v-for="(it, i) in c.rundown.items" :key="i" class="mt-3 grid items-end gap-3 sm:grid-cols-[10rem_1fr_auto_auto]">
          <label :class="label">Jam<input name="r-time" v-model="it.time" :class="[input, 'mt-1.5']" placeholder="07.30 - 08.00" /></label>
          <label :class="label">Kegiatan<input name="r-text" v-model="it.text" :class="[input, 'mt-1.5']" placeholder="Pembukaan" /></label>
          <label class="flex items-center gap-2 pb-2.5 text-sm"><input name="r-emphasis" v-model="it.emphasis" type="checkbox" class="accent-ink" /> Acara inti</label>
          <button v-if="c.rundown.items.length > 1" type="button" :class="[btn.ghost, 'mb-1']" @click="removeRundownItem(i)"><Trash2 class="size-3.5" aria-hidden="true" /> Hapus</button>
        </div>
        <button v-if="c.rundown.items.length < 12" type="button" :class="[btn.outline, 'mt-3']" @click="addRundownItem"><Plus class="size-4" aria-hidden="true" /> Tambah kegiatan</button>
        <label :class="[label, 'mt-4']">Catatan (opsional)<textarea name="c-rundown-note" v-model="c.rundown.note" rows="2" :class="[input, 'mt-1.5']" placeholder="Mohon memperhatikan jadwal acara …" /></label>
      </template>
    </fieldset>

    <!-- Tempat -->
    <fieldset :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Tempat</legend>
      <div :class="row">
        <label :class="label">Nama tempat<input name="c-venue-name" v-model="c.venue.name" :class="[input, 'mt-1.5']" /></label>
        <label :class="label">Tautan Google Maps<input name="c-venue-mapsUrl" v-model="c.venue.mapsUrl" type="url" :class="[input, 'mt-1.5']" placeholder="https://maps.app.goo.gl/…" /></label>
      </div>
      <LinesField v-model="c.venue.addressLines" class="mt-3" label="Alamat" hint="Satu baris = satu baris alamat." />
    </fieldset>

    <!-- Pembuka -->
    <fieldset :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Pembuka (salam & narasi)</legend>
      <label :class="label">Salam (Arab)<input name="c-opening-salamArabic" v-model="c.opening.salamArabic" dir="rtl" lang="ar" :class="[input, 'mt-1.5 font-arabic-text text-lg']" /></label>
      <LinesField v-model="c.opening.lines" class="mt-3" label="Narasi" hint="Satu baris = satu paragraf." :rows="4" />
    </fieldset>

    <!-- Ayat -->
    <fieldset id="isi-ayat" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Ayat</legend>
      <div :class="row">
        <label :class="label">Label<input name="c-verse-label" v-model="c.verse.label" :class="[input, 'mt-1.5']" placeholder="Firman Allah" /></label>
        <label :class="label">Sumber<input name="c-verse-source" v-model="c.verse.source" :class="[input, 'mt-1.5']" placeholder="QS. Ar-Rum: 21" /></label>
      </div>
      <LinesField v-model="c.verse.arabicLines" class="mt-3" label="Teks Arab" hint="Satu baris = satu baris ayat." dir="rtl" lang="ar" />
      <LinesField v-model="c.verse.lines" class="mt-3" label="Terjemahan" hint="Satu baris = satu baris tampilan." :rows="5" />
    </fieldset>

    <!-- Tausiyah -->
    <fieldset :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Pengisi tausiyah</legend>
      <p v-if="!c.speakers"><p class="text-sm text-ink-soft">Pengisi tausiyah tidak ditampilkan — nyalakan dari <button type="button" class="font-bold text-ink underline underline-offset-2" @click="jump('susunan')">Susunan bagian</button>.</p></p>
      <template v-else>
        <label :class="[label, 'mt-3 max-w-sm']">Judul<input name="c-speakers-label" v-model="c.speakers.label" :class="[input, 'mt-1.5']" /></label>
        <LinesField v-model="c.speakers.names" class="mt-3" label="Nama pengisi" hint="Satu baris = satu nama." :rows="2" />
      </template>
    </fieldset>

    <!-- Doa -->
    <fieldset id="isi-doa" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Doa</legend>
      <p v-if="hidden('doa')" class="mb-3 rounded-lg bg-cream-tint px-3 py-2 text-sm text-ink-soft">Bagian ini sedang <b>disembunyikan</b> — isinya tetap tersimpan. Tampilkan dari <button type="button" class="font-bold text-ink underline underline-offset-2" @click="jump('susunan')">Susunan bagian</button>.</p>
      <template v-if="c.prayer">
        <div :class="row">
          <label :class="label">Judul<input name="c-prayer-label" v-model="c.prayer.label" :class="[input, 'mt-1.5']" placeholder="Doa untuk Kedua Mempelai" /></label>
          <label :class="label">Sumber<input name="c-prayer-source" v-model="c.prayer.source" :class="[input, 'mt-1.5']" placeholder="HR. Abu Dawud no. 2130" /></label>
        </div>
        <label :class="[label, 'mt-3']">Teks Arab<textarea name="c-prayer-arabic" v-model="c.prayer.arabic" rows="2" dir="rtl" lang="ar" :class="[input, 'mt-1.5 font-arabic-text text-lg']" /></label>
        <label :class="[label, 'mt-3']">Terjemahan<textarea name="c-prayer-translation" v-model="c.prayer.translation" rows="2" :class="[input, 'mt-1.5']" /></label>
      </template>
    </fieldset>

    <!-- Kami yang berbahagia -->
    <fieldset id="isi-keluarga" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Kami yang berbahagia</legend>
      <p v-if="hidden('keluarga')" class="mb-3 rounded-lg bg-cream-tint px-3 py-2 text-sm text-ink-soft">Bagian ini sedang <b>disembunyikan</b> — isinya tetap tersimpan. Tampilkan dari <button type="button" class="font-bold text-ink underline underline-offset-2" @click="jump('susunan')">Susunan bagian</button>.</p>
      <template v-if="c.family">
        <label :class="[label, 'mt-3 max-w-sm']">Judul<input name="c-family-title" v-model="c.family.title" :class="[input, 'mt-1.5']" placeholder="Kami yang Berbahagia" /></label>
        <div :class="row">
          <LinesField v-model="c.family.bride" label="Keluarga mempelai wanita" hint="Satu baris = satu nama. Tampil di kolom kiri (rata kanan) bila nama wanita ditulis lebih dulu." :rows="4" />
          <LinesField v-model="c.family.groom" label="Keluarga mempelai pria" hint="Satu baris = satu nama. Kedua mempelai otomatis tampil di bawahnya." :rows="4" />
        </div>
      </template>
    </fieldset>

    <!-- Konsep walimah -->
    <fieldset id="isi-pemberitahuan" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Pemberitahuan / konsep walimah</legend>
      <p v-if="!c.notice"><p class="text-sm text-ink-soft">Pemberitahuan tidak ditampilkan — nyalakan dari <button type="button" class="font-bold text-ink underline underline-offset-2" @click="jump('susunan')">Susunan bagian</button>.</p></p>
      <template v-else>
        <div :class="row">
          <label :class="label">Judul kecil<input name="c-notice-title" v-model="c.notice.title" :class="[input, 'mt-1.5']" /></label>
          <label :class="label">Judul<input name="c-notice-concept" v-model="c.notice.concept" :class="[input, 'mt-1.5']" /></label>
          <label :class="label">Teks Arab<input name="c-notice-arabic" v-model="c.notice.arabic" dir="rtl" lang="ar" :class="[input, 'mt-1.5 font-arabic-text text-lg']" /></label>
          <label :class="label">Transliterasi<input name="c-notice-transliteration" v-model="c.notice.transliteration" :class="[input, 'mt-1.5']" /></label>
        </div>
        <LinesField v-model="c.notice.paragraphs" class="mt-3" label="Paragraf" hint="Satu baris = satu paragraf." :rows="4" />
        <label :class="[label, 'mt-3 max-w-sm']">Judul butir<input name="c-notice-pointsTitle" v-model="c.notice.pointsTitle" :class="[input, 'mt-1.5']" /></label>
        <LinesField v-model="c.notice.points" class="mt-3" label="Butir" hint="Satu baris = satu butir." />
        <label :class="[label, 'mt-3']">Penutup<textarea name="c-notice-closing" v-model="c.notice.closing" rows="2" :class="[input, 'mt-1.5']" /></label>
      </template>
    </fieldset>

    <!-- Adab -->
    <fieldset :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Adab menghadiri walimah</legend>
      <p v-if="!c.etiquette"><p class="text-sm text-ink-soft">Adab menghadiri tidak ditampilkan — nyalakan dari <button type="button" class="font-bold text-ink underline underline-offset-2" @click="jump('susunan')">Susunan bagian</button>.</p></p>
      <template v-else>
        <label :class="[label, 'mt-3 max-w-sm']">Judul<input name="c-etiquette-title" v-model="c.etiquette.title" :class="[input, 'mt-1.5']" /></label>
        <div v-for="(it, i) in c.etiquette.items" :key="i" class="mt-3 flex flex-wrap items-end gap-2">
          <label class="w-44 text-xs font-bold">Ikon
            <select name="it-icon" v-model="it.icon" :class="[input, 'mt-1']"><option v-for="ic in ETIQUETTE_ICONS" :key="ic" :value="ic">{{ ICON_LABEL[ic] }}</option></select>
          </label>
          <label class="min-w-[12rem] flex-1 text-xs font-bold">Teks<input name="it-text" v-model="it.text" :class="[input, 'mt-1']" /></label>
          <label class="flex items-center gap-1.5 pb-3 text-xs font-bold"><input name="it-emphasis" v-model="it.emphasis" type="checkbox" class="accent-ink" /> Tegas</label>
          <button type="button" :class="[btn.ghost, 'mb-2']" @click="c.etiquette.items.splice(i, 1)"><Trash2 class="size-3.5" aria-hidden="true" /><span class="sr-only">Hapus</span></button>
        </div>
        <button v-if="c.etiquette.items.length < 8" type="button" :class="[btn.outline, 'mt-3']" @click="c.etiquette.items.push({ icon: 'utensils', text: '' })"><Plus class="size-4" aria-hidden="true" /> Tambah adab</button>
      </template>
    </fieldset>

    <!-- Gift -->
    <fieldset id="isi-gift" :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Wedding gift (rekening)</legend>
      <p v-if="hidden('gift')" class="mb-3 rounded-lg bg-cream-tint px-3 py-2 text-sm text-ink-soft">Bagian ini sedang <b>disembunyikan</b> — isinya tetap tersimpan. Tampilkan dari <button type="button" class="font-bold text-ink underline underline-offset-2" @click="jump('susunan')">Susunan bagian</button>.</p>
      <template v-if="c.gift">
        <label :class="[label, 'mt-3 max-w-sm']">Judul<input name="c-gift-title" v-model="c.gift.title" :class="[input, 'mt-1.5']" /></label>
        <LinesField v-model="c.gift.lines" class="mt-3" label="Kalimat pengantar" hint="Satu baris = satu paragraf." />
        <div v-for="(acc, i) in c.gift.bankAccounts" :key="i" class="mt-3 grid gap-2 rounded-xl border border-line/60 p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <label class="text-xs font-bold">Bank<input name="acc-bank" v-model="acc.bank" :class="[input, 'mt-1']" /></label>
          <label class="text-xs font-bold">Nomor rekening<input name="acc-accountNumber" v-model="acc.accountNumber" inputmode="numeric" :class="[input, 'mt-1']" /></label>
          <label class="text-xs font-bold">Atas nama<input name="acc-accountName" v-model="acc.accountName" :class="[input, 'mt-1']" /></label>
          <button type="button" :class="[btn.ghost, 'mb-2']" @click="c.gift.bankAccounts.splice(i, 1)"><Trash2 class="size-3.5" aria-hidden="true" /><span class="sr-only">Hapus rekening</span></button>
        </div>
        <button v-if="c.gift.bankAccounts.length < 4" type="button" :class="[btn.outline, 'mt-3']" @click="c.gift.bankAccounts.push({ bank: '', image: '', accountNumber: '', accountName: '' })"><Plus class="size-4" aria-hidden="true" /> Tambah rekening</button>
      </template>
    </fieldset>

    <!-- Musik -->
    <fieldset :class="fieldset">
      <legend class="-ml-1 rounded-full bg-ink px-4 py-1.5 font-display text-[15px] font-bold tracking-wide text-paper shadow-sm">Musik latar</legend>
      <label class="flex items-center gap-2 text-sm font-bold"><input name="tampil-music" type="checkbox" class="accent-ink" :checked="!!c.music" :disabled="!audios.length && !c.music" @change="toggle('music', ($event.target as HTMLInputElement).checked)" /> Putar musik saat undangan dibuka</label>
      <p v-if="!audios.length" class="mt-1 text-xs text-ink-soft">Unggah berkas MP3/M4A di tab Tema & Berkas terlebih dahulu.</p>
      <div v-if="c.music" :class="row">
        <label :class="label">Berkas<select name="c-music-file" v-model="c.music.file" :class="[input, 'mt-1.5']"><option v-for="n in audios" :key="n" :value="n">{{ n }}</option></select></label>
        <label :class="label">Judul (untuk tombol jeda)<input name="c-music-title" v-model="c.music.title" :class="[input, 'mt-1.5']" /></label>
        <label :class="label">Sumber / lisensi (catatan)<input name="c-music-credit" v-model="c.music.credit" :class="[input, 'mt-1.5']" /></label>
      </div>
    </fieldset>

    <div class="sticky bottom-0 z-10 -mx-4 flex items-center gap-3 border-t border-line/50 bg-paper/95 px-4 py-3 backdrop-blur">
      <button type="submit" :class="btn.primary" :disabled="saving">{{ saving ? 'Menyimpan…' : 'Simpan konten' }}</button>
    </div>
  </form>
  <p v-else class="mt-6 text-sm text-ink-soft">Memuat konten…</p>
</template>
