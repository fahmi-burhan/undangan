<!--
  web/src/admin/WaTemplateCard.vue — ubah TEMPLATE PESAN WhatsApp yang dikirim ke tamu (tab Tamu, admin & klien).
  Penanda seperti {nama} dan {tautan} diganti otomatis per tamu; pratinjau langsung di bawahnya.
  Dipanggil oleh: InvitationView.vue.
  Memanggil: session.ts (GET/PUT <base>/wa-template), shared/invitation.ts (fillWaTemplate).
-->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { MessageSquareText, RotateCcw } from 'lucide-vue-next';
import { fillWaTemplate } from '../../../shared/invitation-text.ts';
import { api, btn, card, guard, input } from './session.ts';
import type { Invitation } from './session.ts';

const props = defineProps<{ base: string; inv: Invitation; sampleName?: string; sampleLink?: string }>();
const emit = defineEmits<{ saved: [msg: string]; error: [msg: string] }>();

const open = ref(false);
const template = ref('');
const defaultTemplate = ref('');
const variables = ref<{ key: string; label: string }[]>([]);
const busy = ref(false);
const area = ref<HTMLTextAreaElement | null>(null);

onMounted(async () => {
  const r = await guard(() => api<{ template: string; default: string; variables: { key: string; label: string }[] }>(`${props.base}/wa-template`));
  if (!r.ok) return emit('error', r.error);
  template.value = r.value.template;
  defaultTemplate.value = r.value.default;
  variables.value = r.value.variables;
});

const preview = computed(() =>
  fillWaTemplate(template.value, {
    nama: props.sampleName || 'Bapak Ahmad sekeluarga',
    tautan: props.sampleLink || `${props.inv.url}?to=Bapak%20Ahmad&g=KODE1234`,
    pasangan: props.inv.title,
    acara: 'undangan walimah',
    tanggal: props.inv.eventDate ? new Date(props.inv.eventDate).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: props.inv.timezone }).replace('Minggu', 'Ahad') : '',
    tempat: '',
  }),
);
const missingLink = computed(() => template.value.trim() !== '' && !template.value.includes('{tautan}'));

const token = (key: string) => `{${key}}`;

/** Sisipkan penanda di posisi kursor. */
function insert(key: string) {
  const el = area.value;
  const token = `{${key}}`;
  if (!el) return (template.value += token);
  const [a, b] = [el.selectionStart, el.selectionEnd];
  template.value = template.value.slice(0, a) + token + template.value.slice(b);
  requestAnimationFrame(() => {
    el.focus();
    el.setSelectionRange(a + token.length, a + token.length);
  });
}

async function save() {
  busy.value = true;
  const r = await guard(() => api(`${props.base}/wa-template`, { method: 'PUT', json: { template: template.value } }));
  busy.value = false;
  if (r.ok) emit('saved', 'Template pesan disimpan. Pesan tiap tamu ikut diperbarui.');
  else emit('error', r.error);
}
</script>

<template>
  <div :class="[card, 'p-4']">
    <button type="button" class="flex w-full items-center gap-1.5 text-left font-bold" :aria-expanded="open" @click="open = !open">
      <MessageSquareText class="size-4" aria-hidden="true" /> Template pesan WhatsApp
      <span class="ml-auto text-xs font-normal text-ink-soft">{{ open ? 'Tutup' : 'Ubah' }}</span>
    </button>
    <div v-if="open" class="mt-3 grid gap-4 lg:grid-cols-2">
      <div>
        <label for="wa-template" class="text-sm font-bold">Isi pesan</label>
        <textarea id="wa-template" ref="area" v-model="template" rows="10" maxlength="1500" :class="[input, 'mt-1.5 text-sm leading-relaxed']" />
        <p class="mt-2 text-xs text-ink-soft">Klik penanda untuk menyisipkan — diganti otomatis untuk tiap tamu:</p>
        <div class="mt-1.5 flex flex-wrap gap-1.5">
          <button v-for="v in variables" :key="v.key" type="button" class="rounded-full border border-line bg-white px-2.5 py-1 text-xs hover:border-ink" :title="v.label" @click="insert(v.key)">
            <span v-text="token(v.key)" /> <span class="text-ink-soft">· {{ v.label }}</span>
          </button>
        </div>
        <p v-if="missingLink" class="mt-2 text-xs font-bold" role="alert">Template harus memuat {tautan} agar tamu mendapat tautan undangannya.</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" :class="btn.primary" :disabled="busy || missingLink" @click="save">{{ busy ? 'Menyimpan…' : 'Simpan template' }}</button>
          <button type="button" :class="btn.outline" :disabled="template === defaultTemplate" @click="template = defaultTemplate">
            <RotateCcw class="size-4" aria-hidden="true" /> Kembalikan bawaan
          </button>
        </div>
      </div>
      <div>
        <p class="text-sm font-bold">Pratinjau</p>
        <div class="mt-1.5 rounded-2xl rounded-tl-sm bg-[#DCF8C6] p-4 text-[14px] leading-relaxed text-[#111B21] shadow-sm">
          <p class="whitespace-pre-wrap [overflow-wrap:anywhere]">{{ preview }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
