# Tutorial Penggunaan & Deploy

Panduan langkah demi langkah (Windows + VPS). Ringkasan proyek ada di [README.md](README.md).

---

## 1. Menjalankan di Windows (lokal)

Butuh **Node.js 24** atau lebih baru (`node -v`). Semua perintah dijalankan di **PowerShell**, dari folder proyek.

1. Pasang dependensi: `npm install`
2. Buat berkas pengaturan: `Copy-Item .env.example .env`
3. Buat kata sandi admin (mengisi `ADMIN_PASSWORD_HASH` dan `IP_SALT` di `.env`): `npm run admin:password`
4. Jalankan mode pengembangan (API + tampilan, reload otomatis): `npm run dev`
5. Buka di browser:
   - Landing page: `http://localhost:5173/`
   - Undangan: `http://localhost:5173/zahroh-husein?to=Nama%20Tamu`
   - Undangan contoh per tema: `http://localhost:5173/contoh?tema=sage` (hydrangea, sage, rose, champagne, lilac)
   - Panel admin: `http://localhost:5173/admin`
   - Halaman kelola klien: `http://localhost:5173/zahroh-husein/admin`

Saat pertama jalan, undangan bawaan di folder `seed/` (Husein & Zahroh, contoh) otomatis dimasukkan ke database beserta berkasnya.

**Uji dari ponsel di Wi-Fi yang sama:** lihat IP komputer dengan `ipconfig`, lalu buka `http://IP-KOMPUTER:5173` di ponsel.

**Mode produksi lokal:** `npm run build` lalu `npm start`, buka `http://localhost:<PORT>`.

**Test otomatis:** `npm test`

---

## 2. Cara kerja platform

| Bagian | Disimpan di | Diubah lewat |
|---|---|---|
| Konten undangan (nama, jadwal, tempat, ayat, adab, rekening, pilihan logo/musik) | Database (`invitations.content`) | Panel → undangan → **Konten** |
| Tema, status, tutup RSVP, kuota, mode ucapan, akses klien | Database | Panel → **Tema & Berkas**, **Pengaturan** |
| Logo, musik, foto, gambar pratinjau | `FILES_DIR/<slug>/publik/` | Panel → **Tema & Berkas** |
| Referensi dari klien (foto, video, catatan revisi) | `FILES_DIR/<slug>/referensi/` (pribadi) | Panel → **Tema & Berkas** |
| Tamu, RSVP, ucapan | Database | Panel admin atau halaman kelola klien |
| Tampilan tema (layout, animasi, ornamen) | Kode (`web/src/undangan/`, `web/src/assets/themes/`) | Pengembang |

`FILES_DIR` default `data/files`. Contoh: referensi Husein & Zahroh ada di `data/files/zahroh-husein/referensi/` (termasuk `REFERENSI.md` berisi catatan revisi klien).

| Status | Arti |
|---|---|
| **Aktif** | Bisa dibuka tamu, RSVP tersimpan |
| **Draf** | Tertutup untuk publik (404); admin & klien yang sedang login tetap bisa membuka (pratinjau) |
| **Arsip** | Acara selesai, tautan tidak bisa dibuka lagi; data tetap tersimpan |
| **Contoh** | Untuk calon pembeli: bisa dibuka publik, `?tema=` boleh dipakai, RSVP **tidak disimpan** |

---

## 3. Membuat undangan klien baru

1. Panel admin → **Undangan baru**: isi nama panggilan pria & wanita, alamat (otomatis `nama-wanita-nama-pria`), dan tema.
2. Undangan dibuat berstatus **Draf** dengan teks contoh. Buka tab **Tema & Berkas**:
   - unggah logo (PNG transparan) dan musik (MP3/M4A) ke folder publik;
   - unggah bahan dari klien ke folder **referensi**;
   - coba tema lain lewat tombol **Pratinjau**.
3. Tab **Konten**: isi semua teks, pilih logo & musik dari berkas yang diunggah, simpan. Kesalahan isian ditampilkan di atas form.
4. **Tema & Berkas → Buat gambar** pratinjau WhatsApp (ulangi bila nama/tanggal/tema berubah).
5. Periksa undangan (tombol **Buka**), lalu **Pengaturan → Status: Aktif**.
6. **Pengaturan → Akses klien**: buat kata sandi, lalu **Salin pesan untuk klien** dan kirim ke klien.

---

## 4. Tema

