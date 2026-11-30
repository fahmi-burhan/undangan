/**
 * scripts/brand-assets.ts — membuat berkas logo Namla dari shared/brand.ts (satu sumber bentuk logo).
 * Jalankan: npm run brand
 *
 * Hasil (web/public, ikut tersaji di situs):
 *   favicon.svg                      ikon tab: lingkaran kertas + logo versi kecil (tetap terlihat di tab gelap)
 *   brand/apple-touch-icon.png       180×180, ikon saat situs disimpan ke layar utama ponsel
 *   brand/namla-logo.svg             logo (tinta gelap, latar transparan) — untuk latar terang
 *   brand/namla-logo-terang.svg      logo (tinta krem) — untuk latar gelap
 *   brand/namla-logo-512.png         PNG transparan 512×512
 *   brand/namla-profil-1080.png      foto profil media sosial (latar kertas, logo di tengah)
 *
 * Dipanggil oleh: pengguna (terminal), setelah bentuk logo di shared/brand.ts diubah.
 * Memanggil: shared/brand.ts, sharp.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { BRAND, BRAND_COLORS, markSvgBody } from '../shared/brand.ts';

const pub = resolve(import.meta.dirname, '..', 'web', 'public');
const dir = resolve(pub, 'brand');
mkdirSync(dir, { recursive: true });

const title = `<title>${BRAND.name}</title>`;
const svg = (body: string, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${title}${extra}${body}</svg>\n`;
/** Logo diperkecil ke tengah kanvas (untuk ikon berlatar). */
const centered = (scale: number, small: boolean) =>
  `<g transform="translate(${32 - 32 * scale} ${32 - 32 * scale}) scale(${scale})">${markSvgBody({ small })}</g>`;

const files: Record<string, string> = {
  'favicon.svg': svg(centered(0.86, true), `<circle cx="32" cy="32" r="32" fill="${BRAND_COLORS.paper}"/>`),
  'brand/namla-logo.svg': svg(markSvgBody()),
  'brand/namla-logo-terang.svg': svg(markSvgBody({ ink: BRAND_COLORS.paper })),
};
for (const [name, content] of Object.entries(files)) writeFileSync(resolve(pub, name), content);

const png = (content: string, size: number, out: string) => sharp(Buffer.from(content), { density: 72 * (size / 64) * 1.5 }).resize(size, size).png().toFile(resolve(dir, out));
await Promise.all([
  png(svg(markSvgBody()), 512, 'namla-logo-512.png'),
  png(svg(centered(0.72, false), `<rect width="64" height="64" fill="${BRAND_COLORS.paper}"/>`), 180, 'apple-touch-icon.png'),
  png(svg(centered(0.6, false), `<rect width="64" height="64" fill="${BRAND_COLORS.paper}"/>`), 1080, 'namla-profil-1080.png'),
]);
console.log('Berkas logo ditulis: web/public/favicon.svg & web/public/brand/*');
