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
    labelId: 'Masa Depan Indonesia (Sains)',
    labelEn: 'Future Indonesia (Science)',
  },
  {
    id: 'world_history_future',
    labelId: 'Peristiwa Besar Dunia & Masa Depan',
    labelEn: 'World History & Global Future',
  },
];

export const TIME_TRAVEL_LOCATIONS = [
  // ── 1. SEJARAH AGUNG NUSANTARA (RISET HISTORIS) ────────────────────────────
  {
    id: 'majapahit_trowulan_1350',
    group: 'nusantara_history',
    region: 'Indonesia',
    eraBadge: '1350 M · Jawa Timur',
    titleId: 'Ibu Kota Majapahit Trowulan (Puncak Era Gajah Mada)',
    titleEn: 'Majapahit Capital Trowulan (1350 CE Golden Age)',
    researchFactId:
      'Berdasarkan temuan arkeologi Trowulan: kota kanal bata merah terakota, pasar rempah internasional dengan mata uang koin kepeng, pendopo kayu ukir, dan prajurit Bhayangkara.',
    englishSettingAnchor:
      '1350 CE Trowulan capital of the Majapahit Empire in East Java, grand red terracotta split-gates (Candi Bentar), bustling sunlit spice marketplace beside brick-lined water canals, Javanese merchants in woven lurik and batik cloth trading nutmeg, cloves, and ancient copper kepeng coins',
    eraWardrobeHint:
      'Authentic 14th-century Javanese Nusantara traveler attire with woven batik kain, natural cotton tunic, leather satchel, and wind-touched hair bathed in warm tropical morning dust and sunlight',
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

  // ── 4. PERISTIWA LUAR BIASA DUNIA & MASA DEPAN GLOBAL (30%) ────────────────
  {
    id: 'world_giza_2560bc',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '2560 SM · Mesir Kuno',
    titleId: 'Konstruksi Agung Piramida Giza di Tepi Sungai Nil',
    titleEn: 'Construction of the Great Pyramid of Giza (2560 BCE)',
    researchFactId:
      'Riset arkeologi Mesir Kuno: Piramida Khufu saat masih dilapisi batu kapur putih Tura yang berkilau bak cermin dengan kanal air pengangkut batu dari Sungai Nil.',
    englishSettingAnchor:
      '2560 BCE Giza Plateau in Ancient Egypt during the final construction of the Great Pyramid, dazzling smooth white Tura limestone casing gleaming under desert sun, wooden sledges on wet sand ramps, Nile canal harbor bustling with Egyptian craftsmen and scribes',
    eraWardrobeHint:
      'Breathable desert linen tunic and sun-shielding scarf dusted with warm golden sand under bright Egyptian sunlight',
  },
  {
    id: 'world_pompeii_79ad',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '79 M · Romawi Kuno',
    titleId: 'Pasar Kota Pompeii 24 Jam Sebelum Erupsi Gunung Vesuvius',
    titleEn: 'Pompeii Street Market Before the 79 CE Vesuvius Eruption',
    researchFactId:
      'Rekonstruksi arkeologi Pompeii: jalan batu basal lengkap dengan kedai makanan panas (thermopolium), lukisan dinding fresco cerah, dan getaran awal Gunung Vesuvius.',
    englishSettingAnchor:
      '79 CE Roman street in Pompeii Italy hours before the eruption, paved basalt stepping-stone road, vibrant red fresco walls, steaming clay jars at a street-side thermopolium bakery, Roman citizens looking up in alarm as a dark smoke plume rises from Mount Vesuvius',
    eraWardrobeHint:
      'Draped Roman-era Mediterranean woven tunic in dramatic dusty afternoon light',
  },
  {
    id: 'world_baghdad_820',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '820 M · Baghdad',
    titleId: 'Baitul Hikmah & Pasar Ilmuwan Zaman Keemasan Baghdad',
    titleEn: 'House of Wisdom & Silk Road Scholars in Baghdad (820 CE)',
    researchFactId:
      'Sejarah pusat ilmu pengetahuan dunia abad ke-9: astronom menguji astrolab kuningan, penerjemah manuskrip lintas peradaban, dan pasar Jalur Sutra di Kota Bundar Baghdad.',
    englishSettingAnchor:
      '820 CE Round City of Baghdad courtyard outside the House of Wisdom (Bayt al-Hikma), sunlit sandstone arches, scholars examining brass astrolabes and parchment scrolls, vibrant Silk Road bazaar stalls with carpets and glassware in warm golden light',
    eraWardrobeHint:
      '9th-century Silk Road traveler robe and layered woven scarf in warm courtyard sunlight',
  },
  {
    id: 'world_cretaceous_66m',
    group: 'world_history_future',
    region: 'Dunia',
    eraBadge: '66 Juta SM · Prasejarah',
    titleId: 'Lembah Purba Era Kapur Akhir Dinosaurus (66 Juta SM)',
    titleEn: 'Late Cretaceous Prehistoric Dinosaur Valley (66 Million BCE)',
    researchFactId:
      'Paleontologi Era Kapur Akhir: hutan pohon konifer dan pakis raksasa tempat kawanan Triceratops dan Edmontosaurus merumput di bawah langit purba yang hangat.',
    englishSettingAnchor:
      '66 Million BCE Late Cretaceous prehistoric valley, giant tree ferns and towering conifers in humid mist, a herd of realistic feathered and scaled dinosaurs (Triceratops and Brachiosaurus) grazing beside a volcanic river under dramatic golden clouds',
    eraWardrobeHint:
      'Rugged expedition field jacket damp with prehistoric jungle mist and fern shadows',
  },
  {
    id: 'world_mars_jezero_2140',
    group: 'world_history_future',
    region: 'Dunia / Antariksa',
    eraBadge: '2140 M · Planet Mars',
    titleId: 'Koloni Kubah Geodesik Pertama Manusia di Kawah Jezero, Mars',
    titleEn: 'First Human Geodesic Dome Colony at Jezero Crater, Mars (2140 CE)',
    researchFactId:
      'Proyeksi astrobiologi & kolonisasi antariksa di lokasi pendaratan Perseverance NASA (Kawah Jezero): habitat bertekanan kaca berlapis regolith dan pertanian hidroponik.',
    englishSettingAnchor:
      '2140 CE pressurized geodesic bio-dome colony inside Jezero Crater on Mars, lush green hydroponic farm walkways inside transparent radiation-shielded glass domes contrasting against rust-red Martian cliffs and butterscotch dust sky outside',
    eraWardrobeHint:
      '2140 Mars colonist flight jacket inside pressurized habitat dome lit by warm grow-lights and Martian horizon glow',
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

  const cleanUserBrief = String(userBrief || '').trim();
  const chosen =
    (customLocation &&
    typeof customLocation === 'object' &&
    customLocation.titleId &&
    customLocation.englishSettingAnchor
      ? customLocation
      : null) || getTimeTravelLocationById(locationId);
  if (chosen) {
    const hybridBlendNote = cleanUserBrief
      ? `\n- PADUKAN DENGAN DESKRIPSI USER (WAJIB HARMONIS): Gabungkan cerita, subjek, & aksi dari deskripsi user ("${cleanUserBrief}") agar berlangsung nyata di dalam latar "${stage === 'ideas' ? chosen.titleId : chosen.titleEn}" (${chosen.eraBadge}) dengan detail fakta sejarah & sains akurat.`
      : '';
    if (stage === 'ideas') {
      return `=== LOKASI & PERISTIWA TIME TRAVEL PILIHAN USER (WAJIB DIPATUHI 100%) ===
- Lokasi / Peristiwa Terpilih: "${chosen.titleId}" (${chosen.eraBadge})
- Fakta Riset / Konteks Legenda: ${chosen.researchFactId}
- INSTRUKSI MUTLAK: Seluruh ide yang dihasilkan WAJIB berlatar langsung di "${chosen.titleId}" dengan detail arsitektur, suasana alam, pakaian warga lokal, dan momen ikonik yang akurat sesuai fakta riset/cerita rakyat di atas! DILARANG memindahkan cerita ke lokasi Eropa/negara lain yang tidak relevan.${hybridBlendNote}
=== AKHIR LOKASI TERPILIH ===`;
    }
    return `=== MANDATORY SELECTED TIME-TRAVEL LOCATION & HISTORICAL/FOLKLORE ACCURACY ===
- Selected Destination: "${chosen.titleEn}" (${chosen.eraBadge})
- Historical / Folklore Research Basis: ${chosen.researchFactId}
- Canonical English Setting Anchor (inject across worldBible.englishEnvironment & all panels): ${chosen.englishSettingAnchor}
- Traveler Wardrobe Integration Cue (when adaptive attire is active): ${chosen.eraWardrobeHint}
- STRICT RULE: Set ALL panels authentically inside this exact era/location and seamlessly blend in the user's primary story brief${cleanUserBrief ? ` ("${cleanUserBrief}")` : ''}. Do NOT drift into generic unrelated locations!
=== END SELECTED LOCATION ===`;
  }

  if (cleanUserBrief) {
    if (stage === 'ideas') {
      return `=== ATURAN RISET ILMIAH & SEJARAH TIME TRAVEL BERDASARKAN DESKRIPSI USER ===
- Deskripsi Utama User: "${cleanUserBrief}"
- INSTRUKSI MUTLAK: Kunci 100% latar era, periode geologi (mis. Kapur Akhir vs Jura), peradaban, flora/fauna, bahasa visual, arsitektur, hingga proyeksi masa depan SESUAI yang diminta/tersirat dalam deskripsi user di atas — JANGAN menggeser ke lokasi katalog default lain!
- VALIDASI FAKTA & RISET TERBARU: Kembangkan latar tersebut berdasarkan konsensus riset paleontologi, arkeologi, sejarah, atau rekayasa sains terbaru (anatomi makhluk/spesies akurat, material alat & pakaian sesuai zamannya, kondisi iklim & ekosistem nyata, tanpa anakronisme).
=== AKHIR ATURAN LOKASI DESKRIPSI USER ===`;
    }
    return `=== USER-BRIEF TIME-TRAVEL EPOCH & SCIENTIFIC/HISTORICAL RESEARCH LOCK ===
- User Primary Description: "${cleanUserBrief}"
- MANDATORY EPOCH LOCK: Ground ALL panels strictly inside the exact historical era, geological epoch (e.g., accurate Cretaceous/Jurassic ecosystem & species biomechanics), civilization, or future science setting specified in "${cleanUserBrief}" — ZERO drift into unrelated presets.
- LATEST RESEARCH ACCURACY: Base every architectural texture, vegetation, fauna anatomy, weather condition, and period attire/tool on verified paleontological, archaeological, historical, or futures-science research.
=== END USER-BRIEF LOCATION LOCK ===`;
  }

  // Default `auto` mode for `time-travel` when user hasn't picked a specific card and didn't specify a foreign country:
  // Enforce 70% Indonesia (Nusantara History + Indonesian Folklore/Legends + Science-Backed Future Indonesia) + 30% Extraordinary World Events!
  if (stage === 'ideas') {
    return `=== ATURAN RISET LOKASI TIME TRAVEL (PRIORITAS INDONESIA 70% + DUNIA 30%) ===
Jika user tidak mengetik nama negara asing secara spesifik, WAJIB pilih lokasi berdasarkan riset fakta sejarah besar, cerita rakyat/legenda Nusantara, atau probabilitas sains masa depan dengan komposisi:
- UTAMAKAN INDONESIA (~70% ide): Kejayaan Majapahit Trowulan 1350 M, Pembangunan Candi Borobudur 825 M, Pelabuhan Sunda Kelapa 1527 M, Kedatuan Sriwijaya Palembang, Pagi Proklamasi 17 Agustus 1945, Letusan Krakatau 1883, Batavia 1925, Legenda Cerita Rakyat Nusantara (Asal-Usul Danau Toba, Kapal Malin Kundang Padang, Malam Seribu Candi Roro Jonggrang Prambanan, Sangkuriang Danau Bandung Purba, Timun Mas, Api Biru Kawah Ijen), atau Masa Depan Indonesia berbasis sains (Nusantara Bio-Smart Forest Megacity 2075, Jakarta Giant Sea Wall 2090, Bandar Antariksa Khatulistiwa Biak 2115).
- PERISTIWA IKONIK DUNIA & MASA DEPAN GLOBAL (~30% ide): Konstruksi Piramida Giza 2560 SM, Hari Terakhir Pompeii 79 M, Baitul Hikmah Baghdad 820 M, Era Kapur Dinosaurus 66 Juta SM, atau Koloni Kubah Mars 2140.
- DILARANG menggunakan latar Eropa acak yang generik tanpa peristiwa sejarah luar biasa yang jelas!
=== AKHIR ATURAN LOKASI TIME TRAVEL ===`;
  }

  return `=== TIME-TRAVEL LOCATION AUTHENTICITY RULE ===
Ground all 8 panels in accurate historical research, authentic Indonesian Nusantara heritage/folklore, or science-backed future architecture matching the selected idea's exact location and epoch. Ensure period-accurate props, architecture, weather, and local inhabitants—zero anachronistic modern clutter in the background.
=== END LOCATION AUTHENTICITY ===`;
}
