/**
 * web/src/admin/session.ts — status bersama panel admin: sesi habis, pesan error, salin ke clipboard,
 * dan tipe data dari API admin.
 *
 * Dipanggil oleh: semua komponen di web/src/admin/.
 * Memanggil: lib/api.ts.
 */
import { ref } from 'vue';
import { api, ApiError } from '../lib/api.ts';

/** Menjadi true bila API menjawab 401 (sesi kedaluwarsa) → AdminApp kembali ke layar login. */
export const sessionLost = ref(false);

/** Jalankan panggilan API; 401 → sessionLost, error lain → dikembalikan sebagai pesan. */
export async function guard<T>(fn: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: string }> {
  try {
    return { ok: true, value: await fn() };
  } catch (e) {
    const err = e as ApiError;
    if (err.status === 401) sessionLost.value = true;
    return { ok: false, error: err.message };
  }
}

export { api };

export const copied = ref('');
export async function copy(text: string, key: string) {
  try {
    await navigator.clipboard.writeText(text);
    copied.value = key;
    setTimeout(() => (copied.value === key ? (copied.value = '') : null), 1800);
  } catch {
    window.prompt('Salin teks berikut:', text); // cadangan bila clipboard diblokir
  }
}

export type Status = 'aktif' | 'draf' | 'arsip' | 'contoh';
export const STATUS_LABEL: Record<Status, string> = { aktif: 'Aktif', draf: 'Draf', arsip: 'Arsip', contoh: 'Contoh' };
export const STATUS_HINT: Record<Status, string> = {
  aktif: 'Bisa dibuka tamu, RSVP tersimpan.',
  draf: 'Tertutup untuk publik; hanya admin & klien yang login bisa melihat (pratinjau).',
  arsip: 'Acara selesai; tautan tidak bisa dibuka lagi. Data tetap tersimpan.',
  contoh: 'Untuk calon pembeli: bisa dibuka publik, RSVP tidak disimpan.',
};

export const ATTENDANCE_LABEL = { hadir: 'Hadir', tidak: 'Tidak hadir', ragu: 'Belum pasti' } as const;
export type Attendance = keyof typeof ATTENDANCE_LABEL;

export interface Invitation {
  id: number;
  slug: string;
  title: string;
  theme: string;
  themeName: string;
  status: Status;
  rsvpCloseAt: string;
  rsvpCloseLabel: string;
  defaultMaxPax: number;
  wishesMode: 'langsung' | 'moderasi';
  url: string;
  hasContent: boolean;
  hasClientPassword: boolean;
  eventDate: string | null;
  timezone: string;
  timezoneLabel: string;
  sessions: { key: string; label: string }[];
  counts: { guests: number; rsvps: number; people: number };
}

export interface Summary {
  attendance: Record<Attendance, { responses: number; people: number }>;
  sessions: { key: string; label: string; confirmedPeople: number; confirmedResponses: number; tentativePeople: number; tentativeResponses: number }[];
  guests: { invited: number; responded: number };
  spam: number;
  open: boolean;
}

export interface Rsvp {
  id: number;
  name: string;
  attendance: Attendance;
  pax: number;
  sessions: string[];
  message: string;
  showMessage: boolean;
  hidden: boolean;
  guestCode: string | null;
  updatedAt: string;
}

export interface Guest {
  id: number;
  code: string;
  name: string;
  maxPax: number;
  attendance: Attendance | null;
  pax: number | null;
  link: string;
  whatsappText: string;
}

/** Kelas tombol yang dipakai berulang. */
export const btn = {
  primary: 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-bold text-paper transition hover:bg-ink/85 disabled:opacity-50',
  outline: 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-ink/80 px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-ink hover:text-paper disabled:opacity-50',
  ghost: 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-ink transition hover:border-ink disabled:opacity-50',
};
export const input = 'w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-[15px] outline-none transition focus:border-ink';
export const card = 'rounded-2xl border border-line/60 bg-white';

export interface ThemeInfo {
  id: string;
  name: string;
  description: string;
  colors: string[];
}

export interface FileInfo {
  name: string;
  size: number;
  modified: string;
  url?: string;
}

export const formatBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
