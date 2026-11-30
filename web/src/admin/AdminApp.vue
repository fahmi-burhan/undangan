<!--
  web/src/admin/AdminApp.vue — kerangka panel admin: cek sesi → login, atau tampilan berdasarkan alamat hash:
    #/                 daftar undangan
    #/undangan/<id>    detail satu undangan (rekap, RSVP & ucapan, tamu, pengaturan)
    #/pengaturan       pengaturan situs (nomor WhatsApp landing page)
  Dipanggil oleh: web/src/admin-main.ts.
  Memanggil: session.ts, LoginView, InvitationsView, InvitationView, SettingsView.
-->
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { ExternalLink, LayoutList, LogOut, Settings } from 'lucide-vue-next';
import { api, sessionLost } from './session.ts';
import LoginView from './LoginView.vue';
import NamlaMark from '../lib/NamlaMark.vue';
import InvitationsView from './InvitationsView.vue';
import InvitationView from './InvitationView.vue';
import SettingsView from './SettingsView.vue';

const state = ref<'checking' | 'login' | 'in'>('checking');
const hash = ref(window.location.hash);
const onHash = () => (hash.value = window.location.hash);

const route = computed(() => {
  const m = hash.value.match(/^#\/undangan\/(\d+)/);
  if (m) return { name: 'invitation' as const, id: Number(m[1]) };
  if (hash.value.startsWith('#/pengaturan')) return { name: 'settings' as const, id: 0 };
  return { name: 'list' as const, id: 0 };
});

onMounted(async () => {
  window.addEventListener('hashchange', onHash);
  try {
    await api('/api/admin/me');
    state.value = 'in';
  } catch {
    state.value = 'login';
  }
});
onUnmounted(() => window.removeEventListener('hashchange', onHash));

watch(sessionLost, (lost) => {
  if (lost) state.value = 'login';
});

function onLogin() {
  sessionLost.value = false;
  state.value = 'in';
}

async function logout() {
  await api('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
  state.value = 'login';
}
</script>

<template>
  <div class="min-h-svh bg-[#F3F1EC] text-ink">
    <p v-if="state === 'checking'" class="p-10 text-center text-ink-soft">Memuat…</p>
    <LoginView v-else-if="state === 'login'" @success="onLogin" />
    <template v-else>
      <header class="sticky top-0 z-20 border-b border-line/50 bg-paper/90 backdrop-blur">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
          <a href="#/" class="mr-auto flex items-center gap-2 font-display text-lg font-bold"><NamlaMark small class="size-7 text-ink" /> Panel Undangan</a>
          <a href="#/" class="rounded-lg px-3 py-2 text-sm font-bold" :class="route.name !== 'settings' ? 'bg-ink text-paper' : 'hover:bg-cream-tint'">
            <LayoutList class="inline size-4 align-[-3px] sm:mr-1" aria-hidden="true" /><span class="max-sm:sr-only">Undangan</span>
          </a>
          <a href="#/pengaturan" class="rounded-lg px-3 py-2 text-sm font-bold" :class="route.name === 'settings' ? 'bg-ink text-paper' : 'hover:bg-cream-tint'">
            <Settings class="inline size-4 align-[-3px] sm:mr-1" aria-hidden="true" /><span class="max-sm:sr-only">Pengaturan</span>
          </a>
          <a href="/" target="_blank" rel="noopener" class="rounded-lg px-3 py-2 text-sm font-bold hover:bg-cream-tint" title="Buka landing page">
            <ExternalLink class="inline size-4 align-[-3px] sm:mr-1" aria-hidden="true" /><span class="max-sm:sr-only">Situs</span>
          </a>
          <button type="button" class="rounded-lg px-3 py-2 text-sm font-bold hover:bg-cream-tint" @click="logout">
            <LogOut class="inline size-4 align-[-3px] sm:mr-1" aria-hidden="true" /><span class="max-sm:sr-only">Keluar</span>
          </button>
        </div>
      </header>
      <main class="mx-auto max-w-5xl px-4 pb-16 pt-6">
        <InvitationView v-if="route.name === 'invitation'" :key="route.id" :base="`/api/admin/invitations/${route.id}`" />
        <SettingsView v-else-if="route.name === 'settings'" />
        <InvitationsView v-else />
      </main>
    </template>
  </div>
</template>
