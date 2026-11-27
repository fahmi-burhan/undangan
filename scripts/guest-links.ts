/**
 * scripts/guest-links.ts — membuat data/guest-links-<slug>.csv berisi tautan personal & pesan WhatsApp tiap tamu.
 * Jalankan: npm run guests:links -- <slug>
 * (Panel admin → Tamu juga menampilkan tautan & tombol salin pesan untuk tiap tamu.)
 *
 * Dipanggil oleh: pengguna (terminal), setelah tamu dimasukkan.
 * Memanggil: server/db.ts, server/lib/links.ts, server/lib/csv.ts, server/lib/invitations.ts.
 *
 * Domain tautan = alamat utama situs (panel → Pengaturan situs).
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { openDb } from '../server/db.ts';
import { guestLink, whatsappMessage } from '../server/lib/links.ts';
import { toCsv } from '../server/lib/csv.ts';
import { getInvitation, siteUrl } from '../server/lib/invitations.ts';

const slug = (process.argv[2] ?? '').toLowerCase();
const db = openDb();
// Sama dengan panel: alamat utama situs (Pengaturan situs) → PUBLIC_BASE_URL → bawaan.
const base = siteUrl(db, process.env.PUBLIC_BASE_URL ?? '');
const inv = getInvitation(db, slug);
if (!inv) {
  console.error(`Undangan "${slug}" tidak ada. Contoh: npm run guests:links -- zahroh-husein`);
  process.exit(1);
}
const guests = db
  .prepare('SELECT code, name, max_pax FROM guests WHERE invitation_id = ? ORDER BY name COLLATE NOCASE')
  .all(inv.id) as { code: string; name: string; max_pax: number }[];
db.close();

const rows = guests.map((g) => {
  const link = guestLink(base, slug, g);
  return [g.name, g.code, g.max_pax, link, whatsappMessage(link, g.name, inv.content ?? undefined)];
});
const out = resolve(import.meta.dirname, '..', 'data', `guest-links-${slug}.csv`);
writeFileSync(out, toCsv(['Nama', 'Kode', 'Maks Orang', 'Tautan', 'Pesan WhatsApp'], rows), 'utf8');
console.log(`${guests.length} tautan ditulis ke ${out}`);
