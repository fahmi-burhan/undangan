<!--
  web/src/admin/SectionsEditor.vue — "Susunan bagian" di atas tab Konten: urutan & tampil/sembunyi bagian undangan.
  Pola seperti editor tema Shopify: daftar bagian, pegangan seret (⋮⋮) untuk mengurutkan, tombol naik/turun (ponsel &
  keyboard), ikon mata untuk menyembunyikan, dan tautan "Ubah isi" ke isian bagian itu di bawah.
  Sampul, pembuka & penutup terkunci di tempatnya; penutup punya ikon mata untuk cap "Undangan digital oleh Namla".
  Isi opsional DI DALAM bagian (rangkaian acara, tausiyah, pemberitahuan, adab) tampil sebagai sub-baris berikon mata.
  Ini SATU-SATUNYA tempat mengatur tampil/sembunyi; isian di bawahnya hanya untuk mengubah teks.
  Dipanggil oleh: ContentEditor.vue (v-model = content.layout; emit toggle-part untuk isi opsional di dalam bagian).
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
type Part = 'rundown' | 'speakers' | 'notice' | 'etiquette';
const emit = defineEmits<{ 'toggle-part': [key: Part, on: boolean] }>();

/** Isi opsional di dalam sebuah bagian (null di konten = tidak tampil). */
const PARTS: Partial<Record<SectionKey, { key: Part; label: string }[]>> = {
  acara: [
    { key: 'rundown', label: 'Rangkaian acara' },
    { key: 'speakers', label: 'Pengisi tausiyah' },
  ],
  pemberitahuan: [
    { key: 'notice', label: 'Pemberitahuan / konsep acara' },
    { key: 'etiquette', label: 'Adab menghadiri' },
  ],
};
const partOn = (k: Part) => !!props.content[k];
function toggleCredit() {
  // eslint-disable-next-line vue/no-mutating-props -- objek konten milik ContentEditor, sengaja diubah di tempat
  props.content.hideCredit = !props.content.hideCredit;
}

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
  if (key === 'doa') return !c.prayer || (!c.prayer.arabic.trim() && !c.prayer.translation.trim());
  if (key === 'keluarga') return !c.family || ![...c.family.bride, ...c.family.groom].some((n) => n.trim());
  if (key === 'pemberitahuan') return !c.notice && !c.etiquette;
  if (key === 'gift') return !c.gift || !c.gift.bankAccounts.some((a) => a.bank.trim() && a.accountNumber.trim());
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
        <template v-for="(it, i) in items" :key="it.key">
        <li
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
        <li v-for="part in PARTS[it.key] ?? []" :key="part.key" class="ml-10 flex items-center gap-2 rounded-lg border border-dashed border-line/60 py-1 pl-3 pr-2" :class="it.visible ? '' : 'opacity-50'">
          <span class="text-line" aria-hidden="true">↳</span>
          <p class="min-w-0 flex-1 truncate text-[13px]" :class="partOn(part.key) ? 'text-ink' : 'text-ink-soft line-through decoration-1'">{{ part.label }}</p>
          <button
            type="button"
            :class="[iconBtn, partOn(part.key) ? 'text-ink' : '']"
            :aria-pressed="partOn(part.key)"
            :aria-label="`${partOn(part.key) ? 'Sembunyikan' : 'Tampilkan'} ${part.label}`"
            @click="emit('toggle-part', part.key, !partOn(part.key))"
          >
            <Eye v-if="partOn(part.key)" class="size-4" />
            <EyeOff v-else class="size-4" />
          </button>
        </li>
        </template>
      </ol>

      <div :class="fixedRow"><Lock class="size-4" aria-hidden="true" /> Penutup (logo, nama &amp; tanggal) <span class="ml-auto text-xs">selalu di akhir</span></div>
      <div class="ml-10 flex items-center gap-2 rounded-lg border border-dashed border-line/60 py-1 pl-3 pr-2">
        <span class="text-line" aria-hidden="true">↳</span>
        <p class="min-w-0 flex-1 truncate text-[13px]" :class="content.hideCredit ? 'text-ink-soft line-through decoration-1' : 'text-ink'">Cap “Undangan digital oleh Namla”</p>
        <button
          type="button"
          :class="[iconBtn, content.hideCredit ? '' : 'text-ink']"
          :aria-pressed="!content.hideCredit"
          :aria-label="content.hideCredit ? 'Tampilkan cap pembuat' : 'Sembunyikan cap pembuat'"
          @click="toggleCredit"
        >
          <EyeOff v-if="content.hideCredit" class="size-4" />
          <Eye v-else class="size-4" />
        </button>
      </div>
    </div>
  </div>
</template>
