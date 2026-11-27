# PRD — Platform Undangan Online (undangan.sahoor.cloud)

Versi 1 · 27 November 2026 · Status: draf untuk disetujui pemilik

## 1. Latar belakang

Saat ini repo ini menyajikan **satu** undangan (Husein & Zahroh) langsung di akar domain
`wedding.sahoor.cloud`. Undangan belum disebar ke tamu. Pemilik ingin menjadikannya **usaha jasa undangan online**:

- akar domain berisi **landing page penjualan**;
- tiap klien mendapat alamat sendiri: `domain/<nama-perempuan>-<nama-laki-laki>`;
- satu **panel admin** di `/admin` untuk mengelola semua undangan.

## 2. Tujuan dan bukan tujuan

**Tujuan**
1. Domain utama menjadi `undangan.sahoor.cloud`.
2. `/` = landing page yang menjual jasa, nyaman di ponsel **dan** desktop.
3. `/<slug>` = undangan klien. Undangan saat ini pindah ke `/zahroh-husein`.
4. `/admin` = panel admin berpassword (satu password, tanpa akun ganda), cukup untuk operasional harian.
5. Tombol "Hubungi Admin" membuka WhatsApp pemilik.
6. Tetap Express + better-sqlite3 + Vue (stack yang sudah dipakai dan dikuasai).

**Bukan tujuan (versi ini)**
- Klien membuat/mengedit undangannya sendiri (self-service builder).
- Pembayaran online, akun pengguna, multi-admin.
- Domain kustom per klien.

## 3. Pengguna

| Pengguna | Kebutuhan |
|---|---|
| Calon pembeli (pengunjung landing) | Melihat contoh, fitur, harga; menghubungi admin lewat WhatsApp |
| Tamu undangan | Membuka `/<slug>?to=Nama&g=KODE`, membaca undangan, RSVP & ucapan |
| Admin (pemilik) | Mengelola undangan, tamu, tautan, RSVP, ucapan, nomor WhatsApp |
| Pengembang (pemilik juga) | Menambah undangan klien baru: isi berkas konten (+ tema bila perlu), lalu deploy |

## 4. Peta alamat (URL)

| Alamat | Isi |
|---|---|
| `/` | Landing page |
| `/contoh` | Undangan contoh (data fiktif "Fulan & Fulanah") untuk calon pembeli. RSVP tidak disimpan |
| `/zahroh-husein` | Undangan klien saat ini (tautan tamu: `/zahroh-husein?to=Nama&g=KODE`) |
| `/admin` | Panel admin |
| `/api/site` | Data publik landing (nomor WhatsApp) |
| `/api/i/<slug>/…` | API undangan: status RSVP, data tamu berkode, kirim RSVP, dinding ucapan |
| `/api/admin/…` | API admin (wajib login) |

- Slug: huruf kecil, angka, tanda hubung, 3–60 karakter. Kata cadangan tidak boleh dipakai sebagai slug
  (`admin`, `api`, `assets`, `img`, `music`, `inv`, `contoh`, dll.).
- Slug tidak dikenal atau undangan berstatus **draf/arsip** → halaman 404 yang ramah, dengan tautan ke landing.
- **Domain lama** `wedding.sahoor.cloud` dialihkan permanen (301) ke `undangan.sahoor.cloud` dengan path yang sama
  (diatur di Caddy, bukan di aplikasi). Karena undangan belum disebar, tidak ada tautan tamu lama yang perlu dipertahankan.

> **Asumsi yang perlu dikonfirmasi:** butir 2–3 permintaan menyebut `wedding.sahoor.cloud/…`, sementara butir 1
> meminta domain menjadi `undangan.sahoor.cloud`. PRD ini menganggap **semuanya pindah ke `undangan.sahoor.cloud`**
> dan domain lama hanya mengalihkan.

## 5. Model data

Konten undangan (teks, ayat, nama, jadwal, alamat) tetap ditulis pengembang di berkas kode, karena tiap undangan
memiliki desain khusus. Database hanya menyimpan data **operasional** yang diubah admin atau tamu.

**Berkas konten:** `config/invitations/<slug>.ts` (data murni, dipakai bersama server & web), didaftarkan di
`config/invitations/index.ts` bersama nama tema (`walimah` = desain saat ini).

**Tabel baru dan perubahan (migration `002_platform.sql`):**

