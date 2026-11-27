<!--
  web/src/admin/InvitationView.vue — kelola SATU undangan. Dipakai admin utama DAN klien (prop `client`).
    Rekap         hadir/tidak/ragu, perkiraan orang per sesi, progres tamu berkode
    RSVP          daftar jawaban + ucapan; sembunyikan/tampilkan ucapan; hapus (mis. data uji)
    Tamu          tambah satu / tambah banyak (tempel daftar), ubah, hapus, salin tautan & pesan WhatsApp,
                  ubah template pesan WhatsApp (WaTemplateCard)
    ── hanya admin utama ──
    Konten        semua teks undangan (ContentEditor)
    Tema & Berkas pilihan tema, unggah logo/musik/foto/referensi, gambar pratinjau (ThemeFilesPanel)
    Pengaturan    status, tutup RSVP, kuota, mode ucapan, akses klien (SettingsPanel)
  Dipanggil oleh: admin/AdminApp.vue (#/undangan/<id>), kelola/ClientApp.vue.
  Memanggil: session.ts (API `base`: /api/admin/invitations/:id atau /api/kelola/:slug), shared/date.ts.
  Semua data di sini bersifat pribadi; hanya bisa diakses dengan sesi yang valid.
-->
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ArrowLeft, Check, Copy, Download, ExternalLink, Pencil, RefreshCw, Send, Trash2, UserPlus, Users, X } from 'lucide-vue-next';
import { formatDateTime } from '../../../shared/date.ts';
import { ATTENDANCE_LABEL, STATUS_LABEL, api, btn, card, copied, copy, guard, input } from './session.ts';
import type { Guest, Invitation, Rsvp, Summary } from './session.ts';
import ContentEditor from './ContentEditor.vue';
import ThemeFilesPanel from './ThemeFilesPanel.vue';
import SettingsPanel from './SettingsPanel.vue';
import WaTemplateCard from './WaTemplateCard.vue';

const props = defineProps<{ base: string; client?: boolean }>();

const inv = ref<Invitation | null>(null);
const summary = ref<Summary | null>(null);
const rsvps = ref<Rsvp[]>([]);
const guests = ref<Guest[]>([]);
const tab = ref<'rekap' | 'rsvp' | 'tamu' | 'konten' | 'tema' | 'atur'>('rekap');
const query = ref('');
const loading = ref(false);
const error = ref('');
const notice = ref('');

const base = computed(() => props.base);
const when = (iso: string) => formatDateTime(iso, inv.value?.timezone ?? 'Asia/Jakarta', inv.value?.timezoneLabel ?? 'WIB');
const sessionName = (k: string) => inv.value?.sessions.find((s) => s.key === k)?.label ?? k;

function flash(msg: string) {
  notice.value = msg;
  setTimeout(() => (notice.value === msg ? (notice.value = '') : null), 2500);
}

async function loadAll() {
  loading.value = true;
  error.value = '';
  const r = await guard(() =>
    Promise.all([
      api<{ invitation: Invitation; summary: Summary }>(base.value),
      api<{ items: Rsvp[] }>(`${base.value}/rsvps`),
      api<{ items: Guest[] }>(`${base.value}/guests`),
    ]),
  );
  loading.value = false;
  if (!r.ok) {
    error.value = r.error;
    return;
  }
  const [d, rs, gs] = r.value;
  inv.value = d.invitation;
  summary.value = d.summary;
  rsvps.value = rs.items;
  guests.value = gs.items;
}
onMounted(loadAll);

// ── RSVP ──────────────────────────────────────────────────────────────────────────────────
const filteredRsvps = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? rsvps.value.filter((r) => r.name.toLowerCase().includes(q) || r.message.toLowerCase().includes(q)) : rsvps.value;
});

async function toggleHidden(r: Rsvp) {
  const res = await guard(() => api(`${base.value}/rsvps/${r.id}`, { method: 'PATCH', json: { hidden: !r.hidden } }));
  if (res.ok) r.hidden = !r.hidden;
  else error.value = res.error;
}

async function removeRsvp(r: Rsvp) {
  if (!window.confirm(`Hapus RSVP "${r.name}"? Jawaban & ucapannya hilang permanen.`)) return;
  const res = await guard(() => api(`${base.value}/rsvps/${r.id}`, { method: 'DELETE' }));
  if (!res.ok) {
    error.value = res.error;
    return;
  }
  flash('RSVP dihapus.');
  await loadAll();
}

