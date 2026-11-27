/**
 * shared/themes.ts — katalog TEMA undangan (pilihan desain siap pakai yang dipilih klien).
 *
 * Dipanggil oleh: scripts/generate-ornaments.ts & generate-scenes.ts (palet gambar bunga per tema),
 *                 server (validasi pilihan tema), web undangan (warna & aset), panel admin & landing (katalog).
 * Memanggil: tidak ada (data murni).
 *
 * Semua tema memakai tata letak "walimah" yang sama; yang berbeda: warna bunga/ornamen (art) dan nada
 * kertas/krem latar (css). Teks selalu hitam (aturan dasar desain). Menambah tema: tambahkan entri di sini,
 * jalankan `npm run art`, lalu blok CSS-nya terbentuk otomatis dari `css`.
 */

export interface ThemeArt {
  /** Warna bunga utama, tua → muda (5 tingkat). */
  bloom: [string, string, string, string, string];
  /** Krem untuk mawar & latar hangat (3 tingkat). */
  cream: [string, string, string];
  /** Daun (3 tingkat). */
  leaf: [string, string, string];
}

export interface ThemeCss {
  paper: string;
  cream: string;
  creamTint: string;
  floral: string;
  backdrop: string;
  /** Kabut warna hangat & sejuk di latar paralaks. */
  hazeWarm: string;
  hazeCool: string;
}

export interface Theme {
  id: string;
  name: string;
  description: string;
  art: ThemeArt;
  css: ThemeCss;
}

export const THEMES: Theme[] = [
  {
    id: 'hydrangea',
    name: 'Hydrangea Biru',
    description: 'Putih & krem dengan hydrangea biru dusty — tenang dan klasik.',
    art: {
      bloom: ['#56707D', '#6E8591', '#8A9EA8', '#A9BAC3', '#C7D3D9'],
      cream: ['#D5C3B0', '#E2D4C5', '#EFE6DB'],
      leaf: ['#8C989C', '#A3AEB1', '#C3CBCD'],
    },
    css: { paper: '#F8F7F4', cream: '#D5C3B0', creamTint: '#EFE7DD', floral: '#8A9EA8', backdrop: '#E7E2DA', hazeWarm: '#E3D5C6', hazeCool: '#CBD5DA' },
  },
  {
    id: 'sage',
    name: 'Sage Garden',
    description: 'Hijau sage lembut dan bunga putih gading — segar dan natural.',
    art: {
      bloom: ['#5B7262', '#72897A', '#8FA595', '#B2C3B5', '#D3DED5'],
      cream: ['#D9CDB8', '#E6DCCB', '#F1EBE0'],
      leaf: ['#7E9183', '#9DAEA1', '#C2CEC4'],
    },
    css: { paper: '#F7F8F4', cream: '#D3CDB9', creamTint: '#ECEBE0', floral: '#8FA595', backdrop: '#E3E6DC', hazeWarm: '#E2DCCB', hazeCool: '#CFDCD2' },
  },
  {
    id: 'rose',
    name: 'Dusty Rose',
    description: 'Mawar merah muda pudar di atas krem hangat — manis dan romantis.',
    art: {
      bloom: ['#8C5A63', '#A6727B', '#BF8F97', '#D7B2B7', '#EBD2D4'],
      cream: ['#DCC6B6', '#E8D7CA', '#F3EAE2'],
      leaf: ['#8F9993', '#A9B2AC', '#C8CEC9'],
    },
    css: { paper: '#FAF6F4', cream: '#DCC3B6', creamTint: '#F2E6E1', floral: '#BF8F97', backdrop: '#EBE0DC', hazeWarm: '#EBD8CF', hazeCool: '#E6CED2' },
  },
  {
    id: 'champagne',
    name: 'Champagne',
    description: 'Bunga krem keemasan yang hangat — mewah namun tetap kalem.',
    art: {
      bloom: ['#8A6E4B', '#A3875F', '#BEA27B', '#D6C2A0', '#EAE0CB'],
      cream: ['#D8C4A8', '#E5D6C0', '#F1E9DC'],
      leaf: ['#9A9688', '#B2AE9F', '#CFCBBF'],
    },
    css: { paper: '#FAF8F3', cream: '#D8C4A8', creamTint: '#F1E8DA', floral: '#BEA27B', backdrop: '#EAE3D6', hazeWarm: '#E9DCC7', hazeCool: '#E3DACB' },
  },
  {
    id: 'lilac',
    name: 'Lilac',
    description: 'Ungu lilac lembut dan putih — anggun dan teduh.',
    art: {
      bloom: ['#6B5E84', '#83789C', '#9F96B5', '#BEB7D0', '#DBD6E6'],
      cream: ['#D6C8BC', '#E3D8CE', '#F0EAE3'],
      leaf: ['#8D9497', '#A7AEB0', '#C7CCCE'],
    },
    css: { paper: '#F8F7F8', cream: '#D3C7C3', creamTint: '#ECE7EC', floral: '#9F96B5', backdrop: '#E4E0E6', hazeWarm: '#E5DBD6', hazeCool: '#D9D4E4' },
  },
];

export const DEFAULT_THEME = 'hydrangea';
export const THEME_IDS = THEMES.map((t) => t.id);

export function findTheme(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
