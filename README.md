# Undangan · Platform Undangan Pernikahan Digital

Satu aplikasi untuk **menjual dan menjalankan** undangan pernikahan online:

| Alamat | Isi |
|---|---|
| `/` | Landing page penjualan (ponsel & desktop): katalog 5 tema, paket harga, tombol "Hubungi Admin" ke WhatsApp |
| `/<slug>` | Undangan klien, mis. `/zahroh-husein?to=Nama&g=KODE` |
| `/<slug>/admin` | Halaman kelola milik klien (kata sandi per undangan): RSVP, ucapan, daftar tamu, CSV |
| `/contoh` | Undangan contoh (data fiktif); `?tema=sage` dst. untuk melihat tiap tema. RSVP tidak disimpan |
| `/admin` | Panel admin utama: semua undangan, konten, tema, berkas, pengaturan |

Rencana produk: [docs/PRD-platform.md](docs/PRD-platform.md).

## Fitur

- **Undangan:** sampul dengan nama tamu, kaligrafi, ayat, narasi orang tua, mempelai, hitung mundur, waktu & tempat + Google Maps, tausiyah, konsep walimah/infishal & adab, wedding gift (opsional), RSVP + dinding ucapan, musik latar, pratinjau WhatsApp per undangan. Di desktop: kolom undangan di kanan, panel ilustrasi di kiri.
- **5 tema:** Hydrangea Biru, Sage Garden, Dusty Rose, Champagne, Lilac — ornamen digambar prosedural per tema.
- **Semua konten diatur dari panel** (disimpan di database), tanpa mengubah kode.
- **Berkas per undangan:** `<FILES_DIR>/<slug>/publik` (logo, musik, foto, og.jpg) dan `/referensi` (bahan dari klien, pribadi).
- **RSVP:** hadir / tidak / belum pasti, jumlah orang, pilihan sesi, ucapan. Validasi server, idempoten, anti-spam, kuota per tamu, tanggal tutup per undangan.
- **Privasi & keamanan:** status kehadiran tidak pernah publik; undangan draf hanya bisa dipratinjau admin/klien; kata sandi di-hash (scrypt); penguncian setelah gagal berulang; IP tidak disimpan mentah.

## Teknologi

Node.js 24 (TypeScript langsung), Express 5, SQLite (better-sqlite3), Zod, sharp, Vue 3, Vite 8, Tailwind CSS 4.

## Mulai cepat (Windows, PowerShell)

```powershell
npm install
Copy-Item .env.example .env
npm run admin:password
npm run dev
```

Buka `http://localhost:5173` (landing), `/zahroh-husein`, `/contoh?tema=rose`, `/admin`. Test: `npm test`.

## Dokumentasi

- **[TUTORIAL.md](TUTORIAL.md):** menjalankan lokal, membuat undangan klien, konten & tema & berkas, tamu, halaman kelola klien, landing page, deploy, checklist, pemecahan masalah.
- **[ATTRIBUTION.md](ATTRIBUTION.md):** sumber dan lisensi font, ikon, foto, dan ornamen.

## Struktur

```
config/landing.ts       teks, paket & harga landing page
shared/                 dipakai server & web: invitation.ts (skema konten), themes.ts (5 tema), date, sanitize
server/                 Express + SQLite: routes/ (public, admin, client, invitationData), lib/, migrations/
web/                    index.html (landing) · invite.html (undangan) · kelola.html (klien) · admin.html (panel)
web/src/                landing/ · undangan/ (tema walimah) · admin/ · kelola/ · lib/ · assets/themes/<tema>/
seed/<slug>/            undangan bawaan (konten JSON + berkas) yang dimuat ke database saat pertama jalan
scripts/                admin-password, guests-import, guest-links, db-backup, seed-apply, generate-art (ornamen semua tema), og-landing, brand-assets (logo & ikon)
tests/                  node:test + supertest
data/                   (tidak di git) undangan.db, files/<slug>/{publik,referensi}, backups/
```
