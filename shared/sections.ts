/**
 * shared/sections.ts — daftar BAGIAN undangan yang bisa diatur urutan & tampilnya (pola "section list" seperti
 * editor tema Shopify: daftar bagian, seret untuk mengurutkan, ikon mata untuk menyembunyikan).
 *
 * Dipanggil oleh: shared/invitation.ts (validasi konten `layout`), web/src/undangan/App.vue (urutan render),
 *                 web/src/admin/SectionsEditor.vue (panel admin).
 * Memanggil: tidak ada (data murni).
 *
 * Sampul, bagian pembuka (hero) dan footer TETAP di tempatnya; yang diatur hanya bagian di antaranya.
 * Konten menyimpan `layout`: [{ key, visible }] berurutan. Bagian yang belum ada di `layout` (mis. bagian baru
 * yang ditambahkan kemudian) disisipkan otomatis pada posisi bawaannya.
 */
export const SECTION_KEYS = ['ayat', 'mempelai', 'doa', 'hitung', 'acara', 'keluarga', 'pemberitahuan', 'gift', 'rsvp'] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export interface SectionInfo {
  label: string;
  hint: string;
}

export const SECTIONS: Record<SectionKey, SectionInfo> = {
  ayat: { label: 'Ayat Al-Qur\'an', hint: 'Ayat beserta terjemahan' },
  mempelai: { label: 'Mempelai', hint: 'Salam, narasi orang tua & kedua mempelai' },
  doa: { label: 'Doa', hint: 'Doa untuk kedua mempelai' },
  hitung: { label: 'Hitung mundur', hint: 'Hari, jam, menit menuju acara' },
  acara: { label: 'Waktu & tempat', hint: 'Jadwal, rangkaian acara, tempat & pengisi tausiyah' },
  keluarga: { label: 'Kami yang berbahagia', hint: 'Nama keluarga kedua belah pihak' },
  pemberitahuan: { label: 'Pemberitahuan & adab', hint: 'Konsep acara & adab menghadiri' },
  gift: { label: 'Wedding gift', hint: 'Nomor rekening' },
  rsvp: { label: 'RSVP & ucapan', hint: 'Konfirmasi kehadiran & dinding ucapan' },
};

/** Urutan bawaan (bila konten belum menyimpan `layout`). */
export const DEFAULT_ORDER: readonly SectionKey[] = SECTION_KEYS;

export interface LayoutItem {
  key: SectionKey;
  visible: boolean;
}

/** Susunan lengkap: urutan tersimpan (tanpa kunci ganda/asing) + bagian yang belum tercatat di posisi bawaannya. */
export function resolveLayout(saved: readonly LayoutItem[] | undefined | null): LayoutItem[] {
  const out: LayoutItem[] = [];
  const seen = new Set<SectionKey>();
  for (const item of saved ?? []) {
    if (!(SECTION_KEYS as readonly string[]).includes(item.key) || seen.has(item.key)) continue;
    seen.add(item.key);
    out.push({ key: item.key, visible: item.visible !== false });
  }
  DEFAULT_ORDER.forEach((key, i) => {
    if (seen.has(key)) return;
    // Sisipkan setelah bagian bawaan sebelumnya yang sudah ada; bila tidak ada, di paling depan.
    const prev = DEFAULT_ORDER.slice(0, i).reverse().find((k) => seen.has(k));
    const at = prev ? out.findIndex((x) => x.key === prev) + 1 : 0;
    out.splice(at, 0, { key, visible: true });
    seen.add(key);
  });
  return out;
}
