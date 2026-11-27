/**
 * server/lib/og.ts — membuat gambar pratinjau tautan (og.jpg, 1200×630) untuk satu undangan,
 * dengan ornamen sesuai TEMA undangan. Disimpan ke folder publik undangan → /files/<slug>/og.jpg.
 *
 * Dipanggil oleh: server/routes/admin.ts (tombol "Buat gambar pratinjau" di panel).
 * Memanggil: sharp, web/src/assets/themes/<tema>/ (bouquet & corner-vine), shared/date.ts, shared/themes.ts.
 *
 * Teks memakai font yang terpasang di server (Georgia/serif bawaan), karena renderer SVG tidak memuat webfont.
 * Ukuran dijaga kecil (< 300 KB) agar WhatsApp mau menampilkan pratinjaunya.
 */
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import type { InvitationContent } from '../../shared/invitation.ts';
import { formatLongDate } from '../../shared/date.ts';
import { findTheme } from '../../shared/themes.ts';

const THEMES_DIR = resolve(import.meta.dirname, '..', '..', 'web', 'src', 'assets', 'themes');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function renderOgImage(content: InvitationContent, themeId: string, outDir: string): Promise<{ name: string; size: number }> {
  const theme = findTheme(themeId);
  const art = (n: string) => readFileSync(join(THEMES_DIR, theme.id, `${n}.svg`)).toString('base64');
  const bouquet = art('bouquet');
  const vine = art('corner-vine');
  const date = formatLongDate(content.sessions[0].start, content.timezone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${theme.css.paper}"/>
  <rect x="0" y="0" width="470" height="630" fill="${theme.css.creamTint}"/>
  <image href="data:image/svg+xml;base64,${vine}" x="940" y="-6" width="262" height="170" transform="translate(2142 0) scale(-1 1)"/>
  <image href="data:image/svg+xml;base64,${bouquet}" x="-40" y="190" width="520" height="470"/>
  <g font-family="'Playfair Display', Georgia, 'DejaVu Serif', serif" fill="#1E2022" text-anchor="middle">
    <text x="835" y="190" font-family="Lato, 'Segoe UI', 'DejaVu Sans', Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="8" fill="#4A4F52">${esc(content.titleId.toUpperCase())}</text>
    <line x1="760" y1="222" x2="822" y2="222" stroke="#9CA0A2" stroke-width="2"/>
    <rect x="829" y="216" width="12" height="12" transform="rotate(45 835 222)" fill="#9CA0A2"/>
    <line x1="848" y1="222" x2="910" y2="222" stroke="#9CA0A2" stroke-width="2"/>
    <text x="835" y="330" font-size="${content.couple.short.length > 20 ? 54 : 68}" font-weight="700">${esc(content.couple.short)}</text>
    <text x="835" y="410" font-family="Lato, 'Segoe UI', 'DejaVu Sans', Arial, sans-serif" font-size="32" font-weight="700">${esc(date)}</text>
    <text x="835" y="458" font-family="Lato, 'Segoe UI', 'DejaVu Sans', Arial, sans-serif" font-size="26" fill="#4A4F52">${esc(content.venue.name)}</text>
  </g>
</svg>`;
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, 'og.jpg');
  await sharp(Buffer.from(svg)).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
  return { name: 'og.jpg', size: statSync(out).size };
}
