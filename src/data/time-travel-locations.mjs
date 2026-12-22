import {
  momentRule,
  momentDetails,
  travelLabel,
  isDrasticTimeTravelEvent,
  postEventRule,
  getPostEventDetail,
} from '../lib/flowstoryboard/time-travel-events.mjs';
import { eventDirection } from '../lib/flowstoryboard/time-travel-witness.mjs';
/**
 * Fixprom — Curated Research-Backed Time Travel Locations, Indonesian Folklore & Future Scenarios
 *
 * Strictly scoped to category `time-travel` ONLY (never mixed into other categories).
 * Composition follows 70% Indonesia (Historical Nusantara + Indonesian Folklore/Legends + Science-Backed Future Indonesia)
 * + 30% Extraordinary World History & Global Science-Backed Future.
 */

export const TIME_TRAVEL_LOCATION_GROUPS = [
  {
    id: 'nusantara_history',
    labelId: 'Sejarah Agung Nusantara',
    labelEn: 'Nusantara Historical Events',
  },
  {
    id: 'nusantara_folklore',
    labelId: 'Cerita Rakyat & Legenda Indonesia',
    labelEn: 'Indonesian Folklore & Legends',
  },
  {
    id: 'indonesia_future',
    labelId: 'Masa Depan Indonesia (Tak Terduga)',
    labelEn: 'Future Indonesia (Unexpected)',
  },
  {
    id: 'world_history_future',
    labelId: 'Peristiwa Ikonik Dunia & Masa Depan',
    labelEn: 'Iconic World Events & Future',
  },
];

