/**
 * Fixprom — Curated Everyday Indonesian Educational Facts Story Templates
 *
 * 100% everyday relatable Indonesian topics written in casual, easy-to-understand
 * language with zero stiff scientific jargon and high curiosity hook potential.
 * Shared across Web Content Idea Studio, /api/generate, /api/mcp, and Quick Studio Widget.
 */

export const EDUCATIONAL_FACTS_IDEA_GROUPS = [
  {
    id: 'tubuh_dan_kebiasaan',
    labelId: 'Kebiasaan Tubuh yang Sering Kita Alami',
    labelEn: 'Everyday Body Habits We All Notice',
  },
  {
    id: 'dapur_dan_makanan',
    labelId: 'Rahasia Dapur & Makanan Sehari-hari',
    labelEn: 'Kitchen & Everyday Food Secrets',
  },
  {
    id: 'rumah_dan_benda',
    labelId: 'Benda di Rumah yang Punya Fungsi Tersembunyi',
    labelEn: 'Everyday Home Objects with Hidden Functions',
  },
  {
    id: 'jalan_dan_kota',
    labelId: 'Kebiasaan di Jalan & Tempat Umum',
    labelEn: 'Everyday Street & Public Place Curiosities',
  },
  {
    id: 'uang_dan_gadget',
    labelId: 'Trik Sehari-hari Soal HP & Belanja',
    labelEn: 'Everyday Phone & Shopping Curiosities',
  },
];