// ── Tamu ──────────────────────────────────────────────────────────────────────────────────
const filteredGuests = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? guests.value.filter((g) => g.name.toLowerCase().includes(q) || g.code.toLowerCase().includes(q)) : guests.value;
});
const newGuest = reactive({ name: '', maxPax: 2 });
const bulk = reactive({ open: false, text: '', result: '' });
const editing = reactive({ id: 0, name: '', maxPax: 1 });
const busy = ref(false);

async function addGuest() {
  busy.value = true;
  const res = await guard(() => api(`${base.value}/guests`, { method: 'POST', json: { name: newGuest.name, maxPax: Number(newGuest.maxPax) } }));
  busy.value = false;
  if (!res.ok) {
    error.value = res.error;
    return;
  }
  error.value = '';
  newGuest.name = '';
  flash('Tamu ditambahkan.');
  await loadAll();
}

async function importBulk() {
  busy.value = true;
  const res = await guard(() =>
    api<{ added: number; updated: number; skipped: string[] }>(`${base.value}/guests/import`, { method: 'POST', json: { text: bulk.text } }),
  );
  busy.value = false;
  if (!res.ok) {
    error.value = res.error;
    return;
  }
  const { added, updated, skipped } = res.value;
  bulk.result = `${added} tamu baru, ${updated} diperbarui${skipped.length ? `, ${skipped.length} dilewati: ${skipped.join('; ')}` : ''}.`;
  if (!skipped.length) bulk.text = '';
  await loadAll();
}

function startEdit(g: Guest) {
  Object.assign(editing, { id: g.id, name: g.name, maxPax: g.maxPax });
}

async function saveEdit() {
  const res = await guard(() =>
    api(`${base.value}/guests/${editing.id}`, { method: 'PATCH', json: { name: editing.name, maxPax: Number(editing.maxPax) } }),
  );
  if (!res.ok) {
    error.value = res.error;
    return;
  }
  editing.id = 0;
  flash('Tamu diperbarui.');
  await loadAll();
}

async function removeGuest(g: Guest) {
  const extra = g.attendance ? ' RSVP-nya tetap tersimpan (tanpa kode).' : '';
  if (!window.confirm(`Hapus tamu "${g.name}"? Tautan personalnya tidak berlaku lagi.${extra}`)) return;
  const res = await guard(() => api(`${base.value}/guests/${g.id}`, { method: 'DELETE' }));
  if (!res.ok) {
    error.value = res.error;
    return;
  }
  flash('Tamu dihapus.');
  await loadAll();
}

const tabs = computed(() => {
  const all = [
    { k: 'rekap', l: 'Rekap' },
    { k: 'rsvp', l: `RSVP & Ucapan (${rsvps.value.length})` },
    { k: 'tamu', l: `Tamu (${guests.value.length})` },
  ] as { k: typeof tab.value; l: string }[];
  if (!props.client) all.push({ k: 'konten', l: 'Konten' }, { k: 'tema', l: 'Tema & Berkas' }, { k: 'atur', l: 'Pengaturan' });
  return all;
});
</script>

