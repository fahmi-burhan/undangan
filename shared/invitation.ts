/**
 * shared/invitation.ts — bentuk KONTEN satu undangan (disimpan di database, kolom invitations.content)
 * beserta aturan validasinya.
 *
 * Dipanggil oleh: server (validasi saat admin menyimpan, contoh awal), web undangan (tipe), panel admin (tipe + templat).
 * Memanggil: zod.
 *
 * Pembagian:
 * - KONTEN (di sini): teks, jadwal, tempat, ayat, adab, rekening, pilihan berkas logo/musik — diubah admin di panel.
 * - OPERASIONAL (kolom tabel invitations): status, tema, tanggal tutup RSVP, kuota default, mode ucapan.
 * - BERKAS (folder per undangan, lihat server/lib/files.ts): logo, musik, foto, gambar pratinjau, referensi klien.
 *   Konten hanya menyimpan NAMA berkasnya (mis. "logo.png").
 * Waktu ditulis ISO 8601 lengkap dengan offset (mis. 2026-12-27T07:00:00+07:00).
 */
import { z } from 'zod';
import { ETIQUETTE_ICONS } from './invitation-text.ts';
import { SECTION_KEYS } from './sections.ts';

// Dipakai ulang panel tanpa ikut membawa Zod ke browser (lihat invitation-text.ts).
export { DEFAULT_WA_TEMPLATE, ETIQUETTE_ICONS, WA_TEMPLATE_MAX, WA_VARIABLES, fillWaTemplate } from './invitation-text.ts';

