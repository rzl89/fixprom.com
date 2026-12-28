# Fixprom — Project Guidelines

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read `C:/Users/Acer/.gemini/config/skills/anti-slop/antislop.md` (core) and then the skill for the task:
- UI / visual: `C:/Users/Acer/.gemini/config/skills/anti-slop/skills/antislop-ui/SKILL.md`
- Copy & text: `C:/Users/Acer/.gemini/config/skills/anti-slop/skills/antislop-copywriting/SKILL.md`
- People: `C:/Users/Acer/.gemini/config/skills/anti-slop/skills/antislop-human/SKILL.md`
- Mobile / responsive: `C:/Users/Acer/.gemini/config/skills/anti-slop/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `C:/Users/Acer/.gemini/config/skills/anti-slop/skills/antislop-code/SKILL.md`

Rules applied:
- Zero AI-writing cliches (no "unlock", "delve", "revolutionize", "seamless journey").
- Honest, grounded human copy with concrete numbers and facts.
- Clean high-contrast UI crafted with intention, avoiding generic AI templates.
<!-- antislop:end -->

## Decision & Confirmation Protocol
- Jangan memberikan pertanyaan konfirmasi di setiap akhir sesi/perintah secara rutin.
- Ajukan konfirmasi hanya jika terdapat keputusan penting, berisiko tinggi, atau ambigu yang memerlukan arahan pengguna (dalam format pilihan terstruktur/klik).
- Untuk keputusan teknis yang rasional, aman, dan berisiko rendah: putuskan dan eksekusi langsung secara mandiri.

## Rilis Fixprom
- Lakukan perubahan di cabang kerja dan uji secara lokal. Sampaikan hasil serta minta konfirmasi sebelum menggabungkan ke `main`, kecuali pengguna sudah menyetujui rilis tersebut.
- Hanya `main` yang memicu deployment otomatis. Buat preview secara manual hanya jika diminta.
- Setelah penggabungan, verifikasi commit produksi di Vercel dan domain publik. Pertahankan riwayat produksi untuk rollback.

## Pengiriman storyboard Content Idea Studio
- Terapkan arahan kualitas saat menulis. Gunakan MASTER NARRATIVE SYSTEM untuk Microdrama. Sesuaikan dialog, durasi, dan pembagian panel tanpa menolak hasil karena penilaian kreatif.
- Pertahankan hasil setiap tahap dan lanjutkan pekerjaan yang tertunda. Jangan ulangi tahap berbayar yang sudah berhasil. Tagih paket satu kali setelah seluruh hasil tersedia.
- Pertahankan perlindungan akses, keamanan, dan penagihan. Jika penyedia tidak memberikan hasil, tampilkan status sebenarnya dan simpan bagian yang sudah selesai.
- Jangan menggunakan token OpenAI admin untuk pengujian. Gunakan simulasi lokal tanpa panggilan AI berbayar.
