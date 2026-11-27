/**
 * server/lib/guests.ts — kode tamu & impor daftar tamu (dipakai panel admin dan skrip terminal).
 *
 * Dipanggil oleh: server/routes/admin.ts, scripts/guests-import.ts.
 * Memanggil: node:crypto, server/lib/csv.ts, shared/sanitize.ts.
 */
import { randomInt } from 'node:crypto';
import type { DB } from '../db.ts';
import { parseCsv } from './csv.ts';
import { cleanName } from '../../shared/sanitize.ts';

// Tanpa huruf/angka yang mirip (0/O, 1/I/L) agar kode mudah dibaca bila perlu diketik.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function newGuestCode(db: DB, invitationId: number): string {
  const exists = db.prepare('SELECT 1 FROM guests WHERE invitation_id = ? AND code = ?').pluck();
  for (;;) {
    let s = '';
    for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
    if (!exists.get(invitationId, s)) return s;
  }
}

export interface ImportResult {
  added: number;
  updated: number;
  skipped: string[];
}

/**
 * Impor tamu dari teks: satu tamu per baris, "Nama" atau "Nama,kuota" (format CSV; nama berkoma diberi tanda kutip).
 * Baris judul "nama,maks_orang" (format lama) dilewati otomatis. Kuota kosong → defaultMaxPax.
 * Aman diulang: tamu yang sudah ada hanya diperbarui kuotanya, KODE-nya tetap (tautan yang sudah dikirim tidak rusak).
 */
export function importGuests(db: DB, invitationId: number, text: string, defaultMaxPax: number): ImportResult {
  const rows = parseCsv(text).filter((r) => r.some((c) => c.trim() !== ''));
  if (rows.length && rows[0][0]?.trim().toLowerCase() === 'nama') rows.shift();
  const findByName = db.prepare('SELECT id FROM guests WHERE invitation_id = ? AND name = ?');
  const insert = db.prepare('INSERT INTO guests (invitation_id, code, name, max_pax) VALUES (?, ?, ?, ?)');
  const update = db.prepare('UPDATE guests SET max_pax = ? WHERE id = ?');
  const result: ImportResult = { added: 0, updated: 0, skipped: [] };

  db.transaction(() => {
    rows.forEach((cols, i) => {
      const line = i + 1;
      const name = cleanName(cols[0]);
      if (!name) {
        result.skipped.push(`baris ${line}: nama kosong/tidak valid`);
        return;
      }
      const rawPax = (cols[1] ?? '').trim();
      const maxPax = rawPax === '' ? defaultMaxPax : Number(rawPax);
      if (!Number.isInteger(maxPax) || maxPax < 1 || maxPax > 20) {
        result.skipped.push(`baris ${line} (${name}): kuota harus angka 1–20`);
        return;
      }
      const existing = findByName.get(invitationId, name) as { id: number } | undefined;
      if (existing) {
        update.run(maxPax, existing.id);
        result.updated++;
      } else {
        insert.run(invitationId, newGuestCode(db, invitationId), name, maxPax);
        result.added++;
      }
    });
  })();
  return result;
}
