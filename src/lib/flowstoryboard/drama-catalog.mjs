const art = '/previews/ai-image-tools/tools/';
const archived = [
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

export const fightStyles = ['Pencak Silat', 'Boxing & MMA', 'Kung Fu & Wuxia', 'Samurai & Sword Fight',
  'Street Fight', 'Tactical Action', 'Gangster Rivalry', 'Superhero & Supernatural Fight', 'Historical Battle', 'Chase & Escape'];
export const dramas = [
  ["Romansa", "Sebelum Hujan Reda", "Kesempatan kedua", "Nara hendak mengejar kereta terakhir ketika Bayu, mantan tunangannya, menahan payung merah yang ia ambil dari rak barang hilang.", "Kok ada inisial kita di gagangnya?", "Payung itu milik anak yang dulu mereka tolong.", "Mereka mengembalikan payung itu dan untuk pertama kalinya sepakat berjalan pulang berdua di bawah hujan."],
  ["Romansa", "Meja di Balik Salju", "Cinta jarak jauh", "Setiap musim dingin Hana menunggu sahabat penanya di kafe Seoul. Kali ini ia berdiri di luar dan tak berani masuk.", "Kau sudah membaca surat terakhirku?", "Joon menulis surat itu untuk kakaknya yang kehilangan suara.", "Hana menemui keduanya dan memilih memulai kembali tanpa nama samaran."],
  ["Romansa", "Nada yang Kau Sisakan", "Ambisi dan cinta", "Pemain biola Lin mengenali lagu perpisahannya saat pianis baru mengiringi audisi terakhirnya di Shanghai.", "Siapa yang mengajarimu bagian itu?", "Wei menghafalnya dari latihan Lin di apartemen sebelah.", "Lin mengajaknya berbagi panggung dengan dua nama di program konser."],
  ["Drama keluarga", "Kunci di Leher Ibu", "Hak atas rumah", "Ratri hendak menjual rumah ketika ibunya menolak membuka satu kamar untuk calon pembeli.", "Ibu masih membayar sewanya?", "Rumah itu koperasi peninggalan para buruh perempuan.", "Ratri mengembalikan surat kepemilikan kepada para anggota."],
  ["Drama keluarga", "Separuh Perahu", "Warisan pesisir", "Di Flores, dua kakak berdebat soal harga perahu ayah mereka. Adiknya menahan kunci saat pembeli tiba.", "Kenapa namaku dicoret dari lambungnya?", "Adik mereka yang selama ini membayar cicilan.", "Ketiganya membuka jalur antarjemput sekolah."],
  ["Drama keluarga", "Sisi B Kaset Ayah", "Ingatan keluarga", "Di Busan, Mira memutar kaset ulang tahun untuk ayah yang perlahan lupa namanya.", "Itu suara Ibu sesudah pemakaman?", "Rekaman itu dibuat untuk setiap ulang tahun hingga Mira dewasa.", "Mira dan ayah merekam ucapan pertama bagi cucunya."],
  ["Misteri", "Kamar 1307", "Identitas tersembunyi", "Saat rekannya dituduh memalsukan tanda tangan tamu, Sari menerima panggilan dari kamar yang tidak ada di denah hotel.", "Tolong jangan ganti seprai saya lagi.", "Nomornya dialihkan ke ruang saksi di gedung sebelah.", "Sari menemukan buku tamu asli dan membebaskan rekannya dari tuduhan."],
  ["Misteri", "Negatif Terakhir", "Ingatan palsu", "Ji-an mengenali dirinya dalam negatif film berlabel tahun sebelum kelahirannya. Editor meminta ia memusnahkannya sebelum keluarga reporter yang hilang datang.", "Kenapa bekas luka kita sama?", "Tanggal arsip diubah untuk menutupi hilangnya seorang reporter.", "Ji-an memulihkan urutan foto dan mengungkap lokasi reporter."],
  ["Misteri", "Mercusuar Padam Dua Kali", "Rahasia pesisir", "Saat mencari dua nelayan yang hilang, Arman melihat lampu balasan dari arah bangkai kapal ayahnya yang karam sepuluh tahun lalu.", "Siapa yang masih hafal sandi Ayah?", "Cahaya berasal dari perkampungan yang sengaja dihapus dari peta.", "Arman memandu tim pencari ke teluk tersembunyi."],
  ["Thriller", "Pasien di Balik Kaca", "Manipulasi ingatan", "Psikolog Seo mendengar pasien barunya menyebut isi mimpi yang ia simpan di jurnal terkunci.", "Dokter masih ingat sesi pertama kita?", "Rekaman sesi pribadi Seo dipakai untuk melatih pasien palsu.", "Seo membuka bukti penyalahgunaan data kliniknya."],
  ["Thriller", "Siaran Tujuh Detik", "Keberanian bersaksi", "Penyiar Arga mendengar suaranya sendiri membacakan berita kematian rekan yang masih bersamanya.", "Matikan mikrofon sebelum hitungan ketiga.", "Siaran palsu menutupi permintaan tolong dari studio lama.", "Arga membuka jalur langsung dan menyiarkan kesaksian korban."],
  ["Thriller", "Lantai yang Dilewati", "Tekanan korporasi", "Lift macet ketika Nina hendak menyerahkan laporan audit. Telepon darurat tersambung ke atasannya.", "Hapus satu nama, pintunya terbuka.", "Nama itu milik Nina sendiri yang tanda tangannya dipalsukan.", "Nina menyerahkan rekaman panggilan beserta audit."],
  ["Komedi", "Dua Gerobak Satu Resep", "Persaingan usaha", "Jali dan Udin saling tuduh mencuri resep mi saat juri festival memesan satu mangkuk dari keduanya.", "Lho, kok kuahmu rasa masakanku?", "Anak mereka diam-diam menukar panci.", "Mereka menang kategori duet dan berbagi gerobak."],
  ["Komedi", "Gaun dalam Putaran", "Pernikahan kacau", "Mei dan pengantin pria asing terjebak di penatu ketika gaun pengantin tertukar satu jam sebelum upacara.", "Lho, kok nama gedung sama jamnya sama persis?", "Kedua keluarga memesan gedung yang sama pada jam yang sama.", "Mereka menggelar pesta ganda di halaman penatu."],
  ["Komedi", "Kambing Calon Lurah", "Satire kampung", "Kandidat lurah Tuti mengejar kambing yang membawa map pidatonya ke pasar.", "Jangan dimakan, itu visi misiku!", "Semua calon membeli teks pidato yang sama.", "Tuti membuang naskah dan membuka debat warga."],
  ["Horor", "Dalang di Pundakku", "Kutukan keluarga", "Nisa mendengar wayang kayu warisan kakeknya berbisik setiap kali seseorang di rumah berbohong.", "Sekarang giliranmu bicara.", "Suara itu milik kakak yang dihapus dari silsilah.", "Nisa mengucapkan nama kakaknya dalam pertunjukan terakhir."],
  ["Horor", "Parkir Bawah Air", "Rasa bersalah", "Petugas malam Min melihat lampu mobil menyala satu per satu di basemen yang telah kebanjiran.", "Semua mobil ini kosong, kan?", "Nomor parkir membentuk tanggal kecelakaan yang ia sembunyikan.", "Min mengakui kelalaiannya sebelum air surut."],
  ["Horor", "Bambu Ketiga Belas", "Pantangan desa", "Laras menghitung dua belas rumpun bambu setiap pagi. Saat senja muncul satu lagi bersama sosok berkafan.", "Jangan jawab kalau dia memanggil namamu.", "Sosok itu meniru suara orang yang terakhir menjawab.", "Laras menuntun adiknya pulang memakai isyarat tangan."],
  ["Balas dendam", "Mawar di Kursi Direksi", "Pemulihan nama", "Dara yang dinyatakan meninggal tiba di rapat pemegang saham dengan mawar dari makamnya sendiri.", "Siapa yang membayar pemakamanku?", "Adiknya memalsukan kematian untuk menyelamatkan Dara dari jebakan utang.", "Mereka menghadapi pemalsu laporan bersama."],
  ["Balas dendam", "Api Dapur Lama", "Kredit karya", "Koki Jian menantang mantan mentornya memasak menu yang membuatnya dipecat.", "Masih ingat rasa malam itu?", "Resep keduanya berasal dari catatan pencuci piring.", "Jian menyerahkan gelar dan royalti kepada pemilik resep."],
  ["Balas dendam", "Medali Retak", "Harga kemenangan", "Pelari Eun kembali ke stadion untuk membongkar pelatih yang menghancurkan kariernya.", "Kenapa medaliku dikembalikan hari ini?", "Rival terbesarnya menyimpan bukti manipulasi waktu.", "Mereka menuntut koreksi catatan lomba bersama."],
  ["Fantasi", "Paus di Atas Jakarta", "Kehilangan", "Ayu melihat paus bercahaya membawa kenangan warga setiap kali melintasi atap kota.", "Kenapa Ayah lupa jalan pulang?", "Paus menyimpan ingatan agar selamat dari hujan penghapus.", "Ayu menuntun paus pulang setelah badai berlalu."],
  ["Fantasi", "Matahari dalam Genggaman", "Pengorbanan", "Di kerajaan salju, Shen hanya punya satu matahari kecil untuk mencairkan dua desa yang bermusuhan.", "Desa mana yang kau pilih?", "Cahaya bertambah setiap kali berpindah tangan.", "Kedua desa membentuk rantai manusia melintasi lembah."],
  ["Fantasi", "Penenun Hari Esok", "Takdir", "Sekar menenun kain emas yang mengubah peristiwa sehari kemudian, tetapi satu benang selalu putus.", "Siapa yang sedang menenun hidupku?", "Ibunya menenun dari sisi lain waktu.", "Mereka melepas pola terakhir dan memilih masa depan sendiri."],
  ["Perselingkuhan", "Cincin Ukuran Tujuh", "Kepercayaan", "Intan menemukan cincin kedua di jas suaminya dan mengenali tanggal pernikahan sahabatnya.", "Kenapa kau tahu ukuran jarinya?", "Suaminya menutupi hubungan rahasia ayah sahabatnya.", "Intan membawa bukti ke pertemuan keluarga dan menetapkan batas."],
  ["Perselingkuhan", "Sebelum Tirai Terbuka", "Kejujuran", "Pengantin pria Junho mendengar calon istrinya mengucapkan janji kepada sahabatnya di balik tirai.", "Sejak kapan kalian berlatih berdua?", "Janji itu adalah perpisahan terakhir dua mantan kekasih.", "Junho menunda upacara sampai ketiganya jujur."],
  ["Perselingkuhan", "Pasal Ketiga", "Pengkhianatan ganda", "Maya curiga rekan bisnisnya menjalin hubungan dengan suaminya setelah menemukan kontrak yang disobek.", "Dia juga menjanjikanmu separuh perusahaan?", "Keduanya ternyata tercatat sebagai penjamin utang yang sama.", "Mereka keluar dari perjanjian dan menuntut pertanggungjawaban."],
  ["Kekayaan dan kekuasaan", "Batik Terakhir Pendiri", "Suksesi", "Dua putri pendiri perusahaan tekstil mengenakan motif yang sama saat perebutan kursi utama.", "Dari mana kau dapat kain itu?", "Hak suara terbesar berada pada serikat pembatik.", "Keduanya menyetujui kepemimpinan yang dipilih pekerja."],
  ["Kekayaan dan kekuasaan", "Segel Giok Palsu", "Dinasti usaha", "Pewaris tunggal Liang diminta membuktikan keaslian segel keluarga sebelum penjualan rumah leluhur.", "Mengapa semua segel ini retak di tempat yang sama?", "Segel asli tertanam di ambang pintu yang hendak dibongkar.", "Liang menghentikan penjualan dan membuka museum keluarga."],
  ["Kekayaan dan kekuasaan", "Harga Satu Suara", "Kekuasaan dan perawatan", "Perawat Eliza mendadak mendapat satu saham penentu dari seorang miliarder menjelang rapat akuisisi.", "Apa yang sebenarnya ingin Anda beli dari saya?", "Akuisisi itu akan menutup rumah perawatan ibunya.", "Eliza membuka konflik kepentingan dan memaksa pemungutan suara ulang."],
  ["Drama sosial", "Paket Tanpa Alamat", "Solidaritas kota", "Kurir Rini harus menemukan penerima paket obat di permukiman yang hilang dari aplikasi.", "Kalau jalannya sudah tidak ada, siapa yang pesan?", "Warga masih tinggal di balik pagar proyek.", "Rini mengantar obat dan membantu warga memulihkan alamat mereka."],
  ["Drama sosial", "Jahitan Terakhir", "Hak pekerja", "Penjahit Ina menemukan upahnya berkurang setiap kali menyelesaikan pesanan ekspor lebih cepat.", "Siapa yang menerima upah lembur kami?", "Mesin mencatat semua hasil atas nama pekerja yang sudah keluar.", "Para penjahit membuktikan jam kerja dan menerima tunggakan."],
  ["Drama sosial", "Seberang Papan Tulis", "Akses pendidikan", "Jembatan putus saat Damar dan muridnya berada di sisi sungai yang sama. Semua buku ujian masih di sekolah di seberang.", "Pak, hari ini kami belajar dari mana?", "Seorang murid membawa papan tulis kecil untuk berlatih sebelum ujian.", "Damar membuka kelas sementara di tepi sungai yang aman."],
  ["Religi", "Jam Sebelum Subuh", "Amanah", "Fikri pulang untuk memperbaiki jam masjid yang sengaja dihentikan ayahnya pada pukul empat.", "Mengapa ada nama kami di dalam jam?", "Ayah menyimpan daftar keluarga yang perlu dikunjungi sebelum fajar.", "Fikri meneruskan kebiasaan mengantar makanan diam-diam."],
  ["Religi", "Surat yang Tak Ditagih", "Keikhlasan", "Bu Salma membawa surat utang lama ke rumah orang yang dahulu membiayai sekolah anaknya.", "Ibu yakin saya yang memberi pinjaman?", "Dana itu berasal dari iuran para tetangga.", "Salma membentuk dana sekolah bergilir."],
  ["Religi", "Jaga Malam Terakhir", "Memaafkan", "Dokter Aisyah merawat pasien yang pernah memfitnah ibunya hingga keluarganya pindah kota.", "Boleh saya menelepon ibu Dokter?", "Pasien sudah merekam pengakuan untuk disiarkan di kampung.", "Aisyah mendampingi pasien memperbaiki nama ibunya."],
  ["Action & Fight", "Jurus Terakhir Sang Guru", "Pencak Silat", "Pesilat Sinta mengenali gerak rahasia ayahnya pada lawan yang datang menantang perguruan.", "Siapa yang mengajarimu salam itu?", "Lawannya adalah murid yang dulu menyelamatkan sang guru.", "Sinta menghentikan duel dan menyatukan dua cabang perguruan."],
  ["Action & Fight", "Tujuh Menit Sebelum Fajar", "Boxing & MMA", "Petinju Raka melindungi saksi di sasana terkunci sampai petugas tiba saat fajar.", "Kau tahu siapa ayahku?", "Saksi itu putri rival yang dituduh menjual pertandingan.", "Raka menjaga saksi tetap aman dan rekaman asli dipublikasikan."],
  ["Action & Fight", "Sarung Pedang Giok", "Kung Fu & Wuxia", "Pendekar Lian harus melintasi hutan bambu tanpa mencabut pedang yang diperebutkan tiga perguruan.", "Berani bertarung tanpa membuka sarungnya?", "Perjanjian damai terukir di dalam sarung kosong.", "Lian memperlihatkan perjanjian itu di hadapan tiga guru."],
  ["Crime & Gangster", "Payung Merah di Gang Buntu", "Loyalitas", "Detektif Reza mengikuti penagih utang yang membawa payung merah milik informannya.", "Berapa harga satu nama malam ini?", "Penagih itu selama ini melindungi informan dari polisi korup.", "Reza menyerahkan keduanya kepada unit perlindungan saksi."],
  ["Crime & Gangster", "Buku Hitam Gangnam", "Korupsi", "Akuntan Yuna menemukan namanya sebagai penerima pembayaran di buku rahasia kasino.", "Aku bahkan belum lahir saat transaksi ini dibuat.", "Nama itu diwariskan sebagai kode untuk pelapor rahasia.", "Yuna menemukan pelapor pertama dan memulihkan data transaksi."],
  ["Crime & Gangster", "Darah di Pasar Ikan", "Kesetiaan keluarga", "Marco dan Luca diminta memilih satu pewaris setelah ayah mereka lenyap dari pasar ikan Napoli.", "Mengapa semua kapal meninggalkan dermaga?", "Para nelayan bersatu menolak pemerasan keluarga mereka.", "Keduanya membuka arsip ayah dan mengembalikan dermaga ke koperasi."],
  ["Survival", "Lantai Terakhir", "Evakuasi", "Teknisi Rani menelusuri gedung retak ketika lantai di bawahnya mulai runtuh satu demi satu.", "Siapa yang masih menekan bel?", "Sinyal berasal dari petugas yang terjebak di ruang servis.", "Rani memandu tim penyelamat menuju rongga terakhir."],
  ["Survival", "Arus Pulang", "Daya tahan", "Mesin perahu Yusuf mati setelah badai. Air mulai masuk saat Nisa, putrinya yang bertugas di pos radio pelabuhan, menjawab panggilan daruratnya.", "Ayah, jangan ikuti lampu itu!", "Nisa mengenali pola tiga kedipan senter yang baru dilaporkan Pak Harun. Perahu Harun juga hanyut.", "Yusuf memberi tanda dengan senternya hingga tim SAR menemukannya. Nisa mengabarkan bahwa Harun juga selamat."],
  ["Survival", "Simpul di Salju", "Kepercayaan tim", "Pendaki So-ra merasakan tiga tarikan pada tali yang ia kira sudah terputus.", "Kalau kau di sini, siapa di bawah sana?", "Rekan yang dikira hilang ikut menjaga tali untuk korban lain.", "Tim membatalkan puncak dan pulang lengkap."],
  ["Historical & Kingdom", "Mahkota di Lereng Api", "Tanggung jawab", "Ratu Ratih harus memilih antara penobatan dan evakuasi ketika gunung di belakang istana meletus.", "Mengapa gerbang rakyat dikunci?", "Para bangsawan menahan gerbang untuk mengamankan harta mereka.", "Ratih membuka istana sebagai pengungsian tanpa menunggu mahkota."],
  ["Historical & Kingdom", "Pelukis Takhta Kosong", "Intrik istana", "Pelukis Wen diperintah menyelesaikan potret kaisar tanpa pernah melihat wajahnya.", "Siapa yang duduk di balik layar?", "Kaisar sudah turun takhta dan sang putri menguji kesetiaan dewan.", "Wen melukis ruang sidang apa adanya dan suksesi diumumkan."],
  ["Historical & Kingdom", "Panji Biru Terakhir", "Perdamaian", "Kesatria Ada membawa panji musuh melintasi benteng sendiri sebelum matahari terbenam.", "Mengapa kau membawa warna mereka?", "Kain biru itu separuh bendera lama kedua kerajaan.", "Ada menyatukan panji saat kedua pasukan menarik diri."],
  ["Science Fiction", "Daun Pertama Mars", "Etika penemuan", "Di Mars, Nila melihat akar tanaman dalam kapsul bergerak setiap kali Bima melangkah. Mereka tinggal semenit untuk menghentikan bor otomatis tanpa kehilangan sampel terakhir.", "Kenapa akarnya bergerak mengikuti kita?", "Setelah Bima memutus daya bor, getaran dari bawah tanah tetap membalas pola ketukan Nila.", "Nila dan Bima mengorbankan sampel terakhir untuk menghentikan bor dan merekam pertukaran sinyal pertama."],
  ["Science Fiction", "Salinan Nomor Nol", "Identitas digital", "Dua versi identik Min-jae terbangun di laboratorium dengan satu izin keluar.", "Siapa yang mengingat kemarin pagi?", "Keduanya menyimpan separuh ingatan manusia yang sama.", "Mereka memilih dua identitas dengan sejarah bersama."],
  ["Science Fiction", "Kota yang Lupa Mendarat", "Ketergantungan teknologi", "Mekanik Tika menemukan robot kuningan yang masih menyimpan koordinat bumi di kota terapung.", "Sejak kapan daratan bisa dihuni lagi?", "Dewan menghapus laporan pemulihan bumi selama tiga generasi.", "Tika membawa warga pertama turun dengan persetujuan terbuka."],
  ["Supernatural", "Trayek Setelah Tengah Malam", "Perpisahan", "Dini naik bus terakhir dan mengenali para penumpang dari foto kecelakaan dua puluh tahun lalu.", "Mengapa kursi Ibu kosong?", "Ibunya masih menunggu di halte tempat mereka terakhir bertengkar.", "Dini turun untuk berdamai sebelum bus lenyap."],
  ["Supernatural", "Satu Menit Pinjaman", "Waktu dan penyesalan", "Jam saku memberi Jisoo satu menit tambahan setiap kali kereta melewati stasiun berhantu.", "Dari siapa kau meminjam waktu?", "Setiap menit diambil dari masa depan sahabatnya.", "Jisoo mengembalikan jam sebelum kereta terakhir."],
  ["Supernatural", "Rusa Penjaga Beringin", "Janji leluhur", "Saras mengikuti rusa bercahaya yang muncul setiap kali satu akar beringin desa dipotong.", "Mengapa jejaknya berhenti di rumah kita?", "Leluhur Saras pernah berjanji melindungi mata air di bawah pohon.", "Saras mengubah jalur pembangunan dan rusa kembali ke hutan."]
].map(([genre, title, theme, conflict, hook, twist, ending], i) => {
  const id = 'drama-' + String(i + 1).padStart(2, '0');
  return { id, genre, title, theme, conflict, hook: '“' + hook + '”', twist, ending, poster: '/previews/studio/' + id + '.webp', x: 50 };
});
export const findDrama = id => dramas.find(c => c.id === id) || archived.find(c => c.id === id);
export const dramaStyles = {
  indonesia_modern: 'Drama Indonesia Modern',
  korean_drama_realistic: 'Drama Korea',
};
export const seasons = [1, 2, 3, 4, 5, 6];
export const runtimes = ['30s','45s','60s','90s','1-3min','180s'];
export function storyText(story) {
  return [story.title, story.theme, story.conflict, story.hook,
    story.twist && 'Perkembangan yang disiapkan sejak awal — ' + story.twist,
    story.ending && 'Resolusi khusus episode terakhir — ' + story.ending,
  ].filter(Boolean).join('\n');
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
