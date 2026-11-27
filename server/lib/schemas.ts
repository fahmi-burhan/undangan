/**
 * server/lib/schemas.ts — aturan validasi (Zod) untuk semua input dari luar.
 *
 * Dipanggil oleh: server/routes/public.ts, server/routes/admin.ts.
 * Memanggil: zod, shared/sanitize.ts.
 *
 * Prinsip: validasi di SERVER adalah satu-satunya yang dipercaya. Validasi di browser hanya
 * untuk kenyamanan tamu; bot bisa mengirim apa pun langsung ke API.
 */
import { z } from 'zod';
import { cleanMessage, cleanName, MESSAGE_MAX } from '../../shared/sanitize.ts';
import { THEME_IDS } from '../../shared/themes.ts';
import { isValidSlug } from '../../shared/invitation.ts';

/** Kode tamu: 6–12 huruf besar/angka (format dibuat oleh scripts/guests-import.ts). */
export const guestCodeSchema = z.string().regex(/^[A-Z0-9]{6,12}$/);

export const rsvpBodySchema = z
  .object({
    // UUID dibuat browser tamu sekali per perangkat → kunci idempotensi (klik ganda / kirim ulang).
    submissionId: z.uuid(),
    // Kode tamu yang salah format diabaikan (jadi null) — tamu tetap bisa RSVP dengan kuota umum.
    guestCode: z
      .string()
      .max(20)
      .optional()
      .nullable()
      .transform((v) => {
        const up = typeof v === 'string' ? v.trim().toUpperCase() : '';
        return guestCodeSchema.safeParse(up).success ? up : null;
      }),
    // transform dulu (bersihkan), baru cek tidak kosong.
    name: z.string().max(200).transform(cleanName).pipe(z.string().min(1, 'Nama wajib diisi.')),
    attendance: z.enum(['hadir', 'tidak', 'ragu']),
    pax: z.number().int().min(0).max(20),
    // Kunci sesi dicek lagi di route terhadap daftar sesi milik undangan yang dituju.
    sessions: z.array(z.string().regex(/^[a-z0-9-]{1,30}$/)).max(10),
    message: z
      .string()
      .max(MESSAGE_MAX * 2)
      .optional()
      .default('')
      .transform(cleanMessage),
    showMessage: z.boolean().optional().default(true),
    // Honeypot: input tersembunyi yang hanya diisi bot. Divalidasi terpisah di route.
    website: z.string().max(200).optional().default(''),
    // Lama (ms) form terbuka sebelum dikirim, diukur di browser tamu. Sengaja berupa SELISIH,
    // bukan jam: jam ponsel tamu bisa berbeda beberapa detik/menit dari jam server.
    elapsedMs: z.number().int().min(0).max(30 * 24 * 60 * 60 * 1000),
  })
  .superRefine((v, ctx) => {
    if (v.attendance === 'tidak') {
      if (v.pax !== 0) ctx.addIssue({ code: 'custom', path: ['pax'], message: 'Jumlah orang harus 0 bila tidak hadir.' });
      if (v.sessions.length) ctx.addIssue({ code: 'custom', path: ['sessions'], message: 'Sesi tidak diisi bila tidak hadir.' });
    } else {
      if (v.pax < 1) ctx.addIssue({ code: 'custom', path: ['pax'], message: 'Jumlah orang minimal 1.' });
      if (!v.sessions.length) ctx.addIssue({ code: 'custom', path: ['sessions'], message: 'Pilih minimal satu sesi.' });
    }
  });

export type RsvpBody = z.infer<typeof rsvpBodySchema>;

export const loginBodySchema = z.object({
  password: z.string().min(1).max(200),
});

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const hideBodySchema = z.object({
  hidden: z.boolean(),
});

/** Ubah pengaturan operasional satu undangan dari panel admin (semua field opsional). */
export const invitationPatchSchema = z
  .object({
    status: z.enum(['aktif', 'draf', 'arsip', 'contoh']),
    theme: z.enum(THEME_IDS as [string, ...string[]]),
    // ISO 8601 dengan offset, mis. 2027-01-03T23:59:59+07:00 (dibuat panel dari input tanggal + jam WIB).
    rsvpCloseAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/).refine((v) => !Number.isNaN(Date.parse(v))),
    defaultMaxPax: z.number().int().min(1).max(20),
    wishesMode: z.enum(['langsung', 'moderasi']),
  })
  .partial();

