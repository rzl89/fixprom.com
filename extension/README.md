# Fixprom Connect 0.2.1

Uji internal untuk Chrome desktop 120+. Gunakan profil Chrome khusus tanpa pengaturan proxy organisasi, VPN, atau ekstensi pengatur jaringan lain. Aturan PAC mengembalikan DIRECT untuk domain di luar muse.ai dan subdomainnya sehingga dapat menggantikan proxy sistem. Login federasi, penyimpanan eksternal dan WebRTC dapat menggunakan jaringan biasa.

## Konfigurasi

- Halaman dan API harus aktif di https://www.fixprom.com/connect dan /api/connect. Verifikasi admin memakai RPC is_admin dengan token pengguna. Akun uji tambahan diatur lewat FIXPROM_CONNECT_TESTERS di Vercel, berupa UUID Supabase dipisah koma. Tanpa daftar ini hanya admin yang diterima.
- Gunakan FIXPROM_CONNECT_SECRET acak khusus server untuk tanda tangan. Jika kosong, implementasi menggunakan HMAC dengan pemisahan konteks dan rahasia SUPABASE_SERVICE_ROLE_KEY yang sudah tersedia di backend. Jangan masukkan kunci server ke ekstensi.
- Verifikasi berlaku delapan jam per sesi Chrome. Perubahan izin berlaku saat verifikasi berikutnya. Jangan jadikan ekstensi sebagai satu-satunya pengaman untuk data atau fitur berbayar.
- Jalankan npm test -- extension/connect.test.mjs dan npm run build. Kemas isi folder extension/connect dengan manifest.json di akar ZIP. Pertahankan key publik di manifest agar ID ekstensi cocok dengan website dan API.

## Pengujian manual

1. Ekstrak ZIP, buka chrome://extensions, aktifkan Mode pengembang dan pilih Load unpacked pada folder hasil ekstraksi.
2. Login sebagai admin di www.fixprom.com/connect lalu klik Hubungkan akun dan Kelola proxy. Uji juga penolakan akun biasa pada profil terpisah.
3. Tempel satu URL seperti `http://user:password@IP:port/`, contoh `curl --proxy "URL" https://ipv4.webshare.io/`, atau `IP:port:user:password` ke kolom tempel. Tanpa awalan protokol, pilih jenis sesuai penyedia. Periksa alamat sebelum klik Hubungkan & uji. Teks diproses lokal. Hapus salinan dari clipboard setelah digunakan. Alternatifnya, isi kolom secara manual dengan IPv4 publik dan port proxy pribadi. Untuk HTTP gunakan otorisasi IP jika tersedia. HTTP Basic dapat dibaca pada jalur menuju proxy HTTP. HTTPS memerlukan sertifikat valid untuk alamat IP proxy.
4. Klik Hubungkan & uji. Jika tes gagal, klik Uji di tab Chrome dan buka kembali popup untuk melihat hasil navigasi. Cek transaksi di dashboard penyedia untuk memastikan Muse.ai melewati proxy. Tes hanya memeriksa respons web. Uji juga proxy yang berhenti merespons. Pastikan situs lain masih terbuka dan koneksi baru ke Muse.ai gagal.
5. Buka Muse.ai, login sendiri, lalu unduh MP4 ke laptop. Periksa pemutaran, nama dan ukuran file. Periksa domain pendukung yang benar-benar diperlukan sebelum memperluas cakupan.
6. Tutup tab Muse.ai sebelum memutus proxy. Saat logout atau masa akses berakhir, aturan memblokir domain Muse sampai tersambung kembali atau tombol Putuskan proxy dipilih. Tutup profil untuk membersihkan cache autentikasi yang dikelola Chrome.