export const TIME_TRAVEL_LOCATIONS = [
  {
    id:'jakarta_pliocene', group:'nusantara_history', region:'Indonesia', eraBadge:'3 juta tahun lalu · Pliosen',
    titleId:'Wilayah Jakarta pada kala Pliosen',titleEn:'The present Jakarta region in the Pliocene',
    researchFactId:'Tiga juta tahun lalu termasuk kala Pliosen. Bentuk pantai dan singkapan sedimen setempat adalah ilustrasi, bukan catatan kejadian.',
    englishSettingAnchor:momentDetails.jakarta_pliocene,eraWardrobeHint:'Sole modern traveler in practical expedition clothing',
  },
  {
    id:'future_mars_dawn',group:'world_history_future',region:'Dunia',eraBadge:'2300 · Mars',
    titleId:'Senja biru di permukiman Mars',titleEn:'Blue sunset on Mars',
    researchFactId:'Debu atmosfer Mars dapat menimbulkan cahaya kebiruan di dekat Matahari terbenam. Permukiman dan kubah merupakan skenario rekaan.',
    englishSettingAnchor:momentDetails.future_mars_dawn,eraWardrobeHint:'Habitat crew jumpsuit inside a pressurized dome',
  },
  // ── 1. SEJARAH AGUNG NUSANTARA ──────────────────────────────────────────────
  {
    id: 'majapahit_trowulan_1350',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: '1350 M · Jawa Timur',
    titleId: 'Ibu Kota Majapahit Trowulan (Puncak Era Gajah Mada)',
    titleEn: 'Majapahit Capital Trowulan (1350 CE Golden Age)',
    researchFactId:
      'Suasana sibuk tak terduga di balik gerbang terakota raksasa Trowulan: pasar rempah tempat koin kepeng beradu, kanal air ramai, dan prajurit Bhayangkara berpatroli di puncak kejayaan Gajah Mada.',
    englishSettingAnchor:
      '1350 CE Trowulan capital of the Majapahit Empire in East Java, grand red terracotta split-gates (Candi Bentar), bustling sunlit spice marketplace beside brick-lined water canals, Javanese merchants in woven lurik and batik cloth trading nutmeg, cloves, and ancient copper kepeng coins',
    eraWardrobeHint:
      'Authentic 14th-century Javanese Nusantara traveler attire with woven batik kain, natural cotton tunic, leather satchel, and wind-touched hair bathed in warm tropical morning dust and sunlight',
  },
  {
    id: 'tumapel_ken_arok_ken_dedes',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: 'Awal abad ke-13 · Tumapel, Jawa Timur',
    titleId: 'Ken Arok dan Ken Dedes di Tumapel',
    titleEn: 'Ken Arok and Ken Dedes in Tumapel',
    researchFactId:
      'Tumapel menjadi latar kisah Ken Arok dan Ken Dedes dalam Pararaton. Gunakan perubahan kekuasaan sebagai konteks. Percakapan istana, motif pribadi, dan unsur gaib dari tradisi bukan fakta yang terverifikasi.',
    englishSettingAnchor:
      'Dramatized early thirteenth-century Tumapel in East Java, timber audience pavilion with woven screens, clay lamps and a shaded courtyard at the foot of green uplands, palace attendants going about their duties',
    eraWardrobeHint:
      'Plain woven Javanese cotton wrap and handwoven shoulder cloth for an early thirteenth-century visitor',
  },
  {
    id: 'majapahit_sumpah_palapa',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: 'Abad ke-14 · Majapahit, Jawa Timur',
    titleId: 'Gajah Mada dan Sumpah Palapa',
    titleEn: 'Gajah Mada and the Palapa Oath',
    researchFactId:
      'Pararaton mengisahkan Sumpah Palapa Gajah Mada di lingkungan istana Majapahit. Jangan menetapkan ruang, tanggal, urutan reaksi, atau ucapan persis bila tidak pasti; interaksi vlogger dengan saksi rekaan adalah dramatisasi.',
    englishSettingAnchor:
      'Dramatized fourteenth-century Majapahit court gathering, shaded timber pavilion by a red-brick courtyard, officials and attendants waiting quietly on woven mats before a court announcement',
    eraWardrobeHint:
      'Fourteenth-century East Javanese woven cloth and modest shoulder wrap suitable for a palace visitor',
  },
  {
    id: 'pakuan_pajajaran_siliwangi',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: 'Sekitar 1500 M · Pakuan Pajajaran, Bogor',
    titleId: 'Pakuan Pajajaran di Masa Prabu Siliwangi',
    titleEn: 'Pakuan Pajajaran in the Time of Prabu Siliwangi',
    researchFactId:
      'Prasasti Batutulis menyebut Sri Baduga Maharaja dan Pakuan Pajajaran. Tradisi Sunda mengaitkan Sri Baduga dengan nama Prabu Siliwangi; jangan perlakukan kisah gaib atau detail istana yang direka sebagai catatan prasasti.',
    englishSettingAnchor:
      'Dramatized late fifteenth- to early sixteenth-century Pakuan Pajajaran in the Bogor uplands of West Java, humid foothills, a timber market shelter at the edge of a court settlement, woven baskets and damp earthen paths',
    eraWardrobeHint:
      'Period-inspired Sundanese woven wrap and practical layered cloth for the cool, wet uplands',
  },
  {
    id: 'demak_wali_songo',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: 'Awal abad ke-16 · Demak, Jawa Tengah',
    titleId: 'Demak dan Tradisi Wali Songo',
    titleEn: 'Demak and the Wali Songo Tradition',
    researchFactId:
      'Masjid Agung Demak terkait dengan sejarah penyebaran Islam di Jawa dan tradisi Wali Songo. Gunakan kehidupan warga, perajin, atau pengunjung sebagai sudut pandang. Jangan mengklaim kesembilan wali hadir bersama atau menaruh ucapan rekaan sebagai ajaran asli.',
    englishSettingAnchor:
      'Early sixteenth-century Demak town in coastal Central Java, a wooden Javanese mosque with a tiered roof and an open courtyard, cloth merchants and timber artisans moving along a nearby lane',
    eraWardrobeHint:
      'Modest early sixteenth-century Javanese coastal woven clothing suitable for the area around a place of worship',
  },
  {
    id: 'borobudur_construction_825',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: '825 M · Jawa Tengah',
    titleId: 'Pembangunan Kolosal Candi Borobudur (Mataram Kuno)',
    titleEn: 'Colossal Construction of Borobudur Temple (825 CE)',
    researchFactId:
      'Riset sejarah Wangsa Syailendra: ribuan pemahat dan arsitek menyusun lebih dari 2 juta balok batu andesit vulkanik tanpa semen di lembah Kedu berlatar kabut Gunung Merapi.',
    englishSettingAnchor:
      '825 CE Kedu Plain in Ancient Mataram Central Java during the active construction of Borobudur Temple, bamboo scaffolding around freshly carved dark grey volcanic andesite reliefs, hundreds of master stone carvers chiseling stupas, misty green hills and smoking Mount Merapi on the horizon',
    eraWardrobeHint:
      'Simple 9th-century Ancient Mataram woven cotton shoulder cloth and earth-toned sarong dusted with fine stone powder in misty golden morning light',
  },
  {
    id: 'sunda_kelapa_1527',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: '1527 M · Teluk Jakarta',
    titleId: 'Pelabuhan Rempah Sunda Kelapa & Jayakarta',
    titleEn: 'Sunda Kelapa Maritime Spice Port (1527 CE)',
    researchFactId:
      'Catatan sejarah pelabuhan utama Kerajaan Sunda menuju Jayakarta: deretan kapal jung besar Nusantara, dermaga kayu sibuk bongkar muat lada hitam, dan saudagar lintas samudra.',
    englishSettingAnchor:
      '1527 CE Sunda Kelapa wooden harbor at the mouth of Ciliwung River, towering Nusantara jong sailing ships with woven tanja sails, dockworkers carrying burlap sacks of black pepper and spices, lively harbor merchants conversing under bright coastal wind',
    eraWardrobeHint:
      '16th-century Nusantara coastal maritime tunic, woven headband/iket or modest travel scarf fluttering in sea breeze under bright equatorial harbor light',
  },
  {
    id: 'sriwijaya_musi_850',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: '850 M · Palembang',
    titleId: 'Pusat Maritim Kedatuan Sriwijaya di Sungai Musi',
    titleEn: 'Srivijaya Maritime Hub on the Musi River (850 CE)',
    researchFactId:
      'Catatan kronik I-Tsing & prasasti Kedukan Bukit: permukiman rakit dan panggung kayu meriah di tepian Sungai Musi yang menguasai jalur pelayaran Selat Malaka.',
    englishSettingAnchor:
      '850 CE Srivijaya maritime capital along the wide Musi River in Palembang Sumatra, ornate timber stilt houses and floating river markets, gilded wooden prows, spice and gold traders, lush tropical riverbanks in warm humid golden afternoon light',
    eraWardrobeHint:
      '9th-century Sumatran Srivijaya songket-accented cotton travel attire reactive to warm river breeze',
  },
  {
    id: 'proklamasi_jakarta_1945',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: '17 Agu 1945 · Jakarta',
    titleId: 'Pagi Bersejarah Proklamasi di Pegangsaan Timur 56',
    titleEn: 'Historic Morning of Indonesian Independence (Aug 17, 1945)',
    researchFactId:
      'Fakta sejarah Jumat pagi pukul 10.00 WIB bulan Ramadan 1945: halaman rumah Jl. Pegangsaan Timur 56 dipadati pemuda, wartawan kuno, sepeda ontel, dan tiang bambu sederhana.',
    englishSettingAnchor:
      'Morning of August 17, 1945 in front of a whitewashed colonial-era house on Jalan Pegangsaan Timur 56 Jakarta, lush front lawn crowded with emotional Indonesian youths and citizens, vintage 1940s bicycles, bamboo flagpole, warm tropical 10 AM sunlight with authentic 1945 documentary realism',
    eraWardrobeHint:
      'Authentic 1945 Indonesian vintage modest white/cream cotton shirt, classic 1940s trousers or kain batik, warm humid morning sunlight',
  },
  {
    id: 'krakatau_selat_sunda_1883',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: 'Agu 1883 · Selat Sunda',
    titleId: 'Pesisir Anyer & Selat Sunda Menjelang Letusan Krakatau 1883',
    titleEn: 'Sunda Strait Coast Before the 1883 Krakatoa Eruption',
    researchFactId:
      ' Peristiwa geologi terdahsyat abad ke-19 yang terdengar hingga 4.800 km: mercusuar tua Anyer, perahu nelayan Banten, dan kolom abu vulkanik raksasa di cakrawala Selat Sunda.',
    englishSettingAnchor:
      'August 1883 coastal village and old iron lighthouse in Anyer along the Sunda Strait Indonesia, dramatic towering ash plume rising from distant Krakatoa island across turbulent sea, crimson-violet volcanic twilight sky, anxious 19th-century Banten fishermen and villagers looking at the horizon',
    eraWardrobeHint:
      '1880s Nusantara coastal cotton travel jacket and scarf whipped by strong sea wind and fine volcanic ash haze',
  },
  {
    id: 'batavia_kota_tua_1925',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: '1925 M · Batavia',
    titleId: 'Trem Listrik & Kanal Kota Tua Batavia Tempo Doeloe',
    titleEn: 'Old Batavia Electric Tram & Canals (1925)',
    researchFactId:
      'Arsip sejarah Batavia 1920-an: trem uap/listrik melintasi alun-alun Stadhuisplein, pedagang es puter dan kerak telor pikulan, serta kanal Kali Besar yang ramai.',
    englishSettingAnchor:
      '1925 Old Batavia square and Kali Besar canal in Jakarta, vintage cream-and-green electric tram rolling on cobblestones, street vendors carrying bamboo shoulder poles, classic bicycles, whitewashed colonial gables under nostalgic warm tropical sunlight',
    eraWardrobeHint:
      '1920s Batavia vintage linen attire, classic woven hat or neat vintage Indonesian modest fashion matching warm sepia-tinted daylight',
  },

  // ── 2. LOKASI CERITA RAKYAT & LEGENDA INDONESIA (FOLKLORE NUSANTARA) ───────
  {
    id: 'folklore_danau_toba',
    group: 'nusantara_folklore',
    region: 'Indonesia',
    eraBadge: 'Legenda Sumatera Utara',
    titleId: 'Lembah Purba Asal-Usul Danau Toba & Pulau Samosir',
    titleEn: 'Ancient Valley of Lake Toba Origin Legend (North Sumatra)',
    researchFactId:
      'Cerita rakyat Sumatera Utara berpadu lanskap kaldera Toba: lembah hijau subur dengan rumah adat Bolon Batak kuno saat mata air deras dan mendung magis mulai membentuk danau raksasa.',
    englishSettingAnchor:
      'Legendary ancient green highland valley in North Sumatra from the Indonesian folklore of Lake Toba, traditional carved wooden Batak Rumah Bolon houses with curved saddle roofs, dramatic swirling mountain mist, rushing crystal river water rising across emerald rice terraces',
    eraWardrobeHint:
      'Traditional Batak ulos woven shoulder shawl over practical highland traveler attire, mist droplets in cool mountain wind',
  },
  {
    id: 'folklore_malin_kundang_padang',
    group: 'nusantara_folklore',
    region: 'Indonesia',
    eraBadge: 'Legenda Sumatera Barat',
    titleId: 'Dermaga Pantai Air Manis & Kapal Saudagar Malin Kundang',
    titleEn: 'Air Manis Beach Pier & Malin Kundang Merchant Ship (West Sumatra)',
    researchFactId:
      'Cerita rakyat Minangkabau di Pantai Air Manis, Padang: kapal kayu saudagar megah berlabuh di teluk berbukit hijau saat angin badai legendaris mulai berhembus.',
    englishSettingAnchor:
      'Ancient Minangkabau coastal harbor at Pantai Air Manis West Sumatra from the Malin Kundang legend, grand carved wooden merchant sailing ship anchored near rocky shoreline, dramatic dark storm clouds gathering over golden sunlight, villagers in traditional Minang attire along the beach',
    eraWardrobeHint:
      'Minangkabau-inspired coastal woven attire swayed strongly by salty ocean storm gusts and sea spray',
  },
  {
    id: 'folklore_roro_jonggrang_prambanan',
    group: 'nusantara_folklore',
    region: 'Indonesia',
    eraBadge: 'Legenda Jawa Tengah',
    titleId: 'Malam Seribu Candi Prambanan (Legenda Roro Jonggrang)',
    titleEn: 'Night of a Thousand Temples at Prambanan (Roro Jonggrang Legend)',
    researchFactId:
      'Legenda populer Jawa Tengah: pembangunan megah kompleks Candi Prambanan dalam satu malam diterangi obor sesaat sebelum warga desa menumbuk lesung padi memancing fajar.',
    englishSettingAnchor:
      'Mystical pre-dawn night at ancient Prambanan temple complex in Central Java from the Roro Jonggrang folklore, towering pointed stone spires emerging through glowing torchlight and blue-gold morning mist, distant villagers pounding wooden rice mortars (lesung) as warm pink dawn breaks',
    eraWardrobeHint:
      'Classic Central Javanese twilight attire lit by warm flickering orange torchlight against cool pre-dawn mist',
  },
  {
    id: 'folklore_sangkuriang_bandung',
    group: 'nusantara_folklore',
    region: 'Indonesia',
    eraBadge: 'Legenda Tanah Sunda',
    titleId: 'Danau Bandung Purba & Perahu Raksasa Sangkuriang',
    titleEn: 'Ancient Lake Bandung & Sangkuriang Colossal Boat (West Java)',
    researchFactId:
      'Perpaduan geologi Danau Bandung purba & legenda Sunda Tangkuban Perahu: bendungan sungai Citarum purba, hutan berkabut, dan lambung perahu kayu raksasa menjelang matahari terbit.',
    englishSettingAnchor:
      'Prehistoric misty highland Lake Bandung in West Java from the Sundanese legend of Sangkuriang, colossal unfinished wooden boat hull beside towering pine and tropical forest cliffs, glowing red-gold sunrise breaking through thick mountain fog',
    eraWardrobeHint:
      'Sundanese pangsi / woven highland traveler tunic damp with cool dawn fog and lit by dramatic sunrise rays',
  },
  {
    id: 'folklore_timun_mas_jawa',
    group: 'nusantara_folklore',
    region: 'Indonesia',
    eraBadge: 'Legenda Jawa Kuno',
    titleId: 'Desa & Hutan Bambu Ajaib Legenda Timun Mas',
    titleEn: 'Ancient Javanese Village & Magical Bamboo Forest (Timun Mas)',
    researchFactId:
      'Dongeng klasik Nusantara tentang keberanian dan kecerdikan: pedesaan Jawa kuno berlatar hutan bambu rapat yang tumbuh ajaib dan kabut pagi dramatis.',
    englishSettingAnchor:
      'Ancient rural Javanese village edge and towering dense emerald bamboo forest from the Timun Mas folklore, thatched wooden cottages, golden morning sunbeams piercing thick mist, dramatic swirling leaves and mystical ancient Nusantara atmosphere',
    eraWardrobeHint:
      'Traditional rural Javanese cotton kebaya/surjan earth-toned travel clothes with natural motion from running through misty bamboo',
  },
  {
    id: 'folklore_kawah_ijen_banyuwangi',
    group: 'nusantara_folklore',
    region: 'Indonesia',
    eraBadge: 'Legenda Jawa Timur',
    titleId: 'Kerajaan Blambangan & Api Biru Kawah Ijen (Sri Tanjung)',
    titleEn: 'Ancient Blambangan & Blue Fire of Ijen Crater (East Java)',
    researchFactId:
      'Legenda asal-usul nama Banyuwangi berpadu fenomena alam langka dunia yang hanya ada di Kawah Ijen: nyala api biru elektrik alami di tengah tebing vulkanik malam menjelang fajar.',
    englishSettingAnchor:
      'Dramatic volcanic crater rim of Mount Ijen and ancient Blambangan forest in Banyuwangi East Java, rare natural electric-blue sulfur flames glowing in pre-dawn darkness beside a turquoise crater lake, misty highland cliffs',
    eraWardrobeHint:
      'Warm highland Nusantara layered woven jacket illuminated by eerie cyan-blue volcanic glow and dawn rim light',
  },

  // ── 3. MASA DEPAN INDONESIA BERBASIS PROBABILITAS SAINS & RISET ────────────
  {
    id: 'future_nusantara_2075',
    group: 'indonesia_future',
    region: 'Indonesia',
    eraBadge: '2075 M · Kalimantan',
    titleId: 'Nusantara Bio-Smart Forest Megacity (Kalimantan 2075)',
    titleEn: 'Nusantara Bio-Smart Forest Megacity (2075 CE)',
    researchFactId:
      'Proyeksi arsitektur kota hutan berkelanjutan abad ke-21: gedung biomimetik bertenaga surya transparan menyatu dengan kanopi hutan hujan tropis Kalimantan dan transportasi udara elektrik senyap.',
    englishSettingAnchor:
      '2075 CE Nusantara Bio-Smart Forest Megacity in East Kalimantan Indonesia, organic biomimetic towers covered in living tropical vertical gardens, elevated glass skywalk bridges threading through giant rainforest trees, quiet autonomous aerial eVTOL pods gliding in misty golden tropical morning light',
    eraWardrobeHint:
      'Sleek 2075 breathable smart-linen Indonesian modern travel outerwear with subtle Nusantara geometric weave accents',
  },
  {
    id: 'future_jakarta_seawall_2090',
    group: 'indonesia_future',
    region: 'Indonesia',
    eraBadge: '2090 M · Teluk Jakarta',
    titleId: 'Tanggul Laut Raksasa & Distrik Terapung Teluk Jakarta 2090',
    titleEn: 'Jakarta Giant Sea Wall & Floating Bay District (2090 CE)',
    researchFactId:
      'Probabilitas rekayasa hidrologi masa depan pesisir utara Jawa: struktur tanggul laut pintar penghasil listrik arus laut, taman bakau bertingkat, dan kereta kapsul maglev pesisir.',
    englishSettingAnchor:
      '2090 CE Jakarta Bay Giant Sea Wall and amphibious coastal eco-district Indonesia, monumental curved ocean barrier with tidal turbines, terraced mangrove boardwalks, sleek transparent maglev transit tubes, futuristic skyline reflecting in calm sunset bay waters',
    eraWardrobeHint:
      'Clean contemporary futuristic coastal smart-casual jacket fluttering in ocean breeze at golden sunset',
  },
  {
    id: 'future_biak_spaceport_2115',
    group: 'indonesia_future',
    region: 'Indonesia',
    eraBadge: '2115 M · Biak, Papua',
    titleId: 'Bandar Antariksa Khatulistiwa Biak (Papua 2115)',
    titleEn: 'Biak Equatorial Orbital Spaceport (Papua 2115 CE)',
    researchFactId:
      'Fakta fisika orbit: Pulau Biak berada tepat ~1 derajat selatan khatulistiwa sehingga memberi efisiensi rotasi Bumi tertinggi untuk peluncuran pesawat antariksa masa depan.',
    englishSettingAnchor:
      '2115 CE Equatorial Orbital Spaceport on Biak Island Papua Indonesia, gleaming reusable orbital shuttle poised on an offshore sea launch pad surrounded by crystal turquoise Pacific coral waters and lush green island cliffs, Indonesian mission engineers and travelers watching vapor plumes',
    eraWardrobeHint:
      '22nd-century civilian spaceport traveler jacket with subtle Indonesian emblem under crisp tropical coastal sunlight',
  },

  // ── 4. PERISTIWA IKONIK DUNIA & MOMEN BESAR TAK TERDUGA (30%) ─────────────
  {
    id: 'world_titanic_1912',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '14–15 Apr 1912 · Atlantik Utara',
    titleId: 'Malam di Titanic, Atlantik Utara',
    titleEn: 'A Night Aboard the RMS Titanic (1912)',
    researchFactId:
      'Titanic menabrak gunung es di Atlantik Utara pada 14 April 1912 dalam pelayaran perdananya dan tenggelam dini hari 15 April. Tata ruang dan pakaian mengikuti era; adegan penumpang, percakapan, dan reaksi vlogger adalah dramatisasi. Jangan menampilkan korban sebagai tontonan.',
    englishSettingAnchor:
      'Night of April 14–15, 1912, RMS Titanic in the North Atlantic, freezing night air on a timber promenade deck, the sloping deck lit by failing lamps, cold starlight on brass, fictional passengers in Edwardian wool coats holding the rail',
    eraWardrobeHint:
      '1912 Edwardian wool overcoat, scarf, and maritime deck attire under crisp starlit Atlantic frost',
  },
  {
    id: 'world_pompeii_79ad',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '79 M · Pompeii, Italia',
    titleId: 'Jalan Pompeii Saat Letusan Vesuvius',
    titleEn: 'Pompeii Street During the Eruption of Vesuvius (79 CE)',
    researchFactId:
      'Letusan Vesuvius pada 79 M menghujani Pompeii dengan batu apung. Beban endapan bisa meruntuhkan atap. Detail yang dialami host merupakan ilustrasi.',
    englishSettingAnchor:
      '79 CE Roman street in Pompeii Italy during the Vesuvius eruption, pumice settling on rooftops, paved basalt stepping-stone road, vibrant red fresco walls, steaming clay jars at a street-side bakery as citizens freeze looking upward at a towering black volcanic column swallowing the daylight sky',
    eraWardrobeHint:
      'Draped Roman-era Mediterranean woven tunic dusted with early falling white ash',
  },
  {
    id: 'world_apollo11_1969',
    group: 'world_history_future',
    region: 'Dunia / Antariksa',
    eraBadge: '20 Jul 1969 · Permukaan Bulan',
    titleId: 'Detik-Detik Pendaratan Apollo 11 di Bulan',
    titleEn: 'Apollo 11 Moon Landing Final Touchdown Moments (1969)',
    researchFactId:
      'Momen paling ikonik sepanjang sejarah antariksa: alarm komputer berbunyi dengan sisa bahan bakar hanya ~25 detik sebelum modul mendarat dan manusia pertama melangkah ke debu Bulan yang sunyi.',
    englishSettingAnchor:
      'July 20, 1969 Sea of Tranquility on the Moon, metallic gold-foiled Apollo Lunar Module Eagle hovering above sunlit silver lunar dust with jet thrusters kicking regolith sparkles against pitch-black starry space and glowing blue Earth rising in the distance',
    eraWardrobeHint:
      '1969 white pressurized Apollo lunar EVA spacesuit with gold reflective visor catching bright harsh lunar sunlight',
  },
  {
    id: 'world_giza_2560bc',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '2560 SM · Giza, Mesir',
    titleId: 'Detik Pemasangan Puncak Emas Piramida Giza',
    titleEn: 'Crowning the Golden Capstone of the Great Pyramid of Giza (2560 BCE)',
    researchFactId:
      'Pemandangan tak terduga yang jarang dibayangkan orang: Piramida Giza dahulu bukan cokelat kusam, melainkan berkilau putih memantulkan matahari bagai cermin raksasa tepat saat puncak emasnya dipasang.',
    englishSettingAnchor:
      '2560 BCE Giza Plateau in Ancient Egypt during the crowning of the Great Pyramid, dazzling smooth white Tura limestone casing gleaming like a mirror under desert sun, gilded electrum pyramidion hoisted to the summit above wooden ramps and thousands of workers beside the Nile canal',
    eraWardrobeHint:
      'Breathable desert linen tunic and sun-shielding scarf dusted with golden desert sand under blinding Egyptian sunlight',
  },
  {
    id: 'world_colosseum_80ad',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '80 M · Colosseum, Roma',
    titleId: 'Ruang Rahasia Bawah Tanah Colosseum Sebelum Arena Dibuka',
    titleEn: 'Inside the Secret Underground Vaults Beneath the Roman Colosseum (80 CE)',
    researchFactId:
      'Di balik sorak-sorai 50.000 penonton di atas, terowongan rahasia di bawah lantai arena Colosseum penuh lift katrol kayu raksasa yang siap melontarkan gladiator dan singa langsung ke tengah arena.',
    englishSettingAnchor:
      '80 CE subterranean hypogeum labyrinth directly beneath the wooden arena floor of the Roman Colosseum, torchlit stone corridors with massive timber pulley elevators, iron cages, armored gladiators preparing quietly while thunderous roars of 50,000 spectators shake dust from the ceiling',
    eraWardrobeHint:
      'Rugged Roman spectator tunic or traveler cloak lit by dramatic underground torchlight and arena sunbeams',
  },
  {
    id: 'world_hell_creek_dinosaurs',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: 'Kapur Akhir · Amerika Utara',
    titleId: 'Jejak Triceratops di Dataran Sungai Hell Creek',
    titleEn: 'Triceratops on the Hell Creek Floodplain',
    researchFactId:
      'Fosil Triceratops ditemukan di Formasi Hell Creek. Lanskap dan gerakan hewan merupakan rekonstruksi prasejarah, bukan rekaman kejadian. Penjelajah waktu adalah satu-satunya manusia; jangan campurkan spesies dari kala atau wilayah yang tidak cocok.',
    englishSettingAnchor:
      'Science-informed Late Cretaceous Hell Creek floodplain in what is now western North America, muddy riverbank and broadleaf trees, a Triceratops crossing a shallow channel, no human settlement or constructed scenery',
    eraWardrobeHint:
      'Only the time traveler wears practical modern field clothes; no other humans or modern objects in the landscape',
  },
  {
    id: 'world_cretaceous_66m',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '66 juta tahun lalu · Akhir Kapur',
    titleId: 'Saat Asteroid Menghantam Bumi di Akhir Zaman Dinosaurus',
    titleEn: 'End-Cretaceous Asteroid Impact (66 Million Years Ago)',
    researchFactId:
      'Rekonstruksi tumbukan Chicxulub sekitar 66 juta tahun lalu. Perilaku dinosaurus dan sudut pandang penjelajah merupakan dramatisasi. Host satu-satunya manusia.',
    englishSettingAnchor:
      'Late Cretaceous river valley, fern-lined banks, broadleaf trees, distant dinosaurs and humid haze catching the changing sky light, sole human time traveler',
    eraWardrobeHint:
      'Rugged expedition field jacket in humid prehistoric mist',
  },
];

