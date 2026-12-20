# Sinkronisasi kunci platform Fixprom

## Aktivasi satu kali

1. Terapkan migrasi `20261220100651_platform_key_sync.sql` sebelum merilis server. Pertahankan `PLATFORM_LLM_MASTER_KEY` dan `SUPABASE_SERVICE_ROLE_KEY` di Production.
2. Buat token Vercel dengan cakupan tim Fixprom yang mengizinkan pengelolaan variabel proyek dan pembuatan deployment. Simpan sebagai `FIXPROM_VERCEL_TOKEN` bertipe Sensitive hanya di Production. Jangan gunakan awalan `VITE_`.
3. Redeploy Production dari main agar fungsi membaca token. Pastikan variabel sistem Vercel aktif.
4. Di Panel Admin → AI & Model LLM, gunakan **Sinkronkan Ulang** dan PIN untuk setiap kunci lama. Jika kunci gambar sama dengan kunci utama, cukup sinkronkan kunci utama. Tunggu sampai deployment selesai sebelum menyinkronkan layanan berikutnya.
5. Tekan **Muat Ulang Status** untuk memeriksa deployment dan kecocokan kunci produksi. Status per lingkungan merekam hasil penulisan terakhir. Perubahan manual di Vercel setelah itu tidak terdeteksi di Preview dan Development.

| Slot | Variabel proyek |
| --- | --- |
| OpenAI utama | `OPENAI_API_KEY` |
| OpenAI gambar | `OPENAI_IMAGE_API_KEY` |
| Gemini | `GEMINI_API_KEY` |
| Resend | `RESEND_API_KEY` |

## Rotasi

Server memeriksa daftar model atau izin Resend sebelum menyimpan. Daftar model tidak menjamin kuota atau izin render. Kunci gambar yang kosong atau sama mengikuti kunci utama. Kunci gambar berbeda dikelola sendiri.

Kunci disimpan terenkripsi di Supabase. Vercel menerima nilai di Production dan Preview sebagai Sensitive, serta di Development sebagai Encrypted. Anggota tim yang dapat menarik variabel Development dapat membaca kunci. Batasi akses tim dan kode yang diizinkan berjalan di Preview.

Jika Vercel gagal, perubahan Supabase tetap berlaku. Permintaan sementara yang gagal dicoba ulang sekali, kecuali pemicu deployment. Periksa status dan gunakan **Sinkronkan Ulang** setelah mengatasi gangguan. Jika ada aturan per cabang atau integrasi, pisahkan dahulu di pengaturan Vercel.

Redeploy otomatis hanya berlaku untuk Production pada revisi main yang aktif. Preview baru menggunakan konfigurasi baru. Salinan lokal perlu ditarik ulang. Deployment lama menyimpan konfigurasi masing-masing. Untuk mencabut akses sepenuhnya, nonaktifkan kunci lama di penyedia setelah memeriksa semua penggunaannya.

Kunci pribadi pengguna, BYOK dan pembuatan konten oleh host MCP tidak disinkronkan.