export const EDUCATIONAL_FACTS_IDEAS = [
  // ── 1. Kebiasaan Tubuh yang Sering Kita Alami ────────────────────────────
  {
    id: 'ef_kaget_jatuh_tidur',
    group: 'tubuh_dan_kebiasaan',
    badge: 'Tidur',
    titleId: 'Kenapa Kita Sering Kaget Seperti Mau Jatuh Saat Baru Mau Tidur?',
    titleEn: 'Why Do We Feel Like Falling Right Before Falling Asleep?',
    storyIdeaId:
      'Kamu sudah rebahan nyaman dan mata mulai terpejam, tiba-tiba badan tersentak kaget seperti jatuh dari tempat tinggi. Ternyata tubuh yang terlalu lelah sering salah mengira badan yang mulai rileks sebagai tanda bahaya.',
  },
  {
    id: 'ef_luka_kertas_perih',
    group: 'tubuh_dan_kebiasaan',
    badge: 'Tubuh',
    titleId: 'Kenapa Luka Gores Kertas Kecil Rasanya Jauh Lebih Perih?',
    titleEn: 'Why Do Tiny Paper Cuts Hurt Way More Than Expected?',
    storyIdeaId:
      'Tersayat pinggiran kertas cuma seujung kuku, tapi perihnya bisa bikin meringis seharian. Ujung jari punya banyak banget saraf peka, dan luka kertas biasanya tipis jadi tidak langsung tertutup darah.',
  },
  {
    id: 'ef_lupa_masuk_ruangan',
    group: 'tubuh_dan_kebiasaan',
    badge: 'Kebiasaan',
    titleId: 'Kenapa Masuk ke Kamar Malah Langsung Lupa Mau Ambil Apa?',
    titleEn: 'Why Do We Instantly Forget What We Came For Entering a Room?',
    storyIdeaId:
      'Sudah semangat jalan dari ruang tamu ke dapur, pas sampai depan kulkas malah bengong lupa tujuannya. Melewati pintu ternyata bikin otak menganggap kita pindah suasana, jadi ingatan kecil tadi langsung tergeser.',
  },

  // ── 2. Rahasia Dapur & Makanan Sehari-hari ───────────────────────────────
  {
    id: 'ef_nasi_dingin_pulen',
    group: 'dapur_dan_makanan',
    badge: 'Dapur',
    titleId: 'Kenapa Nasi Sisa Kemarin Jauh Lebih Enak Dibuat Nasi Goreng?',
    titleEn: 'Why Does Leftover Rice Make Much Better Fried Rice?',
    storyIdeaId:
      'Pakai nasi yang baru matang biasanya bikin nasi goreng jadi lembek dan menggumpal. Nasi yang sudah semalaman di kulkas kadar airnya lebih sedikit, jadi saat kena wajan panas butirannya pisah dan lebih gurih.',
  },
  {
    id: 'ef_bawang_bikin_nangis',
    group: 'dapur_dan_makanan',
    badge: 'Masak',
    titleId: 'Kenapa Motong Bawang Merah Selalu Bikin Mata Perih dan Nangis?',
    titleEn: 'Why Does Cutting Onions Always Make Your Eyes Water?',
    storyIdeaId:
      'Baru dua kali mengiris bawang merah, air mata langsung mengalir padahal lagi nggak sedih. Saat kulit bawang terpotong, uap pedasnya naik ke mata dan langsung memicu air mata buat membilasnya.',
  },
  {
    id: 'ef_gorengan_cepat_lempem',
    group: 'dapur_dan_makanan',
    badge: 'Gorengan',
    titleId: 'Kenapa Gorengan Panas Jadi Cepat Lempem Kalau Langsung Ditutup?',
    titleEn: 'Why Do Hot Fried Snacks Turn Soggy When Covered Immediately?',
    storyIdeaId:
      'Beli gorengan hangat lalu langsung dibungkus rapat di plastik bikin kulit luarnya cepat basah dan alot. Uap panas yang terperangkap berubah jadi tetesan air lalu menyerap balik ke bagian yang tadinya garing.',
  },

  // ── 3. Benda di Rumah yang Punya Fungsi Tersembunyi ──────────────────────
  {
    id: 'ef_lubang_kecil_pulpen',
    group: 'rumah_dan_benda',
    badge: 'Benda',
    titleId: 'Kenapa di Ujung Tutup Pulpen Selalu Ada Lubang Kecilnya?',
    titleEn: 'Why Do Pen Caps Always Have a Tiny Hole on Top?',
    storyIdeaId:
      'Banyak yang mengira lubang di ujung tutup pulpen cuma hiasan atau biar tinta nggak bocor. Padahal lubang kecil itu sengaja dibuat untuk jalan udara kalau sampai tutupnya nggak sengaja tertelan anak kecil.',
  },
  {
    id: 'ef_pintu_kulkas_rapat',
    group: 'rumah_dan_benda',
    badge: 'Rumah',
    titleId: 'Kenapa Pintu Kulkas Terasa Berat Kalau Langsung Dibuka Lagi?',
    titleEn: 'Why Is the Fridge Door Hard to Reopen Right After Closing?',
    storyIdeaId:
      'Baru saja menutup kulkas lalu mau ambil sesuatu yang ketinggalan, pintunya malah terasa seperti terkunci rapat. Udara hangat yang sempat masuk langsung menyusut saat dingin dan menarik pintu lebih kencang.',
  },
  {
    id: 'ef_saklar_kamar_mandi',
    group: 'rumah_dan_benda',
    badge: 'Listrik',
    titleId: 'Kenapa Saklar Lampu Kamar Mandi Selalu Dipasang di Luar?',
    titleEn: 'Why Are Bathroom Light Switches Almost Always Placed Outside?',
    storyIdeaId:
      'Kadang bikin jengkel pas iseng dimatikan orang rumah dari luar, tapi ternyata posisinya bukan kebetulan. Tangan yang basah habis mandi berisiko bahaya kalau langsung menyentuh saklar listrik di dalam ruangan lembap.',
  },

  // ── 4. Kebiasaan di Jalan & Tempat Umum ──────────────────────────────────
  {
    id: 'ef_antre_sebelah_cepat',
    group: 'jalan_dan_kota',
    badge: 'Kasir',
    titleId: 'Kenapa Antrean Sebelah Selalu Terlihat Lebih Cepat Jalan?',
    titleEn: 'Why Does the Other Checkout Line Always Seem Faster?',
    storyIdeaId:
      'Setiap kali sudah pindah ke antrean lain, malah antrean lama yang mendadak lancar. Mata kita biasanya cuma fokus mengingat momen saat menunggu lebih lama, padahal sebenarnya kecepatan antrean sering kali hampir sama.',
  },
  {
    id: 'ef_ac_mall_dingin',
    group: 'jalan_dan_kota',
    badge: 'Tempat Umum',
    titleId: 'Kenapa Suhu AC di Mal dan Bioskop Selalu Terasa Dingin Banget?',
    titleEn: 'Why Are Mall and Cinema Air Conditioners Always So Cold?',
    storyIdeaId:
      'Masuk mal siang hari rasanya adem banget sampai banyak orang bawa jaket padahal di luar panas terik. Ruangan besar harus menahan panas dari ratusan pengunjung, lampu, dan pintu yang terus buka-tutup.',
  },
  {
    id: 'ef_bau_tanah_hujan',
    group: 'jalan_dan_kota',
    badge: 'Cuaca',
    titleId: 'Kenapa Bau Tanah Basah Saat Baru Hujan Terasa Begitu Khas dan Menenangkan?',
    titleEn: 'Why Does the Smell of Rain on Dry Ground Feel So Distinct?',
    storyIdeaId:
      'Begitu rintik hujan pertama turun menyentuh aspal dan tanah kering, wangi segar langsung tercium ke mana-mana. Percikan air mengangkat bau alami dari tanah dan daun kering ke udara sampai tercium hidung kita.',
  },

  // ── 5. Trik Sehari-hari Soal HP & Belanja ────────────────────────────────
  {
    id: 'ef_harga_99_ribu',
    group: 'uang_dan_gadget',
    badge: 'Belanja',
    titleId: 'Kenapa Harga Barang di Toko Hampir Selalu Pakai Angka 99 Ribu?',
    titleEn: 'Why Do Store Prices Almost Always End in 99?',
    storyIdeaId:
      'Selisih seribu rupiah dari seratus ribu sebenarnya nggak seberapa, tapi kenapa terasa jauh lebih murah? Mata kita membaca angka paling depan terlebih dahulu, jadi sembilan puluh sembilan ribu terdengar jauh lebih ringan.',
  },
  {
    id: 'ef_baterai_hp_drop_dingin',
    group: 'uang_dan_gadget',
    badge: 'HP',
    titleId: 'Kenapa Sinyal HP Susah Masuk Saat Berada di Dalam Lift?',
    titleEn: 'Why Does Phone Signal Drop Instantly Inside an Elevator?',
    storyIdeaId:
      'Baru masuk lift beberapa detik, sinyal langsung hilang dan pesan nggak terkirim sampai pintu terbuka lagi. Dinding besi tebal di sekeliling lift menutup jalan sinyal masuk dari luar gedung.',
  },
  {
    id: 'ef_iklan_hp_muncul',
    group: 'uang_dan_gadget',
    badge: 'Sosmed',
    titleId: 'Kenapa Barang yang Baru Dicari Sekali Langsung Muncul di Mana-Mana?',
    titleEn: 'Why Does Something You Searched Once Follow You Everywhere?',
    storyIdeaId:
      'Baru iseng mencari sepatu olahraga sebentar, besoknya beranda langsung penuh iklan sepatu yang sama. Aplikasi mencatat kebiasaan klik dan pencarian kita biar bisa menampilkan barang yang dianggap sedang dicari.',
  },
];