```
invitations(id, slug UNIQUE, title, theme, status 'aktif'|'draf'|'arsip'|'contoh',
            rsvp_close_at, default_max_pax, wishes_mode 'langsung'|'moderasi', created_at, updated_at)
guests      + invitation_id   (kode tamu unik per undangan; nama unik per undangan)
rsvps       + invitation_id
settings(key PK, value)       — mis. whatsapp_number
```

- Data lama (tamu & RSVP uji) otomatis menjadi milik undangan `zahroh-husein` saat migrasi.
- Saat server start, setiap slug di registri konten yang belum ada di tabel `invitations` didaftarkan otomatis
  (status awal `draf`; `contoh` berstatus `contoh`). Admin mengaktifkannya dari panel.
- Status `contoh`: RSVP divalidasi seperti biasa, tetapi **tidak disimpan**. Respons berlabel "mode contoh".

## 6. Kebutuhan fungsional

### 6.1 Landing page (`/`)
Bagian, berurutan:
1. Hero: judul jualan, subjudul, tombol **Lihat Contoh** (`/contoh`) dan **Hubungi Admin** (WhatsApp), mockup ponsel
   berisi tangkapan layar undangan.
2. Keunggulan: misalnya tautan nama tamu personal, RSVP dan ucapan tersimpan, musik latar, peta lokasi,
   tampilan ponsel, nuansa islami (ayat, adab walimah, konsep infishal).
3. Cara pesan dalam 3–4 langkah: hubungi admin → kirim data → revisi → sebar tautan.
4. Contoh/galeri: tangkapan layar beberapa bagian undangan.
5. Paket & harga: diatur di `config/landing.ts`. Harga awal adalah **placeholder** yang wajib diisi pemilik.
6. FAQ singkat.
7. CTA penutup + footer.
- Tombol WhatsApp melayang di pojok (ponsel dan desktop).
- Responsif: satu kolom di ponsel, dua kolom/kisi di desktop (≥ 1024 px).
- Gambar foto diunduh dari sumber berlisensi bebas (Unsplash/Pexels), disimpan dan dikompres di repo (WebP).
  Atribusi dicatat di `ATTRIBUTION.md`. Tidak ada hotlink ke situs luar.
- Landing **boleh** diindeks mesin pencari (meta deskripsi + OG). Undangan klien tetap `noindex`.

### 6.2 Hubungi Admin
- Tautan `https://wa.me/<nomor>?text=<pesan awal>`. Pesan awal: "Assalamu'alaikum, saya tertarik membuat undangan online …".
- Nomor diisi admin di panel (Pengaturan). Selama kosong, tombol tetap tampil tetapi menampilkan pesan
  "Nomor admin belum diatur" (tidak ada tautan rusak).

### 6.3 Undangan (`/<slug>`)
- Tampilan sama dengan undangan sekarang (tema `walimah`), dengan konten dari berkas slug tersebut.
- Pratinjau WhatsApp (OG) per undangan: server menyisipkan judul, deskripsi, dan gambar milik slug ke HTML.
- Semua API undangan memakai slug. Tamu berkode hanya berlaku di undangannya sendiri.

### 6.4 Panel admin (`/admin`)
- **Login:** satu password (hash scrypt di `.env`, dibuat `npm run admin:password`). Cookie sesi httpOnly +
  SameSite=Strict + Secure, berlaku 8 jam. Penguncian per IP setelah gagal berulang, rate limit, dan cek Origin.
  Fitur keamanan ini sudah ada dan dipertahankan.
- **Beranda:** daftar undangan (slug, judul, status, jumlah tamu, jumlah RSVP, total orang hadir) + tautan buka.
- **Detail undangan:**
  - Pengaturan: status, tanggal tutup RSVP, kuota default orang per RSVP, mode ucapan (langsung/moderasi).
  - Rekap: hadir/tidak/ragu, orang per sesi.
  - Tamu: tambah, ubah (nama, kuota), hapus, impor tempel CSV/baris; tautan personal + salin teks WhatsApp.
  - RSVP & ucapan: daftar, sembunyikan/tampilkan ucapan, hapus RSVP (untuk membersihkan data uji).
  - Unduh CSV.
- **Pengaturan situs:** nomor WhatsApp admin.

## 7. Kebutuhan non-fungsional
- Keamanan: validasi Zod di server, CSP ketat, honeypot dan rate limit RSVP, tidak menyimpan IP mentah,
  status kehadiran tidak pernah tampil publik.
