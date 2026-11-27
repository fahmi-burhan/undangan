<!--
  web/src/admin/ThemeFilesPanel.vue — tab "Tema & Berkas" satu undangan (hanya admin utama):
    1. Pilih TEMA desain (katalog shared/themes.ts) + tautan pratinjau tiap tema.
    2. Berkas PUBLIK (logo, musik, foto) → tampil di undangan lewat /files/<slug>/<nama>.
    3. Berkas REFERENSI dari klien (foto, video, catatan) → pribadi, hanya bisa diunduh admin.
    4. Gambar pratinjau WhatsApp (og.jpg) dibuat dari konten + tema.
  Dipanggil oleh: InvitationView.vue.
  Memanggil: session.ts (GET /api/admin/themes, …/files, PUT/DELETE …/files/:kind/:name, POST …/og, PATCH …).
-->
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Download, ExternalLink, ImageIcon, Lock, Music, Trash2, Upload } from 'lucide-vue-next';
import { api, btn, card, formatBytes, guard } from './session.ts';
import type { FileInfo, Invitation, ThemeInfo } from './session.ts';
import { ApiError } from '../lib/api.ts';

const props = defineProps<{ inv: Invitation; base: string }>();
const emit = defineEmits<{ saved: [msg: string]; error: [msg: string] }>();

const themes = ref<ThemeInfo[]>([]);
const publik = ref<FileInfo[]>([]);
const referensi = ref<FileInfo[]>([]);
const uploading = ref('');

async function load() {
  const r = await guard(() =>
    Promise.all([api<{ items: ThemeInfo[] }>('/api/admin/themes'), api<{ publik: FileInfo[]; referensi: FileInfo[] }>(`${props.base}/files`)]),
  );
  if (!r.ok) return emit('error', r.error);
  themes.value = r.value[0].items;
  publik.value = r.value[1].publik;
  referensi.value = r.value[1].referensi;
}
onMounted(load);

async function chooseTheme(id: string) {
  if (id === props.inv.theme) return;
  const r = await guard(() => api(props.base, { method: 'PATCH', json: { theme: id } }));
  if (r.ok) emit('saved', 'Tema diganti. Buat ulang gambar pratinjau bila perlu.');
  else emit('error', r.error);
}

