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
import { DEFAULT_ORDER, resolveLayout } from '../shared/sections.ts';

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
  const [acara] = event.sessions;
  assert.equal(formatLongDate(acara.start, event.timezone), 'Ahad, 27 Desember 2026');
  assert.equal(formatTime(acara.start, event.timezone, 'WIB'), '07.30 WIB');
  assert.equal(formatDateTime(seed.rsvpCloseAt, event.timezone, 'WIB'), 'Ahad, 3 Januari 2027 · 23.59 WIB');
  // Instan yang sama ditulis dalam UTC tetap tampil sebagai jam WIB.
  assert.equal(formatTime('2026-12-27T00:00:00Z', event.timezone, 'WIB'), '07.00 WIB');
});

test('data acara: sesi berurutan, tanggal valid', () => {
  const starts = event.sessions.map((s) => Date.parse(s.start));
  assert.ok(starts.every((t) => !Number.isNaN(t)));
  assert.ok(starts.every((t, i) => i === 0 || starts[i - 1] < t));
  assert.ok(event.sessions.every((s) => Date.parse(s.end) > Date.parse(s.start)));
});

test('revisi klien 2: gift dihapus, RSVP tutup sepekan setelah hari H, nama Azzahroh', () => {
  assert.equal(event.gift, null);
  const lastSession = Math.max(...event.sessions.map((s) => Date.parse(s.end)));
  const close = Date.parse(seed.rsvpCloseAt);
  assert.ok(close > lastSession, 'RSVP masih terbuka saat hari H');
  assert.ok(close - lastSession <= 8 * 24 * 3600 * 1000, 'ditutup sekitar sepekan setelah hari H');
  assert.equal(event.couple.bride.fullName, 'Nushoibah Azzahroh');
  assert.match(event.venue.mapsUrl, /^https:\/\/maps\.app\.goo\.gl\//);
});

test('revisi klien 3: akad & walimah satu sesi 07.30-12.00, rangkaian acara + catatan, konsep acara, satu pemateri', () => {
  assert.equal(event.sessions.length, 1);
  const [acara] = event.sessions;
  assert.equal(acara.label, 'Akad Nikah dan Walimah');
  assert.equal(acara.labelArabic, 'عقد الزواج ووليمة العرس');
  assert.equal(`${formatTime(acara.start, event.timezone, 'WIB')} - ${formatTime(acara.end, event.timezone, 'WIB')}`, '07.30 WIB - 12.00 WIB');
  assert.deepEqual(
    event.rundown?.items.map((i) => `${i.time} ${i.text}`),
    ['07.30 - 08.00 Pembukaan', '08.00 - 09.00 Prosesi Akad', '09.00 - 10.00 Kajian Nasihat Pernikahan', '10.00 - 12.00 Ramah Tamah'],
  );
  assert.match(event.rundown?.note ?? '', /fokus acara ada pada Akad dan Kajian Nasihat Pernikahan/);
  assert.equal(event.notice?.concept, 'Konsep Acara');
  assert.deepEqual(event.speakers?.names, ['Dr. Ir. Rahmat Kurnia, M.Si.']);
});

test('revisi klien 3b: nama ditulis "Zahroh & Husein" (mempelai wanita lebih dulu) di semua tempat', () => {
  assert.equal(event.couple.short, 'Zahroh & Husein');
  assert.notEqual(event.couple.groomFirst, true, 'bawaan: mempelai wanita lebih dulu');
  assert.equal(event.og.title, 'Undangan Walimah · Zahroh & Husein');
  assert.equal(event.brand.initials, 'Z & H');
  assert.equal(seed.title, 'Zahroh & Husein');
});

test('revisi klien 4: judul pembuka Indonesia, kalimat undangan, doa, keluarga, hitung mundur setelah adab', () => {
  assert.equal(event.heroTitle, 'Undangan\nAkad Nikah dan Walimatul Urs');
  assert.ok(event.opening.lines.includes('Kami mengundang Bpk/Ibu/Sdr/Sdri untuk hadir memberikan doa restu atas pernikahan putra-putri kami:'));
  assert.ok(!event.opening.lines.some((l) => l.startsWith('Ya Allah, curahkanlah')));
  assert.match(event.prayer?.arabic ?? '', /بَارَكَ اللَّهُ لَكَ/);
  assert.equal(event.family?.title, 'Kami yang Berbahagia');
  const order = resolveLayout(event.layout).map((s) => s.key);
  assert.ok(order.indexOf('doa') === order.indexOf('mempelai') + 1, 'doa menggantikan posisi hitung mundur (setelah mempelai)');
  assert.ok(order.indexOf('hitung') > order.indexOf('pemberitahuan'), 'hitung mundur setelah adab');
  assert.ok(order.indexOf('keluarga') === order.indexOf('acara') + 1, 'kami yang berbahagia di bawah tausiyah');
});

test('susunan bagian: urutan tersimpan dipakai, kunci ganda/asing dibuang, bagian baru disisipkan di posisi bawaan', () => {
  assert.deepEqual(resolveLayout(undefined).map((s) => s.key), [...DEFAULT_ORDER]);
  const saved = [
    { key: 'rsvp', visible: true },
    { key: 'ayat', visible: false },
    { key: 'ayat', visible: true },
    { key: 'tidak-ada', visible: true },
  ] as never;
  const out = resolveLayout(saved);
  assert.deepEqual(out.slice(0, 2), [{ key: 'rsvp', visible: true }, { key: 'ayat', visible: false }]);
  assert.equal(out.length, DEFAULT_ORDER.length);
  assert.equal(new Set(out.map((s) => s.key)).size, DEFAULT_ORDER.length);
  // 'mempelai' belum tercatat → disisipkan tepat setelah 'ayat' (bagian bawaan sebelumnya)
  assert.equal(out[2].key, 'mempelai');
  assert.ok(out.filter((s) => s.key !== 'ayat').every((s) => s.visible));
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