- Kinerja landing: LCP < 2,5 dtk di 4G, gambar WebP dengan ukuran sesuai layar, lazy-load di bawah lipatan.
- Aksesibilitas: kontras teks ≥ 4.5:1, navigasi keyboard, `prefers-reduced-motion`.
- Data: SQLite di lokasi produksi yang sudah ada; migrasi otomatis saat start; backup harian tetap berjalan.

## 8. Revisi Client 2 (undangan Husein & Zahroh)

Dikerjakan bersamaan, sebagai konten tema `walimah`:
1. Bagian Wedding Gift dihapus.
2. Pemberitahuan: judul "Konsep Walimah" (tanpa kata infishal tamm), lalu teks Arab, transliterasi, dua paragraf,
   "Yang perlu diketahui" (3 butir), dan penutup, mengikuti website referensi.
3. RSVP tanpa tenggat H-7. Form terbuka sampai sepekan setelah hari H (3 Januari 2027, 23.59 WIB).
   Kalimat pemberitahuan tenggat dihapus.
4. Hero: kaligrafi دعوة زفاف lurus tanpa hiasan hati, dan logo inisial dari sampul ikut ditampilkan.
5. "AzZahroh" ditulis "Azzahroh".
6. Waktu & tempat: kembali ke format kapsul panjang dengan judul Arab عقد الزواج / وليمة العرس, judul sesi
   huruf kapital di awal kata (bukan kapital semua), tanpa tombol Google Calendar.
7. Narasi mengundang dari orang tua ("pernikahan putra putri kami"), mengikuti referensi gambar no. 9.

## 9. Rencana rilis
1. Lokal: Revisi Client 2 → restrukturisasi multi-undangan → landing → admin → uji → tangkapan layar.
2. Commit, lalu push dan deploy **hanya setelah pemilik setuju**.
3. VPS (oleh pemilik/atas izin): tambah DNS `undangan.sahoor.cloud` → IP VPS; Caddyfile: blok baru
   `undangan.sahoor.cloud` → `127.0.0.1:4234`, ubah `wedding.sahoor.cloud` menjadi `redir https://undangan.sahoor.cloud{uri} permanent`;
   ubah `PUBLIC_BASE_URL` di `.env`; `deploy-app wedding`.

## 10. Pertanyaan terbuka
1. Konfirmasi domain: semua pindah ke `undangan.sahoor.cloud`, dan `wedding.` hanya mengalihkan?
2. Nomor WhatsApp admin (bisa diisi belakangan di panel).
3. Daftar paket dan harga untuk landing page.
4. Nama merek usaha (sementara: "Undangan Sahoor").
5. Bolehkan tangkapan layar undangan Husein & Zahroh dipakai di landing? (Rencana: memakai `/contoh` dengan data fiktif.)

---

## 11. Perubahan versi 1.1 (27 November 2026, setelah tinjauan pemilik)

Jawaban pertanyaan terbuka: domain pindah ke `undangan.sahoor.cloud` (domain lama tetap aktif sebagai pengalihan);
nomor WhatsApp diisi belakangan di panel; nama merek sementara "Undangan"; tangkapan layar undangan Husein & Zahroh
boleh dipakai di landing.

Keputusan baru:
1. **Konten undangan disimpan di database** dan diatur dari panel (tab Konten), bukan berkas kode.
   Undangan bawaan ada di `seed/<slug>/` dan dimuat sekali saat pertama jalan.
2. **Folder berkas per undangan:** `<FILES_DIR>/<slug>/publik` (logo, musik, foto, og.jpg — publik) dan
   `<slug>/referensi` (bahan dari klien — hanya admin). Diunggah dari panel.
3. **5 tema desain siap pakai** (Hydrangea Biru, Sage Garden, Dusty Rose, Champagne, Lilac); dipilih per undangan,
   bisa dipratinjau lewat `?tema=` pada undangan contoh. Paket Rahmah menyesuaikan desain per klien.
4. **Halaman kelola klien** `/<slug>/admin` dengan kata sandi per undangan (dibuat admin): rekap, RSVP & ucapan,
   daftar tamu, CSV. Klien tidak bisa mengubah konten/pengaturan.
5. **Harga 3 paket:** Sakinah Rp49rb · Mawaddah Rp99rb (andalan) · Rahmah Rp199rb.
6. **Tampilan desktop undangan:** kolom undangan di kanan, panel ilustrasi tetap di kiri (mengikuti website referensi).
