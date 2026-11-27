/**
 * web/vite.config.ts — konfigurasi Vite untuk empat halaman:
 *   index.html  → landing page penjualan (/)
 *   invite.html → undangan (/<slug>)
 *   kelola.html → halaman kelola klien (/<slug>/admin)
 *   admin.html  → panel admin utama (/admin)
 *
 * Dipanggil oleh: `npm run dev:web` (server dev + proxy API) dan `npm run build` (hasil ke /dist).
 * Memanggil: @vitejs/plugin-vue, @tailwindcss/vite, shared/invitation.ts.
 *
 * Produksi: server/app.ts yang memilih halaman & menyisipkan data undangan + meta pratinjau WhatsApp.
 * Dev: plugin `devPages` meniru perilaku itu — data undangan diambil dari server API (GET /api/i/<slug>/content).
 */
import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { RESERVED_SLUGS, SLUG_PATTERN } from '../shared/invitation.ts';

const webDir = fileURLToPath(new URL('.', import.meta.url));
const rootDir = resolve(webDir, '..');

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const slugOf = (path: string) => {
  const s = path.replace(/^\/|\/$/g, '').toLowerCase();
  return SLUG_PATTERN.test(s) && !RESERVED_SLUGS.has(s) ? s : null;
};

function devPages(apiPort: string): Plugin {
  return {
    name: 'dev-pages',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [path, query = ''] = (req.url ?? '/').split('?');
        const q = query ? `?${query}` : '';
        const kelola = path.match(/^\/([a-z0-9-]+)\/admin\/?$/);
        if (path === '/admin' || path === '/admin/') req.url = `/admin.html${q}`;
        else if (kelola && slugOf(kelola[1])) req.url = `/kelola.html${q}`;
        else if (slugOf(path)) req.url = `/invite.html${q}`;
        next();
      });
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        if (!ctx.filename.endsWith('invite.html')) return html;
        // originalUrl = alamat asli sebelum ditulis ulang middleware di atas (mis. /zahroh-husein?to=…).
        const slug = slugOf((ctx.originalUrl ?? '').split('?')[0]) ?? '';
        let data: Record<string, unknown> | null = null;
        try {
          const r = await fetch(`http://127.0.0.1:${apiPort}/api/i/${slug}/content`);
          data = r.ok ? ((await r.json()) as Record<string, unknown>) : null;
        } catch {
          data = null;
        }
        if (!data) return '<!doctype html><p style="font-family:sans-serif;padding:24px">Undangan tidak ditemukan / server API belum jalan (npm run dev).</p>';
        const content = data.content as { og: { title: string; description: string } };
        const files = data.files as string[];
        const payload = { slug, theme: data.theme, themePreview: true, content, files };
        return html
          .replaceAll('%OG_TITLE%', escapeHtml(content.og.title))
          .replaceAll('%OG_DESCRIPTION%', escapeHtml(content.og.description))
          .replaceAll('%OG_IMAGE%', files.includes('og.jpg') ? `/files/${slug}/og.jpg` : '/landing/og.jpg')
          .replaceAll('%OG_URL%', `/${slug}`)
          .replace('<!--UNDANGAN_DATA-->', `<script id="undangan-data" type="application/json">${JSON.stringify(payload).replace(/</g, '\\u003c')}</script>`);
      },
    },
  };
}

/** Isi %SITE_URL% di landing (index.html) dengan PUBLIC_BASE_URL: WhatsApp butuh URL gambar pratinjau yang absolut. */
function siteUrl(baseUrl: string): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml(html, ctx) {
      if (!ctx.filename.endsWith('index.html')) return html;
      return html.replaceAll('%SITE_URL%', escapeHtml(baseUrl));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, rootDir, '');
  const baseUrl = (env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
  // Proxy dev harus menuju port yang SAMA dengan server API (PORT di .env), bukan angka tetap.
  const apiPort = env.PORT || '3000';
  const api = { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false };
  return {
    root: webDir,
    publicDir: resolve(webDir, 'public'),
    // Hanya variabel berawalan VITE_ yang boleh masuk ke kode browser (rahasia di .env tetap aman).
    envDir: rootDir,
    plugins: [vue(), tailwindcss(), devPages(apiPort), siteUrl(baseUrl)],
    server: {
      host: true, // bisa dibuka dari ponsel di Wi-Fi yang sama
      port: 5173,
      // changeOrigin:false → header Host asli (localhost:5173) diteruskan apa adanya. Bentuk string singkat
      // memakai changeOrigin:true, yang membuat Host ≠ Origin sehingga login admin ditolak (cek CSRF).
      proxy: { '/api': api, '/files': api },
      fs: { allow: [rootDir] }, // izinkan impor shared/ & config/ di luar folder web
    },
    build: {
      outDir: resolve(rootDir, 'dist'),
      emptyOutDir: true,
      target: 'es2020', // dukung WebView/in-app browser yang sedikit lebih tua
      rolldownOptions: {
        input: {
          landing: resolve(webDir, 'index.html'),
          invite: resolve(webDir, 'invite.html'),
          kelola: resolve(webDir, 'kelola.html'),
          admin: resolve(webDir, 'admin.html'),
        },
      },
    },
  };
});
