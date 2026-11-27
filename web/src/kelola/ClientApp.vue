<!--
  web/src/kelola/ClientApp.vue — halaman kelola milik KLIEN (/<slug>/admin): masuk dengan kata sandi undangan,
  lalu melihat rekap, RSVP & ucapan (bisa disembunyikan), mengelola daftar tamu + tautan WhatsApp, unduh CSV.
  Klien tidak bisa mengubah konten/tema/pengaturan (wewenang admin utama).
  Dipanggil oleh: web/src/kelola/main.ts.
  Memanggil: admin/LoginView.vue, admin/InvitationView.vue (mode klien), admin/session.ts,
             API /api/kelola/<slug>/(info|me|login|logout|…).
-->
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { ExternalLink, LogOut } from 'lucide-vue-next';
import { api, sessionLost } from '../admin/session.ts';
import LoginView from '../admin/LoginView.vue';
import InvitationView from '../admin/InvitationView.vue';

const slug = (window.location.pathname.split('/').filter(Boolean)[0] ?? '').toLowerCase();
const base = `/api/kelola/${encodeURIComponent(slug)}`;
const state = ref<'checking' | 'login' | 'in' | 'missing'>('checking');
const title = ref('');
const ready = ref(true);

onMounted(async () => {
  try {
    const info = await api<{ title: string; ready: boolean }>(`${base}/info`);
    title.value = info.title;
    ready.value = info.ready;
    document.title = `Kelola · ${info.title}`;
  } catch {
    state.value = 'missing';
    return;
  }
  try {
    await api(`${base}/me`);
    state.value = 'in';
  } catch {
    state.value = 'login';
  }
});

watch(sessionLost, (lost) => {
  if (lost) state.value = 'login';
});

function onLogin() {
  sessionLost.value = false;
  state.value = 'in';
}

async function logout() {
  await api(`${base}/logout`, { method: 'POST' }).catch(() => undefined);
  state.value = 'login';
}
</script>

<template>
  <div class="min-h-svh bg-[#F3F1EC] text-ink">
    <p v-if="state === 'checking'" class="p-10 text-center text-ink-soft">Memuat…</p>
    <p v-else-if="state === 'missing'" class="p-10 text-center">Undangan tidak ditemukan.</p>
    <template v-else-if="state === 'login'">
      <LoginView :endpoint="`${base}/login`" title="Kelola Undangan" :subtitle="title ? `${title} — lihat RSVP, ucapan & daftar tamu.` : ''" @success="onLogin" />
      <p v-if="!ready" class="-mt-24 px-4 text-center text-sm text-ink-soft">Akses kelola belum dibuat. Hubungi admin untuk mendapatkan kata sandi.</p>
    </template>
    <template v-else>
      <header class="sticky top-0 z-20 border-b border-line/50 bg-paper/90 backdrop-blur">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
          <p class="mr-auto truncate font-display text-lg font-bold">Kelola · {{ title }}</p>
          <a :href="`/${slug}`" target="_blank" rel="noopener" class="rounded-lg px-3 py-2 text-sm font-bold hover:bg-cream-tint">
            <ExternalLink class="inline size-4 align-[-3px] sm:mr-1" aria-hidden="true" /><span class="max-sm:sr-only">Undangan</span>
          </a>
          <button type="button" class="rounded-lg px-3 py-2 text-sm font-bold hover:bg-cream-tint" @click="logout">
            <LogOut class="inline size-4 align-[-3px] sm:mr-1" aria-hidden="true" /><span class="max-sm:sr-only">Keluar</span>
          </button>
        </div>
      </header>
      <main class="mx-auto max-w-5xl px-4 pb-16 pt-6">
        <InvitationView :base="base" client />
      </main>
    </template>
  </div>
</template>