/** Buat undangan baru dari panel. */
export const createInvitationSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isValidSlug, 'Alamat (slug) hanya huruf kecil, angka, dan tanda hubung; 3–60 karakter; bukan kata cadangan.'),
  groom: z.string().trim().min(1, 'Nama panggilan pria wajib diisi.').max(30),
  bride: z.string().trim().min(1, 'Nama panggilan wanita wajib diisi.').max(30),
  theme: z.enum(THEME_IDS as [string, ...string[]]),
});

/** Kata sandi halaman kelola klien (dibuat admin). */
export const clientPasswordSchema = z.object({
  password: z.string().min(8, 'Kata sandi klien minimal 8 karakter.').max(100),
});

/** Tambah/ubah satu tamu. */
export const guestBodySchema = z.object({
  name: z.string().max(200).transform(cleanName).pipe(z.string().min(1, 'Nama tamu wajib diisi.')),
  maxPax: z.number().int().min(1, 'Kuota minimal 1 orang.').max(20, 'Kuota maksimal 20 orang.'),
});

/** Impor banyak tamu sekaligus: teks berisi satu tamu per baris, "Nama" atau "Nama,kuota". */
export const guestImportSchema = z.object({
  text: z.string().min(1).max(100_000),
});

/** Pengaturan situs (landing page). Nomor WA: angka saja, diawali kode negara (62…), atau kosong. */
export const settingsBodySchema = z.object({
  whatsapp: z
    .string()
    .max(30)
    .transform((v) => v.replace(/[\s+\-()]/g, ''))
    .transform((v) => (v.startsWith('0') ? `62${v.slice(1)}` : v))
    .pipe(z.string().regex(/^(|62\d{8,14})$/, 'Nomor WhatsApp tidak valid. Contoh: 6281234567890')),
  /** Alamat utama situs (tanpa garis miring di akhir). Kosong = kembali ke bawaan. */
  siteUrl: z
    .string()
    .trim()
    .max(100)
    .transform((v) => v.replace(/\/+$/, '').toLowerCase())
    .pipe(z.string().regex(/^(|https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+)$/, 'Alamat situs harus diawali https:// tanpa jalur, mis. https://undangan.sahoor.cloud'))
    .optional(),
});

const FIELD_LABELS: Record<string, string> = {
  name: 'Nama',
  attendance: 'Status kehadiran',
  pax: 'Jumlah orang',
  sessions: 'Pilihan sesi',
  message: 'Ucapan',
};
// Pesan yang kita tulis sendiri (bahasa Indonesia) boleh diteruskan ke tamu apa adanya.
const OWN_MESSAGES = new Set([
  'Nama wajib diisi.',
  'Nama tamu wajib diisi.',
  'Kuota minimal 1 orang.',
  'Kuota maksimal 20 orang.',
  'Nomor WhatsApp tidak valid. Contoh: 6281234567890',
  'Alamat (slug) hanya huruf kecil, angka, dan tanda hubung; 3–60 karakter; bukan kata cadangan.',
  'Nama panggilan pria wajib diisi.',
  'Nama panggilan wanita wajib diisi.',
  'Kata sandi klien minimal 8 karakter.',
  'Alamat situs harus diawali https:// tanpa jalur, mis. https://undangan.sahoor.cloud',
]);

/** Ubah error Zod menjadi satu pesan ramah. Pesan bawaan Zod (bahasa Inggris, teknis) tidak diteruskan. */
export function firstMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Data tidak valid.';
  if (issue.code === 'custom' || OWN_MESSAGES.has(issue.message)) return issue.message;
  const label = FIELD_LABELS[String(issue.path[0])];
  return label ? `${label} tidak valid.` : 'Data tidak valid. Muat ulang halaman lalu coba lagi.';
}