export function getTimeTravelLocationById(locationId = '', customLocations = []) {
  if (!locationId) return null;
  if (Array.isArray(customLocations) && customLocations.length > 0) {
    const customMatch = customLocations.find((loc) => loc && loc.id === locationId);
    if (customMatch) return customMatch;
  }
  return TIME_TRAVEL_LOCATIONS.find((loc) => loc.id === locationId) || null;
}

/**
 * Builds the authoritative research-backed location directive ONLY when `categoryId === 'time-travel'`.
 * Returns an empty string for all other 30 categories so zero cross-category leakage ever occurs!
 */
export function buildTimeTravelLocationDirective({
  categoryId = '',
  locationId = '',
  customLocation = null,
  userBrief = '',
  stage = 'ideas', // 'ideas' | 'storyboard'
} = {}) {
  if (String(categoryId || '').trim() !== 'time-travel') {
    return '';
  }

  const cleanUserBrief = String(userBrief || '').split('\nCuplikan Wikipedia')[0].trim();
  const chosen =
    (customLocation &&
    typeof customLocation === 'object' &&
    customLocation.titleId &&
    customLocation.englishSettingAnchor
      ? customLocation
      : null) || getTimeTravelLocationById(locationId);
  const drasticEvent = isDrasticTimeTravelEvent({
    locationId: chosen?.id || locationId,
    customLocation: chosen || customLocation,
    userBrief: cleanUserBrief,
  });
  const event = drasticEvent
    ? [
        postEventRule,
        getPostEventDetail({
          locationId: chosen?.id || locationId,
          customLocation: chosen || customLocation,
          userBrief: cleanUserBrief,
        }),
      ].filter(Boolean).join('\n')
    : [momentRule, momentDetails[chosen?.id], eventDirection(chosen?.id, cleanUserBrief),
        !chosen && cleanUserBrief && ('Jenis ringkasan: '+travelLabel(cleanUserBrief)),
        !chosen && /jakarta/i.test(cleanUserBrief) && /(?:3|tiga) juta tahun/i.test(cleanUserBrief) && /lalu|silam/i.test(cleanUserBrief) && momentDetails.jakarta_pliocene,
      ].filter(Boolean).join('\n');
  if (chosen) {
    const hybridBlendNote = cleanUserBrief
      ? `\n- PADUKAN DENGAN DESKRIPSI USER (WAJIB HARMONIS): Gabungkan subjek utama, karakter, format kamera & premis dari deskripsi user ("${cleanUserBrief}") agar berlangsung hidup di dalam latar "${stage === 'ideas' ? chosen.titleId : chosen.titleEn}" (${chosen.eraBadge}) dengan kreativitas dramatis yang memukau ("wow... tidak disangka seperti itu!") tanpa mengabaikan detail user!`
      : '';
    const provenanceRule = chosen.group === 'nusantara_folklore'
      ? 'LEGENDA: Ceritakan sebagai versi cerita rakyat, bukan kejadian sejarah atau penjelasan ilmiah. Jangan menambahkan tahun pasti tanpa dasar.'
      : chosen.group === 'indonesia_future' || chosen.id?.startsWith('future_')
        ? 'SPEKULASI: Gambarkan masa depan sebagai kemungkinan, bukan peristiwa yang sudah terjadi.'
        : 'REKONSTRUKSI: Bedakan konteks yang diketahui dari dramatisasi. Jangan sajikan percakapan, detail yang belum pasti, atau aksi vlogger sebagai fakta sejarah.';
    if (stage === 'ideas') {
      return `=== LOKASI & PERISTIWA TIME TRAVEL PILIHAN USER (WAJIB DIPATUHI 100%) ===
- Lokasi / Peristiwa Terpilih: "${chosen.titleId}" (${chosen.eraBadge})
- Konteks Latar / Cerita Rakyat: ${chosen.researchFactId}
- ${provenanceRule}
${event}
- INSTRUKSI MUTLAK: Berlatar langsung di "${chosen.titleId}" dengan atmosfer era, arsitektur, pakaian, dan momen visual yang kuat — bebaskan alur cerita menjadi pengalaman "wow... tidak disangka seperti itu!" dengan kejutan visual yang sesuai konteks tanpa menyamarkan rekaan sebagai fakta!${hybridBlendNote}
=== AKHIR LOKASI TERPILIH ===`;
    }
    return `=== MANDATORY SELECTED TIME-TRAVEL LOCATION & CREATIVE SETTING ANCHOR ===
- Selected Destination: "${chosen.titleEn}" (${chosen.eraBadge})
- Setting & Cultural Context: ${chosen.researchFactId}
- ${provenanceRule}
${event}
- Canonical English Setting Anchor (inject across worldBible.englishEnvironment & all panels): ${chosen.englishSettingAnchor}
- Traveler Wardrobe Integration Cue (when adaptive attire is active): ${chosen.eraWardrobeHint}
- STRICT RULE: Stage ALL panels inside this iconic era/location while preserving 100% of the user's primary story brief${cleanUserBrief ? ` ("${cleanUserBrief}")` : ''}, chosen camera perspective, and a payoff that follows from the scene!
=== END SELECTED LOCATION ===`;
  }

  if (cleanUserBrief) {
    if (stage === 'ideas') {
      return `=== KUNCI ERA, SUBJEK & IMAJINASI TIME TRAVEL BERDASARKAN DESKRIPSI USER ===
- Deskripsi Utama User: "${cleanUserBrief}"
- INSTRUKSI MUTLAK: Kunci 100% latar era, tokoh/subjek utama, format kamera, dan premis SESUAI yang ditulis atau tersirat pada deskripsi user di atas — JANGAN menggeser ke lokasi katalog default lain!
Gabungkan detail yang masuk akal dengan skala sinematik. Bedakan legenda dan rekonstruksi dari sejarah terdokumentasi.
${event}
=== AKHIR KUNCI LOKASI DESKRIPSI USER ===`;
    }
    return `=== USER-BRIEF TIME-TRAVEL ERA, SUBJECT & WOW-IMAGINATION LOCK ===
- User Primary Description: "${cleanUserBrief}"
- MANDATORY EPOCH & SUBJECT LOCK: Keep ALL panels 100% faithful to the exact era, world, primary subject, camera framing, and premise written in "${cleanUserBrief}" — ZERO drift into unrelated presets.
Use grounded cinematic scale and distinguish folklore, scientific reconstruction and documented history.
${event}
=== END USER-BRIEF LOCATION LOCK ===`;
  }

  // Default `auto` mode for `time-travel` when user hasn't picked a specific card and didn't specify a foreign country:
  // Enforce 70% Indonesia (Nusantara History + Indonesian Folklore/Legends + Science-Backed Future Indonesia) + 30% Extraordinary World Events!
  if (stage === 'ideas') {
    return `=== ATURAN RISET LOKASI TIME TRAVEL (PRIORITAS INDONESIA 70% + DUNIA 30%) ===
Jika user tidak mengetik nama negara asing secara spesifik, WAJIB pilih lokasi berdasarkan riset fakta sejarah besar, cerita rakyat/legenda Nusantara, atau probabilitas sains masa depan dengan komposisi:
- UTAMAKAN INDONESIA (~70% ide): Tumapel (Ken Arok dan Ken Dedes), Gajah Mada dan Sumpah Palapa, Pakuan Pajajaran (Prabu Siliwangi), Demak dan tradisi Wali Songo, Pembangunan Candi Borobudur 825 M, Pelabuhan Sunda Kelapa 1527 M, Kedatuan Sriwijaya Palembang, Pagi Proklamasi 17 Agustus 1945, Letusan Krakatau 1883, Batavia 1925, Legenda Cerita Rakyat Nusantara (Asal-Usul Danau Toba, Kapal Malin Kundang Padang, Malam Seribu Candi Roro Jonggrang Prambanan, Sangkuriang Danau Bandung Purba, Timun Mas, Api Biru Kawah Ijen), atau Masa Depan Indonesia berbasis sains (Nusantara Bio-Smart Forest Megacity 2075, Jakarta Giant Sea Wall 2090, Bandar Antariksa Khatulistiwa Biak 2115).
- PERISTIWA IKONIK DUNIA & MASA DEPAN GLOBAL (~30% ide): Konstruksi Piramida Giza 2560 SM, Hari Terakhir Pompeii 79 M, Titanic di Atlantik Utara 1912, Baitul Hikmah Baghdad 820 M, Hell Creek pada Kapur Akhir, atau Koloni Kubah Mars 2140.
- Bedakan sejarah, tradisi lisan, dan rekonstruksi prasejarah. Boleh menciptakan interaksi vlogger; jangan mengklaim detail rekaan sebagai fakta.
- DILARANG menggunakan latar Eropa acak yang generik tanpa peristiwa sejarah luar biasa yang jelas!
=== AKHIR ATURAN LOKASI TIME TRAVEL ===`;
  }

  return `=== TIME-TRAVEL LOCATION AUTHENTICITY RULE ===
Ground every panel in the selected idea's exact place and era. Keep documented history, oral traditions, scientific reconstructions, and speculative futures distinct. Fictional conversations and encounters must not be presented as documented events. Ensure period-accurate props, architecture, weather, and local inhabitants—zero anachronistic modern clutter in the background.
=== END LOCATION AUTHENTICITY ===`;
}
