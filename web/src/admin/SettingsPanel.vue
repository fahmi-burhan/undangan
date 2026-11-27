<!--
  web/src/admin/SettingsPanel.vue — tab "Pengaturan" satu undangan (hanya admin utama):
    status (aktif/draf/arsip/contoh), tanggal tutup RSVP, kuota default, mode ucapan,
    dan AKSES KLIEN: kata sandi halaman kelola /<slug>/admin (buat/ganti/cabut).
  Dipanggil oleh: InvitationView.vue.
  Memanggil: session.ts (PATCH /api/admin/invitations/:id, PUT/DELETE …/client-password).
-->
<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { Check, Copy, KeyRound, ShieldOff, Wand2 } from 'lucide-vue-next';
import { STATUS_HINT, STATUS_LABEL, api, btn, card, copied, copy, guard, input } from './session.ts';
import type { Invitation, Status } from './session.ts';

const props = defineProps<{ inv: Invitation; base: string }>();
const emit = defineEmits<{ saved: [msg: string]; error: [msg: string] }>();

const settings = reactive({ status: 'draf' as Status, closeDate: '', closeTime: '23:59', defaultMaxPax: 2, wishesMode: 'langsung' as 'langsung' | 'moderasi' });
const OFFSETS: Record<string, string> = { WIB: '+07:00', WITA: '+08:00', WIT: '+09:00' };
const busy = ref(false);

function fill() {
  // rsvpCloseAt disimpan dengan offset zona acara, jadi 16 karakter pertama = tanggal & jam lokal acara.
  const local = props.inv.rsvpCloseAt.slice(0, 16);
  Object.assign(settings, {
    status: props.inv.status,
    closeDate: local.slice(0, 10),
    closeTime: local.slice(11, 16),
    defaultMaxPax: props.inv.defaultMaxPax,
    wishesMode: props.inv.wishesMode,
  });
}
watch(() => props.inv, fill, { immediate: true });

async function save() {
  busy.value = true;
  const offset = OFFSETS[props.inv.timezoneLabel] ?? '+07:00';
  const res = await guard(() =>
    api(props.base, {
      method: 'PATCH',
      json: {
        status: settings.status,
        rsvpCloseAt: `${settings.closeDate}T${settings.closeTime.slice(0, 5)}:59${offset}`,
        defaultMaxPax: Number(settings.defaultMaxPax),
        wishesMode: settings.wishesMode,
      },
    }),
  );
  busy.value = false;
  if (res.ok) emit('saved', 'Pengaturan disimpan.');
  else emit('error', res.error);
}

// ── Akses klien ──────────────────────────────────────────────────────────────────────────
const password = ref('');
const shown = ref(''); // kata sandi terakhir yang dibuat, ditampilkan SEKALI untuk diberikan ke klien
// Alamat utama situs (Pengaturan situs), sama dengan tautan tamu.
const kelolaUrl = `${props.inv.url}/admin`;

function generate() {
  // 12 karakter tanpa huruf/angka yang mirip, mudah dibacakan lewat telepon.
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  password.value = Array.from(bytes, (b) => abc[b % abc.length]).join('').replace(/(.{4})(?=.)/g, '$1-');
}

async function setPassword() {
  busy.value = true;
  const res = await guard(() => api(`${props.base}/client-password`, { method: 'PUT', json: { password: password.value } }));
  busy.value = false;
  if (!res.ok) return emit('error', res.error);
  shown.value = password.value;
  password.value = '';
  emit('saved', 'Kata sandi klien disimpan.');
}

async function revoke() {
  if (!window.confirm('Cabut akses klien? Klien tidak bisa masuk lagi sampai kata sandi baru dibuat.')) return;
  const res = await guard(() => api(`${props.base}/client-password`, { method: 'DELETE' }));
  if (!res.ok) return emit('error', res.error);
  shown.value = '';
  emit('saved', 'Akses klien dicabut.');
}

const clientMessage = () =>
  `Assalamu'alaikum. Halaman kelola undangan ${props.inv.title} (lihat RSVP, ucapan & daftar tamu):\n${kelolaUrl}\nKata sandi: ${shown.value}\n\nMohon simpan baik-baik dan jangan dibagikan.`;
</script>

