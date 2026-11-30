<!--
  web/src/admin/SectionsEditor.vue — "Susunan bagian" di atas tab Konten: urutan & tampil/sembunyi bagian undangan.
  Pola seperti editor tema Shopify: daftar bagian, pegangan seret (⋮⋮) untuk mengurutkan, tombol naik/turun (ponsel &
  keyboard), ikon mata untuk menyembunyikan, dan tautan "Ubah isi" ke isian bagian itu di bawah.
  Sampul, pembuka & penutup terkunci di tempatnya. Bagian yang isinya belum ada diberi tanda (tidak akan tampil).
  Dipanggil oleh: ContentEditor.vue (v-model = content.layout).
  Memanggil: shared/sections.ts, lucide-vue-next.
-->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Lock } from 'lucide-vue-next';
import { SECTIONS, resolveLayout } from '../../../shared/sections.ts';
import type { LayoutItem, SectionKey } from '../../../shared/sections.ts';
import type { InvitationContent } from '../../../shared/invitation.ts';

const props = defineProps<{ content: InvitationContent }>();
const layout = defineModel<LayoutItem[] | undefined>({ required: true });

const items = computed(() => resolveLayout(layout.value));

/** Isian di tab Konten untuk tiap bagian (id fieldset). */
const ANCHOR: Partial<Record<SectionKey, string>> = {
  ayat: 'isi-ayat',
  mempelai: 'isi-mempelai',
  doa: 'isi-doa',
  hitung: 'isi-jadwal',
  acara: 'isi-jadwal',
  keluarga: 'isi-keluarga',
  pemberitahuan: 'isi-pemberitahuan',
  gift: 'isi-gift',
};

/** Bagian yang datanya belum ada tidak dirender di undangan (sama dengan aturan di undangan/App.vue). */
function empty(key: SectionKey): boolean {
  const c = props.content;
  if (key === 'doa') return !c.prayer;
  if (key === 'keluarga') return !c.family;
  if (key === 'pemberitahuan') return !c.notice && !c.etiquette;
  if (key === 'gift') return !c.gift;
  return false;
}

function commit(next: LayoutItem[]) {
  layout.value = next.map((x) => ({ key: x.key, visible: x.visible }));
}
function move(from: number, to: number) {
  if (to < 0 || to >= items.value.length || from === to) return;
  const next = [...items.value];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  commit(next);
}
function toggle(i: number) {
  commit(items.value.map((x, j) => (j === i ? { ...x, visible: !x.visible } : x)));
}
function jump(key: SectionKey) {
  const id = ANCHOR[key];
  if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Seret & lepas (mouse). Di layar sentuh, pakai tombol naik/turun.
const dragging = ref<number | null>(null);
const over = ref<number | null>(null);
function onDrop(i: number) {
  if (dragging.value !== null) move(dragging.value, i);
  dragging.value = over.value = null;
}

const fixedRow = 'flex items-center gap-3 rounded-xl border border-dashed border-line/70 px-3 py-2.5 text-sm text-ink-soft';
const iconBtn = 'grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-cream-tint hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent';
</script>

<template>
  <div>
    <p class="text-sm text-ink-soft">
      Seret <GripVertical class="inline size-4 align-text-bottom" aria-hidden="true" /> atau pakai panah untuk mengubah urutan; ikon mata
      menampilkan/menyembunyikan bagian. Perubahan berlaku setelah <b>Simpan konten</b>.
    </p>

    <div class="mt-4 flex flex-col gap-2">
      <div :class="fixedRow"><Lock class="size-4" aria-hidden="true" /> Sampul · Pembuka (judul &amp; nama) <span class="ml-auto text-xs">selalu di awal</span></div>

      <ol class="flex flex-col gap-2" aria-label="Urutan bagian undangan">
        <li
          v-for="(it, i) in items"
          :key="it.key"
          draggable="true"
          class="flex items-center gap-2 rounded-xl border bg-paper px-2 py-2 shadow-sm transition"
          :class="[
            over === i && dragging !== i ? 'border-ink ring-2 ring-ink/15' : 'border-line/60',
            dragging === i ? 'opacity-40' : '',
            it.visible ? '' : 'bg-cream-tint/60',
          ]"
          @dragstart="dragging = i"
          @dragend="dragging = over = null"
          @dragover.prevent="over = i"
          @dragleave="over === i && (over = null)"
          @drop.prevent="onDrop(i)"
        >
          <GripVertical class="size-5 shrink-0 cursor-grab text-line active:cursor-grabbing" aria-hidden="true" />
          <span class="w-5 shrink-0 text-center text-xs font-bold tabular-nums text-ink-soft">{{ i + 1 }}</span>
          <div class="min-w-0 flex-1" :class="it.visible ? '' : 'opacity-55'">
            <p class="truncate text-sm font-bold" :class="it.visible ? 'text-ink' : 'text-ink-soft line-through decoration-1'">{{ SECTIONS[it.key].label }}</p>
            <p class="truncate text-xs text-ink-soft">
              {{ SECTIONS[it.key].hint }}
              <span v-if="empty(it.key)" class="ml-1 rounded-full bg-cream-tint px-2 py-0.5 font-bold text-ink">belum diisi — tidak tampil</span>
            </p>
          </div>
          <button v-if="ANCHOR[it.key]" type="button" class="hidden rounded-lg px-2 py-1 text-xs font-bold text-ink-soft hover:bg-cream-tint hover:text-ink sm:block" @click="jump(it.key)">Ubah isi</button>
          <button type="button" :class="iconBtn" :disabled="i === 0" :aria-label="`Naikkan ${SECTIONS[it.key].label}`" @click="move(i, i - 1)"><ArrowUp class="size-4" /></button>
          <button type="button" :class="iconBtn" :disabled="i === items.length - 1" :aria-label="`Turunkan ${SECTIONS[it.key].label}`" @click="move(i, i + 1)"><ArrowDown class="size-4" /></button>
          <button
            type="button"
            :class="[iconBtn, it.visible ? 'text-ink' : '']"
            :aria-pressed="it.visible"
            :aria-label="`${it.visible ? 'Sembunyikan' : 'Tampilkan'} ${SECTIONS[it.key].label}`"
            :title="it.visible ? 'Tampil — klik untuk menyembunyikan' : 'Tersembunyi — klik untuk menampilkan'"
            @click="toggle(i)"
          >
            <Eye v-if="it.visible" class="size-4" />
            <EyeOff v-else class="size-4" />
          </button>
        </li>
      </ol>

      <div :class="fixedRow"><Lock class="size-4" aria-hidden="true" /> Penutup (logo, nama, tanggal &amp; cap pembuat) <span class="ml-auto text-xs">selalu di akhir</span></div>
    </div>
  </div>
</template>
