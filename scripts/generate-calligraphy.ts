/**
 * scripts/generate-calligraphy.ts — membuat kaligrafi "دعوة زفاف" (undangan pernikahan) sebagai SVG VEKTOR
 * buatan sendiri (tidak memakai gambar referensi), sehingga selalu tajam di layar apa pun.
 * Jalankan: npm run calligraphy   (hasil: web/src/assets/brand/daawa-zifaf.svg)
 *
 * Dipanggil oleh: pengguna (terminal), sekali atau saat ingin mengubah gaya.
 * Memanggil: opentype.js (huruf Arab diubah menjadi kurva dari font Aref Ruqaa, SIL OFL), node:fs.
 *
 * Gaya (Revisi Client 2): dua kata lurus pada satu garis dasar, ukuran sama, tanpa hiasan hati/goresan.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import opentype from 'opentype.js';

const root = resolve(import.meta.dirname, '..');
const FONT = resolve(root, 'node_modules', '@fontsource', 'aref-ruqaa', 'files', 'aref-ruqaa-arabic-700-normal.woff');
const OUT = resolve(root, 'web', 'src', 'assets', 'brand', 'daawa-zifaf.svg');
const INK = '#1E2022';

const font = opentype.parse(readFileSync(FONT).buffer.slice(0));
const FEATURES = { liga: true, rlig: true, init: true, medi: true, fina: true };

const f1 = (n: number) => Number(n.toFixed(1));

// ── Tata letak (Revisi Client 2: LURUS, tanpa hiasan hati) ────────────────────────────────
// Arab dibaca kanan → kiri: "دعوة" di kanan, "زفاف" di kiri, ukuran sama, satu garis dasar, tanpa kemiringan.
// Catatan: pada ukuran tertentu (mis. 140) opentype.js menghasilkan kontur rusak (huruf hilang); 132 teruji benar.
const SIZE = 132;
const GAP = 46;
// Data path diambil SEGERA setelah getPath (opentype.js memakai ulang objek glyph; path yang dibaca belakangan bisa rusak).
function word(text: string) {
  const p = font.getPath(text, 0, 0, SIZE, { features: FEATURES });
  const box = p.getBoundingBox();
  return { d: p.toPathData(1), x1: box.x1, x2: box.x2, y1: box.y1, y2: box.y2 };
}
const wa = word('دعوة');
const wb = word('زفاف');
// kata kiri ("زفاف") mulai di x=0; kata kanan ("دعوة") menyusul setelah jarak GAP. Garis dasar y=0 untuk keduanya.
const shiftB = -wb.x1;
const shiftA = wb.x2 - wb.x1 + GAP - wa.x1;
const minX = -16;
const maxX = shiftA + wa.x2 + 16;
const minY = Math.min(wa.y1, wb.y1) - 14;
const maxY = Math.max(wa.y2, wb.y2) + 14;

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f1(minX)} ${f1(minY)} ${f1(maxX - minX)} ${f1(maxY - minY)}" role="img" aria-label="دعوة زفاف">` +
  `<g fill="${INK}"><path transform="translate(${f1(shiftB)} 0)" d="${wb.d}"/><path transform="translate(${f1(shiftA)} 0)" d="${wa.d}"/></g></svg>
`;
writeFileSync(OUT, svg);
console.log(`Kaligrafi ditulis: ${OUT} (${Math.round(svg.length / 1024)} KB, vektor)`);