<template>
  <div class="mt-6 grid gap-5 lg:grid-cols-2 lg:items-start">
    <form :class="[card, 'p-5']" @submit.prevent="save">
      <fieldset>
        <legend class="text-sm font-bold">Status undangan</legend>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          <label
            v-for="s in (['aktif', 'draf', 'arsip', 'contoh'] as const)"
            :key="s"
            class="flex cursor-pointer gap-2.5 rounded-xl border p-3 text-sm transition"
            :class="settings.status === s ? 'border-ink bg-cream-tint/50' : 'border-line hover:border-ink/50'"
          >
            <input v-model="settings.status" type="radio" name="status" :value="s" class="mt-1 accent-ink" />
            <span><strong>{{ STATUS_LABEL[s] }}</strong><span class="block text-xs text-ink-soft">{{ STATUS_HINT[s] }}</span></span>
          </label>
        </div>
      </fieldset>

      <p class="mt-5 text-sm font-bold">RSVP ditutup pada ({{ inv.timezoneLabel }})</p>
      <div class="mt-2 flex gap-2">
        <label class="flex-1"><span class="sr-only">Tanggal tutup</span><input name="settings-closeDate" v-model="settings.closeDate" type="date" required :class="input" /></label>
        <label class="w-32"><span class="sr-only">Jam tutup</span><input name="settings-closeTime" v-model="settings.closeTime" type="time" required :class="input" /></label>
      </div>
      <p class="mt-1 text-xs text-ink-soft">Setelah waktu ini form RSVP tertutup otomatis (dicek di server).</p>

      <label class="mt-5 block text-sm font-bold" for="maxpax">Kuota orang untuk tamu tanpa kode</label>
      <input id="maxpax" v-model="settings.defaultMaxPax" type="number" min="1" max="20" :class="[input, 'mt-2 w-28']" />

      <fieldset class="mt-5">
        <legend class="text-sm font-bold">Ucapan tamu</legend>
        <label class="mt-2 flex items-center gap-2 text-sm"><input name="settings-wishesMode" v-model="settings.wishesMode" type="radio" value="langsung" class="accent-ink" /> Langsung tampil (bisa disembunyikan)</label>
        <label class="mt-1 flex items-center gap-2 text-sm"><input name="settings-wishesMode" v-model="settings.wishesMode" type="radio" value="moderasi" class="accent-ink" /> Tunggu persetujuan (admin/klien)</label>
      </fieldset>

      <button type="submit" :class="[btn.primary, 'mt-6']" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan pengaturan' }}</button>
    </form>

    <section :class="[card, 'p-5']" aria-labelledby="akses-klien">
      <h2 id="akses-klien" class="flex items-center gap-2 font-bold"><KeyRound class="size-4" aria-hidden="true" /> Akses klien</h2>
      <p class="mt-1 text-sm text-ink-soft">
        Klien masuk ke <a :href="kelolaUrl" target="_blank" rel="noopener" class="font-bold text-ink underline underline-offset-2">/{{ inv.slug }}/admin</a>
        untuk melihat rekap, RSVP & ucapan, dan mengelola daftar tamu. Klien tidak bisa mengubah konten atau pengaturan.
      </p>
      <p class="mt-3 text-sm">
        Status:
        <strong>{{ inv.hasClientPassword ? 'kata sandi sudah dibuat' : 'belum ada akses' }}</strong>
      </p>

      <form class="mt-4" @submit.prevent="setPassword">
        <label for="client-pass" class="text-sm font-bold">{{ inv.hasClientPassword ? 'Ganti kata sandi' : 'Buat kata sandi' }}</label>
        <div class="mt-2 flex gap-2">
          <input id="client-pass" v-model="password" type="text" minlength="8" maxlength="100" autocomplete="off" placeholder="minimal 8 karakter" :class="[input, 'font-mono']" />
          <button type="button" :class="btn.outline" title="Buat acak" @click="generate"><Wand2 class="size-4" aria-hidden="true" /><span class="sr-only">Buat acak</span></button>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="submit" :class="btn.primary" :disabled="busy || password.length < 8">Simpan kata sandi</button>
          <button v-if="inv.hasClientPassword" type="button" :class="btn.outline" @click="revoke"><ShieldOff class="size-4" aria-hidden="true" /> Cabut akses</button>
        </div>
        <p class="mt-2 text-xs text-ink-soft">Kata sandi disimpan sebagai hash; setelah halaman ini ditutup tidak bisa dilihat lagi. Mengganti kata sandi mengeluarkan klien dari semua perangkat.</p>
      </form>

      <div v-if="shown" class="mt-4 rounded-xl bg-cream-tint/60 p-4 text-sm">
        <p class="font-bold">Berikan ke klien (sekali tampil):</p>
        <p class="mt-1 break-all font-mono">{{ kelolaUrl }}<br />{{ shown }}</p>
        <button type="button" :class="[btn.ghost, 'mt-3']" @click="copy(clientMessage(), 'klien')">
          <Check v-if="copied === 'klien'" class="size-3.5" aria-hidden="true" /><Copy v-else class="size-3.5" aria-hidden="true" />
          {{ copied === 'klien' ? 'Tersalin' : 'Salin pesan untuk klien' }}
        </button>
      </div>
    </section>
  </div>
</template>
