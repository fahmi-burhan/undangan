/**
 * scripts/og-landing.ts — membuat web/public/landing/og.jpg (1200×630): gambar pratinjau tautan landing page
 * (WhatsApp, Facebook, dll.).
 * Jalankan: npm run og:landing   (ulangi bila merek/tagline di config/landing.ts atau tangkapan layar berubah)
 *
 * Dipanggil oleh: pengguna (terminal).
 * Memanggil: sharp, config/landing.ts, shared/brand.ts (logo), web/src/assets/landing/ (foto anemon + tangkapan layar sampul & pembuka).
 * Teks dirender dengan font sistem (Georgia/Segoe UI) karena renderer SVG tidak memuat webfont.
 */
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import { landing } from '../config/landing.ts';
import { markSvgBody } from '../shared/brand.ts';

const root = resolve(import.meta.dirname, '..');
const asset = (n: string) => resolve(root, 'web', 'src', 'assets', 'landing', n);
const out = resolve(root, 'web', 'public', 'landing', 'og.jpg');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Tangkapan layar dalam bingkai ponsel (sudut membulat + bingkai gelap). */
async function phone(file: string, width: number): Promise<Buffer> {
  const h = Math.round((width * 844) / 390);
  const pad = 7;
  const screen = await sharp(asset(file)).resize(width - pad * 2, h - pad * 2, { fit: 'cover', position: 'top' }).toBuffer();
  const mask = Buffer.from(`<svg width="${width - pad * 2}" height="${h - pad * 2}"><rect width="100%" height="100%" rx="26" fill="#fff"/></svg>`);
  const rounded = await sharp(screen).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const frame = Buffer.from(`<svg width="${width}" height="${h}"><rect width="100%" height="100%" rx="32" fill="#1E2022"/></svg>`);
  return sharp(frame).composite([{ input: rounded, left: pad, top: pad }]).png().toBuffer();
}

const arch = await sharp(asset('anemon-720.webp')).resize(330, 440, { fit: 'cover' }).toBuffer();
const archMask = Buffer.from('<svg width="330" height="440"><path d="M0 165 A165 165 0 0 1 330 165 V440 H0 Z" fill="#fff"/></svg>');
const archImg = await sharp(arch).composite([{ input: archMask, blend: 'dest-in' }]).png().toBuffer();

const text = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#F8F7F4"/>
  <rect x="0" y="0" width="1200" height="630" fill="url(#g)"/>
  <defs><radialGradient id="g" cx="0.85" cy="0.1" r="0.8"><stop offset="0" stop-color="#EFE7DD"/><stop offset="1" stop-color="#F8F7F4" stop-opacity="0"/></radialGradient></defs>
  <g transform="translate(64 92)">${markSvgBody()}</g>
  <text x="138" y="132" font-family="Georgia, 'Times New Roman', serif" font-size="40" font-weight="700" fill="#1E2022">${esc(landing.brand)}</text>
  <text x="140" y="158" font-family="'Segoe UI', Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="5" fill="#4A4F52">${esc(landing.brandSub.toUpperCase())}</text>
  <g font-family="Georgia, 'Times New Roman', serif" font-weight="700" fill="#1E2022">
    <text x="70" y="250" font-size="50">Undangan yang indah,</text>
    <text x="70" y="314" font-size="50">rapi, dan menjaga adab.</text>
  </g>
  <text x="72" y="380" font-family="'Segoe UI', Arial, sans-serif" font-size="23" fill="#4A4F52">Nama tamu personal · RSVP &amp; ucapan · Adab walimah</text>
  <rect x="72" y="450" width="250" height="58" rx="29" fill="#1E2022"/>
  <text x="197" y="487" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="22" font-weight="700" fill="#F8F7F4">Lihat contoh</text>
</svg>`);

const [p1, p2] = await Promise.all([phone('layar-sampul.webp', 190), phone('layar-pembuka.webp', 175)]);
mkdirSync(dirname(out), { recursive: true });
await sharp(text)
  .composite([
    { input: archImg, left: 840, top: 110 },
    { input: p1, left: 790, top: 200 },
    { input: p2, left: 995, top: 150 },
  ])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(out);
console.log(`OG landing ditulis: ${out} (${Math.round(statSync(out).size / 1024)} KB)`);
