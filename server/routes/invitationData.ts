/**
 * server/routes/invitationData.ts — data SATU undangan yang dipakai bersama oleh panel admin dan halaman kelola klien:
 *
 *   GET    /                    → info undangan + rekap (hadir/tidak/ragu, orang per sesi)
 *   GET    /rsvps               → semua RSVP & ucapan
 *   PATCH  /rsvps/:rid          → sembunyikan/tampilkan ucapan
 *   DELETE /rsvps/:rid          → hapus RSVP (mis. data uji)
 *   GET    /guests              → daftar tamu + tautan personal + pesan WhatsApp
 *   POST   /guests              → tambah tamu
 *   POST   /guests/import       → tambah banyak tamu (teks, satu per baris)
 *   PATCH  /guests/:gid         → ubah nama/kuota
 *   DELETE /guests/:gid         → hapus tamu (RSVP-nya tetap, tanpa kode)
 *   GET    /export.csv          → unduh rekap RSVP (CSV)
 *   GET    /wa-template         → template pesan WhatsApp untuk tamu (+ bawaan & daftar penanda)
 *   PUT    /wa-template         → simpan template (kosong = kembali ke bawaan)
 *
 * Dipasang oleh: server/routes/admin.ts (/api/admin/invitations/:id) dan server/routes/client.ts (/api/kelola/:slug).
 * Prasyarat: middleware sebelumnya sudah memeriksa hak akses dan mengisi res.locals.invitation.
 * Memanggil: server/lib/csv.ts, links.ts, guests.ts, schemas.ts, shared/date.ts.
 */
import { Router } from 'express';
import type { Response } from 'express';
import type { DB } from '../db.ts';
import { formatDateTime } from '../../shared/date.ts';
import { findTheme } from '../../shared/themes.ts';
import { toCsv } from '../lib/csv.ts';
import { guestLink, invitationUrl, whatsappMessage } from '../lib/links.ts';
import { importGuests, newGuestCode } from '../lib/guests.ts';
import { saveContent } from '../lib/invitations.ts';
import type { Invitation } from '../lib/invitations.ts';
import { DEFAULT_WA_TEMPLATE, WA_TEMPLATE_MAX, WA_VARIABLES } from '../../shared/invitation.ts';
import { firstMessage, guestBodySchema, guestImportSchema, hideBodySchema } from '../lib/schemas.ts';

const ATTENDANCE_LABEL: Record<string, string> = { hadir: 'Hadir', tidak: 'Tidak hadir', ragu: 'Belum pasti' };

interface RsvpRow {
  id: number;
  name: string;
  attendance: string;
  pax: number;
  message: string;
  show_message: number;
  hidden: number;
  created_at: string;
  updated_at: string;
  guest_code: string | null;
  sessions: string | null;
}

export const toId = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export const invOf = (res: Response) => res.locals.invitation as Invitation;

