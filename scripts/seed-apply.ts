/**
 * scripts/seed-apply.ts — menimpa KONTEN satu undangan di database dengan isi seed/<slug>/invitation.json.
 * Jalankan: npm run seed:apply -- <slug> [--force] [--og]
 *
 * Dipakai saat revisi klien dikerjakan di seed (diuji & di-commit), lalu perlu diterapkan ke database yang sudah
 * berjalan (seed hanya dimuat otomatis bila konten masih kosong). Di VPS jalankan dari folder aplikasi SETELAH deploy.
 * Yang ditimpa hanya kolom konten (teks, jadwal, tempat, dll.); kolom operasional (status, tema, tutup RSVP, kuota)
 * tidak diubah. Perubahan konten lewat panel untuk undangan itu IKUT TERTIMPA.
 * --og: sekalian buat ulang gambar pratinjau tautan (og.jpg) dari konten baru — sama dengan tombol di panel.
 * Pengaman: batal bila ada RSVP yang memilih sesi yang tidak ada lagi di konten baru (kecuali --force).
 *
 * Dipanggil oleh: pengguna (terminal).
 * Memanggil: server/db.ts, server/lib/invitations.ts, server/lib/og.ts, server/lib/files.ts, shared/invitation.ts.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openDb } from '../server/db.ts';
import { SEED_DIR, getInvitation, saveContent } from '../server/lib/invitations.ts';
import { renderOgImage } from '../server/lib/og.ts';
import { DEFAULT_FILES_DIR, FileStore } from '../server/lib/files.ts';
import { contentErrorMessage, contentSchema } from '../shared/invitation.ts';

const slug = process.argv[2];
const force = process.argv.includes('--force');
const og = process.argv.includes('--og');
if (!slug || slug.startsWith('-')) {
  console.error('Pakai: npm run seed:apply -- <slug> [--force] [--og]');
  process.exit(1);
}

const seed = JSON.parse(readFileSync(join(SEED_DIR, slug, 'invitation.json'), 'utf8'));
const parsed = contentSchema.safeParse(seed.content);
if (!parsed.success) {
  console.error(`Konten seed tidak valid: ${contentErrorMessage(parsed.error)}`);
  process.exit(1);
}
const content = parsed.data;

const db = openDb();
const inv = getInvitation(db, slug);
if (!inv) {
  console.error(`Undangan "${slug}" tidak ada di database.`);
  process.exit(1);
}

const keys = new Set(content.sessions.map((s) => s.key));
const orphans = (
  db
    .prepare('SELECT s.session_key AS k, count(*) AS n FROM rsvp_sessions s JOIN rsvps r ON r.id = s.rsvp_id WHERE r.invitation_id = ? GROUP BY s.session_key')
    .all(inv.id) as { k: string; n: number }[]
).filter((r) => !keys.has(r.k));
if (orphans.length && !force) {
  console.error(`Batal: ada RSVP untuk sesi yang hilang (${orphans.map((o) => `${o.k}: ${o.n}`).join(', ')}). Pakai --force bila memang disengaja.`);
  process.exit(1);
}

saveContent(db, inv.id, content, Date.now());
db.close();
console.log(`Konten "${slug}" diperbarui dari seed (${content.sessions.length} sesi).`);

if (og) {
  const files = new FileStore(resolve(process.env.FILES_DIR || DEFAULT_FILES_DIR));
  const out = await renderOgImage(content, inv.theme, files.dir(slug, 'publik'));
  console.log(`Gambar pratinjau dibuat ulang: ${out.name} (${Math.round(out.size / 1024)} KB).`);
}
