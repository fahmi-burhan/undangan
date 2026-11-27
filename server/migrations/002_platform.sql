-- server/migrations/002_platform.sql — dari SATU undangan menjadi PLATFORM banyak undangan.
-- Dipanggil oleh: server/migrate.ts (sekali, di dalam transaksi).
--
-- Perubahan:
--  1. Tabel `invitations` (data operasional per undangan: status, tutup RSVP, kuota default, mode ucapan).
--  2. Tabel `settings` (pengaturan situs, mis. nomor WhatsApp admin untuk landing page).
--  3. guests / rsvps / rsvp_sessions dibangun ulang dengan kolom invitation_id:
--     - kode & nama tamu unik PER undangan (bukan global);
--     - submission_id (UUID perangkat) unik PER undangan, agar satu perangkat yang membuka dua undangan
--       tidak menimpa RSVP undangan lain.
--  4. Semua data lama dipindahkan ke undangan pertama ('zahroh-husein', id = 1) apa adanya.
--
-- Urutan DROP/RENAME penting karena foreign_keys = ON:
--   tabel anak lama dihapus lebih dulu, lalu tabel baru di-RENAME (SQLite ikut memperbarui referensinya).

CREATE TABLE invitations (
  id              INTEGER PRIMARY KEY,
  slug            TEXT    NOT NULL UNIQUE,
  title           TEXT    NOT NULL,
  theme           TEXT    NOT NULL DEFAULT 'walimah',
  status          TEXT    NOT NULL DEFAULT 'draf' CHECK (status IN ('aktif', 'draf', 'arsip', 'contoh')),
  rsvp_close_at   TEXT    NOT NULL,
  default_max_pax INTEGER NOT NULL DEFAULT 2 CHECK (default_max_pax BETWEEN 1 AND 20),
  wishes_mode     TEXT    NOT NULL DEFAULT 'langsung' CHECK (wishes_mode IN ('langsung', 'moderasi')),
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Undangan pertama (yang sudah berjalan sebelum platform). Nilai sesuai Revisi Client 2:
-- RSVP dibuka sampai sepekan setelah hari H.
INSERT INTO invitations (id, slug, title, theme, status, rsvp_close_at, default_max_pax, wishes_mode)
VALUES (1, 'zahroh-husein', 'Husein & Zahroh', 'walimah', 'aktif', '2027-01-03T23:59:59+07:00', 2, 'langsung');

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- ── guests ────────────────────────────────────────────────────────────────────────────────
CREATE TABLE guests_new (
  id            INTEGER PRIMARY KEY,
  invitation_id INTEGER NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  code          TEXT    NOT NULL,
  name          TEXT    NOT NULL,
  max_pax       INTEGER NOT NULL CHECK (max_pax BETWEEN 1 AND 20),
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (invitation_id, code),
  UNIQUE (invitation_id, name)
);
INSERT INTO guests_new (id, invitation_id, code, name, max_pax, created_at)
  SELECT id, 1, code, name, max_pax, created_at FROM guests;

-- ── rsvps ─────────────────────────────────────────────────────────────────────────────────
CREATE TABLE rsvps_new (
  id            INTEGER PRIMARY KEY,
  invitation_id INTEGER NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  guest_id      INTEGER UNIQUE REFERENCES guests_new(id) ON DELETE SET NULL,
  submission_id TEXT    NOT NULL,
  name          TEXT    NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  attendance    TEXT    NOT NULL CHECK (attendance IN ('hadir', 'tidak', 'ragu')),
  pax           INTEGER NOT NULL CHECK (pax BETWEEN 0 AND 20),
  message       TEXT    NOT NULL DEFAULT '' CHECK (length(message) <= 500),
  show_message  INTEGER NOT NULL DEFAULT 1 CHECK (show_message IN (0, 1)),
  hidden        INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
  ip_hash       TEXT    NOT NULL,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  UNIQUE (invitation_id, submission_id),
  CHECK ((attendance = 'tidak' AND pax = 0) OR (attendance <> 'tidak' AND pax >= 1))
);
INSERT INTO rsvps_new (id, invitation_id, guest_id, submission_id, name, attendance, pax, message, show_message,
                       hidden, ip_hash, created_at, updated_at)
  SELECT id, 1, guest_id, submission_id, name, attendance, pax, message, show_message,
         hidden, ip_hash, created_at, updated_at FROM rsvps;

-- ── rsvp_sessions ─────────────────────────────────────────────────────────────────────────
CREATE TABLE rsvp_sessions_new (
  rsvp_id     INTEGER NOT NULL REFERENCES rsvps_new(id) ON DELETE CASCADE,
  session_key TEXT    NOT NULL,
  PRIMARY KEY (rsvp_id, session_key)
);
INSERT INTO rsvp_sessions_new (rsvp_id, session_key) SELECT rsvp_id, session_key FROM rsvp_sessions;

-- ── tukar tabel lama dengan yang baru ────────────────────────────────────────────────────
DROP INDEX IF EXISTS idx_rsvps_wall;
DROP TABLE rsvp_sessions;
DROP TABLE rsvps;
DROP TABLE guests;
ALTER TABLE guests_new RENAME TO guests;
ALTER TABLE rsvps_new RENAME TO rsvps;
ALTER TABLE rsvp_sessions_new RENAME TO rsvp_sessions;

CREATE INDEX idx_rsvps_wall ON rsvps (invitation_id, show_message, hidden, created_at);
CREATE INDEX idx_guests_invitation ON guests (invitation_id);

-- Catatan spam ikut dicatat per undangan (NULL = tidak diketahui / data lama).
ALTER TABLE spam_log ADD COLUMN invitation_id INTEGER;