Lima tema ada di [shared/themes.ts](shared/themes.ts) (warna bunga, krem, daun, dan nada latar). Gambar ornamen tiap tema dibuat kode:
```powershell
npm run art
```
Hasil: `web/src/assets/themes/<tema>/*.svg`. Menambah tema: tambahkan entri di `shared/themes.ts`, jalankan `npm run art`, ambil tangkapan layar `/contoh?tema=<id>` untuk landing (lihat bagian 8), build.

Bentuk ornamen ada di [scripts/lib/art.ts](scripts/lib/art.ts), [scripts/generate-ornaments.ts](scripts/generate-ornaments.ts), dan [scripts/generate-scenes.ts](scripts/generate-scenes.ts). Kaligrafi "دعوة زفاف": `npm run calligraphy`.

---

## 5. Daftar tamu & tautan personal

Tautan personal `https://domain/<slug>?to=Nama&g=KODE`:
- `to` menampilkan nama tamu di sampul;
- `g` adalah **kode tamu** unik per undangan: server memakainya untuk kuota orang tamu itu, dan agar RSVP ulang memperbarui jawaban lama.

Di panel admin atau halaman kelola klien → tab **Tamu**:
- **Tambah tamu:** nama + kuota orang.
- **Tambah banyak sekaligus:** tempel daftar, satu tamu per baris (`Nama` atau `Nama,kuota`; nama berkoma diberi tanda kutip, mis. `"Bu Ani, S.Pd.",2`). Aman diulang.
- Tiap tamu punya tombol **Salin tautan**, **Salin pesan**, dan **WhatsApp**.

Tamu tanpa tautan personal tetap bisa RSVP dengan kuota default undangan (Pengaturan).

---

## 6. Halaman kelola klien (`/<slug>/admin`)

- Klien masuk dengan kata sandi yang dibuat admin (Pengaturan → Akses klien).
- Isi: **Rekap** (hadir/belum pasti/tidak, orang per sesi), **RSVP & Ucapan** (cari, sembunyikan/tampilkan, hapus), **Tamu** (tambah/impor/ubah/hapus, tautan & pesan WhatsApp), unduh **CSV**.
- Klien tidak bisa mengubah konten, tema, berkas, status, atau tanggal tutup RSVP.
- Mengganti/mencabut kata sandi mengeluarkan klien dari semua perangkat.

---

## 7. Panel admin utama (`/admin`)

- **Undangan:** daftar semua undangan + tombol **Undangan baru**.
- **Per undangan:** Rekap, RSVP & Ucapan, Tamu, Konten, Tema & Berkas, Pengaturan, tombol **CSV** dan **Buka**.
- **Pengaturan situs:** nomor WhatsApp admin untuk tombol "Hubungi Admin" di landing page (boleh 08… atau 628…).
- **Keamanan:** hash scrypt; sesi 8 jam (cookie HttpOnly + SameSite=Strict + Secure di produksi); setelah 5 kali salah login dikunci 1, 2, 4 … menit (maks 60); permintaan dari situs lain ditolak.
- **Ganti kata sandi admin:** `npm run admin:password` di server, lalu restart aplikasi.

---

## 8. Landing page

- Teks, keunggulan, langkah, **3 paket & harga** (Rp49rb / Rp99rb / Rp199rb), add-on, dan FAQ: [config/landing.ts](config/landing.ts). Nama merek sementara "Undangan" → ubah `brand`.
- Katalog tema mengambil data [shared/themes.ts](shared/themes.ts) + gambar `web/src/assets/landing/tema-<id>.webp`.
- Foto Pexels (lihat ATTRIBUTION.md) dan tangkapan layar undangan ada di `web/src/assets/landing/`.
- Membuat ulang tangkapan layar: buka undangan di DevTools mode ponsel (390×844, skala 2×), simpan sebagai WebP lebar ±500 px dengan nama yang sama (`layar-sampul`, `layar-pembuka`, `layar-mempelai`, `layar-acara`, `layar-adab`, `layar-rsvp`, `tema-<id>`).
- Gambar pratinjau tautan landing: `npm run og:landing`.

---

## 9. Deploy ke VPS

Alurnya: **commit → push ke GitHub `main` → VPS menarik dari GitHub**.

### 9A. VPS yang dipakai saat ini (Caddy + pm2 + skrip deploy)
Detail host disimpan di catatan lokal yang tidak di-commit. Setelah push: `ssh <user-aplikasi>@<server> deploy-app undangan`.
Migrasi database berjalan otomatis saat aplikasi start; undangan bawaan dari `seed/` diisi bila kontennya masih kosong (konten yang sudah diubah di panel tidak ditimpa).

