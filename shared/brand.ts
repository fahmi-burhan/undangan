/**
 * shared/brand.ts — merek usaha (nama + LOGO), SATU sumber untuk semua tempat yang menampilkannya:
 * landing page (logo, judul, footer), panel admin, gambar pratinjau landing (scripts/og-landing.ts),
 * ikon tab & berkas logo (scripts/brand-assets.ts), dan cap "Undangan digital oleh Namla" di akhir undangan.
 *
 * Dipanggil oleh: config/landing.ts, web/src/lib/NamlaMark.vue, FooterSection.vue, scripts/og-landing.ts,
 *                 scripts/brand-assets.ts.
 * Memanggil: tidak ada (data murni).
 *
 * Logo: kepala semut tampak depan, bermata. Namla (نملة) = semut — dari QS. An-Naml: 18, semut yang menyeru
 * kawanannya. Antena KANAN tegak (menyeru, mengajak), antena KIRI merunduk (santun, rendah hati); kedua ujung
 * antena emas = seruan yang disampaikan. Mata berupa LUBANG (fill-rule evenodd) sehingga benar di latar apa pun.
 */
export const BRAND = {
  /** Nama usaha. */
  name: 'Namla',
  /** Nama produk lengkap (judul halaman, pratinjau tautan). */
  product: 'Undangan by Namla',
  /** Keterangan kecil di bawah nama pada logo lengkap. */
  descriptor: 'Undangan digital',
} as const;

export const BRAND_COLORS = { ink: '#1E2022', gold: '#B58C45', paper: '#F8F7F4' } as const;

export interface MarkShape {
  /** Kepala + dua mata (lubang). Isi dengan fill-rule="evenodd". */
  head: string;
  /** Dua antena (garis bersiku). */
  antennae: string;
  stroke: number;
  /** Ujung antena (emas): [x, y]. */
  tips: readonly (readonly [number, number])[];
  tipR: number;
}

const HEAD = 'M32 58.4C20.7 58.4 14 49 14 39.3C14 29.4 21.6 22.9 32 22.9C42.4 22.9 50 29.4 50 39.3C50 49 43.3 58.4 32 58.4Z';
const ANTENNAE = 'M37.6 25.4L42.2 13.3L52 8.7M26.4 25.4L20.7 15.7L11.3 20.5';
const TIPS = [
  [52, 8.7],
  [11.3, 20.5],
] as const;
const eyes = (cx: number, cy: number, rx: number, ry: number) =>
  [cx, 64 - cx].map((x) => `M${x - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`).join('');

/** Bentuk logo (viewBox 0 0 64 64). `small` = untuk ≤ 32 px: garis lebih tebal, mata lebih besar. */
export const MARK: { full: MarkShape; small: MarkShape } = {
  full: { head: HEAD + eyes(22.2, 37.7, 2.7, 3.7), antennae: ANTENNAE, stroke: 3, tips: TIPS, tipR: 2.8 },
  small: { head: HEAD + eyes(22.3, 38, 3.6, 4.7), antennae: ANTENNAE, stroke: 4.4, tips: TIPS, tipR: 3.9 },
};

/** Isi SVG logo (tanpa tag <svg>), untuk skrip & gambar yang dibuat di server. */
export function markSvgBody(opts: { ink?: string; gold?: string; small?: boolean } = {}): string {
  const m = opts.small ? MARK.small : MARK.full;
  const ink = opts.ink ?? BRAND_COLORS.ink;
  const gold = opts.gold ?? BRAND_COLORS.gold;
  return (
    `<path d="${m.antennae}" fill="none" stroke="${ink}" stroke-width="${m.stroke}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${m.head}" fill="${ink}" fill-rule="evenodd"/>` +
    m.tips.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${m.tipR}" fill="${gold}"/>`).join('')
  );
}
