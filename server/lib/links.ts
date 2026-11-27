/**
 * server/lib/links.ts — membuat tautan undangan personal & teks pesan WhatsApp untuk tiap tamu.
 *
 * Dipanggil oleh: server/routes/invitationData.ts (daftar tamu di panel), scripts/guest-links.ts (berkas CSV).
 * Memanggil: shared/invitation.ts (template pesan), shared/date.ts.
 *
 * Bentuk tautan: <alamat utama situs>/<slug>?to=Nama%20Tamu&g=KODE
 * - `to`  → nama langsung tampil di sampul (tanpa menunggu server).
 * - `g`   → kode tamu: server memakai ini untuk kuota orang & agar RSVP ulang memperbarui data lama.
 */
import { DEFAULT_WA_TEMPLATE, fillWaTemplate } from '../../shared/invitation.ts';
import type { InvitationContent } from '../../shared/invitation.ts';
import { formatLongDate } from '../../shared/date.ts';

export function invitationUrl(baseUrl: string, slug: string): string {
  const url = new URL(baseUrl || 'http://localhost:3000');
  url.pathname = `/${slug}`;
  url.search = '';
  return url.toString();
}

export function guestLink(baseUrl: string, slug: string, guest: { name: string; code: string }): string {
  const url = new URL(invitationUrl(baseUrl, slug));
  url.searchParams.set('to', guest.name);
  url.searchParams.set('g', guest.code);
  // URLSearchParams memakai '+' untuk spasi; '%20' lebih aman di semua aplikasi chat.
  return url.toString().replace(/\+/g, '%20');
}

/** Teks siap tempel ke WhatsApp dari template undangan (atau template bawaan). */
export function whatsappMessage(link: string, guestName: string, content: InvitationContent | undefined): string {
  const template = content?.whatsappTemplate?.trim() ? content.whatsappTemplate : DEFAULT_WA_TEMPLATE;
  return fillWaTemplate(template, {
    nama: guestName,
    tautan: link,
    pasangan: content?.couple.short ?? '',
    acara: content ? content.titleId.toLowerCase() : 'acara kami',
    tanggal: content ? formatLongDate(content.sessions[0].start, content.timezone) : '',
    tempat: content?.venue.name ?? '',
  });
}
