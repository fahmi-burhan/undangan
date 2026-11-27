/**
 * server/routes/admin.ts — API panel ADMIN UTAMA (pemilik usaha). Semua kecuali login wajib sesi admin.
 *
 *   POST   /api/admin/login · /logout · GET /me
 *   GET    /api/admin/invitations                     → semua undangan + angka ringkas
 *   POST   /api/admin/invitations                     → buat undangan baru (slug, nama, tema) berstatus draf
 *   GET    /api/admin/themes                          → katalog tema
 *   PATCH  /api/admin/invitations/:id                 → status / tema / tutup RSVP / kuota / mode ucapan
 *   GET    /api/admin/invitations/:id/content         → konten (JSON) untuk editor
 *   PUT    /api/admin/invitations/:id/content         → simpan konten (divalidasi shared/invitation.ts)
 *   GET    /api/admin/invitations/:id/files           → berkas publik & referensi
 *   PUT    /api/admin/invitations/:id/files/:kind/:name  → unggah (body mentah, streaming)
 *   GET    /api/admin/invitations/:id/files/:kind/:name  → unduh (referensi hanya lewat sini)
 *   DELETE /api/admin/invitations/:id/files/:kind/:name  → hapus berkas
 *   POST   /api/admin/invitations/:id/og              → buat gambar pratinjau WhatsApp (og.jpg)
 *   PUT    /api/admin/invitations/:id/client-password → buat/ganti kata sandi halaman kelola klien
 *   DELETE /api/admin/invitations/:id/client-password → cabut akses klien
 *   ...    /api/admin/invitations/:id/(rsvps|guests|export.csv) → lihat routes/invitationData.ts
 *   GET/PUT /api/admin/settings                        → nomor WhatsApp admin & alamat utama situs (dasar semua tautan)
 *
 * Dipanggil oleh: server/app.ts.  Memanggil: server/lib/*, routes/invitationData.ts, shared/invitation.ts.
 */
import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { DB } from '../db.ts';
import {
  clearFailures,
  createSession,
  destroySession,
  hashPassword,
  lockRemaining,
  recordFailure,
  requireAdmin,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  verifyPassword,
} from '../lib/auth.ts';
import { blankContent, contentErrorMessage, contentSchema } from '../../shared/invitation.ts';
import { THEMES } from '../../shared/themes.ts';
import { FILE_KINDS, MIME, UploadError, extOf } from '../lib/files.ts';
import type { FileKind, FileStore } from '../lib/files.ts';
import { getInvitationById, getSetting, listInvitations, saveContent, setSetting, siteUrl, templateContent } from '../lib/invitations.ts';
import { renderOgImage } from '../lib/og.ts';
import {
  clientPasswordSchema,
  createInvitationSchema,
  firstMessage,
  invitationPatchSchema,
  loginBodySchema,
  settingsBodySchema,
} from '../lib/schemas.ts';
import { hashIp, readCookie, sameOriginOnly } from '../lib/security.ts';
import { rateLimit } from '../lib/rateLimit.ts';
import { describeInvitation, invitationDataRouter, invOf, toId } from './invitationData.ts';

export interface AdminOptions {
  passwordHash: string | undefined;
  publicBaseUrl: string;
  secureCookie: boolean;
  files: FileStore;
}

