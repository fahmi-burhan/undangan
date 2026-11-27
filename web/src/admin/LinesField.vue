<!--
  web/src/admin/LinesField.vue — textarea "satu baris = satu butir" untuk isian berupa daftar teks
  (alamat, baris ayat, paragraf, nama pengisi, dll.). v-model berupa array string.
  Dipanggil oleh: ContentEditor.vue.  Memanggil: —.
-->
<script setup lang="ts">
import { computed } from 'vue';

const model = defineModel<string[]>({ required: true });
const props = withDefaults(defineProps<{ label: string; hint?: string; rows?: number; dir?: 'rtl' | 'ltr'; lang?: string }>(), { rows: 3, dir: 'ltr' });
const id = `lines-${Math.random().toString(36).slice(2, 8)}`;

const text = computed({
  get: () => model.value.join('\n'),
  set: (v: string) => {
    model.value = v.split('\n').map((l) => l.trimEnd()).filter((l, i, all) => l.trim() !== '' || i < all.length - 1);
  },
});
</script>

<template>
  <div>
    <label :for="id" class="block text-sm font-bold">{{ props.label }}</label>
    <p v-if="hint" class="text-xs text-ink-soft">{{ hint }}</p>
    <textarea
      :id="id"
      v-model="text"
      :rows="rows"
      :dir="dir"
      :lang="lang"
      class="mt-1.5 w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-[15px] leading-relaxed outline-none transition focus:border-ink"
      :class="dir === 'rtl' ? 'font-arabic-text text-lg' : ''"
      @blur="text = text.trim()"
    />
  </div>
</template>
