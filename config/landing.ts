/**
 * config/landing.ts — SEMUA teks & paket landing page penjualan (alamat: /).
 *
 * Dipanggil oleh: web/src/landing/*.vue.
 * Memanggil: shared/brand.ts.
 *
 * - Merek: logo kepala semut + "Namla" + "Undangan digital" (shared/brand.ts, dipakai juga di panel & cap akhir undangan);
 *   judul halaman tetap "Undangan by Namla".
 * - Nomor WhatsApp TIDAK ditulis di sini: diisi admin di panel (/admin → Pengaturan).
 * - Harga: 3 paket Rp79rb / Rp99rb / Rp199rb (keputusan pemilik; Sakinah naik dari Rp49rb ke Rp79rb, 30 Nov 2026) — bersaing dengan penyedia syar'i & template
 *   populer (riset: reports/Harga paket undangan digital.md, tidak di-commit). Hanya fitur yang SUDAH ada dicantumkan.
 * - Katalog tema di landing memakai shared/themes.ts + gambar web/src/assets/landing/tema-<id>.webp.
 */

import { BRAND } from '../shared/brand.ts';

export interface LandingPackage {
  id: string;
  name: string;
  tagline: string;
  price: number;
  /** Harga perkenalan (kuota terbatas). null = tidak ada. */
  introPrice: number | null;
  introNote: string | null;
  highlight: boolean;
  features: string[];
  details: { label: string; value: string }[];
}