const text = (max: number) => z.string().trim().max(max);
const req = (max: number, label: string) => z.string().trim().min(1, `${label} wajib diisi.`).max(max);
/** Nama berkas di folder publik undangan (tanpa garis miring). */
export const fileName = z.string().regex(/^[\w][\w .()-]{0,118}\.[a-z0-9]{2,5}$/i, 'Nama berkas tidak valid.');
const iso = (label: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/, `${label}: format waktu tidak valid.`)
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label}: tanggal tidak valid.`);

const person = (label: string) =>
  z.object({
    shortName: req(30, `Nama panggilan ${label}`),
    arabicName: text(40),
    fullName: req(80, `Nama lengkap ${label}`),
    parents: text(240),
  });

export const sessionSchema = z
  .object({
    key: z.string().regex(/^[a-z0-9-]{1,30}$/, 'Kunci sesi: huruf kecil/angka/tanda hubung.'),
    label: req(40, 'Nama sesi'),
    labelArabic: text(60),
    start: iso('Mulai sesi'),
    end: iso('Selesai sesi'),
  })
  .refine((s) => Date.parse(s.end) > Date.parse(s.start), { message: 'Jam selesai sesi harus setelah jam mulai.', path: ['end'] });


export const contentSchema = z.object({
  /**
   * Judul bagian pembuka (di bawah logo). Kosong/tidak ada = kaligrafi Arab "دعوة زفاف".
   * Beberapa baris: baris pertama label kecil berhuruf kapital, sisanya judul besar (mis. "Undangan
Akad Nikah dan Walimatul Urs").
   */
  heroTitle: text(120).optional(),
  /** Label di sampul (huruf kapital semua). */
  title: req(40, 'Judul sampul'),
  /** Label untuk pratinjau tautan, pesan WhatsApp & panel. */
  titleId: req(60, 'Judul undangan'),
  /** Logo inisial: nama berkas di folder publik, atau null = monogram dari `initials`. */
  brand: z.object({ logo: fileName.nullable(), initials: req(12, 'Inisial') }),
  couple: z.object({
    short: req(60, 'Nama pasangan'),
    groom: person('mempelai pria'),
    bride: person('mempelai wanita'),
    /** Bawaan: nama mempelai WANITA ditulis lebih dulu (sampul, pembuka, bagian mempelai). true = pria lebih dulu. */
    groomFirst: z.boolean().optional(),
  }),
  cover: z.object({ apology: text(200) }),
  timezone: z.string().regex(/^[A-Za-z_]+\/[A-Za-z_]+$/, 'Zona waktu tidak valid.'),
  timezoneLabel: req(6, 'Label zona waktu'),
  sessions: z.array(sessionSchema).min(1, 'Minimal satu sesi acara.').max(4),
  /** Rangkaian acara (opsional): jam + kegiatan berurutan, catatan di bawahnya. `emphasis` = acara inti (ditebalkan). */
  rundown: z
    .object({
      title: text(40),
      items: z.array(z.object({ time: req(20, 'Jam rangkaian acara'), text: req(80, 'Kegiatan'), emphasis: z.boolean().optional() })).min(1).max(12),
      note: text(300),
    })
    .nullable()
    .optional(),
  /** Doa untuk kedua mempelai (bagian "doa"). */
  prayer: z
    .object({ label: text(60), arabic: text(500), translation: text(500), source: text(120) })
    .nullable()
    .optional(),
  /** "Kami yang Berbahagia": nama keluarga pihak wanita & pria (bagian "keluarga"); kedua mempelai di bawahnya. */
  family: z
    .object({ title: text(60), bride: z.array(text(120)).max(12), groom: z.array(text(120)).max(12) })
    .nullable()
    .optional(),
  speakers: z.object({ label: req(40, 'Judul tausiyah'), names: z.array(req(80, 'Nama pengisi')).min(1).max(6) }).nullable(),
  venue: z.object({
    name: req(100, 'Nama tempat'),
    addressLines: z.array(text(120)).max(5),
    mapsUrl: z.union([z.literal(''), z.url({ protocol: /^https$/, message: 'Tautan peta harus https://' })]),
    embedUrl: z.null(),
  }),
  opening: z.object({ salamArabic: text(120), lines: z.array(text(400)).max(6) }),
  verse: z.object({ label: text(40), arabicLines: z.array(text(300)).max(4), lines: z.array(text(200)).max(14), source: text(60) }),
  notice: z
    .object({
      title: text(60),
      concept: text(60),
      arabic: text(60),
      transliteration: text(80),
      paragraphs: z.array(text(600)).max(4),
      pointsTitle: text(60),
      points: z.array(text(200)).max(8),
      closing: text(300),
    })
    .nullable(),
  etiquette: z
    .object({
      title: text(60),
      items: z.array(z.object({ icon: z.enum(ETIQUETTE_ICONS), text: req(80, 'Teks adab'), emphasis: z.boolean().optional() })).max(8),
    })
    .nullable(),
  gift: z
    .object({
      title: text(40),
      lines: z.array(text(300)).max(4),
      bankAccounts: z
        .array(z.object({ bank: req(40, 'Nama bank'), image: z.string().max(120), accountNumber: z.string().regex(/^[0-9 -]{4,30}$/, 'Nomor rekening hanya angka.'), accountName: req(60, 'Atas nama') }))
        .max(4),
    })
    .nullable(),
  /** Musik latar: nama berkas di folder publik. null = tanpa musik. */
  music: z.object({ file: fileName, title: text(80), credit: text(80) }).nullable(),
  /** Urutan & tampil/sembunyi bagian (lihat shared/sections.ts). Tidak ada = urutan bawaan. */
  layout: z.array(z.object({ key: z.enum(SECTION_KEYS), visible: z.boolean() })).max(20).optional(),
  /** true = cap "Undangan digital oleh Namla" di akhir undangan TIDAK ditampilkan (bawaan: tampil). */
  hideCredit: z.boolean().optional(),
  /** Teks pratinjau tautan. Gambarnya: berkas og.jpg di folder publik (dibuat dari panel). */
  og: z.object({ title: req(90, 'Judul pratinjau'), description: text(200) }),
  /** Template pesan WhatsApp untuk tamu (lihat DEFAULT_WA_TEMPLATE). Kosong/tidak ada = template bawaan. */
  whatsappTemplate: z
    .string()
    .max(1500, 'Template pesan maksimal 1500 karakter.')
    .refine((v) => v.trim() === '' || v.includes('{tautan}'), 'Template pesan harus memuat {tautan}.')
    .optional(),
});

export type InvitationContent = z.infer<typeof contentSchema>;
export type EventSession = InvitationContent['sessions'][number];
export type EtiquetteItem = NonNullable<InvitationContent['etiquette']>['items'][number];
export type BankAccount = NonNullable<InvitationContent['gift']>['bankAccounts'][number];

/** Data yang disisipkan server ke halaman undangan (lihat server/app.ts → renderInvite). */
export interface InvitationPayload {
  slug: string;
  theme: string;
  /** true = boleh pratinjau tema lain lewat ?tema= (undangan contoh / admin). */
  themePreview: boolean;
  content: InvitationContent;
  /** Nama berkas yang tersedia di folder publik undangan. */
  files: string[];
}

/** Slug: huruf kecil/angka dipisah tanda hubung, 3–60 karakter. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Alamat yang dipakai aplikasi sendiri → tidak boleh menjadi slug undangan. */
export const RESERVED_SLUGS = new Set([
  'admin', 'api', 'assets', 'files', 'inv', 'img', 'landing', 'music', 'kelola', 'login', 'static', 'public',
  'favicon.svg', 'robots.txt', 'sitemap.xml', 'index.html', 'invite.html', 'admin.html', 'kelola.html',
]);

export function isValidSlug(slug: string): boolean {
  return slug.length >= 3 && slug.length <= 60 && SLUG_PATTERN.test(slug) && !RESERVED_SLUGS.has(slug);
}

/** Pesan error Zod pertama yang ramah (dengan nama field) untuk panel admin. */
export function contentErrorMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Konten tidak valid.';
  const where = issue.path.join(' › ');
  return issue.code === 'custom' || /wajib|harus|tidak valid|hanya|Minimal/.test(issue.message)
    ? `${issue.message}${where ? ` (${where})` : ''}`
    : `Isian tidak valid: ${where || 'konten'}.`;
}

/**
 * Konten awal untuk undangan BARU yang dibuat dari panel (semua teks contoh, mudah diganti).
 * Teks sakral (ayat, adab) diambil dari undangan contoh yang sudah diperiksa.
 */
export function blankContent(base: InvitationContent, groom: string, bride: string): InvitationContent {
  return {
    ...structuredClone(base),
    titleId: 'Undangan Walimah',
    brand: { logo: null, initials: `${bride[0] ?? 'B'} & ${groom[0] ?? 'A'}` },
    couple: {
      short: `${bride} & ${groom}`,
      bride: { shortName: bride, arabicName: '', fullName: bride, parents: 'Putri dari Bapak …\ndan Ibu …' },
      groom: { shortName: groom, arabicName: '', fullName: groom, parents: 'Putra dari Bapak …\ndan Ibu …' },
    },
    speakers: null,
    gift: null,
    music: null,
    og: { title: `Undangan Walimah · ${bride} & ${groom}`, description: '' },
  };
}
