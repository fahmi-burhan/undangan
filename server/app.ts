/**
 * server/app.ts — merakit aplikasi Express (middleware, API, halaman hasil build, berkas undangan).
 *
 * Dipanggil oleh: server/index.ts (produksi/dev), tests/*.test.ts (dengan database & jam palsu).
 * Memanggil: server/routes/*.ts, server/lib/invitations.ts, server/lib/files.ts, server/lib/security.ts.
 *
 * Peta alamat:
 *   /                    → landing page (dist/index.html)
 *   /admin               → panel admin utama (dist/admin.html)
 *   /<slug>              → undangan (dist/invite.html + data undangan disisipkan di sini)
 *   /<slug>/admin        → halaman kelola milik klien (dist/kelola.html)
 *   /files/<slug>/<nama> → berkas publik undangan (logo, musik, foto, og.jpg)
 *   /api/site · /api/i/<slug>/… · /api/kelola/<slug>/… · /api/admin/…  → API
 *
 * Kenapa dipisah dari index.ts? Supaya test bisa membuat aplikasi dengan database :memory:
 * dan jam yang bisa diatur (untuk menguji tenggat) tanpa benar-benar membuka port.
 */
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { DB } from './db.ts';
import { canPreview, publicRouter, siteRouter } from './routes/public.ts';
import { adminRouter } from './routes/admin.ts';
import { clientRouter } from './routes/client.ts';
import { securityHeaders } from './lib/security.ts';
import { DEFAULT_FILES_DIR, FileStore, MIME, extOf } from './lib/files.ts';
import { getInvitation, hasContent, isPublic, siteUrl, syncSeeds } from './lib/invitations.ts';
import { SLUG_PATTERN } from '../shared/invitation.ts';
import type { InvitationPayload } from '../shared/invitation.ts';

export interface AppOptions {
  db: DB;
  /** Sumber waktu; test menggantinya untuk mensimulasikan tenggat lewat. */
  now?: () => number;
  adminPasswordHash?: string;
  publicBaseUrl?: string;
  secureCookie?: boolean;
  /** Nilai Express 'trust proxy' (mis. 'loopback' bila di belakang reverse proxy di server yang sama). */
  trustProxy?: string | boolean;
  /** Folder hasil `npm run build`. Bila tidak ada, hanya API yang aktif (mode dev). */
  distDir?: string;
  /** Folder berkas per undangan (default data/files). */
  filesDir?: string;
  /** Folder undangan bawaan (default seed/). Test bisa menggantinya. */
  seedDir?: string;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** JSON yang aman ditaruh di dalam <script type="application/json"> (tidak bisa menutup tag script). */
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);
const safeJson = (v: unknown) =>
  JSON.stringify(v).replaceAll('<', '\\u003c').replaceAll(LS, ' ').replaceAll(PS, ' ');

/**
 * Isi template invite.html: meta pratinjau (%OG_…%, karena WhatsApp tidak menjalankan JavaScript) dan
 * data undangan (konten + tema) yang dibaca web/src/undangan/invitation.ts saat halaman dimuat.
 */
function renderInvite(template: string, payload: InvitationPayload, baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  const abs = (p: string) => (base ? `${base}${p}` : p);
  const og = payload.files.includes('og.jpg') ? `/files/${payload.slug}/og.jpg` : '/landing/og.jpg';
  return template
    .replaceAll('%OG_TITLE%', escapeHtml(payload.content.og.title))
    .replaceAll('%OG_DESCRIPTION%', escapeHtml(payload.content.og.description))
    .replaceAll('%OG_IMAGE%', escapeHtml(abs(og)))
    .replaceAll('%OG_URL%', escapeHtml(abs(`/${payload.slug}`)))
    .replace('<!--UNDANGAN_DATA-->', `<script id="undangan-data" type="application/json">${safeJson(payload)}</script>`);
}

