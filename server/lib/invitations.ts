/**
 * server/lib/invitations.ts — membaca/menulis undangan di database (data operasional + KONTEN JSON),
 * mendaftarkan undangan bawaan dari folder seed/, dan pengaturan situs.
 *
 * Dipanggil oleh: server/app.ts, server/routes/*.ts, scripts/*.ts, tests.
 * Memanggil: shared/invitation.ts (validasi konten), shared/themes.ts, server/lib/files.ts.
 *
 * Folder seed/<slug>/invitation.json (+ seed/<slug>/publik/*) adalah undangan bawaan yang ikut di git.
 * Saat server start: slug seed yang belum ada di database didaftarkan; undangan yang kontennya masih kosong
 * (mis. hasil migrasi 002) diisi dari seed. Setelah itu sumber kebenaran adalah DATABASE (diubah dari panel).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { DB } from '../db.ts';
import { contentSchema } from '../../shared/invitation.ts';
import type { InvitationContent } from '../../shared/invitation.ts';
import { DEFAULT_THEME, THEME_IDS } from '../../shared/themes.ts';
import type { FileStore } from './files.ts';

export type InvitationStatus = 'aktif' | 'draf' | 'arsip' | 'contoh';

export interface InvitationRow {
  id: number;
  slug: string;
  title: string;
  theme: string;
  status: InvitationStatus;
  rsvp_close_at: string;
  default_max_pax: number;
  wishes_mode: 'langsung' | 'moderasi';
  content: string | null;
  client_password_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface Invitation extends Omit<InvitationRow, 'content'> {
  /** Konten tervalidasi; null bila belum diisi / rusak. */
  content: InvitationContent | null;
}

export type ReadyInvitation = Invitation & { content: InvitationContent };

/** Status yang boleh dibuka publik. 'contoh' = undangan demo (RSVP tidak disimpan). */
export const PUBLIC_STATUSES: InvitationStatus[] = ['aktif', 'contoh'];

export const SEED_DIR = resolve(import.meta.dirname, '..', '..', 'seed');

function parse(row: InvitationRow | undefined): Invitation | undefined {
  if (!row) return undefined;
  let content: InvitationContent | null = null;
  if (row.content) {
    try {
      const r = contentSchema.safeParse(JSON.parse(row.content));
      content = r.success ? r.data : null;
      if (!r.success) console.error(`[undangan] konten ${row.slug} tidak valid:`, r.error.issues[0]);
    } catch {
      content = null;
    }
  }
  return { ...row, content, theme: THEME_IDS.includes(row.theme) ? row.theme : DEFAULT_THEME };
}

export function getInvitation(db: DB, slug: string): Invitation | undefined {
  return parse(db.prepare('SELECT * FROM invitations WHERE slug = ?').get(slug) as InvitationRow | undefined);
}

export function getInvitationById(db: DB, id: number): Invitation | undefined {
  return parse(db.prepare('SELECT * FROM invitations WHERE id = ?').get(id) as InvitationRow | undefined);
}

export function listInvitations(db: DB): Invitation[] {
  return (db.prepare('SELECT * FROM invitations ORDER BY id').all() as InvitationRow[]).map((r) => parse(r)!);
}

export function hasContent(inv: Invitation | undefined): inv is ReadyInvitation {
  return !!inv?.content;
}

/** Undangan yang boleh dibuka tamu: punya konten dan berstatus aktif/contoh. */
export function isPublic(inv: Invitation | undefined): boolean {
  return hasContent(inv) && PUBLIC_STATUSES.includes(inv.status);
}

export function saveContent(db: DB, id: number, content: InvitationContent, now: number): void {
  db.prepare('UPDATE invitations SET content = ?, title = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(content),
    content.couple.short,
    new Date(now).toISOString(),
    id,
  );
}

interface SeedFile {
  slug: string;
  title: string;
  theme: string;
  status: InvitationStatus;
  rsvpCloseAt: string;
  defaultMaxPax: number;
  wishesMode: 'langsung' | 'moderasi';
  content: unknown;
}

export function readSeeds(dir = SEED_DIR): SeedFile[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, 'invitation.json')))
    .map((e) => JSON.parse(readFileSync(join(dir, e.name, 'invitation.json'), 'utf8')) as SeedFile);
}

/** Konten undangan contoh (dipakai sebagai dasar undangan baru dari panel). */
export function templateContent(db: DB): InvitationContent {
  const demo = getInvitation(db, 'contoh');
  if (demo?.content) return demo.content;
  const seed = readSeeds().find((s) => s.slug === 'contoh');
  return contentSchema.parse(seed?.content);
}

/**
 * Daftarkan undangan bawaan dari seed/ & isi konten yang masih kosong. Undangan yang sudah punya konten
 * TIDAK diubah — perubahan dari panel admin tetap aman. Berkas seed/<slug>/publik disalin bila belum ada.
 */
export function syncSeeds(db: DB, files: FileStore | null, dir = SEED_DIR): string[] {
  const touched: string[] = [];
  const insert = db.prepare(
    `INSERT INTO invitations (slug, title, theme, status, rsvp_close_at, default_max_pax, wishes_mode, content)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const fill = db.prepare('UPDATE invitations SET content = ?, theme = ? WHERE id = ? AND content IS NULL');
  for (const s of readSeeds(dir)) {
    const content = JSON.stringify(contentSchema.parse(s.content));
    const existing = db.prepare('SELECT id, content FROM invitations WHERE slug = ?').get(s.slug) as { id: number; content: string | null } | undefined;
    if (!existing) {
      insert.run(s.slug, s.title, s.theme, s.status, s.rsvpCloseAt, s.defaultMaxPax, s.wishesMode, content);
      touched.push(s.slug);
    } else if (existing.content === null) {
      fill.run(content, s.theme, existing.id);
      touched.push(s.slug);
    }
    files?.seedFrom(join(dir, s.slug, 'publik'), s.slug, 'publik');
  }
  return touched;
}

/** Alamat utama situs bawaan (domain resmi saat ini). Bisa diganti di panel → Pengaturan situs. */
export const DEFAULT_SITE_URL = 'https://undangan.sahoor.cloud';

const isLocal = (u: string) => /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(u);

/**
 * Alamat utama untuk SEMUA tautan yang dibagikan (tautan tamu, pesan WhatsApp, tautan kelola klien,
 * gambar pratinjau): pengaturan panel → PUBLIC_BASE_URL (bila bukan localhost) → DEFAULT_SITE_URL.
 * Dengan begitu tautan yang disalin dari laptop pun tetap memakai domain resmi.
 */
export function siteUrl(db: DB, envBaseUrl = ''): string {
  const fromPanel = getSetting(db, 'site_url');
  if (fromPanel) return fromPanel;
  const env = envBaseUrl.replace(/\/+$/, '');
  return env && !isLocal(env) ? env : DEFAULT_SITE_URL;
}

export function getSetting(db: DB, key: string): string | null {
  return (db.prepare('SELECT value FROM settings WHERE key = ?').pluck().get(key) as string | undefined) ?? null;
}

export function setSetting(db: DB, key: string, value: string | null): void {
  if (value === null || value === '') db.prepare('DELETE FROM settings WHERE key = ?').run(key);
  else db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
}
