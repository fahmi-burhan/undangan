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
