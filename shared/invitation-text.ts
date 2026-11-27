/**
 * shared/invitation-text.ts — konstanta & fungsi kecil seputar konten undangan yang TIDAK butuh Zod,
 * agar panel admin/klien bisa memakainya tanpa ikut membawa pustaka validasi ke browser.
 *
 * Dipanggil oleh: shared/invitation.ts (diekspor ulang untuk server), web/src/admin/*.vue.
 * Memanggil: tidak ada.
 */

/** Ikon adab walimah yang tersedia (dipetakan di web/src/undangan/sections/NoticeSection.vue). */
export const ETIQUETTE_ICONS = ['utensils', 'clock', 'hand-heart', 'shirt', 'camera-off'] as const;

// ── Template pesan WhatsApp untuk tamu ────────────────────────────────────────────────────
// Disimpan di konten (`whatsappTemplate`); kosong = template bawaan. Diubah admin atau klien di tab Tamu.

export const DEFAULT_WA_TEMPLATE = [
  'Kepada Yth. {nama}',
  '',
  'Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i ke {acara} {pasangan}.',
  '',
  'Detail acara & konfirmasi kehadiran:',
  '{tautan}',
  '',
  'Terima kasih.',
].join('\n');

/** Penanda yang bisa dipakai di template, beserta penjelasannya (ditampilkan di panel). */
export const WA_VARIABLES: { key: string; label: string }[] = [
  { key: 'nama', label: 'nama tamu' },
  { key: 'tautan', label: 'tautan undangan pribadi (wajib)' },
  { key: 'pasangan', label: 'nama pasangan' },
  { key: 'acara', label: 'jenis acara, mis. undangan walimah' },
  { key: 'tanggal', label: 'tanggal acara' },
  { key: 'tempat', label: 'nama tempat' },
];

export const WA_TEMPLATE_MAX = 1500;

/** Isi template dengan data tamu & undangan. Penanda yang tidak dikenal dibiarkan apa adanya. */
export function fillWaTemplate(
  template: string,
  v: { nama: string; tautan: string; pasangan: string; acara: string; tanggal: string; tempat: string },
): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => (key in v ? v[key as keyof typeof v] : all));
}
