/**
 * tests/shared.test.ts — uji fungsi bersama: pembersih nama dari URL & format tanggal Indonesia (zona WIB).
 * Jalankan: npm test
 * Memanggil: shared/sanitize.ts, shared/date.ts, shared/invitation.ts, shared/themes.ts, seed/zahroh-husein/invitation.json.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanMessage, cleanName, NAME_MAX } from '../shared/sanitize.ts';
import { formatDateTime, formatLongDate, formatTime } from '../shared/date.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentSchema, isValidSlug } from '../shared/invitation.ts';
import { THEMES } from '../shared/themes.ts';

const seed = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'seed', 'zahroh-husein', 'invitation.json'), 'utf8'));
const event = contentSchema.parse(seed.content);

test('cleanName: skrip, simbol, kontrol, bidi, panjang berlebih', () => {
  assert.equal(cleanName('<script>alert(1)</script>'), 'scriptalert(1)/script');
  assert.equal(cleanName('  Bapak   Ahmad\n\tS.Pd.  '), 'Bapak Ahmad S.Pd.');
  assert.equal(cleanName('Ali‮nimda'), 'Alinimda');
  assert.equal(cleanName('<<<>>>'), '');
  assert.equal(cleanName('x'.repeat(500)).length, NAME_MAX);
  assert.equal(cleanName(undefined), '');
  assert.equal(cleanName("Nur'aini & Keluarga"), "Nur'aini & Keluarga");
  assert.equal(cleanName('محمد'), 'محمد');
});

test('cleanMessage: rapikan baris kosong & batasi 500 karakter', () => {
  assert.equal(cleanMessage('a\r\n\r\n\r\n\r\nb'), 'a\n\nb');
  assert.equal(cleanMessage('x'.repeat(900)).length, 500);
});

test('format tanggal memakai zona acara & nama hari "Ahad"', () => {
  const [akad, walimah] = event.sessions;
  assert.equal(formatLongDate(akad.start, event.timezone), 'Ahad, 27 Desember 2026');
  assert.equal(formatTime(akad.start, event.timezone, 'WIB'), '07.00 WIB');
  assert.equal(formatTime(walimah.start, event.timezone, 'WIB'), '10.00 WIB');
  assert.equal(formatDateTime(seed.rsvpCloseAt, event.timezone, 'WIB'), 'Ahad, 3 Januari 2027 · 23.59 WIB');
  // Instan yang sama ditulis dalam UTC tetap tampil sebagai jam WIB.
  assert.equal(formatTime('2026-12-27T00:00:00Z', event.timezone, 'WIB'), '07.00 WIB');
});

test('data acara: sesi berurutan, tanggal valid', () => {
  const starts = event.sessions.map((s) => Date.parse(s.start));
  assert.ok(starts.every((t) => !Number.isNaN(t)));
  assert.ok(starts[0] < starts[1]);
});

test('revisi klien 1: jam Akad 07.00-09.30 dan Walimah 10.00-13.30 WIB, berurutan tanpa tumpang tindih', () => {
  const [akad, walimah] = event.sessions;
  const range = (s: { start: string; end: string }) =>
    `${formatTime(s.start, event.timezone, 'WIB')} - ${formatTime(s.end, event.timezone, 'WIB')}`;
  assert.equal(range(akad), '07.00 WIB - 09.30 WIB');
  assert.equal(range(walimah), '10.00 WIB - 13.30 WIB');
  assert.ok(Date.parse(akad.end) <= Date.parse(walimah.start));
  assert.ok(event.sessions.every((s) => Date.parse(s.end) > Date.parse(s.start)));
});

test('revisi klien 2: gift dihapus, RSVP tutup sepekan setelah hari H, nama Azzahroh, judul sesi berbahasa Arab', () => {
  assert.equal(event.gift, null);
  const lastSession = Math.max(...event.sessions.map((s) => Date.parse(s.end)));
  const close = Date.parse(seed.rsvpCloseAt);
  assert.ok(close > lastSession, 'RSVP masih terbuka saat hari H');
  assert.ok(close - lastSession <= 8 * 24 * 3600 * 1000, 'ditutup sekitar sepekan setelah hari H');
  assert.equal(event.couple.bride.fullName, 'Nushoibah Azzahroh');
  assert.deepEqual(event.sessions.map((s) => s.labelArabic), ['عقد الزواج', 'وليمة العرس']);
  assert.equal(event.notice?.concept, 'Konsep Walimah');
  assert.deepEqual(event.speakers?.names, ['Dr. Ir. Rahmat Kurnia, M.Si.', 'Fulan']);
  assert.match(event.venue.mapsUrl, /^https:\/\/maps\.app\.goo\.gl\//);
});

test('tema: 5 tema unik, warna hex valid, aset ada untuk setiap tema', () => {
  assert.equal(THEMES.length, 5);
  assert.equal(new Set(THEMES.map((t) => t.id)).size, 5);
  const hex = /^#[0-9A-F]{6}$/i;
  for (const t of THEMES) {
    for (const c of [...t.art.bloom, ...t.art.cream, ...t.art.leaf, ...Object.values(t.css)]) assert.match(c, hex, `${t.id}: ${c}`);
    for (const f of ['backdrop', 'side-rose', 'rings-floral', 'mosque', 'sparkle']) {
      assert.ok(readFileSync(join(import.meta.dirname, '..', 'web', 'src', 'assets', 'themes', t.id, `${f}.svg`)).length > 100, `${t.id}/${f}.svg`);
    }
  }
});

test('slug: pola & kata cadangan', () => {
  assert.ok(isValidSlug('zahroh-husein'));
  assert.equal(isValidSlug('admin'), false);
  assert.equal(isValidSlug('files'), false);
  assert.equal(isValidSlug('Zahroh-Husein'), false);
  assert.equal(isValidSlug('a'), false);
  assert.equal(isValidSlug('a--b'), false);
});
