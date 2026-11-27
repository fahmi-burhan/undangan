<!--
  web/src/admin/InvitationsView.vue — beranda panel: semua undangan + angka ringkas (tamu, RSVP, orang hadir),
  dan form BUAT UNDANGAN BARU (alamat/slug, nama panggilan, tema) → berstatus draf dengan konten contoh.
  Dipanggil oleh: AdminApp.vue (#/).
  Memanggil: session.ts (GET/POST /api/admin/invitations, GET /api/admin/themes), shared/date.ts.
-->
<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { CalendarDays, ChevronRight, ExternalLink, Plus } from 'lucide-vue-next';
import { formatLongDate } from '../../../shared/date.ts';
import { api, btn, card, guard, input, STATUS_LABEL } from './session.ts';
import type { Invitation, ThemeInfo } from './session.ts';

const items = ref<Invitation[]>([]);
const loading = ref(true);
const error = ref('');

const badge: Record<string, string> = {
  aktif: 'bg-[#DCEBDD] text-[#24452A]',
  draf: 'bg-cream-tint text-ink',
  arsip: 'bg-[#E4E4E4] text-[#4A4F52]',
  contoh: 'bg-[#DCE5EA] text-[#28414E]',
};

async function load() {
  const r = await guard(() => Promise.all([api<{ items: Invitation[] }>('/api/admin/invitations'), api<{ items: ThemeInfo[] }>('/api/admin/themes')]));
  if (r.ok) [items.value, themes.value] = [r.value[0].items, r.value[1].items];
  else error.value = r.error;
  loading.value = false;
}
onMounted(load);

// ── Buat undangan baru ─────────────────────────────────────────────────────────────────────
const themes = ref<ThemeInfo[]>([]);
const form = reactive({ open: false, groom: '', bride: '', slug: '', theme: 'hydrangea', busy: false, error: '' });
const slugTouched = ref(false);
const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Alamat default: nama-perempuan-nama-laki (mis. zahroh-husein), bisa diubah.
const suggested = computed(() => [toSlug(form.bride), toSlug(form.groom)].filter(Boolean).join('-'));
watch(suggested, (v) => {
  if (!slugTouched.value) form.slug = v;
});

async function create() {
  form.busy = true;
  form.error = '';
  const r = await guard(() =>
    api<{ id: number }>('/api/admin/invitations', { method: 'POST', json: { slug: form.slug, groom: form.groom, bride: form.bride, theme: form.theme } }),
  );
  form.busy = false;
  if (!r.ok) {
    form.error = r.error;
    return;
  }
  window.location.hash = `#/undangan/${r.value.id}`;
}
</script>

<template>
  <section>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl font-bold">Undangan</h1>
        <p class="mt-1 text-sm text-ink-soft">Pilih undangan untuk melihat rekap, mengubah konten, mengelola tamu, dan mengatur RSVP.</p>
      </div>
      <button type="button" :class="btn.primary" @click="form.open = !form.open"><Plus class="size-4" aria-hidden="true" /> Undangan baru</button>
    </div>

    <form v-if="form.open" :class="[card, 'mt-5 p-5']" @submit.prevent="create">
      <p class="font-bold">Buat undangan baru</p>
      <p class="text-sm text-ink-soft">Undangan dibuat berstatus <strong>Draf</strong> dengan teks contoh; lengkapi di tab Konten, lalu aktifkan.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label class="text-sm font-bold">Nama panggilan pria<input name="form-groom" v-model="form.groom" required maxlength="30" :class="[input, 'mt-1.5']" placeholder="Husein" /></label>
        <label class="text-sm font-bold">Nama panggilan wanita<input name="form-bride" v-model="form.bride" required maxlength="30" :class="[input, 'mt-1.5']" placeholder="Zahroh" /></label>
        <label class="text-sm font-bold">
          Alamat undangan
          <span class="mt-1.5 flex items-center rounded-lg border border-line bg-white pl-3 text-ink-soft focus-within:border-ink">
            /<input name="form-slug" v-model="form.slug" required maxlength="60" class="w-full bg-transparent px-1 py-2.5 text-ink outline-none" placeholder="zahroh-husein" @input="slugTouched = true" />
          </span>
        </label>
        <label class="text-sm font-bold">Tema
          <select name="form-theme" v-model="form.theme" :class="[input, 'mt-1.5']"><option v-for="t in themes" :key="t.id" :value="t.id">{{ t.name }}</option></select>
        </label>
      </div>
      <p v-if="form.error" class="mt-2 text-sm font-bold" role="alert">{{ form.error }}</p>
      <button type="submit" :class="[btn.primary, 'mt-4']" :disabled="form.busy">{{ form.busy ? 'Membuat…' : 'Buat undangan' }}</button>
    </form>

    <p v-if="error" class="mt-4 rounded-lg bg-cream-tint px-4 py-3 text-sm font-bold" role="alert">{{ error }}</p>
    <p v-if="loading" class="mt-6 text-sm text-ink-soft">Memuat…</p>

    <ul class="mt-5 grid gap-3 sm:grid-cols-2">
      <li v-for="inv in items" :key="inv.id" :class="[card, 'relative p-5 transition hover:border-ink/50 hover:shadow-sm']">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="truncate font-display text-xl font-bold">{{ inv.title }}</p>
            <p class="truncate text-sm text-ink-soft">/{{ inv.slug }}</p>
          </div>
          <span class="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold" :class="badge[inv.status]">{{ STATUS_LABEL[inv.status] }}</span>
        </div>
        <p v-if="inv.eventDate" class="mt-3 flex items-center gap-1.5 text-sm">
          <CalendarDays class="size-4 text-ink-soft" aria-hidden="true" />{{ formatLongDate(inv.eventDate, inv.timezone) }}
        </p>
        <p v-if="!inv.hasContent" class="mt-3 text-sm font-bold">Konten tidak ada di kode (berkas dihapus?).</p>
        <dl class="mt-4 grid grid-cols-3 gap-2 text-center">
          <div class="rounded-xl bg-[#F6F4EF] py-2">
            <dt class="text-[11px] uppercase tracking-wider text-ink-soft">Tamu</dt>
            <dd class="font-display text-lg font-bold">{{ inv.counts.guests }}</dd>
          </div>
          <div class="rounded-xl bg-[#F6F4EF] py-2">
            <dt class="text-[11px] uppercase tracking-wider text-ink-soft">RSVP</dt>
            <dd class="font-display text-lg font-bold">{{ inv.counts.rsvps }}</dd>
          </div>
          <div class="rounded-xl bg-[#F6F4EF] py-2">
            <dt class="text-[11px] uppercase tracking-wider text-ink-soft">Hadir</dt>
            <dd class="font-display text-lg font-bold">{{ inv.counts.people }}</dd>
          </div>
        </dl>
        <div class="mt-4 flex items-center justify-between gap-2">
          <a :href="`/${inv.slug}`" target="_blank" rel="noopener" class="relative z-10 inline-flex items-center gap-1 text-sm font-bold underline underline-offset-4">
            Buka <ExternalLink class="size-3.5" aria-hidden="true" />
          </a>
          <a :href="`#/undangan/${inv.id}`" class="inline-flex items-center gap-1 text-sm font-bold after:absolute after:inset-0 after:rounded-2xl">
            Kelola <ChevronRight class="size-4" aria-hidden="true" />
          </a>
        </div>
      </li>
    </ul>

  </section>
</template>
