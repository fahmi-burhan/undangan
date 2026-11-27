/**
 * scripts/generate-art.ts — menggambar ulang ornamen & adegan untuk SEMUA tema.
 * Jalankan: npm run art
 *
 * Dipanggil oleh: pengguna (terminal), setelah mengubah palet di shared/themes.ts atau bentuk di scripts/lib/art.ts.
 * Memanggil: scripts/generate-ornaments.ts dan scripts/generate-scenes.ts (sekali per tema, proses terpisah
 *            agar palet setiap tema bersih).
 */
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { THEMES } from '../shared/themes.ts';

for (const t of THEMES) {
  for (const script of ['generate-ornaments.ts', 'generate-scenes.ts']) {
    execFileSync(process.execPath, [resolve(import.meta.dirname, script), t.id], { stdio: 'inherit' });
  }
}
console.log(`Selesai: ${THEMES.length} tema.`);
