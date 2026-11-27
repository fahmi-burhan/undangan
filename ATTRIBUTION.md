# Atribusi & Lisensi Aset

Semua aset pihak ketiga yang dipakai platform ini (landing page, undangan, panel admin), beserta sumber dan lisensinya. Versi dicek dari `node_modules/*/package.json`.

## Font (di-host sendiri lewat paket @fontsource)
| Font | Dipakai untuk | Sumber | Lisensi |
|---|---|---|---|
| Playfair Display 700 & 400 italic | Judul, nama | @fontsource/playfair-display 5.3.0 (Claus Eggers Sørensen) | SIL OFL 1.1 |
| Lato 400 & 700 | Teks isi | @fontsource/lato 5.3.0 (Łukasz Dziedzic) | SIL OFL 1.1 |
| Great Vibes 400 | Judul script, nama panggilan, monogram | @fontsource/great-vibes 5.3.0 (Robert Leuschke / TypeSETit) | SIL OFL 1.1 |
| Aref Ruqaa 700 | Salam berbahasa Arab, label sesi | @fontsource/aref-ruqaa 5.3.0 (The Aref Ruqaa Project Authors) | SIL OFL 1.1 |
| Amiri 400 | Ayat berharakat (undangan & landing) | @fontsource/amiri 5.3.0 (Khaled Hosny) | SIL OFL 1.1 |

## Ikon
| Aset | Sumber | Lisensi |
|---|---|---|
| Ikon garis (sendok-garpu, jam, tangan, baju, kamera, peta, kalender, dll.) | lucide-vue-next 1.0.0 | ISC |

## Ornamen & gambar
| Aset | Sumber | Lisensi |
|---|---|---|
| `web/src/assets/themes/<tema>/*.svg` — ornamen (buket, pita bunga atas, untaian sisi, latar cat air, sulur, ranting, kelopak) dalam 5 palet tema, dan `web/public/favicon.svg` | Digambar prosedural oleh `scripts/generate-ornaments.ts` (`npm run art`) khusus untuk proyek ini | Milik proyek |
| Kupu-kupu (`web/src/components/Butterfly.vue`) | Digambar langsung sebagai SVG untuk proyek ini | Milik proyek |
| `web/src/assets/themes/<tema>/*.svg` — adegan (cincin emas + karangan bunga, 4 corak rangkaian bunga tepi, masjid, lampion, bulan sabit, bintang, mushaf, burung) per tema | Digambar prosedural oleh `scripts/generate-scenes.ts` (`npm run art`) khusus untuk proyek ini | Milik proyek |
| `<FILES_DIR>/<slug>/publik/og.jpg` | Dibuat server (`server/lib/og.ts`, tombol di panel) dari ornamen tema + teks konten undangan | Milik proyek |
| `web/public/landing/og.jpg` | Dibuat oleh `scripts/og-landing.ts` dari foto Pexels + tangkapan layar undangan | Milik proyek (foto: Lisensi Pexels) |
| `web/src/assets/landing/layar-*.webp` | Tangkapan layar undangan Husein & Zahroh (pemilik platform menyetujui dipakai di landing page) | Milik proyek/klien |
| `web/src/assets/landing/tema-*.webp` | Tangkapan layar undangan contoh (data fiktif) di tiap tema | Milik proyek |
| Tekstur kertas | Noise SVG `feTurbulence` di `web/src/styles/main.css` | Milik proyek |

## Gambar dari klien
| Aset | Sumber | Lisensi |
|---|---|---|
| `seed/zahroh-husein/publik/logo.png` (logo cover) | Dari referensi klien no. 4 (`data/files/zahroh-husein/referensi/4.jpeg`), kiriman klien; latar dibuang dan diwarnai hitam oleh `scripts/process-assets.ts` | Milik klien (dibuat/dipilih klien) |
| `web/src/assets/brand/daawa-zifaf.svg` (kaligrafi "دعوة زفاف") | **Buatan sendiri**: huruf Arab diubah menjadi kurva vektor dari font Aref Ruqaa Bold (SIL OFL) oleh `scripts/generate-calligraphy.ts`, ditata lurus tanpa hiasan (Revisi Client 2). Tidak memakai gambar referensi | Milik proyek (huruf: SIL OFL) |

Kaligrafi tidak diambil dari gambar referensi klien (no. 7); gambar itu hanya dilihat sebagai gambaran gaya.

Nama Arab di sampul ("حسين" dan "الزهرة") adalah teks biasa dengan font Aref Ruqaa Bold (SIL OFL), bukan gambar.

## Musik
| Berkas | Sumber | Lisensi |
|---|---|---|
| `seed/zahroh-husein/publik/musik.m4a` | Dikirim klien (versi `.weba` di folder referensi tidak dipakai) | **PERLU CEK LISENSI**: judul, pencipta, dan izin penggunaannya belum diketahui. Pastikan klien berhak memakainya di undangan publik |

Musik berulang (loop) dan mulai hanya setelah tamu menekan "Buka Undangan"; tombol jeda selalu terlihat. Undangan `/contoh` tidak memakai musik ini.

## Foto landing page (Pexels)
Diunduh dari Pexels dan dikompres ke WebP di `web/src/assets/landing/`. Lisensi Pexels: gratis untuk penggunaan komersial, atribusi tidak wajib (tetap dicatat di sini dan di footer landing).

| Berkas | Halaman foto |
|---|---|
| `cincin-tangan-*.webp` | https://www.pexels.com/photo/elegant-wedding-rings-and-bouquet-close-up-31048922/ |
| `cincin-daun-*.webp` | https://www.pexels.com/photo/wedding-rings-on-a-plate-in-form-of-a-leaf-10133743/ |
| `anemon-*.webp` | https://www.pexels.com/photo/a-ring-in-white-box-and-flowers-16975985/ |

Sengaja dipilih foto tanpa wajah, sesuai posisi undangan syar'i.

## Referensi (tidak disalin)
- Video undangan Instagram milik pasangan (`data/files/zahroh-husein/referensi/undangan-husein-zahroh.mp4`): dipakai sebagai sumber data acara dan acuan ritme gerak. Tidak ada frame, ilustrasi, atau audio yang disalin.
- Foto palet, mockup, dan stationery di folder referensi klien: dipakai sebagai acuan warna dan suasana.
- ourinvidigi.com/nisa-fairuz (referensi website terbaru dari klien, menggantikan yang lama): dipakai hanya sebagai acuan struktur dan gaya (sampul berjendela lengkung, perubahan warna latar yang tegas dengan pita motif, halaman panjang berlatar diam, bagian rekening yang bisa dibuka). Tidak ada kode, CSS, aset, ilustrasi, atau teks yang disalin, dan nama/merek vendor tidak dipakai. **Pengecualian atas permintaan klien (Revisi Client 2):** teks bagian "Konsep Walimah" (dua paragraf, butir "yang perlu diketahui", dan penutup) mengikuti kata per kata teks di website referensi itu.
- Narasi pembuka dari orang tua ("Alhamdulillah … pernikahan putra putri kami") mengikuti gambar referensi no. 9 kiriman klien.

## Pustaka perangkat lunak utama
Vue 3.5 (MIT), Express 5.3 (MIT), better-sqlite3 13.2 (MIT), Zod 4.6 (MIT), Tailwind CSS 4.3 (MIT), Vite 8.3 (MIT), sharp 0.35 (Apache-2.0; hanya dipakai saat membuat OG image).