/** Ringkasan undangan untuk panel (admin & klien). */
export function describeInvitation(db: DB, inv: Invitation, siteBase: string) {
  const c = inv.content;
  const counts = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM guests WHERE invitation_id = ?) AS guests,
         (SELECT COUNT(*) FROM rsvps WHERE invitation_id = ?) AS rsvps,
         (SELECT COALESCE(SUM(pax), 0) FROM rsvps WHERE invitation_id = ? AND attendance = 'hadir') AS people`,
    )
    .get(inv.id, inv.id, inv.id) as { guests: number; rsvps: number; people: number };
  const tz = c?.timezone ?? 'Asia/Jakarta';
  const tzl = c?.timezoneLabel ?? 'WIB';
  return {
    id: inv.id,
    slug: inv.slug,
    title: inv.title,
    theme: inv.theme,
    themeName: findTheme(inv.theme).name,
    status: inv.status,
    rsvpCloseAt: inv.rsvp_close_at,
    rsvpCloseLabel: formatDateTime(inv.rsvp_close_at, tz, tzl),
    defaultMaxPax: inv.default_max_pax,
    wishesMode: inv.wishes_mode,
    url: invitationUrl(siteBase, inv.slug),
    hasContent: !!c,
    hasClientPassword: !!inv.client_password_hash,
    eventDate: c?.sessions[0]?.start ?? null,
    timezone: tz,
    timezoneLabel: tzl,
    sessions: c?.sessions.map((s) => ({ key: s.key, label: s.label })) ?? [],
    counts,
  };
}

export function invitationDataRouter(db: DB, now: () => number, siteBase: () => string): Router {
  const router = Router({ mergeParams: true });

  router.get('/', (_req, res) => {
    const inv = invOf(res);
    const byAttendance = db
      .prepare('SELECT attendance, COUNT(*) AS responses, COALESCE(SUM(pax), 0) AS people FROM rsvps WHERE invitation_id = ? GROUP BY attendance')
      .all(inv.id) as { attendance: string; responses: number; people: number }[];
    const bySession = db
      .prepare(
        `SELECT s.session_key AS session, r.attendance, COUNT(*) AS responses, COALESCE(SUM(r.pax), 0) AS people
         FROM rsvp_sessions s JOIN rsvps r ON r.id = s.rsvp_id WHERE r.invitation_id = ? GROUP BY s.session_key, r.attendance`,
      )
      .all(inv.id) as { session: string; attendance: string; responses: number; people: number }[];
    const guests = db
      .prepare('SELECT COUNT(*) AS invited, COUNT(r.id) AS responded FROM guests g LEFT JOIN rsvps r ON r.guest_id = g.id WHERE g.invitation_id = ?')
      .get(inv.id) as { invited: number; responded: number };
    const spam = db.prepare('SELECT COUNT(*) FROM spam_log WHERE invitation_id = ?').pluck().get(inv.id) as number;
    const attendance = Object.fromEntries(
      ['hadir', 'tidak', 'ragu'].map((a) => {
        const row = byAttendance.find((r) => r.attendance === a);
        return [a, { responses: row?.responses ?? 0, people: row?.people ?? 0 }];
      }),
    );
    // Per sesi: orang yang PASTI hadir dan yang masih "belum pasti" dipisah agar perkiraan konsumsi jelas.
    const sessions = (inv.content?.sessions ?? []).map((s) => {
      const pick = (a: string) => bySession.find((r) => r.session === s.key && r.attendance === a);
      return {
        key: s.key,
        label: s.label,
        confirmedPeople: pick('hadir')?.people ?? 0,
        confirmedResponses: pick('hadir')?.responses ?? 0,
        tentativePeople: pick('ragu')?.people ?? 0,
        tentativeResponses: pick('ragu')?.responses ?? 0,
      };
    });
    res.json({
      ok: true,
      invitation: describeInvitation(db, inv, siteBase()),
      summary: { attendance, sessions, guests, spam, open: now() <= Date.parse(inv.rsvp_close_at) },
    });
  });

  // ── RSVP & ucapan ─────────────────────────────────────────────────────────────────────────
  const listRsvps = (invitationId: number) =>
    db
      .prepare(
        `SELECT r.id, r.name, r.attendance, r.pax, r.message, r.show_message, r.hidden, r.created_at, r.updated_at,
                g.code AS guest_code,
                (SELECT group_concat(session_key, ',') FROM rsvp_sessions s WHERE s.rsvp_id = r.id) AS sessions
         FROM rsvps r LEFT JOIN guests g ON g.id = r.guest_id
         WHERE r.invitation_id = ?
         ORDER BY r.updated_at DESC, r.id DESC`,
      )
      .all(invitationId) as RsvpRow[];

  router.get('/rsvps', (_req, res) => {
    res.json({
      ok: true,
      items: listRsvps(invOf(res).id).map((r) => ({
        id: r.id,
        name: r.name,
        attendance: r.attendance,
        pax: r.pax,
        sessions: r.sessions ? r.sessions.split(',') : [],
        message: r.message,
        showMessage: r.show_message === 1,
        hidden: r.hidden === 1,
        guestCode: r.guest_code,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
    });
  });

  router.patch('/rsvps/:rid', (req, res) => {
    const rid = toId(req.params.rid);
    const body = hideBodySchema.safeParse(req.body);
    if (!rid || !body.success) {
      res.status(400).json({ ok: false, error: 'Data tidak valid.' });
      return;
    }
    const info = db.prepare('UPDATE rsvps SET hidden = ? WHERE id = ? AND invitation_id = ?').run(body.data.hidden ? 1 : 0, rid, invOf(res).id);
    if (info.changes === 0) {
      res.status(404).json({ ok: false, error: 'RSVP tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  });

  router.delete('/rsvps/:rid', (req, res) => {
    const rid = toId(req.params.rid);
    const info = rid ? db.prepare('DELETE FROM rsvps WHERE id = ? AND invitation_id = ?').run(rid, invOf(res).id) : { changes: 0 };
    if (info.changes === 0) {
      res.status(404).json({ ok: false, error: 'RSVP tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  });

  // ── Tamu ──────────────────────────────────────────────────────────────────────────────────
  router.get('/guests', (_req, res) => {
    const inv = invOf(res);
    const base = siteBase();
    const rows = db
      .prepare(
        `SELECT g.id, g.code, g.name, g.max_pax, r.attendance, r.pax
         FROM guests g LEFT JOIN rsvps r ON r.guest_id = g.id
         WHERE g.invitation_id = ? ORDER BY g.name COLLATE NOCASE`,
      )
      .all(inv.id) as { id: number; code: string; name: string; max_pax: number; attendance: string | null; pax: number | null }[];
    res.json({
      ok: true,
      items: rows.map((g) => {
        const link = guestLink(base, inv.slug, g);
        return {
          id: g.id,
          code: g.code,
          name: g.name,
          maxPax: g.max_pax,
          attendance: g.attendance,
          pax: g.pax,
          link,
          whatsappText: whatsappMessage(link, g.name, inv.content ?? undefined),
        };
      }),
    });
  });

  const nameTaken = (invitationId: number, name: string, exceptId = 0) =>
    !!db.prepare('SELECT 1 FROM guests WHERE invitation_id = ? AND name = ? AND id <> ?').get(invitationId, name, exceptId);

  router.post('/guests', (req, res) => {
    const inv = invOf(res);
    const body = guestBodySchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, error: firstMessage(body.error) });
      return;
    }
    if (nameTaken(inv.id, body.data.name)) {
      res.status(409).json({ ok: false, error: 'Nama tamu sudah ada. Bedakan, mis. "Ahmad (Kantor)".' });
      return;
    }
    const code = newGuestCode(db, inv.id);
    db.prepare('INSERT INTO guests (invitation_id, code, name, max_pax) VALUES (?, ?, ?, ?)').run(inv.id, code, body.data.name, body.data.maxPax);
    res.status(201).json({ ok: true, code });
  });

  router.post('/guests/import', (req, res) => {
    const inv = invOf(res);
    const body = guestImportSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ ok: false, error: 'Teks daftar tamu kosong atau terlalu panjang.' });
      return;
    }
    res.json({ ok: true, ...importGuests(db, inv.id, body.data.text, inv.default_max_pax) });
  });

  router.patch('/guests/:gid', (req, res) => {
    const inv = invOf(res);
    const gid = toId(req.params.gid);
    const body = guestBodySchema.safeParse(req.body);
    if (!gid || !body.success) {
      res.status(400).json({ ok: false, error: body.success ? 'Data tidak valid.' : firstMessage(body.error) });
      return;
    }
    if (nameTaken(inv.id, body.data.name, gid)) {
      res.status(409).json({ ok: false, error: 'Nama tamu sudah ada. Bedakan, mis. "Ahmad (Kantor)".' });
      return;
    }
    const info = db.prepare('UPDATE guests SET name = ?, max_pax = ? WHERE id = ? AND invitation_id = ?').run(body.data.name, body.data.maxPax, gid, inv.id);
    if (info.changes === 0) {
      res.status(404).json({ ok: false, error: 'Tamu tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  });

  router.delete('/guests/:gid', (req, res) => {
    const gid = toId(req.params.gid);
    const info = gid ? db.prepare('DELETE FROM guests WHERE id = ? AND invitation_id = ?').run(gid, invOf(res).id) : { changes: 0 };
    if (info.changes === 0) {
      res.status(404).json({ ok: false, error: 'Tamu tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  });

  // ── Template pesan WhatsApp ───────────────────────────────────────────────────────────────
  router.get('/wa-template', (_req, res) => {
    const c = invOf(res).content;
    res.json({ ok: true, template: c?.whatsappTemplate?.trim() ? c.whatsappTemplate : DEFAULT_WA_TEMPLATE, default: DEFAULT_WA_TEMPLATE, variables: WA_VARIABLES });
  });

  router.put('/wa-template', (req, res) => {
    const inv = invOf(res);
    const raw = req.body?.template;
    if (!inv.content || typeof raw !== 'string') {
      res.status(400).json({ ok: false, error: 'Data tidak valid.' });
      return;
    }
    const template = raw.replace(/\r\n/g, '\n').trim();
    if (template.length > WA_TEMPLATE_MAX) {
      res.status(400).json({ ok: false, error: `Template pesan maksimal ${WA_TEMPLATE_MAX} karakter.` });
      return;
    }
    if (template && !template.includes('{tautan}')) {
      res.status(400).json({ ok: false, error: 'Template pesan harus memuat {tautan} agar tamu mendapat tautan undangannya.' });
      return;
    }
    // Sama dengan bawaan / kosong → simpan sebagai bawaan (mengikuti perubahan template bawaan di masa depan).
    const value = template === DEFAULT_WA_TEMPLATE || template === '' ? undefined : template;
    saveContent(db, inv.id, { ...inv.content, whatsappTemplate: value }, now());
    res.json({ ok: true });
  });

  // ── Ekspor CSV ────────────────────────────────────────────────────────────────────────────
  router.get('/export.csv', (_req, res) => {
    const inv = invOf(res);
    const c = inv.content;
    const tz = c?.timezone ?? 'Asia/Jakarta';
    const tzl = c?.timezoneLabel ?? 'WIB';
    const sessions = c?.sessions ?? [];
    const header = [
      'No', 'Nama', 'Status', 'Jumlah Orang',
      ...sessions.map((s) => s.label),
      'Ucapan', 'Ucapan Tampil Publik', 'Disembunyikan', 'Kode Tamu', 'Dikirim', 'Terakhir Diubah',
    ];
    const rows = listRsvps(inv.id).map((r, i) => {
      const chosen = r.sessions ? r.sessions.split(',') : [];
      return [
        i + 1,
        r.name,
        ATTENDANCE_LABEL[r.attendance] ?? r.attendance,
        r.pax,
        ...sessions.map((s) => (chosen.includes(s.key) ? 'Ya' : '-')),
        r.message,
        r.show_message ? 'Ya' : 'Tidak',
        r.hidden ? 'Ya' : 'Tidak',
        r.guest_code ?? '',
        formatDateTime(r.created_at, tz, tzl),
        formatDateTime(r.updated_at, tz, tzl),
      ];
    });
    const stamp = new Date(now()).toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="rsvp-${inv.slug}-${stamp}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(toCsv(header, rows));
  });

  return router;
}