/** Unggah satu per satu (body mentah, bukan JSON) — server menyimpannya secara streaming. */
async function upload(kind: 'publik' | 'referensi', e: Event) {
  const input = e.target as HTMLInputElement;
  const list = Array.from(input.files ?? []);
  for (const f of list) {
    uploading.value = `${f.name} (${formatBytes(f.size)})…`;
    try {
      const res = await fetch(`${props.base}/files/${kind}/${encodeURIComponent(f.name)}`, {
        method: 'PUT',
        body: f,
        headers: { 'Content-Type': 'application/octet-stream' },
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new ApiError(data?.error ?? `Gagal mengunggah (kode ${res.status}).`, res.status, data);
    } catch (err) {
      emit('error', `${f.name}: ${(err as Error).message}`);
    }
  }
  uploading.value = '';
  input.value = '';
  await load();
  if (list.length) emit('saved', `${list.length} berkas diunggah.`);
}

async function remove(kind: 'publik' | 'referensi', f: FileInfo) {
  if (!window.confirm(`Hapus ${f.name}?`)) return;
  const r = await guard(() => api(`${props.base}/files/${kind}/${encodeURIComponent(f.name)}`, { method: 'DELETE' }));
  if (!r.ok) return emit('error', r.error);
  await load();
}

async function makeOg() {
  const r = await guard(() => api(`${props.base}/og`, { method: 'POST' }));
  if (!r.ok) return emit('error', r.error);
  await load();
  emit('saved', 'Gambar pratinjau WhatsApp dibuat.');
}

const isImage = (n: string) => /\.(png|jpe?g|webp|gif)$/i.test(n);
const isAudio = (n: string) => /\.(mp3|m4a|ogg|weba|wav|aac)$/i.test(n);
const ogUrl = () => publik.value.find((f) => f.name === 'og.jpg')?.url;
</script>

<template>
  <div class="mt-6 flex flex-col gap-5">
    <!-- Tema -->
    <section :class="[card, 'p-5']" aria-labelledby="judul-tema">
      <h2 id="judul-tema" class="font-bold">Tema desain</h2>
      <p class="mt-1 text-sm text-ink-soft">Tata letak sama; warna bunga, ornamen, dan nada latar berbeda. Klik "Pratinjau" untuk melihat undangan ini dengan tema tersebut.</p>
      <ul class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <li
          v-for="t in themes"
          :key="t.id"
          class="flex flex-col rounded-xl border p-3 transition"
          :class="t.id === inv.theme ? 'border-ink bg-cream-tint/40' : 'border-line hover:border-ink/50'"
        >
          <div class="flex h-9 overflow-hidden rounded-lg ring-1 ring-ink/10" aria-hidden="true">
            <span v-for="c in t.colors" :key="c" class="flex-1" :style="{ background: c }" />
          </div>
          <p class="mt-2 font-bold">{{ t.name }}</p>
          <p class="flex-1 text-xs text-ink-soft">{{ t.description }}</p>
          <div class="mt-3 flex items-center gap-2">
            <button type="button" :class="t.id === inv.theme ? btn.primary : btn.outline" class="!px-3 !py-1.5 text-xs" :disabled="t.id === inv.theme" @click="chooseTheme(t.id)">
              {{ t.id === inv.theme ? 'Dipakai' : 'Pakai' }}
            </button>
            <a :href="`/${inv.slug}?tema=${t.id}`" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-2">
              Pratinjau <ExternalLink class="size-3" aria-hidden="true" />
            </a>
          </div>
        </li>
      </ul>
    </section>

    <div class="grid gap-5 lg:grid-cols-2 lg:items-start">
      <!-- Berkas publik -->
      <section :class="[card, 'p-5']" aria-labelledby="judul-publik">
        <h2 id="judul-publik" class="flex items-center gap-2 font-bold"><ImageIcon class="size-4" aria-hidden="true" /> Berkas undangan (publik)</h2>
        <p class="mt-1 text-sm text-ink-soft">Logo (PNG transparan), musik (MP3/M4A), foto. Pilih mana yang dipakai di tab <strong>Konten</strong>. Maks 15 MB per berkas.</p>
        <label :class="[btn.primary, 'mt-3 cursor-pointer']">
          <Upload class="size-4" aria-hidden="true" /> Unggah berkas
          <input name="unggah-publik" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,audio/*" class="sr-only" @change="upload('publik', $event)" />
        </label>
        <p v-if="uploading" class="mt-2 text-sm" role="status">Mengunggah {{ uploading }}</p>
        <ul class="mt-4 divide-y divide-line/40">
          <li v-for="f in publik" :key="f.name" class="flex items-center gap-3 py-2.5">
            <img v-if="isImage(f.name)" :src="f.url" alt="" class="size-11 shrink-0 rounded-lg bg-cream-tint object-contain" loading="lazy" />
            <span v-else class="grid size-11 shrink-0 place-items-center rounded-lg bg-cream-tint"><Music v-if="isAudio(f.name)" class="size-5" aria-hidden="true" /></span>
            <div class="min-w-0 flex-1">
              <a :href="f.url" target="_blank" rel="noopener" class="block truncate text-sm font-bold hover:underline">{{ f.name }}</a>
              <p class="text-xs text-ink-soft">{{ formatBytes(f.size) }}</p>
            </div>
            <button type="button" :class="btn.ghost" @click="remove('publik', f)"><Trash2 class="size-3.5" aria-hidden="true" /><span class="sr-only">Hapus {{ f.name }}</span></button>
          </li>
          <li v-if="!publik.length" class="py-3 text-sm text-ink-soft">Belum ada berkas.</li>
        </ul>
      </section>

      <!-- Referensi -->
      <section :class="[card, 'p-5']" aria-labelledby="judul-referensi">
        <h2 id="judul-referensi" class="flex items-center gap-2 font-bold"><Lock class="size-4" aria-hidden="true" /> Referensi dari klien (pribadi)</h2>
        <p class="mt-1 text-sm text-ink-soft">Foto, video, contoh desain, catatan revisi. Tidak tampil di undangan; hanya admin yang bisa mengunduh. Maks 200 MB per berkas.</p>
        <label :class="[btn.outline, 'mt-3 cursor-pointer']">
          <Upload class="size-4" aria-hidden="true" /> Unggah referensi
          <input name="unggah-referensi" type="file" multiple class="sr-only" @change="upload('referensi', $event)" />
        </label>
        <ul class="mt-4 divide-y divide-line/40">
          <li v-for="f in referensi" :key="f.name" class="flex items-center gap-3 py-2.5">
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-bold">{{ f.name }}</p>
              <p class="text-xs text-ink-soft">{{ formatBytes(f.size) }}</p>
            </div>
            <a :href="`${base}/files/referensi/${encodeURIComponent(f.name)}`" :class="btn.ghost"><Download class="size-3.5" aria-hidden="true" /><span class="sr-only">Unduh {{ f.name }}</span></a>
            <button type="button" :class="btn.ghost" @click="remove('referensi', f)"><Trash2 class="size-3.5" aria-hidden="true" /><span class="sr-only">Hapus {{ f.name }}</span></button>
          </li>
          <li v-if="!referensi.length" class="py-3 text-sm text-ink-soft">Belum ada referensi.</li>
        </ul>
      </section>
    </div>

    <!-- OG -->
    <section :class="[card, 'flex flex-col gap-4 p-5 sm:flex-row sm:items-center']" aria-labelledby="judul-og">
      <img v-if="ogUrl()" :src="`${ogUrl()}?v=${Date.now()}`" alt="Gambar pratinjau WhatsApp saat ini" class="w-full max-w-[300px] rounded-lg ring-1 ring-ink/10" />
      <div>
        <h2 id="judul-og" class="font-bold">Gambar pratinjau WhatsApp</h2>
        <p class="mt-1 text-sm text-ink-soft">Dibuat dari nama, tanggal, tempat, dan tema. Buat ulang setelah mengubah konten atau tema.</p>
        <button type="button" :class="[btn.outline, 'mt-3']" @click="makeOg">{{ ogUrl() ? 'Buat ulang' : 'Buat gambar' }}</button>
      </div>
    </section>
  </div>
</template>