/** Halaman 404 kecil yang ramah (tanpa JavaScript, gaya inline diizinkan CSP). */
const NOT_FOUND_HTML = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Halaman tidak ditemukan</title></head>
<body style="margin:0;min-height:100svh;display:grid;place-items:center;background:#F8F7F4;color:#1E2022;font-family:system-ui,sans-serif;text-align:center;padding:24px">
<main><p style="font-size:13px;letter-spacing:.3em;text-transform:uppercase;color:#5d6366">404</p>
<h1 style="font-family:Georgia,serif;font-size:28px;margin:8px 0 12px">Undangan tidak ditemukan</h1>
<p style="max-width:340px;line-height:1.6;color:#4A4F52">Alamat ini belum aktif atau salah ketik. Periksa kembali tautan yang Anda terima.</p>
<p style="margin-top:28px"><a href="/" style="color:#1E2022;font-weight:700">Ke halaman utama</a></p></main></body></html>`;

/** Template HTML yang dibaca ulang bila berkasnya berubah (mis. `npm run build` saat server berjalan). */
function templateReader(path: string) {
  let cache = { mtime: 0, html: '' };
  return () => {
    const mtime = statSync(path).mtimeMs;
    if (mtime !== cache.mtime) cache = { mtime, html: readFileSync(path, 'utf8') };
    return cache.html;
  };
}

export function createApp(opts: AppOptions) {
  const now = opts.now ?? Date.now;
  const app = express();
  const baseUrl = opts.publicBaseUrl ?? '';
  const files = new FileStore(resolve(opts.filesDir ?? DEFAULT_FILES_DIR));

  // Undangan bawaan (seed/) didaftarkan & berkasnya disalin bila belum ada. Konten yang sudah diubah tidak disentuh.
  syncSeeds(opts.db, files, opts.seedDir);

  app.disable('x-powered-by');
  // Di belakang reverse proxy, IP asli tamu ada di header X-Forwarded-For. Tanpa pengaturan ini,
  // semua tamu terlihat ber-IP 127.0.0.1 dan rate limit akan memblokir semua orang sekaligus.
  if (opts.trustProxy) app.set('trust proxy', opts.trustProxy);

  app.use(securityHeaders);
  // Body JSON: RSVP < 2 KB, konten undangan & impor tamu ≤ ±100 KB. Unggahan berkas TIDAK lewat sini (streaming).
  app.use('/api', express.json({ limit: '200kb' }));
  // Respons API jangan di-cache browser/proxy (data selalu terbaru).
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(
    '/api/admin',
    adminRouter(opts.db, now, { passwordHash: opts.adminPasswordHash, publicBaseUrl: baseUrl, secureCookie: opts.secureCookie ?? false, files }),
  );
  app.use('/api/kelola/:slug', clientRouter(opts.db, now, { publicBaseUrl: baseUrl, secureCookie: opts.secureCookie ?? false }));
  app.use('/api', siteRouter(opts.db));
  app.use('/api/i/:slug', publicRouter(opts.db, now, files));
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Alamat API tidak ditemukan.' });
  });

  // Berkas publik undangan. Hanya jenis gambar/audio yang dikenal; referensi klien tidak pernah lewat sini.
  app.get('/files/:slug/:name', (req, res, next) => {
    const slug = String(req.params.slug).toLowerCase();
    if (!SLUG_PATTERN.test(slug) || !getInvitation(opts.db, slug)) return next();
    const p = files.path(slug, 'publik', String(req.params.name));
    const type = p ? MIME[extOf(p)] : undefined;
    if (!p || !type) return next();
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type(type).sendFile(p);
  });

  const dist = opts.distDir ? resolve(opts.distDir) : '';
  if (dist && existsSync(join(dist, 'index.html'))) {
    // Template mentah berisi placeholder → hanya boleh lewat /<slug> dan /<slug>/admin.
    app.get(['/invite.html', '/kelola.html'], (_req, res) => {
      res.status(404).type('html').send(NOT_FOUND_HTML);
    });
    // Aset ber-hash (assets/*) aman di-cache lama; HTML & berkas lain selalu dicek ulang agar revisi langsung terlihat.
    app.use(
      express.static(dist, {
        index: 'index.html',
        setHeaders(res, filePath) {
          if (filePath.startsWith(join(dist, 'assets'))) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          else res.setHeader('Cache-Control', 'no-cache');
        },
      }),
    );
    app.get(['/admin', '/admin/'], (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(join(dist, 'admin.html'));
    });

    const invitePage = templateReader(join(dist, 'invite.html'));
    const kelolaPath = join(dist, 'kelola.html');

    // Halaman kelola klien: /<slug>/admin
    app.get(['/:slug/admin', '/:slug/admin/'], (req, res, next) => {
      const slug = String(req.params.slug).toLowerCase();
      if (!SLUG_PATTERN.test(slug) || !existsSync(kelolaPath) || !hasContent(getInvitation(opts.db, slug))) return next();
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(kelolaPath);
    });

    app.get('/:slug', (req: Request, res: Response, next: NextFunction) => {
      const slug = String(req.params.slug).toLowerCase();
      if (!SLUG_PATTERN.test(slug) || !existsSync(join(dist, 'invite.html'))) return next();
      const inv = getInvitation(opts.db, slug);
      if (!hasContent(inv)) return next();
      const preview = !isPublic(inv) && canPreview(opts.db, req, inv.id, now());
      if (!isPublic(inv) && !preview) return next();
      // Alamat berhuruf besar → arahkan ke bentuk kanonik (huruf kecil), query tamu tetap dibawa.
      if (req.params.slug !== slug) {
        const q = req.originalUrl.indexOf('?');
        res.redirect(301, `/${slug}${q >= 0 ? req.originalUrl.slice(q) : ''}`);
        return;
      }
      const payload: InvitationPayload = {
        slug,
        theme: inv.theme,
        themePreview: inv.status === 'contoh' || preview,
        content: inv.content,
        files: files.list(slug, 'publik').map((f) => f.name),
      };
      res.setHeader('Cache-Control', 'no-cache');
      res.type('html').send(renderInvite(invitePage(), payload, siteUrl(opts.db, baseUrl)));
    });
  }

  app.use((req, res) => {
    if (req.accepts('html')) res.status(404).type('html').send(NOT_FOUND_HTML);
    else res.status(404).type('text/plain').send('Halaman tidak ditemukan.');
  });

  // Penangan error terakhir: JSON rusak → 400; selain itu 500 tanpa membocorkan detail.
  app.use((err: Error & { type?: string; status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      res.status(400).json({ ok: false, error: 'Data tidak valid.' });
      return;
    }
    console.error('[server] error:', err);
    res.status(500).json({ ok: false, error: 'Terjadi kesalahan di server. Silakan coba lagi.' });
  });

  return app;
}
