<!--
  web/src/admin/SettingsView.vue — pengaturan situs: nomor WhatsApp admin (tombol "Hubungi Admin" di landing page) dan
  ALAMAT UTAMA SITUS — dasar semua tautan yang dibagikan (tautan tamu, pesan WhatsApp, tautan kelola klien, pratinjau).
  Dipanggil oleh: AdminApp.vue (#/pengaturan).
  Memanggil: session.ts (GET/PUT /api/admin/settings).
  Kata sandi admin TIDAK diubah di sini (disimpan sebagai hash di .env server; ganti lewat `npm run admin:password`).
-->
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Check } from 'lucide-vue-next';
import { api, btn, card, guard, input } from './session.ts';

const whatsapp = ref('');
const saved = ref('');
const siteUrl = ref('');
const siteUrlInput = ref('');
const busy = ref(false);
const error = ref('');
const done = ref(false);

onMounted(async () => {
  const r = await guard(() => api<{ whatsapp: string; siteUrl: string; siteUrlCustom: boolean }>('/api/admin/settings'));
  if (r.ok) {
    whatsapp.value = saved.value = r.value.whatsapp;
    siteUrl.value = siteUrlInput.value = r.value.siteUrl;
  }
});

async function save() {
  busy.value = true;
  error.value = '';
  done.value = false;
  const r = await guard(() =>
    api<{ whatsapp: string; siteUrl: string }>('/api/admin/settings', { method: 'PUT', json: { whatsapp: whatsapp.value, siteUrl: siteUrlInput.value } }),
  );
  busy.value = false;
  if (!r.ok) {
    error.value = r.error;
    return;
  }
  whatsapp.value = saved.value = r.value.whatsapp;
  siteUrl.value = siteUrlInput.value = r.value.siteUrl;
  done.value = true;
}
</script>

<template>
  <section class="max-w-xl">
    <h1 class="font-display text-2xl font-bold">Pengaturan Situs</h1>

    <form :class="[card, 'mt-5 p-5']" @submit.prevent="save">
      <label for="site" class="block text-sm font-bold">Alamat utama situs</label>
      <p class="mt-0.5 text-sm text-ink-soft">
        Dasar semua tautan yang dibagikan: tautan tamu, pesan WhatsApp, tautan kelola klien, dan gambar pratinjau.
        Ganti di sini bila pindah domain (pastikan domain baru sudah mengarah ke server). Kosongkan untuk kembali ke bawaan.
      </p>
      <input id="site" v-model="siteUrlInput" type="url" inputmode="url" placeholder="https://undangan.sahoor.cloud" :class="[input, 'mt-3']" />
      <p class="mt-1 text-xs text-ink-soft">Dipakai sekarang: <strong class="text-ink">{{ siteUrl }}</strong> · contoh tautan tamu: {{ siteUrl }}/zahroh-husein?to=Nama&amp;g=KODE</p>

      <label for="wa" class="mt-6 block text-sm font-bold">Nomor WhatsApp admin</label>
      <p class="mt-0.5 text-sm text-ink-soft">Dipakai tombol "Hubungi Admin" di landing page. Boleh ditulis 08… atau 628…</p>
      <input id="wa" v-model="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="6281234567890" :class="[input, 'mt-3']" />
      <p v-if="error" class="mt-2 text-sm font-bold" role="alert">{{ error }}</p>
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" :class="btn.primary" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan' }}</button>
        <span v-if="done" class="inline-flex items-center gap-1 text-sm font-bold"><Check class="size-4" aria-hidden="true" /> Tersimpan</span>
        <a v-if="saved" :href="`https://wa.me/${saved}`" target="_blank" rel="noopener" class="text-sm underline underline-offset-4">Uji tautan wa.me/{{ saved }}</a>
      </div>
      <p v-if="!saved" class="mt-3 text-sm text-ink-soft">Selama kosong, tombol di landing page memberi tahu pengunjung bahwa nomor belum tersedia.</p>
    </form>

    <div :class="[card, 'mt-4 p-5 text-sm leading-relaxed text-ink-soft']">
      <p class="font-bold text-ink">Kata sandi admin</p>
      <p class="mt-1">Disimpan sebagai hash di berkas <code>.env</code> server. Untuk menggantinya jalankan <code>npm run admin:password</code> di server lalu muat ulang aplikasi.</p>
    </div>
  </section>
</template>
