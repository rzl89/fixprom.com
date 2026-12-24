/**
 * Fixprom — Curated Indonesian Mystery, Horror & Unexplained Story Templates
 *
 * 100% grounded in Indonesian social, cultural, and local settings with realistic
 * Indonesian ghost apparitions (pocong, kuntilanak, genderuwo, wewe gombel,
 * sundel bolong, suster ngesot) and uncanny realistic creatures.
 * Shared across Web Content Idea Studio, /api/generate, /api/mcp, and Quick Studio Widget.
 */

export const MYSTERY_HORROR_IDEA_GROUPS = [
  {
    id: 'misteri_nyata_nusantara',
    labelId: 'Misteri Nyata Nusantara yang Belum Terpecahkan',
    labelEn: 'Unsolved Indonesian Mysteries',
  },
  {
    id: 'teror_rumah_hantu',
    labelId: 'Teror Rumah Kosong & Hantu Indonesia',
    labelEn: 'Haunted Indonesian Houses & Ghosts',
  },
  {
    id: 'pos_ronda_jalan_malam',
    labelId: 'Kisah Pos Ronda & Jalan Malam Angker',
    labelEn: 'Night Watch Post & Haunted Roads',
  },
  {
    id: 'cctv_anomali_lokal',
    labelId: 'Rekaman CCTV Ganjil & Anomali Waktu Lokal',
    labelEn: 'Eerie CCTV Footage & Local Anomalies',
  },
  {
    id: 'sosok_monster_nusantara',
    labelId: 'Sosok Aneh & Monster Realistis Nusantara',
    labelEn: 'Strange Creatures & Realistic Nusantara Monsters',
  },
];