**Sekali saja untuk versi platform ini:**
1. `.env` aplikasi: `PUBLIC_BASE_URL=https://undangan.<domain>` dan `FILES_DIR=` folder di luar kode yang ikut dicadangkan (mis. folder berkas aplikasi di server).
2. Caddyfile (root): blok `undangan.<domain>` → `reverse_proxy 127.0.0.1:<PORT>`; blok domain lama → `redir https://undangan.<domain>{uri} permanent`; `systemctl reload caddy`.
3. Deploy (build ulang agar meta pratinjau ikut domain baru), lalu di panel: isi nomor WhatsApp, buat gambar pratinjau, buat akses klien.

### 9B. VPS baru tanpa panel (systemd + reverse proxy)
1. Pasang Node.js 24, git, dan reverse proxy (Caddy atau Nginx + certbot).
2. Buat user khusus aplikasi, `git clone` repo, `npm ci`.
3. `cp .env.example .env`, isi: `HOST=127.0.0.1`, `PUBLIC_BASE_URL=https://domain-anda`, `TRUST_PROXY=loopback`, `NODE_ENV=production`, `DB_PATH=` dan `FILES_DIR=` (di luar folder kode).
4. `npm run admin:password`, lalu `npm run build`.
5. Jalankan dengan systemd ([deploy/undangan.service](deploy/undangan.service)) atau pm2 ([deploy/ecosystem.config.cjs](deploy/ecosystem.config.cjs)).
6. Reverse proxy ke `127.0.0.1:<PORT>` dengan HTTPS. Contoh Nginx: [deploy/nginx-undangan.conf](deploy/nginx-undangan.conf) (naikkan `client_max_body_size` ke 200m untuk unggahan referensi).
7. Cadangkan database **dan** `FILES_DIR` setiap hari.

Catatan: `data/` dan `.env` tidak pernah masuk git. better-sqlite3 dan sharp membawa binary siap pakai untuk linux-x64/arm64.

---

## 10. Checklist sebelum undangan disebar

- [ ] **Konten:** cocok dengan data dari klien (nama, orang tua, tanggal, jam, lokasi, pengisi tausiyah).
- [ ] **Teks sakral:** ayat & teks Arab sudah diperiksa ulang oleh orang yang paham.
- [ ] **Peta:** tombol "Buka Google Maps" membuka lokasi yang benar.
- [ ] **Berkas:** logo & musik tampil/berbunyi; gambar pratinjau dibuat.
- [ ] **Pengaturan:** status **Aktif**, tanggal tutup RSVP & kuota sesuai, akses klien dibuat.
- [ ] **Uji RSVP dari ponsel** (Android & iPhone) lewat tautan WhatsApp sungguhan, lalu **hapus RSVP uji**.
- [ ] **Pratinjau WhatsApp:** kirim tautan ke diri sendiri; judul, deskripsi, dan gambar harus muncul.
- [ ] **HTTPS aktif** dan `NODE_ENV=production`; **backup** database & berkas berjalan.

---

## 11. Jika ada masalah

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| Undangan di mode dev menampilkan "server API belum jalan" | API belum hidup atau `PORT` diubah saat `npm run dev` berjalan | Jalankan ulang `npm run dev` |
| `/<slug>` "Undangan tidak ditemukan" | Undangan berstatus Draf/Arsip, atau slug salah | Ubah status di panel (admin/klien yang login tetap bisa pratinjau) |
| Simpan konten gagal "Berkas belum diunggah" | Logo/musik yang dipilih tidak ada di folder publik | Unggah dulu di Tema & Berkas |
| "Mohon tunggu beberapa detik" saat kirim RSVP | Form dikirim < 3 detik setelah tampil (anti-bot) | Tunggu sebentar lalu kirim lagi |
| Pratinjau WhatsApp tanpa gambar | Gambar pratinjau belum dibuat / `PUBLIC_BASE_URL` salah | Tema & Berkas → Buat gambar; cek `.env` |
| Klien tidak bisa masuk "Akses kelola belum dibuat" | Kata sandi klien belum dibuat | Panel → Pengaturan → Akses klien |
| Unggah berkas besar gagal di VPS | Batas ukuran reverse proxy | Naikkan batas body (Nginx `client_max_body_size`) |