<template>
  <section>
    <a v-if="!client" href="#/" class="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-ink">
      <ArrowLeft class="size-4" aria-hidden="true" /> Semua undangan
    </a>

    <p v-if="!inv && loading" class="mt-6 text-sm text-ink-soft">Memuat…</p>
    <p v-if="error" class="mt-4 rounded-lg bg-cream-tint px-4 py-3 text-sm font-bold" role="alert">{{ error }}</p>
    <p v-if="notice" class="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper shadow-lg" role="status">
      {{ notice }}
    </p>

    <template v-if="inv">
      <header class="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0">
          <h1 class="font-display text-2xl font-bold">{{ inv.title }}</h1>
          <p class="text-sm text-ink-soft">
            <span class="font-bold text-ink">{{ STATUS_LABEL[inv.status] }}</span> · Tema {{ inv.themeName }} ·
            RSVP {{ summary?.open ? 'dibuka' : 'ditutup' }} sampai {{ inv.rsvpCloseLabel }}
          </p>
          <p class="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span class="text-ink-soft">Tautan undangan:</span>
            <span class="break-all font-bold">{{ inv.url }}</span>
            <button type="button" :class="btn.ghost" @click="copy(inv.url, 'utama')">
              <Check v-if="copied === 'utama'" class="size-3.5" aria-hidden="true" /><Copy v-else class="size-3.5" aria-hidden="true" />
              {{ copied === 'utama' ? 'Tersalin' : 'Salin' }}
            </button>
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a :href="`/${inv.slug}`" target="_blank" rel="noopener" :class="btn.outline"><ExternalLink class="size-4" aria-hidden="true" /> Buka</a>
          <a :href="`${base}/export.csv`" :class="btn.primary"><Download class="size-4" aria-hidden="true" /> CSV</a>
          <button type="button" :class="btn.outline" @click="loadAll" aria-label="Muat ulang">
            <RefreshCw class="size-4" :class="loading ? 'animate-spin' : ''" aria-hidden="true" />
          </button>
        </div>
      </header>

      <nav class="mt-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line/60" aria-label="Bagian undangan">
        <button
          v-for="t in tabs"
          :key="t.k"
          type="button"
          class="-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-bold"
          :class="tab === t.k ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink'"
          :aria-current="tab === t.k ? 'page' : undefined"
          @click="(tab = t.k), (query = '')"
        >{{ t.l }}</button>
      </nav>

      <!-- REKAP -->
      <div v-if="tab === 'rekap' && summary" class="mt-6">
        <div class="grid gap-3 sm:grid-cols-3">
          <div v-for="k in (['hadir', 'ragu', 'tidak'] as const)" :key="k" :class="[card, 'p-5']">
            <p class="text-sm text-ink-soft">{{ ATTENDANCE_LABEL[k] }}</p>
            <p class="mt-1 font-display text-3xl font-bold">{{ summary.attendance[k].responses }} <span class="text-base font-normal text-ink-soft">RSVP</span></p>
            <p v-if="k !== 'tidak'" class="text-sm">{{ summary.attendance[k].people }} orang</p>
          </div>
        </div>

        <h2 class="mt-8 font-display text-lg font-bold">Perkiraan tamu per sesi</h2>
        <div :class="[card, 'mt-3 overflow-x-auto']">
          <table class="w-full text-left text-sm">
            <thead class="bg-cream-tint/60">
              <tr>
                <th class="px-4 py-3">Sesi</th>
                <th class="px-4 py-3">Pasti hadir</th>
                <th class="px-4 py-3">Belum pasti</th>
                <th class="px-4 py-3">Maksimal</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in summary.sessions" :key="s.key" class="border-t border-line/40">
                <td class="px-4 py-3 font-bold">{{ s.label }}</td>
                <td class="px-4 py-3">{{ s.confirmedPeople }} orang <span class="text-ink-soft">({{ s.confirmedResponses }} RSVP)</span></td>
                <td class="px-4 py-3">{{ s.tentativePeople }} orang <span class="text-ink-soft">({{ s.tentativeResponses }} RSVP)</span></td>
                <td class="px-4 py-3 font-bold">{{ s.confirmedPeople + s.tentativePeople }} orang</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <p :class="[card, 'p-4']">
            Tamu berkode: <strong>{{ summary.guests.responded }}</strong> dari <strong>{{ summary.guests.invited }}</strong> sudah menjawab.
          </p>
          <p :class="[card, 'p-4']">Kiriman spam yang ditolak: <strong>{{ summary.spam }}</strong></p>
        </div>
      </div>

      <!-- RSVP -->
      <div v-if="tab === 'rsvp'" class="mt-6">
        <label for="cari-rsvp" class="sr-only">Cari nama atau ucapan</label>
        <input id="cari-rsvp" v-model="query" type="search" placeholder="Cari nama atau ucapan…" :class="[input, 'sm:max-w-sm']" />
        <p v-if="!filteredRsvps.length" class="mt-6 text-sm text-ink-soft">Belum ada RSVP.</p>
        <ul class="mt-4 flex flex-col gap-3">
          <li v-for="r in filteredRsvps" :key="r.id" :class="[card, 'p-4']">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <p class="font-bold [overflow-wrap:anywhere]">
                {{ r.name }} <span v-if="r.guestCode" class="ml-1 rounded bg-cream-tint px-1.5 py-0.5 text-xs font-normal">{{ r.guestCode }}</span>
              </p>
              <p class="text-xs text-ink-soft">{{ when(r.updatedAt) }}</p>
            </div>
            <p class="mt-1 text-sm">
              <strong>{{ ATTENDANCE_LABEL[r.attendance] }}</strong>
              <template v-if="r.attendance !== 'tidak'"> · {{ r.pax }} orang · {{ r.sessions.map(sessionName).join(' & ') }}</template>
            </p>
            <p v-if="r.message" class="mt-2 whitespace-pre-line text-sm [overflow-wrap:anywhere]" :class="r.hidden ? 'text-ink-soft line-through' : ''">{{ r.message }}</p>
            <div class="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
              <template v-if="r.message">
                <span>{{ !r.showMessage ? 'Tamu memilih tidak dipublikasikan' : r.hidden ? 'Disembunyikan dari dinding' : 'Tampil di dinding ucapan' }}</span>
                <button v-if="r.showMessage" type="button" class="font-bold text-ink underline underline-offset-2" @click="toggleHidden(r)">
                  {{ r.hidden ? 'Tampilkan' : 'Sembunyikan' }}
                </button>
              </template>
              <button type="button" class="ml-auto inline-flex items-center gap-1 font-bold text-ink hover:underline" @click="removeRsvp(r)">
                <Trash2 class="size-3.5" aria-hidden="true" /> Hapus
              </button>
            </div>
          </li>
        </ul>
      </div>

      <!-- TAMU -->
      <div v-if="tab === 'tamu'" class="mt-6">
        <div class="grid gap-3 lg:grid-cols-2">
          <form :class="[card, 'p-4']" @submit.prevent="addGuest">
            <p class="flex items-center gap-1.5 font-bold"><UserPlus class="size-4" aria-hidden="true" /> Tambah tamu</p>
            <div class="mt-3 flex gap-2">
              <label class="min-w-0 flex-1">
                <span class="sr-only">Nama tamu</span>
                <input name="newGuest-name" v-model="newGuest.name" required maxlength="60" placeholder="Nama tamu (mis. Bapak Ahmad sekeluarga)" :class="input" />
              </label>
              <label class="w-24">
                <span class="sr-only">Kuota orang</span>
                <input name="newGuest-maxPax" v-model="newGuest.maxPax" type="number" min="1" max="20" required :class="input" title="Kuota orang" />
              </label>
            </div>
            <button type="submit" :class="[btn.primary, 'mt-3']" :disabled="busy || !newGuest.name.trim()">Tambah</button>
          </form>

          <div :class="[card, 'p-4']">
            <button type="button" class="flex w-full items-center gap-1.5 text-left font-bold" :aria-expanded="bulk.open" @click="bulk.open = !bulk.open">
              <Users class="size-4" aria-hidden="true" /> Tambah banyak sekaligus
              <span class="ml-auto text-xs font-normal text-ink-soft">{{ bulk.open ? 'Tutup' : 'Buka' }}</span>
            </button>
            <template v-if="bulk.open">
              <p class="mt-2 text-sm text-ink-soft">
                Satu tamu per baris: <code>Nama</code> atau <code>Nama,kuota</code>. Nama berkoma diberi tanda kutip:
                <code>"Bu Ani, S.Pd.",2</code>. Tamu yang sudah ada hanya diperbarui kuotanya.
              </p>
              <label for="bulk" class="sr-only">Daftar tamu</label>
              <textarea id="bulk" v-model="bulk.text" rows="6" :class="[input, 'mt-2 font-mono text-sm']" placeholder="Keluarga Pak RT,5&#10;Ustadz Fulan,2&#10;Teman Kantor" />
              <button type="button" :class="[btn.primary, 'mt-2']" :disabled="busy || !bulk.text.trim()" @click="importBulk">Simpan daftar</button>
              <p v-if="bulk.result" class="mt-2 text-sm" role="status">{{ bulk.result }}</p>
            </template>
          </div>
        </div>

        <WaTemplateCard
          class="mt-3"
          :base="base"
          :inv="inv"
          :sample-name="guests[0]?.name"
          :sample-link="guests[0]?.link"
          @saved="(m) => (flash(m), loadAll())"
          @error="(m) => (error = m)"
        />

        <label for="cari-tamu" class="sr-only">Cari tamu</label>
        <input id="cari-tamu" v-model="query" type="search" placeholder="Cari nama atau kode…" :class="[input, 'mt-5 sm:max-w-sm']" />
        <p v-if="!guests.length" class="mt-4 text-sm text-ink-soft">Belum ada tamu. Tamu tanpa kode tetap bisa RSVP lewat tautan umum.</p>

        <ul class="mt-4 flex flex-col gap-3">
          <li v-for="g in filteredGuests" :key="g.id" :class="[card, 'p-4']">
            <form v-if="editing.id === g.id" class="flex flex-wrap items-end gap-2" @submit.prevent="saveEdit">
              <label class="min-w-[12rem] flex-1 text-xs font-bold">Nama<input name="editing-name" v-model="editing.name" required maxlength="60" :class="[input, 'mt-1']" /></label>
              <label class="w-24 text-xs font-bold">Kuota<input name="editing-maxPax" v-model="editing.maxPax" type="number" min="1" max="20" :class="[input, 'mt-1']" /></label>
              <button type="submit" :class="btn.primary"><Check class="size-4" aria-hidden="true" /> Simpan</button>
              <button type="button" :class="btn.outline" @click="editing.id = 0"><X class="size-4" aria-hidden="true" /> Batal</button>
            </form>
            <template v-else>
              <div class="flex flex-wrap items-baseline justify-between gap-2">
                <p class="font-bold [overflow-wrap:anywhere]">{{ g.name }}</p>
                <p class="text-xs text-ink-soft">{{ g.code }} · maks {{ g.maxPax }} orang</p>
              </div>
              <p class="mt-1 text-sm">
                {{ g.attendance ? `${ATTENDANCE_LABEL[g.attendance]}${g.attendance !== 'tidak' ? ` · ${g.pax} orang` : ''}` : 'Belum menjawab' }}
              </p>
              <p class="mt-2 truncate text-xs text-ink-soft">{{ g.link }}</p>
              <div class="mt-3 flex flex-wrap gap-2">
                <button type="button" :class="btn.ghost" @click="copy(g.link, `l${g.id}`)">
                  <Check v-if="copied === `l${g.id}`" class="size-3.5" aria-hidden="true" /><Copy v-else class="size-3.5" aria-hidden="true" />
                  {{ copied === `l${g.id}` ? 'Tersalin' : 'Salin tautan' }}
                </button>
                <button type="button" :class="btn.ghost" @click="copy(g.whatsappText, `w${g.id}`)">
                  <Check v-if="copied === `w${g.id}`" class="size-3.5" aria-hidden="true" /><Copy v-else class="size-3.5" aria-hidden="true" />
                  {{ copied === `w${g.id}` ? 'Tersalin' : 'Salin pesan' }}
                </button>
                <a :href="`https://wa.me/?text=${encodeURIComponent(g.whatsappText)}`" target="_blank" rel="noopener noreferrer" :class="[btn.ghost, '!border-ink bg-ink !text-paper']">
                  <Send class="size-3.5" aria-hidden="true" /> WhatsApp
                </a>
                <button type="button" :class="[btn.ghost, 'ml-auto']" @click="startEdit(g)"><Pencil class="size-3.5" aria-hidden="true" /> Ubah</button>
                <button type="button" :class="btn.ghost" @click="removeGuest(g)"><Trash2 class="size-3.5" aria-hidden="true" /> Hapus</button>
              </div>
            </template>
          </li>
        </ul>
      </div>

      <!-- Khusus admin utama -->
      <ContentEditor v-if="!client && tab === 'konten'" :base="base" @saved="(m) => (flash(m), loadAll())" @error="(m) => (error = m)" />
      <ThemeFilesPanel v-if="!client && tab === 'tema'" :inv="inv" :base="base" @saved="(m) => (flash(m), loadAll())" @error="(m) => (error = m)" />
      <SettingsPanel v-if="!client && tab === 'atur'" :inv="inv" :base="base" @saved="(m) => (flash(m), loadAll())" @error="(m) => (error = m)" />
    </template>
  </section>
</template>
