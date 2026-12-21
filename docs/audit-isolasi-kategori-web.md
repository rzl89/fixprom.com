# Audit kategori Idea Studio web

Dasar audit adalah commit `bbadf3d`. Saat pemeriksaan, katalog web menampilkan 20 kategori aktif dan dua kartu pemeliharaan. Pengujian mencakup 22 konfigurasi, termasuk dua kartu pemeliharaan agar siap ketika diaktifkan kembali. Komedi Meme dan Produktivitas tidak masuk lingkup audit. Status publik tiap kartu tetap mengikuti panel admin.

## Temuan dan tindakan

- Riwayat tanpa penanda kategori, judul tren lintas kategori dan contoh pengisi saat hasil kurang dapat menyisipkan topik asing. Web kini memeriksa penanda kategori dan subkategori, mengambil nama dari katalog server dan hanya menampilkan ide yang lolos. Sinyal tren memengaruhi cara penyajian menurut profil masing-masing. Klik tren dengan beberapa kategori membuka pemilih kategori.
- Pilihan pembuka, pemicu cerita, gaya bicara, kamera, musik dan efek suara kini mengikuti kategori aktif. Kategori iklan dan afiliasi tetap memiliki urutan kebutuhan, produk, demonstrasi, bukti dan ajakan.
- Draf, hasil ide, tokoh, detail produk dan foto dipisahkan di memori selama halaman Studio masih terbuka untuk akun yang sama. Bahasa, rasio dan durasi dapat dibawa jika didukung. Isian belum disimpan sebagai proyek dapat hilang ketika halaman ditutup atau dimuat ulang.
- Jumlah adegan mengikuti spesifikasi sebelum penulisan naskah. Pemeriksaan membandingkan adegan dan panel, kamera, batasan visual dan mode suara sebelum hasil baru diterima. Render dengan penanda kategori yang bertentangan ditolak sebelum menghubungi penyedia gambar atau menagih kredit.
- Konflik yang terdeteksi pada panduan Stickman menyebut Microdrama. Bagian itu menggunakan panduan bawaan Stickman selama peninjauan. Versi tersimpan tetap utuh. Admin dapat membaca usulan di editor. Bila konfigurasi bermasalah, server mencatat peringatan dan memakai bawaan kategori bersangkutan. Tanpa bawaan yang valid, permintaan berhenti.

## Batas kreatif tiap kategori

| Kategori | Topik dan cara penyajian |
| --- | --- |
| Perjalanan Waktu | Saksi di lokasi peristiwa. Gerak mata host, reaksi fisik dan momen penentu di panel 7 untuk sembilan panel. |
| Stickman | Komedi gerak figur garis dengan satu benda, jeda, lalu kejutan visual. |
| Animasi keseharian · pemeliharaan | Kebiasaan lokal, salah paham kecil dan ekspresi tokoh ilustrasi yang konsisten. |
| Microdrama dan Miniseri | Pilihan tokoh, tanggapan dan konsekuensi. Titanic boleh menjadi latar yang diminta pengguna. |
| What If | Satu asumsi berubah, akibatnya bisa diikuti langkah demi langkah. |
| Transformasi AI | Bentuk atau material berubah dengan titik pembanding yang tetap. |
| Miniatur dan raksasa | Kontras ukuran terbaca lewat benda pembanding nyata. |
| Fantasi dan mitologi | Aturan kekuatan, pantangan dan konsekuensi budaya dalam dunia cerita. |
| Restorasi | Kerusakan, kontak alat, tahap perbaikan dan hasil benda yang sama. |
| Pemandangan | Horizon, cuaca, sumber cahaya dan suara lingkungan. |
| Animasi anak | Satu objek belajar dan contoh sederhana yang aman sesuai usia. |
| Fakta edukatif | Satu fenomena terverifikasi dengan bukti atau perbandingan visual. |
| Misteri dan horor | Kejanggalan berulang dalam ruang yang tata letaknya konsisten. |
| Hewan peliharaan | Rangsangan indra, postur dan respons sukarela sesuai spesies. |
| Imajinasi makanan | Hidangan rekaan, kejutan bagian dalam dan tekstur. |
| Iklan produk | Detail makro, gerak kamera terkontrol dan bahasa merek berdasarkan bukti. |
| Affiliate dan ulasan | Demonstrasi langsung dengan ponsel dan bahasa kreator sehari-hari. |
| Memasak · pemeliharaan | Takaran, suhu, urutan bahan dan tanda kematangan. |
| DIY | Bahan, ukuran, sambungan dan uji fungsi. |
| Survival | Kenali bahaya dan pilih tindakan aman sesuai medan. |
| Berkebun | Gejala pada tanaman, kondisi tanah dan perubahan dalam rentang biologis yang wajar. |
| Eksperimen sains | Prediksi, kontrol, satu variabel dan pengamatan yang aman. |

## Cara memeriksa

Jalankan `npm test`, `npm run lint`, `npm run build` dan `node --test mcp-server/remote.check.mjs`. Pengujian `web-category-isolation.test.mjs` membandingkan 462 pasangan kategori berarah, katalog subkategori, perakitan prompt, keluaran kompilasi dan batasan gambar serta video. Uji penagihan memakai penyedia tiruan.

Pengujian ini menilai data dan instruksi yang dikirim. Model generatif masih bisa menyimpang secara makna meski metadata benar. Uji tanpa biaya tidak mengukur mutu hasil model langsung. Tidak ada migrasi basis data atau pembaruan panduan MCP dalam perubahan web ini.

## Rujukan format

Panduan publik untuk menilai cara membuka cerita, keaslian, demonstrasi dan format video pendek. Rujukan ini tidak memasok judul atau topik otomatis.

- [TikTok Business, Creative best practices](https://ads.tiktok.com/help/article/creative-best-practices)
- [Instagram, Best Practices for Creators](https://about.fb.com/news/2024/10/best-practices-education-hub-creators-instagram/)
- [Facebook, Rewarding Original Creators](https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/)
- [YouTube, Shorts tips](https://support.google.com/youtube/answer/12934772?hl=en)
