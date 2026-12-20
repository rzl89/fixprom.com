const art = '/previews/ai-image-tools/tools/';
export const dramas = [
  [
    'hujan',
    'Romansa',
    'Janji di Peron Lima',
    'Tiap Jumat, Nara datang ke stasiun untuk menemui pria yang selalu lupa siapa dirinya.',
    '“Kalau kita baru kenal, kenapa fotomu ada di dompetku?”',
    'night-station-streetwear-portrait',
    55,
  ],
  [
    'warisan',
    'Drama keluarga',
    'Kunci Rumah Ibu',
    'Saat rumah ibu hendak dijual, putri bungsu menemukan kamar yang selama ini disembunyikan.',
    '“Di dalam sana masih ada yang tinggal.”',
    '/previews/categories/05_microdrama-mini-seri.png',
    36,
  ],
  [
    'rekaman',
    'Misteri',
    'Suara di Balik Kaca',
    'Penyiar radio menerima rekaman dari kakaknya yang hilang. Di belakang suaranya terdengar siaran malam ini.',
    '“Kecilkan radio itu. Aku bisa dengar suaramu.”',
    'rainy-window-cinematic-photography',
    57,
  ],
  [
    'saksi',
    'Thriller',
    'Tujuh Menit',
    'Seorang kurir dituduh merampok bank. Satu-satunya saksi justru memintanya kabur.',
    '“Rekaman ini menunjukkan kamu masuk tujuh menit dari sekarang.”',
    'motion-blur-silhouette-photography',
    52,
  ],
  [
    'pesta',
    'Komedi',
    'Pengantin Cadangan',
    'Dua orang asing salah masuk pesta dan dikira pasangan pengantin yang kabur.',
    '“Kalau aku mempelainya, kamu siapa?”',
    'extreme-wide-angle-portrait',
    46,
  ],
  [
    'ketukan',
    'Horor',
    'Tamu Lantai Nol',
    'Penjaga malam mendengar suara putrinya dari lantai yang tak ada di denah gedung.',
    '“Ayah, jangan buka lift yang satunya.”',
    'black-white-fashion-portrait',
    60,
  ],
  [
    'bukti',
    'Balas dendam',
    'Tanda Tangan Terakhir',
    'Pegawai yang dijebak atasannya kembali sebagai auditor dan menemukan bukti yang menjerat adiknya.',
    '“Kamu yakin mau aku bacakan nama kedua?”',
    'minimalist-tailored-editorial-portrait',
    48,
  ],
  [
    'waktu',
    'Fantasi',
    'Peminjam Hari',
    'Seorang ibu mendapat satu hari tambahan bersama putranya. Setiap jam menghapus satu kenangan mereka.',
    '“Bu, kenapa wajahku hilang dari foto itu?”',
    'character-and-background-composite',
    53,
  ],
  [
    'cincin',
    'Perselingkuhan',
    'Dua Undangan',
    'Perancang undangan menerima pesanan pernikahan atas nama suaminya. Ia mengenali tulisan calon pengantin.',
    '“Alamat pengiriman ini rumah kita.”',
    'vintage-character-fashion-editorial',
    55,
  ],
  [
    'direksi',
    'Kekayaan dan kekuasaan',
    'Kursi Kosong',
    'Sopir keluarga diminta memimpin rapat warisan. Para ahli waris hanya punya satu jam untuk mengetahui alasannya.',
    '“Maaf, Pak. Kursi direktur itu untuk sopir Anda.”',
    'fashion-magazine-portrait',
    51,
  ],
  [
    'nama',
    'Drama sosial',
    'Nama di Seragam',
    'Seorang petugas kebersihan menemukan namanya dalam daftar penerima beasiswa yang tak pernah ia terima.',
    '“Kalau saya lulus, siapa yang kuliah atas nama saya?”',
    'face-preserved-fashion-editorial',
    45,
  ],
  [
    'titipan',
    'Religi',
    'Titipan Terakhir',
    'Seorang pedagang ingin melunasi utang ayahnya sebelum Lebaran. Sang penagih justru membawa bukti pengampunan.',
    '“Ayahmu sudah membayar. Sekarang giliran saya.”',
    'monochrome-studio-headshot',
    50,
  ],
].map(([id, genre, title, conflict, hook, file, x]) => ({
  id,
  genre,
  title,
  conflict,
  hook,
  poster: file.startsWith('/') ? file : art + file + '.jpg',
  x,
}));
export const dramaStyles = {
  indonesia_modern: 'Drama Indonesia Modern',
  korean_drama_realistic: 'Drama Korea',
};
export const seasons = [1, 4, 8, 12];
export const runtimes = ['60s', '90s', '1-3min'];
export function storyText(story) {
  return [story.title, story.conflict, story.hook].join('\n');
}
export function dramaBrief({ topic, genre, style, cast, notes }) {
  return [
    topic,
    genre && genre !== 'Semua' && 'Genre — ' + genre,
    'Produksi — ' + dramaStyles[style],
    ...cast.map((p, i) =>
      [p.name, p.role, p.relationship].some(Boolean) || p.photo
        ? 'Tokoh ' + (i + 1) + ' — ' + [p.name, p.role, p.relationship].filter(Boolean).join(' · ')
        : '',
    ),
    notes,
  ]
    .filter(Boolean)
    .join('\n');
}
export const dramaDirection =
  'Open within three seconds on a visible conflict. Establish the stakes through actions and natural dialogue. Give each episode a new consequence. End on a motivated unresolved choice except in the finale, which must resolve the central promise. Respect the same cast, roles, relationships and prior knowledge in every episode. Show transitions in location and time. Check timing, speaker identity, matching image and dialogue, repeated actions or lines, plot logic and previous ending. Correct errors once before delivery.';
export function castDirection(cast, photos) {
  return photos
    .map((image, i) =>
      image
        ? 'Input image ' +
          photos.slice(0, i + 1).filter(Boolean).length +
          ' = character ' +
          (i + 1) +
          ' ' +
          String(cast?.[i]?.name || '').slice(0, 48) +
          '. Keep this face distinct and consistent only where present.'
        : '',
    )
    .filter(Boolean)
    .join('\n');
}
