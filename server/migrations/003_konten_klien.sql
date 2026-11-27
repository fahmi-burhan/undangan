-- server/migrations/003_konten_klien.sql — konten undangan pindah ke database + akses klien per undangan.
-- Dipanggil oleh: server/migrate.ts (sekali, di dalam transaksi).
--
--  1. invitations.content : JSON konten undangan (lihat shared/invitation.ts). NULL = belum diisi
--     (diisi otomatis dari folder seed/ saat server start untuk undangan bawaan).
--  2. invitations.theme   : kini berisi ID tema desain (shared/themes.ts). Nilai lama 'walimah' → 'hydrangea'.
--  3. invitations.client_password_hash : kata sandi halaman kelola klien (/<slug>/admin), hash scrypt. NULL = belum dibuat.
--  4. client_sessions     : sesi login klien (hanya HASH token disimpan), terikat ke satu undangan.

ALTER TABLE invitations ADD COLUMN content TEXT;
ALTER TABLE invitations ADD COLUMN client_password_hash TEXT;
UPDATE invitations SET theme = 'hydrangea' WHERE theme = 'walimah';

CREATE TABLE client_sessions (
  token_hash    TEXT PRIMARY KEY,
  invitation_id INTEGER NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  expires_at    INTEGER NOT NULL
);
