/**
 * tests/helpers.ts — pembuat aplikasi uji dengan database :memory: dan jam yang bisa diatur.
 * Dipanggil oleh: tests/*.test.ts.
 * Memanggil: server/db.ts, server/app.ts, server/lib/auth.ts.
 */
import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../server/db.ts';
import { createApp } from '../server/app.ts';
import { hashPassword } from '../server/lib/auth.ts';

export const ADMIN_PASSWORD = 'kata-sandi-uji-123';
const ADMIN_HASH = hashPassword(ADMIN_PASSWORD);

/** Prefiks API undangan pertama (dibuat migration 002). */
export const R = '/api/i/zahroh-husein';

/** Waktu "sekarang" default di test: 1 Desember 2026 (RSVP masih dibuka). */
export const BEFORE_DEADLINE = Date.parse('2026-12-01T10:00:00+07:00');

/** Folder berkas undangan sementara, satu per proses test (berkas seed disalin sekali). */
export const FILES_DIR = mkdtempSync(join(tmpdir(), 'undangan-files-'));

/**
 * Uji server memakai undangan DUA sesi (rekap & ekspor CSV per sesi, pilihan sesi di RSVP). Jadwal klien asli
 * di seed/ boleh berubah (Revisi Client 3: akad & walimah digabung jadi satu sesi), jadi sesi zahroh-husein di
 * database uji diganti dengan jadwal tetap ini.
 */
export const TEST_SESSIONS = [
  { key: 'akad', label: 'Akad Nikah', labelArabic: 'عقد الزواج', start: '2026-12-27T07:00:00+07:00', end: '2026-12-27T09:30:00+07:00' },
  { key: 'walimah', label: 'Walimah', labelArabic: 'وليمة العرس', start: '2026-12-27T10:00:00+07:00', end: '2026-12-27T13:30:00+07:00' },
];

export function makeApp(start = BEFORE_DEADLINE, dbPath = ':memory:', extra: { distDir?: string; filesDir?: string } = {}) {
  const clock = { now: start };
  const db = openDb(dbPath);
  const app = createApp({
    db,
    now: () => clock.now,
    adminPasswordHash: ADMIN_HASH,
    publicBaseUrl: 'https://undangan.contoh.test',
    filesDir: extra.filesDir ?? FILES_DIR,
    distDir: extra.distDir,
  });
  const row = db.prepare("SELECT content FROM invitations WHERE slug = 'zahroh-husein'").get() as { content: string | null } | undefined;
  if (row?.content) {
    const content = JSON.parse(row.content);
    content.sessions = TEST_SESSIONS;
    db.prepare("UPDATE invitations SET content = ? WHERE slug = 'zahroh-husein'").run(JSON.stringify(content));
  }
  return { app, db, clock };
}

/** Body RSVP valid; field bisa ditimpa. Form dianggap sudah terbuka 10 dtk. */
export function rsvpBody(_now: number, over: Record<string, unknown> = {}) {
  return {
    submissionId: randomUUID(),
    name: 'Budi Santoso',
    attendance: 'hadir',
    pax: 2,
    sessions: ['akad', 'walimah'],
    message: 'Barakallahu lakuma.',
    showMessage: true,
    website: '',
    elapsedMs: 10_000,
    ...over,
  };
}
