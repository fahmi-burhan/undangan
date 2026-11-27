/**
 * server/routes/client.ts — API halaman KELOLA milik klien (/<slug>/admin): lihat rekap, RSVP & ucapan,
 * kelola daftar tamu, unduh CSV — hanya untuk undangannya sendiri.
 *
 *   GET  /api/kelola/:slug/info     → judul undangan & apakah akses klien sudah dibuat (tanpa login)
 *   POST /api/kelola/:slug/login    → masuk dengan kata sandi undangan (dibuat admin di panel)
 *   POST /api/kelola/:slug/logout
 *   GET  /api/kelola/:slug/me
 *   ...  /api/kelola/:slug/(|rsvps|guests|export.csv) → routes/invitationData.ts
 *
 * Klien TIDAK bisa mengubah status, tema, konten, berkas, atau tanggal tutup RSVP (itu wewenang admin utama).
 * Keamanan: hash scrypt, penguncian per IP (tabel yang sama dengan admin), rate limit, cookie HttpOnly +
 * SameSite=Strict, cek Origin, dan sesi terikat ke satu undangan.
 *
 * Dipanggil oleh: server/app.ts.  Memanggil: server/lib/auth.ts, invitations.ts, routes/invitationData.ts.
 */
import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { DB } from '../db.ts';
import {
  CLIENT_COOKIE,
  clearFailures,
  clientInvitationId,
  createClientSession,
  destroyClientSession,
  lockRemaining,
  recordFailure,
  SESSION_TTL_MS,
  verifyPassword,
} from '../lib/auth.ts';
import { getInvitation, hasContent, siteUrl } from '../lib/invitations.ts';
import { loginBodySchema } from '../lib/schemas.ts';
import { hashIp, readCookie, sameOriginOnly } from '../lib/security.ts';
import { rateLimit } from '../lib/rateLimit.ts';
import { invitationDataRouter } from './invitationData.ts';

export interface ClientOptions {
  publicBaseUrl: string;
  secureCookie: boolean;
}

export function clientRouter(db: DB, now: () => number, opts: ClientOptions): Router {
  const router = Router({ mergeParams: true });
  router.use(sameOriginOnly(opts.publicBaseUrl));

  // Undangan harus ada & sudah punya konten (arsip tetap boleh: klien masih bisa mengunduh data).
  router.use((req: Request, res: Response, next: NextFunction) => {
    const inv = getInvitation(db, String(req.params.slug ?? '').toLowerCase());
    if (!hasContent(inv)) {
      res.status(404).json({ ok: false, error: 'Undangan tidak ditemukan.' });
      return;
    }
    res.locals.invitation = inv;
    next();
  });

  const setCookie = (res: Response, token: string, maxAge: number) =>
    res.cookie(CLIENT_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: opts.secureCookie, path: '/', maxAge });
  const loginLimit = rateLimit({ windowMs: 15 * 60_000, max: 20, now, message: 'Terlalu banyak percobaan. Coba lagi nanti.' });

  router.get('/info', (_req, res) => {
    const inv = res.locals.invitation;
    res.json({ ok: true, title: inv.title, ready: !!inv.client_password_hash });
  });

  router.post('/login', loginLimit, (req, res) => {
    const inv = res.locals.invitation;
    const ipHash = hashIp(req.ip ?? 'unknown');
    const t = now();
    const wait = lockRemaining(db, ipHash, t);
    if (wait > 0) {
      res.status(429).json({ ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(wait / 60_000)} menit.` });
      return;
    }
    if (!inv.client_password_hash) {
      res.status(403).json({ ok: false, error: 'Akses kelola belum dibuat. Hubungi admin.' });
      return;
    }
    const body = loginBodySchema.safeParse(req.body);
    if (!body.success || !verifyPassword(body.data.password, inv.client_password_hash)) {
      recordFailure(db, ipHash, t);
      res.status(401).json({ ok: false, error: 'Kata sandi salah.' });
      return;
    }
    clearFailures(db, ipHash);
    setCookie(res, createClientSession(db, inv.id, t), SESSION_TTL_MS);
    res.json({ ok: true });
  });

  router.post('/logout', (req, res) => {
    destroyClientSession(db, readCookie(req, CLIENT_COOKIE));
    setCookie(res, '', 0);
    res.json({ ok: true });
  });

  // ───── Wajib login sebagai klien UNDANGAN INI ─────
  router.use((req: Request, res: Response, next: NextFunction) => {
    if (clientInvitationId(db, req, now()) !== res.locals.invitation.id) {
      res.status(401).json({ ok: false, error: 'Sesi berakhir. Silakan masuk lagi.' });
      return;
    }
    next();
  });

  router.get('/me', (_req, res) => {
    res.json({ ok: true });
  });

  router.use(invitationDataRouter(db, now, () => siteUrl(db, opts.publicBaseUrl)));
  return router;
}
