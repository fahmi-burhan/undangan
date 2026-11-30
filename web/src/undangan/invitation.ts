/**
 * web/src/undangan/invitation.ts — data undangan yang sedang dibuka (konten, tema, berkas), dibaca dari
 * <script id="undangan-data" type="application/json"> yang disisipkan server ke halaman (server/app.ts).
 *
 * Dipanggil oleh: semua komponen tema undangan (`event`, `slug`, `apiPath`, `fileUrl`), art.ts (`theme`).
 * Memanggil: shared/invitation.ts (tipe), shared/themes.ts.
 *
 * Modul ini dievaluasi sekali saat halaman dimuat — sebelum komponen mana pun — sehingga `event`
 * bisa dipakai di level modul seperti konfigurasi biasa.
 *
 * Pratinjau tema: pada undangan contoh (atau saat admin/klien mempratinjau), ?tema=<id> menampilkan tema lain
 * tanpa mengubah data — dipakai katalog tema di landing page.
 */
import type { InvitationContent, InvitationPayload } from '../../../shared/invitation.ts';
import { THEME_IDS } from '../../../shared/themes.ts';

function readPayload(): InvitationPayload {
  const el = document.getElementById('undangan-data');
  if (!el?.textContent) throw new Error('Data undangan tidak ditemukan di halaman.');
  return JSON.parse(el.textContent) as InvitationPayload;
}

const payload = readPayload();
const requested = new URLSearchParams(window.location.search).get('tema') ?? '';

/** Slug undangan yang sedang dibuka (mis. "zahroh-husein"). */
export const slug: string = payload.slug;

/** Konten undangan yang sedang dibuka. */
export const event: InvitationContent = payload.content;

/** ID tema yang dipakai (bisa ditimpa ?tema= bila pratinjau diizinkan). */
export const theme: string = payload.themePreview && THEME_IDS.includes(requested) ? requested : payload.theme;

/** Path API milik undangan ini, mis. apiPath('/rsvp') → "/api/i/zahroh-husein/rsvp". */
export function apiPath(path: string): string {
  return `/api/i/${encodeURIComponent(slug)}${path}`;
}

/** Kedua mempelai dalam urutan tampil: bawaan wanita dulu; pria dulu bila couple.groomFirst. */
export const couplePair = event.couple.groomFirst ? [event.couple.groom, event.couple.bride] : [event.couple.bride, event.couple.groom];

/** URL berkas publik undangan (logo, musik, foto), mis. fileUrl('logo.png') → "/files/zahroh-husein/logo.png". */
export function fileUrl(name: string): string {
  return `/files/${encodeURIComponent(slug)}/${encodeURIComponent(name)}`;
}