export function adminRouter(db: DB, now: () => number, opts: AdminOptions): Router {
  const router = Router();
  router.use(sameOriginOnly(opts.publicBaseUrl));
  const siteBase = () => siteUrl(db, opts.publicBaseUrl);

  // Cookie berlaku di seluruh situs (path "/") agar admin juga bisa MEMPRATINJAU undangan berstatus draf.
  const setSessionCookie = (res: Response, token: string, maxAge: number) =>
    res.cookie(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: opts.secureCookie, path: '/', maxAge });

  // Lapisan kedua di atas penguncian per-IP: maksimal 20 percobaan login per 15 menit per IP.
  const loginLimit = rateLimit({ windowMs: 15 * 60_000, max: 20, now, message: 'Terlalu banyak percobaan. Coba lagi nanti.' });

  router.post('/login', loginLimit, (req, res) => {
    if (!opts.passwordHash) {
      res.status(503).json({ ok: false, error: 'Admin belum disiapkan. Jalankan: npm run admin:password' });
      return;
    }
    const ipHash = hashIp(req.ip ?? 'unknown');
    const t = now();
    const wait = lockRemaining(db, ipHash, t);
    if (wait > 0) {
      res.status(429).json({ ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(wait / 60_000)} menit.` });
      return;
    }
    const body = loginBodySchema.safeParse(req.body);
    if (!body.success || !verifyPassword(body.data.password, opts.passwordHash)) {
      recordFailure(db, ipHash, t);
      res.status(401).json({ ok: false, error: 'Kata sandi salah.' });
      return;
    }
    clearFailures(db, ipHash);
    setSessionCookie(res, createSession(db, t), SESSION_TTL_MS);
    res.json({ ok: true });
  });

  router.post('/logout', (req, res) => {
    destroySession(db, readCookie(req, SESSION_COOKIE));
    setSessionCookie(res, '', 0);
    res.json({ ok: true });
  });

  // ───── Semua route di bawah ini wajib login admin ─────
  router.use(requireAdmin(db, now));

  router.get('/me', (_req, res) => {
    res.json({ ok: true });
  });

  router.get('/themes', (_req, res) => {
    res.json({ ok: true, items: THEMES.map((t) => ({ id: t.id, name: t.name, description: t.description, colors: [t.css.paper, t.css.creamTint, t.art.bloom[2], t.art.bloom[0], t.art.leaf[0]] })) });
  });

  router.get('/invitations', (_req, res) => {
    const base = siteBase();
    res.json({ ok: true, items: listInvitations(db).map((inv) => describeInvitation(db, inv, base)) });
  });

  router.post('/invitations', (req, res) => {
    const body = createInvitationSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, error: firstMessage(body.error) });
      return;
    }
    const v = body.data;
    if (db.prepare('SELECT 1 FROM invitations WHERE slug = ?').get(v.slug)) {
      res.status(409).json({ ok: false, error: `Alamat /${v.slug} sudah dipakai undangan lain.` });
      return;
    }
    const content = blankContent(templateContent(db), v.groom, v.bride);
    // Tutup RSVP default: sepekan setelah acara pertama.
    const close = new Date(Date.parse(content.sessions[0].start) + 7 * 86400_000).toISOString();
    const id = Number(
      db
        .prepare(
          `INSERT INTO invitations (slug, title, theme, status, rsvp_close_at, default_max_pax, wishes_mode, content)
           VALUES (?, ?, ?, 'draf', ?, 2, 'langsung', ?)`,
        )
        .run(v.slug, content.couple.short, v.theme, close, JSON.stringify(content)).lastInsertRowid,
    );
    res.status(201).json({ ok: true, id });
  });

  // Muat undangan untuk semua route /invitations/:id/... (404 bila tidak ada).
  router.use('/invitations/:id', (req: Request, res: Response, next: NextFunction) => {
    const id = toId(req.params.id);
    const inv = id ? getInvitationById(db, id) : undefined;
    if (!inv) {
      res.status(404).json({ ok: false, error: 'Undangan tidak ditemukan.' });
      return;
    }
    res.locals.invitation = inv;
    next();
  });

  router.patch('/invitations/:id', (req, res) => {
    const inv = invOf(res);
    const body = invitationPatchSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, error: firstMessage(body.error) });
      return;
    }
    const v = body.data;
    if ((v.status === 'aktif' || v.status === 'contoh') && !inv.content) {
      res.status(400).json({ ok: false, error: 'Isi konten undangan dulu sebelum diaktifkan.' });
      return;
    }
    db.prepare(
      `UPDATE invitations SET
         status = COALESCE(?, status), theme = COALESCE(?, theme), rsvp_close_at = COALESCE(?, rsvp_close_at),
         default_max_pax = COALESCE(?, default_max_pax), wishes_mode = COALESCE(?, wishes_mode), updated_at = ?
       WHERE id = ?`,
    ).run(v.status ?? null, v.theme ?? null, v.rsvpCloseAt ?? null, v.defaultMaxPax ?? null, v.wishesMode ?? null, new Date(now()).toISOString(), inv.id);
    res.json({ ok: true, invitation: describeInvitation(db, getInvitationById(db, inv.id)!, siteBase()) });
  });

  // ── Konten ───────────────────────────────────────────────────────────────────────────────
  router.get('/invitations/:id/content', (_req, res) => {
    const inv = invOf(res);
    res.json({ ok: true, content: inv.content ?? blankContent(templateContent(db), 'Pria', 'Wanita') });
  });

  router.put('/invitations/:id/content', (req, res) => {
    const inv = invOf(res);
    const parsed = contentSchema.safeParse(req.body?.content);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: contentErrorMessage(parsed.error), path: parsed.error.issues[0]?.path ?? [] });
      return;
    }
    const files = new Set(opts.files.list(inv.slug, 'publik').map((f) => f.name));
    const missing = [parsed.data.brand.logo, parsed.data.music?.file].filter((n): n is string => !!n && !files.has(n));
    if (missing.length) {
      res.status(400).json({ ok: false, error: `Berkas belum diunggah ke folder publik: ${missing.join(', ')}` });
      return;
    }
    saveContent(db, inv.id, parsed.data, now());
    res.json({ ok: true });
  });

  // ── Berkas per undangan ───────────────────────────────────────────────────────────────────
  router.get('/invitations/:id/files', (_req, res) => {
    const inv = invOf(res);
    res.json({
      ok: true,
      publik: opts.files.list(inv.slug, 'publik').map((f) => ({ ...f, url: `/files/${inv.slug}/${encodeURIComponent(f.name)}` })),
      referensi: opts.files.list(inv.slug, 'referensi'),
    });
  });

  const kindOf = (req: Request): FileKind | null => (FILE_KINDS.includes(req.params.kind as FileKind) ? (req.params.kind as FileKind) : null);

  router.put('/invitations/:id/files/:kind/:name', async (req, res) => {
    const kind = kindOf(req);
    if (!kind) {
      res.status(404).json({ ok: false, error: 'Folder tidak dikenal.' });
      return;
    }
    try {
      const saved = await opts.files.saveFromRequest(req, invOf(res).slug, kind, String(req.params.name));
      res.status(201).json({ ok: true, ...saved });
    } catch (err) {
      if (err instanceof UploadError) res.status(400).json({ ok: false, error: err.message });
      else throw err;
    }
  });

  router.get('/invitations/:id/files/:kind/:name', (req, res) => {
    const kind = kindOf(req);
    const p = kind ? opts.files.path(invOf(res).slug, kind, String(req.params.name)) : null;
    if (!p) {
      res.status(404).json({ ok: false, error: 'Berkas tidak ditemukan.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    // Referensi selalu diunduh (bukan ditampilkan) agar berkas apa pun tidak dijalankan di domain ini.
    if (kind === 'referensi' || !MIME[extOf(p)]) res.download(p);
    else res.type(MIME[extOf(p)]).sendFile(p);
  });

  router.delete('/invitations/:id/files/:kind/:name', (req, res) => {
    const inv = invOf(res);
    const kind = kindOf(req);
    const name = String(req.params.name);
    if (kind === 'publik' && inv.content && (inv.content.brand.logo === name || inv.content.music?.file === name)) {
      res.status(409).json({ ok: false, error: 'Berkas ini sedang dipakai sebagai logo/musik. Ganti dulu di tab Konten.' });
      return;
    }
    if (!kind || !opts.files.remove(inv.slug, kind, name)) {
      res.status(404).json({ ok: false, error: 'Berkas tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  });

  router.post('/invitations/:id/og', async (_req, res) => {
    const inv = invOf(res);
    if (!inv.content) {
      res.status(400).json({ ok: false, error: 'Isi konten undangan dulu.' });
      return;
    }
    const out = await renderOgImage(inv.content, inv.theme, opts.files.dir(inv.slug, 'publik'));
    res.json({ ok: true, ...out });
  });

  // ── Akses klien ──────────────────────────────────────────────────────────────────────────
  router.put('/invitations/:id/client-password', (req, res) => {
    const body = clientPasswordSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, error: firstMessage(body.error) });
      return;
    }
    const inv = invOf(res);
    db.transaction(() => {
      db.prepare('UPDATE invitations SET client_password_hash = ? WHERE id = ?').run(hashPassword(body.data.password), inv.id);
      db.prepare('DELETE FROM client_sessions WHERE invitation_id = ?').run(inv.id); // sesi lama keluar semua
    })();
    res.json({ ok: true });
  });

  router.delete('/invitations/:id/client-password', (_req, res) => {
    const inv = invOf(res);
    db.transaction(() => {
      db.prepare('UPDATE invitations SET client_password_hash = NULL WHERE id = ?').run(inv.id);
      db.prepare('DELETE FROM client_sessions WHERE invitation_id = ?').run(inv.id);
    })();
    res.json({ ok: true });
  });

  router.use('/invitations/:id', invitationDataRouter(db, now, siteBase));

  // ── Pengaturan situs ──────────────────────────────────────────────────────────────────────
  router.get('/settings', (_req, res) => {
    res.json({ ok: true, whatsapp: getSetting(db, 'whatsapp') ?? '', siteUrl: siteBase(), siteUrlCustom: !!getSetting(db, 'site_url') });
  });

  router.put('/settings', (req, res) => {
    const body = settingsBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, error: firstMessage(body.error) });
      return;
    }
    setSetting(db, 'whatsapp', body.data.whatsapp);
    if (body.data.siteUrl !== undefined) setSetting(db, 'site_url', body.data.siteUrl);
    res.json({ ok: true, whatsapp: body.data.whatsapp, siteUrl: siteBase() });
  });

  return router;
}
