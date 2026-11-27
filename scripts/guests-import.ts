/**
 * scripts/guests-import.ts — memasukkan daftar tamu dari berkas CSV ke SATU undangan.
 * Jalankan: npm run guests:import -- <slug>                 (berkas default data/guests-<slug>.csv)
 *           npm run guests:import -- <slug> lain.csv        (berkas lain)
 * Cara lain (lebih mudah): panel admin → undangan → Tamu → "Tambah banyak".
 *
 * Dipanggil oleh: pengguna (terminal).
 * Memanggil: server/db.ts, server/lib/guests.ts (importGuests), server/lib/invitations.ts.
 *
 * Format CSV (baris judul opsional):
 *   nama,maks_orang
 *   Bapak Ahmad Sutisna sekeluarga,4
 *   Ustadz Fulan,2
 * - maks_orang boleh kosong → kuota default undangan (diatur di panel admin).
 * - Nama harus unik per undangan. Bila ada dua tamu bernama sama, bedakan: "Ahmad (Kantor)" dan "Ahmad (Kampung)".
 * - Aman dijalankan berulang: tamu yang sudah ada hanya diperbarui kuotanya, KODE-nya tetap.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { openDb } from '../server/db.ts';
import { importGuests } from '../server/lib/guests.ts';
import { getInvitation, syncSeeds } from '../server/lib/invitations.ts';

const slug = (process.argv[2] ?? '').toLowerCase();
if (!slug) {
  console.error('Sebutkan slug undangan, mis.: npm run guests:import -- zahroh-husein');
  process.exit(1);
}
const file = resolve(process.argv[3] ?? resolve(import.meta.dirname, '..', 'data', `guests-${slug}.csv`));
if (!existsSync(file)) {
  console.error(`Berkas tidak ditemukan: ${file}`);
  console.error('Buat berkas CSV dengan kolom: nama,maks_orang (lihat guests.example.csv di root proyek).');
  process.exit(1);
}

const db = openDb();
syncSeeds(db, null);
const inv = getInvitation(db, slug);
if (!inv) {
  console.error(`Undangan "${slug}" tidak ada. Buat dulu di panel admin.`);
  process.exit(1);
}
const result = importGuests(db, inv.id, readFileSync(file, 'utf8'), inv.default_max_pax);
db.close();

console.log(`Selesai (${slug}): ${result.added} tamu baru, ${result.updated} diperbarui.`);
if (result.skipped.length) {
  console.log(`Dilewati (${result.skipped.length}):`);
  for (const s of result.skipped) console.log(`  - ${s}`);
}
console.log(`Langkah berikut: npm run guests:links -- ${slug}  → membuat data/guest-links-${slug}.csv`);
