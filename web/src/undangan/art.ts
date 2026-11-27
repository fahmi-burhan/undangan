/**
 * web/src/undangan/art.ts — URL gambar ornamen/adegan sesuai TEMA undangan yang sedang dibuka.
 *
 * Dipanggil oleh: komponen & section tema walimah (const x = art('backdrop')), main.ts (variabel CSS tema).
 * Memanggil: invitation.ts (tema), web/src/assets/themes/<tema>/*.svg (dibuat `npm run art`), shared/themes.ts.
 *
 * Semua tema ikut ter-build (berkas terpisah ber-hash), tetapi browser HANYA mengunduh gambar tema yang dipakai,
 * karena yang diambil di sini hanya URL-nya.
 */
import { DEFAULT_THEME, findTheme } from '../../../shared/themes.ts';
import { theme } from './invitation.ts';

const files = import.meta.glob<string>('../assets/themes/*/*.svg', { eager: true, query: '?url', import: 'default' });

export const activeTheme = findTheme(theme);

export function art(name: string): string {
  return files[`../assets/themes/${activeTheme.id}/${name}.svg`] ?? files[`../assets/themes/${DEFAULT_THEME}/${name}.svg`] ?? '';
}

/** Pasang warna tema ke variabel CSS (dipakai utilitas Tailwind: bg-paper, bg-cream-tint, bg-haze-warm, dll.). */
export function applyThemeColors(root: HTMLElement = document.documentElement) {
  const c = activeTheme.css;
  const vars: Record<string, string> = {
    '--color-paper': c.paper,
    '--color-cream': c.cream,
    '--color-cream-tint': c.creamTint,
    '--color-floral': c.floral,
    '--color-backdrop': c.backdrop,
    '--color-haze-warm': c.hazeWarm,
    '--color-haze-cool': c.hazeCool,
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.dataset.tema = activeTheme.id;
}