export const MYSTERY_HORROR_IDEAS = [
  // ── 1. Misteri Nyata Nusantara yang Belum Terpecahkan ─────────────────────
  {
    id: 'mh_laut_jawa_radio',
    group: 'misteri_nyata_nusantara',
    badge: 'Laut Jawa',
    titleId: 'Sinyal Radio Ganjil & Kapal Hilang di Perairan Laut Jawa',
    titleEn: 'Strange Radio Signal & Missing Ship in the Java Sea',
    storyIdeaId:
      'Di tengah kabut laut malam, nelayan Indonesia menangkap panggilan radio samar dari kapal yang sudah lama dinyatakan hilang. Saat senter diarahkan ke permukaan air, terlihat bayangan lambung kapal muncul sekejap lalu lenyap.',
  },
  {
    id: 'mh_selat_makassar_arus',
    group: 'misteri_nyata_nusantara',
    badge: 'Selat Makassar',
    titleId: 'Cahaya Hijau di Dasar Selat Makassar Saat Jaring Tersangkut',
    titleEn: 'Green Glow Beneath Makassar Strait When the Net Snags',
    storyIdeaId:
      'Perahu pencari ikan berhenti mendadak karena jaring tersangkut benda raksasa di kedalaman. Dari bawah air muncul pendar cahaya aneh dan suara dengung rendah yang membuat semua awak panik.',
  },
  {
    id: 'mh_gunung_kabut_jalur',
    group: 'misteri_nyata_nusantara',
    badge: 'Gunung Jawa',
    titleId: 'Tenda Kosong & Jejak Langkah Memutar di Jalur Pendakian Berkabut',
    titleEn: 'Empty Tent & Circling Footprints on a Misty Javanese Trail',
    storyIdeaId:
      'Pendaki lokal menemukan tenda masih hangat dengan lampu menyala di jalur berkabut, tetapi tidak ada satu pun orang di dalamnya—hanya jejak kaki yang memutar mengelilingi tenda lalu berhenti di tepi jurang.',
  },

  // ── 2. Teror Rumah Kosong & Hantu Indonesia ───────────────────────────────
  {
    id: 'mh_pocong_gang_makam',
    group: 'teror_rumah_hantu',
    badge: 'Pocong',
    titleId: 'Penampakan Pocong di Ujung Gang Sempit Dekat Makam Kampung',
    titleEn: 'Pocong Apparition at the End of a Narrow Village Alley',
    storyIdeaId:
      'Seorang pekerja pulang lembur melewati gang sempit samping pemakaman kampung. Lampu jalan berkedip dua kali, dan di ujung tembok berdiri sosok pocong realistis berkain kafan lusuh yang jaraknya tiba-tiba makin dekat.',
  },
  {
    id: 'mh_kuntilanak_beringin',
    group: 'teror_rumah_hantu',
    badge: 'Kuntilanak',
    titleId: 'Kuntilanak di Pohon Beringin Rumah Nenek yang Berpindah Saat Disenter',
    titleEn: 'Kuntilanak Under Grandma’s Banyan Tree Shifting in the Flashlight',
    storyIdeaId:
      'Bermalam di rumah nenek di desa, suara tawa lirih terdengar dari halaman belakang. Saat tirai dibuka dan senter diarahkan ke pohon beringin, sosok kuntilanak berambut panjang tampak berpindah dahan setiap kali lampu berkedip.',
  },
  {
    id: 'mh_kos_tua_pintu_02',
    group: 'teror_rumah_hantu',
    badge: 'Kos-kosan',
    titleId: 'Teror Jam 02.00 di Lorong Kos-kosan Tua & Sundel Bolong',
    titleEn: '02:00 AM Terror in an Old Boarding-House Corridor',
    storyIdeaId:
      'Pintu kamar paling ujung yang lama dikunci mendadak terbuka sendiri jam dua pagi. Di bawah lampu neon lorong yang berdengung, sosok perempuan berpunggung bolong tampak berdiri membelakangi kamera lalu menoleh perlahan.',
  },

  // ── 3. Kisah Pos Ronda & Jalan Malam Angker ───────────────────────────────
  {
    id: 'mh_pos_ronda_genderuwo',
    group: 'pos_ronda_jalan_malam',
    badge: 'Genderuwo',
    titleId: 'Malam Jaga Pos Ronda & Sosok Tinggi Genderuwo di Balik Kabut',
    titleEn: 'Night Watch Post & Towering Genderuwo Figure in the Fog',
    storyIdeaId:
      'Dua warga sedang jaga malam di pos ronda kampung ketika kentongan berbunyi sendiri dan anjing menggonggong panik. Sorot senter menyingkap sosok tinggi besar berbulu gelap berdiri diam di samping pohon bambu.',
  },
  {
    id: 'mh_pantura_cipularang_kabut',
    group: 'pos_ronda_jalan_malam',
    badge: 'Jalur Malam',
    titleId: 'Kabut Mendadak di Jalur Sepi Pantura & Tol Cipularang',
    titleEn: 'Sudden Fog on a Lonely Pantura & Cipularang Night Road',
    storyIdeaId:
      'Pengemudi mobil malam masuk ke kabut tebal di jalan tol sepi. Radio mobil berubah jadi suara berisik, lalu kaca spion menangkap bayangan putih mengikuti sejajar laju kendaraan di bahu jalan.',
  },
  {
    id: 'mh_wewe_gombel_maghrib',
    group: 'pos_ronda_jalan_malam',
    badge: 'Wewe Gombel',
    titleId: 'Larangan Keluar Menjelang Maghrib & Bayangan Wewe Gombel di Kebun',
    titleEn: 'Dusk Curfew Warning & Wewe Gombel Shadow in the Backyard',
    storyIdeaId:
      'Meski sudah diingatkan warga agar masuk rumah saat senja turun, suara panggilan nama anak terdengar dari kebun pisang belakang. Di balik remang lampu teras, sosok tinggi kurus membungkuk muncul di antara daun.',
  },

  // ── 4. Rekaman CCTV Ganjil & Anomali Waktu Lokal ──────────────────────────
  {
    id: 'mh_cctv_warung_suster',
    group: 'cctv_anomali_lokal',
    badge: 'CCTV Warung',
    titleId: 'Rekaman CCTV Warung Kopi Tutup Jam 03.00 & Suster Ngesot',
    titleEn: 'Closed Coffee Stall CCTV at 03:00 AM Capturing Suster Ngesot',
    storyIdeaId:
      'Pemilik warung mengecek rekaman CCTV karena kursi teras selalu bergeser setiap pagi. Di layar terlihat gambar berkedip dan sosok menyeramkan merayap pelan melintasi lantai keramik tepat jam tiga dini hari.',
  },
  {
    id: 'mh_cctv_parkiran_bayangan',
    group: 'cctv_anomali_lokal',
    badge: 'CCTV Parkiran',
    titleId: 'Bayangan Tanpa Orang Berjalan Sendiri di Parkiran Minimarket',
    titleEn: 'Shadow Without a Body Walking Across a Minimarket Lot',
    storyIdeaId:
      'Satpam malam memperhatikan monitor CCTV parkiran kosong. Sebuah bayangan hitam bergerak menembus garis lampu, membuat sensor pintu otomatis terbuka sendiri beberapa kali padahal tidak ada siapa pun.',
  },
  {
    id: 'mh_cctv_jam_mundur',
    group: 'cctv_anomali_lokal',
    badge: 'Anomali Waktu',
    titleId: 'Jam Dinding Lorong Kos Mundur Sendiri Saat Hujan Deras',
    titleEn: 'Hallway Wall Clock Rewinding During Heavy Night Rain',
    storyIdeaId:
      'Rekaman CCTV lorong kos memperlihatkan waktu meloncat mundur sepuluh menit setiap kali petir menyambar, diikuti penampakan orang yang baru saja pulang berjalan ulang dengan tatapan kosong ke arah kamera.',
  },

  // ── 5. Sosok Aneh & Monster Realistis Nusantara ───────────────────────────
  {
    id: 'mh_monster_kalimantan',
    group: 'sosok_monster_nusantara',
    badge: 'Hutan Kalimantan',
    titleId: 'Monster Tinggi Tak Dikenal di Tepi Hutan Hujan Kalimantan',
    titleEn: 'Unknown Towering Monster at the Edge of Kalimantan Rainforest',
    storyIdeaId:
      'Saat menelusuri jalur hutan berkabut menjelang malam, senter warga menyorot makhluk aneh berkulit gelap dan bertangan sangat panjang yang menempel diam di batang pohon besar sebelum melesat ke kegelapan.',
  },
  {
    id: 'mh_makhluk_rawa_sumatera',
    group: 'sosok_monster_nusantara',
    badge: 'Rawa Sumatera',
    titleId: 'Sosok Mata Merah di Tengah Rawa Kabut Sumatera Tengah',
    titleEn: 'Red-Eyed Creature Emerging from Misty Sumatran Swampland',
    storyIdeaId:
      'Air rawa yang tadinya tenang mendadak bergelombang dari tengah. Saat cahaya lampu perahu diarahkan ke semak bakau, muncul kepala makhluk bertanduk aneh dengan mata merah redup yang menatap tajam.',
  },
  {
    id: 'mh_penunggu_goa_kapur',
    group: 'sosok_monster_nusantara',
    badge: 'Goa Jawa',
    titleId: 'Makhluk Aneh Merayap di Dinding Goa Kapur Saat Senter Mati',
    titleEn: 'Strange Creature Crawling Along a Limestone Cave Wall',
    storyIdeaId:
      'Di dalam goa kapur tua yang lembap, gema langkah kaki terdengar tidak sesuai irama. Begitu senter cadangan menyala, sosok makhluk pucat bertubuh janggal menempel terbalik di langit-langit batu tepat di atas kepala.',
  },
];

export function getMysteryHorrorIdeaById(id) {
  if (!id) return null;
  return MYSTERY_HORROR_IDEAS.find((item) => item.id === id) || null;
}
