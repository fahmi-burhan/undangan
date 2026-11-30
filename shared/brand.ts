/**
 * shared/brand.ts — nama merek usaha, SATU sumber untuk semua tempat yang menampilkannya:
 * landing page (logo, judul, footer), gambar pratinjau landing (scripts/og-landing.ts), dan cap
 * "Undangan digital oleh Namla" di akhir setiap undangan (web/src/undangan/sections/FooterSection.vue).
 *
 * Dipanggil oleh: config/landing.ts, FooterSection.vue, scripts/og-landing.ts.
 * Memanggil: tidak ada (data murni).
 */
export const BRAND = {
  /** Nama usaha. */
  name: 'Namla',
  /** Nama produk lengkap (judul halaman, pratinjau tautan). */
  product: 'Undangan by Namla',
} as const;