export const landing = {
  /** Logo: kepala semut + nama (Cormorant) + keterangan kecil berhuruf kapital. */
  brand: BRAND.name,
  brandSub: BRAND.descriptor,
  company: BRAND.name,
  brandTagline: 'Undangan Pernikahan Digital',

  seo: {
    title: `${BRAND.product} · Undangan Pernikahan Digital Islami, Desain Eksklusif`,
    description:
      'Undangan walimah online dengan desain eksklusif bernuansa islami: nama tamu personal, ayat Al-Qur\'an, RSVP & ucapan tersimpan, konsep adab walimah dan infishal, panel admin daftar tamu.',
  },

  hero: {
    eyebrow: 'Undangan walimah digital bernuansa islami',
    title: 'Undangan yang indah, rapi, dan menjaga adab.',
    lead:
      'Pilih satu dari lima tema bernuansa islami — lengkap dengan ayat Al-Qur\'an, kaligrafi, hingga panduan adab walimah. Tamu cukup membuka tautan, Anda memantau kehadiran dari halaman kelola sendiri.',
    points: ['Mulai Rp79 ribu', 'Nama tamu tertulis di sampul', 'Tanpa foto pun tetap anggun'],
  },

  values: [
    {
      icon: 'sparkles',
      title: 'Tema siap pakai atau custom',
      text: 'Lima tema dengan ornamen bunga & animasi yang kami gambar sendiri. Ingin lebih personal? Paket Rahmah menyesuaikan desain untuk Anda.',
    },
    {
      icon: 'moon',
      title: 'Menjaga adab',
      text: 'Ayat Ar-Rum 21, narasi dari orang tua, adab menghadiri walimah, dan penjelasan konsep infishal (pemisahan tamu) bila diperlukan.',
    },
    {
      icon: 'clipboard',
      title: 'Rapi untuk keluarga',
      text: 'Halaman kelola pribadi berisi daftar tamu, tautan siap kirim ke WhatsApp, rekap kehadiran per sesi, ucapan, dan unduhan Excel (CSV).',
    },
  ],

  features: [
    { icon: 'user', title: 'Nama tamu personal', text: 'Setiap tamu mendapat tautan dengan namanya di sampul.' },
    { icon: 'book', title: 'Ayat & doa', text: 'Ar-Rum 21 lengkap dengan teks Arab dan terjemahan.' },
    { icon: 'heart', title: 'Profil mempelai', text: 'Nama lengkap & orang tua, tanpa foto bila dikehendaki.' },
    { icon: 'timer', title: 'Hitung mundur', text: 'Menuju akad, plus tombol simpan ke kalender.' },
    { icon: 'map', title: 'Waktu, tempat & peta', text: 'Akad dan walimah dalam satu halaman, tombol Google Maps.' },
    { icon: 'check', title: 'RSVP tersimpan', text: 'Hadir / tidak / belum pasti, jumlah orang, pilihan sesi.' },
    { icon: 'message', title: 'Dinding ucapan', text: 'Doa dari tamu tampil rapi; admin bisa menyembunyikan.' },
    { icon: 'music', title: 'Musik latar', text: 'Diputar saat undangan dibuka, bisa dijeda kapan saja.' },
    { icon: 'gift', title: 'Amplop digital', text: 'Nomor rekening dengan tombol salin (opsional).' },
    { icon: 'shield', title: 'Adab & infishal', text: 'Pemberitahuan konsep walimah dan adab tamu.' },
    { icon: 'table', title: 'Halaman kelola', text: 'Lihat RSVP & ucapan, kelola tamu, unduh CSV.' },
    { icon: 'phone', title: 'Ringan di HP', text: 'Dibuat untuk layar ponsel, cepat di jaringan seluler.' },
  ],

  steps: [
    { title: 'Pilih tema & paket', text: 'Lihat contoh, lalu hubungi admin lewat WhatsApp.' },
    { title: 'Kirim data', text: 'Nama mempelai & orang tua, jadwal, lokasi, dan daftar tamu.' },
    { title: 'Desain & revisi', text: 'Kami kerjakan, Anda periksa lewat tautan pratinjau.' },
    { title: 'Sebar tautan', text: 'Kirim tautan personal ke tamu, pantau RSVP dari halaman kelola.' },
  ],

  packages: [
    {
      id: 'sakinah',
      name: 'Sakinah',
      tagline: 'Undangan cantik siap sebar dalam 2 hari.',
      price: 79_000,
      introPrice: null,
      introNote: null,
      highlight: false,
      features: [
        'Pilih 1 dari 5 tema siap pakai',
        'Nama tamu personal tanpa batas',
        "Ayat Al-Qur'an & profil mempelai",
        'Hitung mundur, waktu & tempat + Google Maps',
        'RSVP & dinding ucapan tersimpan',
      ],
      details: [
        { label: 'Masa aktif', value: '3 bulan' },
        { label: 'Revisi', value: '1 kali' },
        { label: 'Pengerjaan', value: '± 2 hari kerja' },
      ],
    },
    {
      id: 'mawaddah',
      name: 'Mawaddah',
      tagline: 'Paling lengkap untuk walimah — paling sering dipilih.',
      price: 99_000,
      introPrice: null,
      introNote: null,
      highlight: true,
      features: [
        'Semua isi paket Sakinah',
        'Musik latar & amplop digital (nomor rekening)',
        'Halaman kelola: RSVP & ucapan, daftar tamu, unduh CSV',
        'Tautan + pesan WhatsApp siap kirim per tamu',
        'Akad & walimah dengan rekap kehadiran per sesi',
        'Narasi orang tua, tausiyah, adab walimah & konsep infishal',
        'Gambar pratinjau WhatsApp khusus',
      ],
      details: [
        { label: 'Masa aktif', value: '12 bulan' },
        { label: 'Revisi', value: '3 kali' },
        { label: 'Pengerjaan', value: '± 2–3 hari kerja' },
      ],
    },
    {
      id: 'rahmah',
      name: 'Rahmah',
      tagline: 'Sentuhan personal & kami tangani penuh.',
      price: 199_000,
      introPrice: null,
      introNote: null,
      highlight: false,
      features: [
        'Semua isi paket Mawaddah',
        'Logo inisial & nama mempelai dalam huruf Arab',
        'Penyesuaian desain (warna, ornamen, susunan bagian)',
        'Kami bantu input seluruh daftar tamu',
        'Alamat domain sendiri (.my.id)',
        'Pengerjaan prioritas',
      ],
      details: [
        { label: 'Masa aktif', value: 'Selamanya*' },
        { label: 'Revisi', value: 'Sampai H-1' },
        { label: 'Pengerjaan', value: '± 3–5 hari kerja' },
      ],
    },
  ] satisfies LandingPackage[] as LandingPackage[],

  packagesNote: '*Selama layanan berjalan. Pembayaran penuh sebelum tautan undangan disebar.',

  addons: [
    { name: 'Pengerjaan kilat (selesai 1×24 jam)', price: 'Rp25rb' },
    { name: 'Revisi tambahan', price: 'Rp15rb' },
    { name: 'Perpanjangan masa aktif 12 bulan', price: 'Rp25rb' },
    { name: 'Domain .my.id / .com', price: 'Rp35rb / Rp250rb' },
    { name: 'Acara tambahan (mis. ngunduh mantu)', price: 'Rp25rb' },
  ],

  faq: [
    {
      q: 'Apakah harus memakai foto mempelai?',
      a: 'Tidak. Desain kami dibuat agar tetap anggun tanpa foto — cukup nama, kaligrafi, dan ornamen. Bila ingin, foto bisa ditambahkan.',
    },
    {
      q: 'Bagaimana tamu menerima undangan?',
      a: 'Anda mendapat tautan personal untuk setiap tamu (nama tamu tampil di sampul), lengkap dengan teks pesan siap kirim lewat WhatsApp dari halaman kelola.',
    },
    {
      q: 'Apakah data RSVP aman dan bisa diunduh?',
      a: 'RSVP & ucapan tersimpan di server kami, bukan di browser tamu. Status kehadiran hanya bisa dilihat dari halaman kelola Anda (berkata sandi) dan bisa diunduh sebagai CSV (dibuka di Excel/Google Sheets).',
    },
    {
      q: 'Bisa mengatur akad dan walimah yang waktunya berbeda?',
      a: 'Bisa. Tamu memilih sesi yang dihadiri, dan panel menampilkan perkiraan jumlah orang per sesi — memudahkan hitungan konsumsi.',
    },
    {
      q: 'Apa itu konsep infishal?',
      a: 'Pemisahan penuh area tamu laki-laki dan perempuan. Bila acara Anda memakai konsep ini, undangan menampilkan penjelasan singkat dan adabnya agar tamu siap sejak awal.',
    },
    {
      q: 'Berapa lama pengerjaannya?',
      a: 'Sekitar 2–3 hari kerja untuk paket Sakinah & Mawaddah, dan 3–5 hari kerja untuk paket Rahmah. Butuh lebih cepat? Ada layanan kilat.',
    },
    {
      q: 'Bisakah melihat tema di undangan sungguhan dulu?',
      a: 'Bisa. Di bagian "Pilih tema", setiap tema punya tombol "Lihat contoh" yang membuka undangan contoh dengan tema tersebut — lengkap sampai form RSVP.',
    },
  ],

  waMessage: (pkg?: string) =>
    `Assalamu'alaikum, saya tertarik membuat undangan pernikahan online${pkg ? ` (paket ${pkg})` : ''}. Boleh minta informasinya?`,
};

export const formatRupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;
