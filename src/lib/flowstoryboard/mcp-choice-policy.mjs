// Choice controls belong to the host, not to Fixprom. Never fabricate a clickable control.
export const nativeChoiceGuide =
  'WAJIB: Di ChatGPT, Gemini, atau Claude, gunakan pemilih interaktif bawaan aplikasi untuk setiap pilihan jika fitur itu benar-benar tersedia. ' +
  'Tampilkan label pilihan yang sebenarnya dan tunggu tindakan pengguna; jangan meminta pengguna mengetik ulang nomor, ID, atau perintah jika bisa memilih langsung. ' +
  'Tanpa widget Fixprom, HTML, tautan palsu, atau tombol buatan. Jika aplikasi tidak menyediakan pemilih, tampilkan daftar label singkat dan terima nama opsi atau jawaban alami (nomor opsional). ' +
  'Jangan mengaku tombol tersedia jika tidak ada. Cocokkan pilihan dengan ID pada choices/questions dan teruskan next beserta answers yang sudah ada. ' +
  'Jangan mengulang pertanyaan yang sudah dijawab atau menganggap pilihan sebagai persetujuan produksi.';
