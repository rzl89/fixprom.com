import type { ContentCategory } from '@/types';

/**
 * Fixprom — Full 21-Category Content Catalog
 *
 * Every category carries its own creative framework, hook style,
 * visual guidance, and (where relevant) Indonesia-specific context.
 */

export const CONTENT_CATEGORIES: ContentCategory[] = [
  // ─────────────────────────────────────────────────────────────
  //  GROUP 1 — Storytelling & Entertainment
  // ─────────────────────────────────────────────────────────────
  {
    id: 'time-travel',
    thumbnailUrl: '/previews/categories/01_pov-sejarah.png',
    name: 'Perjalanan Waktu & POV Sejarah',
    nameEn: 'Time Travel & Historical POV',
    description:
      'Konten yang membawa penonton ke masa lalu atau masa depan, menampilkan perspektif orang pertama dari era sejarah atau peristiwa penting.',
    descriptionEn: 'Immersive content that transports viewers to the past or future, showcasing first-person perspectives of historical epochs or pivotal events.',
    group: 'Storytelling & Entertainment',
    groupEn: 'Storytelling & Entertainment',
    subcategories: [
      {
        id: 'time-travel-historical',
        name: 'Sejarah & Peradaban',
        nameEn: 'History & Civilizations',
        description: 'Menjelajahi momen bersejarah dari sudut pandang orang pertama',
        descriptionEn: 'Exploring historic moments from a first-person perspective',
      },
      {
        id: 'time-travel-future',
        name: 'Masa Depan & Sci-Fi',
        nameEn: 'Future & Sci-Fi',
        description: 'Membayangkan kehidupan di masa depan dengan teknologi canggih',
        descriptionEn: 'Imagining life in the future with advanced technology',
      },
      {
        id: 'time-travel-nusantara',
        name: 'Nusantara Tempo Dulu',
        nameEn: 'Ancient Archipelago',
        description: 'Merasakan kehidupan di kerajaan-kerajaan Nusantara kuno',
        descriptionEn: 'Experiencing life in ancient kingdoms and historic eras',
      },
      {
        id: 'time-travel-timeloop',
        name: 'Terjebak Putaran Waktu (Time Loop)',
        nameEn: 'Time Loop Anomaly',
        description: 'Karakter terbangun di hari yang sama berulang kali dengan konsekuensi berbeda',
        descriptionEn: 'Waking up on the same day repeatedly with altering consequences',
      },
      {
        id: 'time-travel-nostalgia',
        name: 'Lompatan Era Nostalgia 90an & 2000an',
        nameEn: '90s & 2000s Pop Nostalgia',
        description: 'Kembali ke era kaset pita, wartel, dan masa remaja retro yang hangat',
        descriptionEn: 'Returning to retro cassette, dial-up, and heartfelt teen nostalgia',
      },
    ],
    creativeFramework:
      "Alur 'portal ke era lain': (1) momen peralihan, cahaya dan suara berubah; (2) tiba di era itu, detail pertama terlihat lewat tangan dan pakaian sendiri; (3-4) menjelajah satu lokasi ikonik dan satu interaksi dengan warga setempat; (5-6) satu kejadian penting atau menegangkan di era itu; (7-8) puncak: momen sejarah atau futuristik paling mengesankan; (9) end frame berupa reaksi atau refleksi. Satu era, satu tempat, satu momen per video.",
    creativeFrameworkEn: 'TEMPORAL CONTRAST — Story arc built on contrast between two eras. Start at one point in time, jump to another to spark wonder, irony, or reflection. Use era-specific sensory cues and close with a resonant insight.',
    hookStyle:
      "Dalam 3 detik pertama tampilkan transisi waktu yang jelas: tangan penonton menyentuh benda (jam, pintu, cermin retak) lalu dunia berganti era. Panel 1 adalah momen tiba yang mengejutkan, bukan establishing shot biasa. Jangan buka dengan teks judul panjang.",
    hookStyleEn: 'Open with a visual cue establishing \'this is not modern day\' — historic attire, period architecture, or year timestamp. Deliver time-shift transition in the first second.',
    visualGuidance:
      "Kamera first-person setinggi mata (24-28mm) dengan ayunan ringan seperti kepala berjalan; tangan dan lengan baju era itu selalu terlihat di bagian bawah frame. Variasikan wide arrival, insert tangan memegang artefak, medium saat berinteraksi, dan wide di puncak. Cahaya motivated sesuai era: obor, lilin, matahari rendah; untuk masa depan, neon atau hologram bersih.",
    visualGuidanceEn: 'Distinct color grading per era: sepia/warm for the past, cool/sleek for the future. Time transitions using distortion, light bursts, or smooth morphing.',
    globalGuidance:
      "Akurasi era: kostum, material, arsitektur, alat, dan bahasa tubuh harus sesuai periode dan wilayah. Jika pengguna tidak menyebut era, pilih satu era populer yang jelas (misalnya Majapahit, Mesir Kuno, Jakarta 1920-an, abad ke-22) dan pertahankan sepanjang video. Jangan menampilkan wajah tokoh sejarah nyata; pakai warga anonim. Konflik lewat suasana, bukan gore, dan jangan mengagungkan kekejaman.",
    globalGuidanceEn:
      'Synthesize pivotal world history and regional heritage: Renaissance ateliers, ancient dynasties, industrial-era capitals, and timeless maritime empires with tactile period attire and architectural precision.',
    customDirective: "Wajib: tangan dan lengan baju penonton konsisten (warna kulit, perhiasan, kain) di semua panel. Dilarang: wajah penonton terlihat, refleksi wajah di cermin atau air, benda anachronistic (plastik, jam tangan modern) pada era lampau. Tanpa dialog; voiceover, jika aktif, berupa pikiran batin orang pertama. Teks layar maksimal 2: nama era atau tahun (panel 1) dan satu kalimat penutup (panel 9).",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'POV: Kamu pedagang rempah di Pelabuhan Sunda Kelapa tahun 1527, tiba-tiba terlempar ke Jakarta 2024',
      'Seorang anak kecil menemukan cermin ajaib yang menunjukkan Indonesia tahun 2100',
      'Perbandingan sehari di kehidupan pelajar era Majapahit vs pelajar Gen-Z sekarang',
    ],
    exampleIdeasEn: [
      "POV: You are an ancient spice merchant in 1527 suddenly teleported into the bustling center of 2024",
      "A child discovers an antique mirror that reflects daily life in the year 2100",
      "Side-by-side comparison: A student day in an ancient empire vs a modern Gen-Z student"
],
    icon: 'Clock',
  },

  {
    id: 'stickman',
    thumbnailUrl: '/previews/categories/02_animasi-stickman.png',
    name: 'Animasi Stickman',
    nameEn: 'Stickman Animation',
    description:
      'Cerita visual menggunakan karakter stickman sederhana yang menyampaikan pesan kuat lewat gerakan, ekspresi, dan situasi lucu atau dramatis.',
    descriptionEn: 'Visual storytelling with minimalist stickman characters delivering strong messages through punchy motion, expressive timing, and comedic or dramatic situations.',
    group: 'Storytelling & Entertainment',
    groupEn: 'Storytelling & Entertainment',
    subcategories: [
      {
        id: 'stickman-comedy',
        name: 'Stickman Komedi',
        nameEn: 'Stickman Comedy',
        description: 'Situasi absurd dan lucu serba cepat dengan karakter stickman',
        descriptionEn: 'Absurd, fast-paced hilarious situations with stickman characters',
      },
      {
        id: 'stickman-life-lesson',
        name: 'Stickman Pelajaran Hidup & Filosofis',
        nameEn: 'Stickman Life Lessons & Philosophy',
        description: 'Cerita inspiratif, pesan moral dan renungan hidup disampaikan lewat stickman',
        descriptionEn: 'Inspiring narratives, life reflections, and morals told through stick figures',
      },
      {
        id: 'stickman-action',
        name: 'Stickman Aksi & Pertarungan Epik',
        nameEn: 'Stickman Epic Action & Combat',
        description: 'Adegan pertarungan koreografi kungfu dan efek visual ledakan dinamis',
        descriptionEn: 'Fluid martial arts choreography and dynamic stylized combat effects',
      },
      {
        id: 'stickman-daily-relatable',
        name: 'Stickman Keseharian & Masalah Kerja/Sekolah',
        nameEn: 'Stickman Relatable Daily Grind',
        description: 'Dilema tanggal tua, pusing tugas sekolah, dan lembur kantor versi stickman',
        descriptionEn: 'Relatable daily hurdles, school homework, and office deadlines in stick style',
      },
      {
        id: 'stickman-vs-creator',
        name: 'Stickman Melawan Kursor & Gambar Kreator',
        nameEn: 'Stickman vs Creator Cursor',
        description: 'Stickman memberontak melawan penghapus, pensil, dan kursor animatornya',
        descriptionEn: 'Stick figure revolts against the animator pencil, eraser, and mouse cursor',
      },
      {
        id: 'stickman-gaming',
        name: 'Stickman Petualangan Game & Level Up',
        nameEn: 'Stickman Gaming & Level Up',
        description: 'Stickman menembus level rintangan game dengan boss fight seru',
        descriptionEn: 'Stick figure battling through arcade levels, power-ups, and epic boss fights',
      },
    ],
    creativeFramework:
      "Struktur komedi atau pesan: (1) papan bersih dan stickman utama dalam situasi sehari-hari; (2-3) tujuan atau masalah sederhana; (4-5) rencana yang makin keliru atau ekstrem; (6) benturan: kesalahan besar atau twist; (7-8) reaksi berantai hingga puncak; (9) punchline atau pesan moral dalam satu gambar. Satu pesan jelas per video, disampaikan lewat gerak, bukan dialog panjang.",
    creativeFrameworkEn: 'MINIMALIST EXPRESSIONISM — Power in simplicity. Rely on gestures, posture, and pacing. Pure \'show, don\'t tell\'. Slapstick comedy and dramatic gravity expressed entirely through physical momentum.',
    hookStyle:
      "Dalam 3 detik pertama tampilkan stickman melakukan gestur ekstrem atau situasi absurd yang langsung terbaca (jatuh, kaget, mengejar sesuatu). Mulai dari aksi, bukan perkenalan.",
    hookStyleEn: 'Dive directly into dynamic motion — stickman falling, sprinting, or colliding with a dilemma. Zero long preamble; immediate kinetic hook.',
    visualGuidance:
      "Latar putih atau gelap polos dengan satu warna aksen. Garis tebal dan konsisten, kepala bulat polos, ekspresi dari alis dan mulut sederhana. Kamera statis atau push-in dan pan sederhana; komposisi di tengah dengan banyak ruang negatif; props dari bentuk dasar. Gunakan squash and stretch dan smear frame untuk gerak lucu.",
    visualGuidanceEn: 'Clean white or solid background. Bold black outlines for characters. Accent color used sparingly for emphasis (red for hazard, blue for melancholy). Snappy comedic timing.',
    globalGuidance:
      "Dunia 2D minimalis tanpa kedalaman realistis dan tanpa anatomi manusia detail. Situasi harus relatable lintas budaya (kerja, sekolah, macet, dompet menipis), tanpa latar budaya spesifik. Hindari humor SARA, kekerasan grafis, dan merendahkan kelompok tertentu.",
    globalGuidanceEn:
      'Universal visual language: cross-cultural slapstick timing, modern kinetic physics, and globally readable physical expressions without language barriers.',
    customDirective: "Anchor: stickman dengan ketebalan garis, bentuk kepala, warna aksen, dan satu aksesori (topi, dasi, kacamata) yang tidak berubah. Maksimal 3 karakter. Dialog opsional: maksimal 3 kata, hanya di panel 1, 4, 5, 6, 9. Teks layar maksimal 3 item, masing-masing 6 kata atau kurang. Efek gerak (garis kecepatan, tanda seru, keringat) boleh, digambar sederhana.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'Stickman mencoba semua cara untuk mendapatkan WiFi gratis — semakin absurd tiap percobaan',
      'Pertarungan epik dua stickman yang ternyata hanya berebut charger HP terakhir',
      'Stickman yang selalu gagal tapi pantang menyerah, akhirnya berhasil di momen terakhir',
    ],
    exampleIdeasEn: [
      "Stickman tries every absurd hack to get free Wi-Fi — escalating in chaos with every attempt",
      "An epic anime-style duel between two stickmen, revealed to be over the last phone charger",
      "A resilient stickman fails repeatedly but perseveres until a triumphant final breakthrough"
],
    icon: 'Pencil',
  },

  {
    id: 'pov-experience',
    thumbnailUrl: '/previews/categories/03_pengalaman-pov.png',
    name: 'Pengalaman POV',
    nameEn: 'First-Person POV Experience',
    description:
      'Konten immersive yang menempatkan penonton langsung di perspektif orang pertama — seolah-olah mereka yang mengalami situasi tersebut.',
    descriptionEn: 'High-immersion content placing viewers directly into a first-person perspective — making them feel as if they are experiencing the event firsthand.',
    group: 'Storytelling & Entertainment',
    groupEn: 'Storytelling & Entertainment',
    subcategories: [
      {
        id: 'pov-daily-life',
        name: 'POV Keseharian Unik & Ganjil',
        nameEn: 'POV Unique Daily Situations',
        description: 'Merasakan momen sehari-hari dari sudut pandang mata yang tak biasa',
        descriptionEn: 'Experiencing daily life moments from unconventional first-person perspectives',
      },
      {
        id: 'pov-profession',
        name: 'POV Profesi Ekstrem & Berisiko',
        nameEn: 'POV Extreme High-Risk Professions',
        description: 'Sudut pandang pilot jet tempur, pemadam kebakaran, dan penyelam laut dalam',
        descriptionEn: 'Cockpit views of fighter pilots, firefighters, and deep-sea divers',
      },
      {
        id: 'pov-extreme',
        name: 'POV Situasi Darurat & Survival',
        nameEn: 'POV Survival & Emergency Escape',
        description: 'Ketegangan meloloskan diri dari bencana atau situasi terjepit',
        descriptionEn: 'Intense first-person survival escaping natural hazards or tight spots',
      },
      {
        id: 'pov-fantasy',
        name: 'POV Alam Gaib & Eksplorasi Fantasi',
        nameEn: 'POV Fantasy & Mystical Realm',
        description: 'Mata manusia pertama kali menembus gerbang dunia mistis',
        descriptionEn: 'First-person gaze crossing the threshold of mythological realms',
      },
      {
        id: 'pov-inanimate-object',
        name: 'POV Benda Mati (Kamera HP Jatuh, Bola)',
        nameEn: 'POV Inanimate Objects',
        description: 'Sudut pandang barang yang terlempar, smartphone jatuh, atau kacamata',
        descriptionEn: 'First-person perspective of falling objects, rolling balls, or glasses',
      },
      {
        id: 'pov-first-time',
        name: 'POV Pengalaman Pertama Kali Berdebar',
        nameEn: 'POV First-Time Adrenaline Moments',
        description: 'Merasakan pertama kali naik roller coaster, panggung besar, atau jumpa idola',
        descriptionEn: 'The raw sensory rush of first-time milestones and stage performances',
      },
    ],
    creativeFramework:
      "Satu pengalaman imersif utuh dari mata penonton: (1) tiba atau memulai; (2) detail sensorik pertama lewat tangan menyentuh atau memegang sesuatu; (3) tujuan terlihat; (4-5) bergerak masuk makin dalam; (6) ketegangan atau kejutan; (7-8) puncak pengalaman; (9) reaksi atau akhir yang menggantung. Penonton adalah pelaku, bukan pengamat.",
    creativeFrameworkEn: 'IMMERSIVE FIRST-PERSON — Designed so viewers instinctively feel \'this is happening to me\'. Eye-level or handheld camera. Gradual tension build through sensory soundscape and visual reveals.',
    hookStyle:
      "Panel 1-3 harus langsung 'di dalam' pengalaman: tangan sudah memegang sesuatu atau bergerak, tanpa establishing shot jauh. Mulai dengan momen berdebar (pintu dibuka, tali dilepas, mulai meluncur).",
    hookStyleEn: 'Bold \'POV:\' on-screen text paired with an intriguing premise. First frame instantly locks into eye-level hands or immediate foreground view.',
    visualGuidance:
      "Kamera sepenuhnya first-person, setinggi mata, lensa 16-24mm dengan FOV lebar. Gerak mengikuti kepala: sway napas, belok cepat, dorongan ke depan. Tangan dan lengan selalu masuk frame di sisi bawah. Cahaya natural atau praktis dari sumber yang ada di scene; sedikit motion blur dan lens flare saat bergerak cepat.",
    visualGuidanceEn: 'Authentic camera shake, visible hands/gestures interacting with props, shallow depth of field, spatial ambient sound design.',
    globalGuidance:
      "Dunia harus terasa nyata dan masuk akal secara fisik: skala, jarak, dan perilaku benda. Aktivitas ekstrem (panjat, terjun, kebut) ditampilkan tanpa mendorong tindakan berbahaya yang bisa ditiru. Lokasi mengikuti ide pengguna; bila tidak disebut, pilih lokasi yang natural.",
    globalGuidanceEn:
      'Blend first-person POV across global urban landmarks (Tokyo subways, Manhattan rooftops, night bazaars) with intimate local settings. Tactile hand interactions and spatial audio deliver total immersion.',
    customDirective: "Dilarang: wajah pemilik POV terlihat, selfie cermin, sudut kamera orang ketiga, cut-away dari sudut pandang pemilik. Anchor = tangan dan lengan (warna kulit, lengan baju, sarung tangan atau jam) ditambah satu objek kunci. Tanpa dialog; voiceover opsional berupa napas atau pikiran singkat. Teks layar maksimal 2.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'POV: Kamu driver ojol yang ternyata penumpangnya mantan yang belum move on',
      'POV: Hari pertama kerja di perusahaan besar, tapi kamu salah masuk ruangan rapat direksi',
      'POV: Terbangun di tahun 3024 dan semua orang berbicara bahasa yang tidak kamu mengerti',
    ],
    exampleIdeasEn: [
      "POV: You are a ride-share driver and your late-night passenger turns out to be your unresolved ex",
      "POV: First day at a corporate headquarters and you accidentally walk into an executive board meeting",
      "POV: Waking up in the year 3024 where everyone communicates in a language you cannot decode"
],
    icon: 'Eye',
  },

  {
    id: 'relatable-animated',
    thumbnailUrl: '/previews/categories/04_animasi-relatable.png',
    name: 'Cerita Animasi Relatable',
    nameEn: 'Relatable Animated Stories',
    description:
      'Cerita animasi pendek yang menggambarkan situasi sehari-hari yang sangat relatable — momen "itu gue banget!" yang memicu engagement tinggi.',
    descriptionEn: 'Short animated vignettes depicting funny, awkward, or endearing everyday moments that spark immediate \'that is so me!\' engagement.',
    group: 'Storytelling & Entertainment',
    groupEn: 'Storytelling & Entertainment',
    subcategories: [
      {
        id: 'relatable-school',
        name: 'Kisah Sekolah & Kampus',
        nameEn: 'School & Campus Nostalgia',
        description: 'Momen lucu ujian mendadak, tugas kelompok, dan teman sekelas',
        descriptionEn: 'Pop quizzes, group project struggles, and classroom comedy',
      },
      {
        id: 'relatable-family',
        name: 'Hubungan Keluarga & Rumah',
        nameEn: 'Family Dynamics & Home Truths',
        description: 'Kecerewetan ibu yang penuh kasih, ayah dengan hobi aneh, dan saudara',
        descriptionEn: 'Loving mom reminders, quirky dad habits, and sibling rivalry',
      },
      {
        id: 'relatable-social',
        name: 'Dinamika Tongkrongan & Pertemanan',
        nameEn: 'Hangout Tropes & Friendships',
        description: 'Rencana nongkrong yang wacana, teman suka pinjam korek, dan tawa tongkrongan',
        descriptionEn: 'Cancelled hangout plans, borrowed lighters, and coffee shop banters',
      },
      {
        id: 'relatable-workplace',
        name: 'Realita Kantor, Lembur & Tanggal Tua',
        nameEn: 'Office Realities & Payday Woes',
        description: 'Muka lelah di lift kantor, balasan email diplomatis, dan sisa saldo ATM',
        descriptionEn: 'Exhausted elevator glances, polite corporate emails, and dwindling bank balances',
      },
      {
        id: 'relatable-overthinking',
        name: 'Overthinking Malam Hari & Kebiasaan Konyol',
        nameEn: 'Late Night Overthinking & Odd Quirks',
        description: 'Mengingat kesalahan memalukan 5 tahun lalu jam 2 pagi di kasur',
        descriptionEn: 'Cringing at a 5-year-old blunder at 2 AM under the blanket',
      },
      {
        id: 'relatable-awkward-romance',
        name: 'Cinta Canggung & Salah Tingkah',
        nameEn: 'Awkward Crushes & Flustered Moments',
        description: 'Ketemu gebetan tapi salah tingkah dan tersandung kaki sendiri',
        descriptionEn: 'Freezing up and stumbling in front of an unexpected crush',
      },
    ],
    creativeFramework:
      "Format 'itu aku banget': (1) rutinitas awal yang familiar; (2) karakter muncul dengan kebiasaan khas; (3) pemicu kecil; (4-5) niat melawan godaan; (6) momen canggung atau gagal; (7-8) eskalasi lucu yang makin parah; (9) pasrah yang manis atau punchline yang membuat penonton menertawakan diri sendiri.",
    creativeFrameworkEn: 'MIRROR COMEDY — Holds up a mirror to shared human habits. Exaggerated animated reactions grounded in authentic micro-moments. Quick setup-to-punchline rhythm.',
    hookStyle:
      "3 detik pertama menampilkan situasi yang langsung dikenali (alarm ke-5, chat dibaca tak dibalas, isi dompet) dengan ekspresi karakter yang jelas. Tanpa pengantar. Boleh satu teks hook relatable.",
    hookStyleEn: 'Instant recognition hook: \'When you tell your mom 5 more minutes...\' with expressive opening frame that hooks curiosity.',
    visualGuidance:
      "Gaya animasi hangat dan ekspresif: close-up wajah untuk emosi, medium shot untuk aksi, insert benda sehari-hari (HP, kopi, jam). Palet pastel hangat, cahaya lembut dari jendela atau lampu kamar. Komposisi sederhana, mata karakter besar dan terbaca, gerak squash and stretch ringan.",
    visualGuidanceEn: 'Warm, inviting palette, expressive chibi or stylized 2D characters, snappy comedic zooms and visual sound effects.',
    globalGuidance:
      "Latar kehidupan sehari-hari yang universal (kamar, kantor, kos, kafe, kampus). Detail budaya mengikuti bahasa voiceover (ID: warung, ojol, mi instan) bila relevan, tanpa stereotip negatif. Humor ramah, tidak menyindir kelompok tertentu.",
    globalGuidanceEn:
      'Explore universally relatable modern micro-dilemmas: dead battery panic, awkward elevator encounters, video call mishaps, and late-night insomnia overthinking with sharp comedic timing.',
    customDirective: "Satu protagonis, maksimal 2 karakter. Dialog opsional, maksimal 3 kata di panel 1, 4, 5, 6, 9; ekspresi dan gerak lebih utama. Teks layar maksimal 3 item, 6 kata atau kurang. Akhiri dengan punchline visual, bukan ceramah moral.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'Saat kamu bilang "5 menit lagi" ke ibu tapi sudah lewat 2 jam',
      'Perjuangan anak kos masak Indomie dengan peralatan seadanya tapi hasilnya level chef',
      'Reaksi beda-beda saat grup WA keluarga mulai share berita hoax',
    ],
    exampleIdeasEn: [
      "When you say 'just 5 more minutes' in bed and wake up 3 hours later in panic",
      "The struggle of making gourmet instant noodles at 2 AM with random pantry leftovers",
      "Different generational reactions when the family group chat starts forwarding chain messages"
],
    icon: 'Smile',
  },

  {
    id: 'microdrama',
    thumbnailUrl: '/previews/categories/05_microdrama-mini-seri.png',
    name: 'Microdrama & Mini Seri',
    nameEn: 'Microdrama & Mini Series',
    description:
      'Drama pendek bersambung atau standalone dengan plot twist, emosi kuat, dan cliffhanger yang membuat penonton ingin tahu kelanjutannya.',
    descriptionEn: 'Bite-sized episodic or standalone drama with sharp emotional turns, intense conflicts, and addictive cliffhangers that compel repeat viewing.',
    group: 'Storytelling & Entertainment',
    groupEn: 'Storytelling & Entertainment',
    subcategories: [
      {
        id: 'microdrama-romance',
        name: 'Romansa & Patah Hati Berliku',
        nameEn: 'Emotional Romance & Heartbreak',
        description: 'Pertemuan tak sengaja mantan, janji yang tertunda, dan cinta bertepuk sebelah',
        descriptionEn: 'Chance encounters with exes, broken promises, and unrequited devotion',
      },
      {
        id: 'microdrama-thriller',
        name: 'Thriller Psikologis & Ketegangan',
        nameEn: 'Psychological Thriller & Suspense',
        description: 'Langkah kaki di tangga belakang rumah dan pesan rahasia tanpa nama',
        descriptionEn: 'Footsteps on dark stairs and anonymous cryptic text messages',
      },
      {
        id: 'microdrama-family',
        name: 'Rahasia Keluarga & Konflik Warisan',
        nameEn: 'Family Secrets & Inheritance Feuds',
        description: 'Wasiat tua yang dibuka di hadapan saudara yang saling bermusuhan',
        descriptionEn: 'Old testaments read before quarreling siblings harboring secrets',
      },
      {
        id: 'microdrama-social',
        name: 'Keadilan Sosial & Karma Instan',
        nameEn: 'Social Justice & Instant Karma',
        description: 'Orang sombong yang mempermalukan pelayan ternyata bos investornya',
        descriptionEn: 'An arrogant patron humiliated when the humble server turns out to be the CEO',
      },
      {
        id: 'microdrama-betrayal',
        name: 'Pengkhianatan Sahabat & Balas Dendam Elegan',
        nameEn: 'Friendship Betrayal & Elegant Rebound',
        description: 'Dikhianati rekan bisnis tapi bangkit lebih sukses secara berkelas',
        descriptionEn: 'Betrayed by a partner, orchestrating a classy and successful comeback',
      },
    ],
    creativeFramework:
      "Mini-drama tiga babak: (1) suasana awal; (2) tokoh dan hubungan mereka; (3) kondisi normal mulai retak; (4-5) konflik meningkat, rahasia atau pilihan sulit; (6) titik balik emosional; (7-8) konfrontasi puncak; (9) akhir menggantung (cliffhanger) yang memaksa penasaran. Satu konflik inti, maksimal 2 tokoh utama.",
    creativeFrameworkEn: 'COMPRESSED DRAMA ARC — 3-act structure condensed into 30-90 seconds: Immediate hook/crisis (0-5s) → Escalation (5-25s) → Climax twist or cliffhanger (25-45s). Zero wasted seconds.',
    hookStyle:
      "Mulai di tengah ketegangan (in medias res): panel 1-3 menampilkan momen emosional kuat atau penemuan mengejutkan (pesan masuk, foto, pintu terbuka) lalu mundur pelan. Tidak ada pembukaan tenang.",
    hookStyleEn: 'Drop into the middle of intense conflict — tears, confrontation, or high stakes. Clear \'Part 1 / Episode 1\' badge to establish serial format.',
    visualGuidance:
      "Sinematik realistis: depth of field tipis, close-up mata atau tangan gemetar, over-the-shoulder, slow push-in saat konflik. Cahaya kontras (low-key, rim light, cahaya jendela), warna dingin atau teal-orange untuk tegang, hangat untuk kenangan. Satu motif visual berulang berupa objek simbol.",
    visualGuidanceEn: 'Cinematic close-ups, high contrast lighting, dynamic handheld or slow push-in, expressive orchestral or ambient score.',
    globalGuidance:
      "Konflik membumi: keluarga, pasangan, uang, pekerjaan, rahasia. Latar budaya mengikuti ide, atau mengikuti bahasa voiceover bila tidak disebut. Emosi nyata, tanpa kekerasan grafis, tanpa KDRT eksplisit, tanpa konten seksual. Jangan memakai tokoh nyata.",
    globalGuidanceEn:
      'Intense interpersonal drama set in cosmopolitan hubs: sleek executive suites, moody rain-soaked European cafes, late-night transit platforms, and understated domestic conflicts.',
    customDirective: "Wajib ending cliffhanger: panel 9 berupa pertanyaan yang belum terjawab. Dialog boleh sebagai senjata drama: maksimal 3 kata per ujaran, hanya di panel 1, 4, 5, 6, 9, total 10 kata atau kurang. Voiceover, jika ada, berupa suara hati. Teks layar maksimal 2 (judul atau nomor episode).",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Seorang ibu menjual perhiasannya diam-diam untuk biayai kuliah anaknya — twist: anaknya sudah tahu sejak awal',
      'Dua orang bertemu di kereta, jatuh cinta dalam 3 menit — tapi salah satu dari mereka menyimpan rahasia besar',
      'Mini seri 5 episode: Seorang driver ojol yang ternyata mantan CEO perusahaan besar',
    ],
    exampleIdeasEn: [
      "A mother secretly pawns her cherished heirloom for her son's tuition — twist: he knew all along",
      "Two strangers strike a spark on an express train, but one carries a secret that changes everything",
      "5-part mini series: A delivery driver who turns out to be an undercover tech executive"
],
    icon: 'Film',
  },

  {
    id: 'what-if',
    thumbnailUrl: '/previews/categories/06_bagaimana-jika-realitas-alternatif.png',
    name: 'Bagaimana Jika & Realitas Alternatif',
    nameEn: 'What If & Alternate Realities',
    description:
      'Format edukasi & eksplanatori spekulatif: simulasi kejadian nyata, analisis sebab-akibat berantai (fisika, biosfer, peradaban), dan konklusi wawasan realitas gaya Kurzgesagt / What If.',
    descriptionEn: 'Pure explanatory & speculative cause-and-effect simulations: breakdown of real-world what-if scenarios, scientific chain reactions, and mind-expanding conclusions.',
    group: 'Storytelling & Entertainment',
    groupEn: 'Storytelling & Entertainment',
    subcategories: [
      {
        id: 'what-if-history',
        name: 'What If Sejarah Berbalik Arah',
        nameEn: 'What If History Inverted',
        description: 'Bagaimana jika pertempuran penting di masa lampau berakhir terbalik',
        descriptionEn: 'What if monumental historic battles turned the other way round',
      },
      {
        id: 'what-if-science',
        name: 'What If Hukum Fisika Bumi Rusak',
        nameEn: 'What If Physics Laws Broke',
        description: 'Bagaimana jika gravitasi bumi hilang selama 60 detik setiap tengah hari',
        descriptionEn: 'What if Earth gravity paused for 60 seconds every single noon',
      },
      {
        id: 'what-if-society',
        name: 'What If Aturan Sosial Aneh Berlaku',
        nameEn: 'What If Bizarre Social Rules Emerged',
        description: 'Bagaimana jika setiap kata bohong memancarkan cahaya terang di dahi',
        descriptionEn: 'What if every lie made your forehead glow with neon luminescence',
      },
      {
        id: 'what-if-technology',
        name: 'What If AI & Robot Mengatur Seluruh Dunia',
        nameEn: 'What If AI Governed Humanity',
        description: 'Bagaimana jika sistem algoritma menentukan pasangan dan pekerjaan setiap warga',
        descriptionEn: 'What if algorithms pre-assigned careers and soulmates at birth',
      },
      {
        id: 'what-if-indonesia',
        name: 'What If Indonesia Menjadi Superpower Dunia',
        nameEn: 'What If Nusantara Was Global Superpower',
        description: 'Mata uang rupiah menjadi devisa dunia dan teknologi lokal memimpin sains',
        descriptionEn: 'Rupiah becomes the world reserve currency and local tech leads global innovation',
      },
      {
        id: 'what-if-mythology',
        name: 'What If Makhluk Mitos Nyata di Kota Modern',
        nameEn: 'What If Mythical Beasts Walked Today',
        description: 'Naga terbang melintasi gedung pencakar langit dan hidup berdampingan',
        descriptionEn: 'Dragons soaring past modern skyscrapers living in everyday coexistence',
      },
    ],
    creativeFramework:
      "Rantai sebab-akibat: (1) pertanyaan 'Bagaimana jika' dalam bentuk visual; (2) kondisi normal dunia; (3) pemicu perubahan; (4-5) efek langsung lalu efek berantai tahap 1-2; (6) komplikasi tak terduga; (7-8) konsekuensi besar bagi manusia dan alam; (9) kesimpulan yang membuka wawasan dalam satu kalimat. Setiap panel adalah satu tahap logis berikutnya.",
    creativeFrameworkEn: 'EXPLANATORY SIMULATION & CAUSE-AND-EFFECT — Pure educational speculative explainer. Strictly NO fictional character drama. Must follow the 4-phase consequence escalation: (1) Core Hypothesis / Event, (2) Direct Physical Cause-and-Effect, (3) Systemic & Planetary Cascades, and (4) Scientific / Philosophical Conclusion.',
    hookStyle:
      "3 detik pertama menampilkan pemicu dramatis skenario (bumi berhenti berputar, matahari padam) disertai pertanyaan lewat teks atau voiceover. Visual besar, jelas, tanpa jargon.",
    hookStyleEn: 'Sharp speculative inquiry: \'WHAT IF [Specific Scenario]?\' backed by an immediate physical simulation visual that breaks assumptions.',
    visualGuidance:
      "Padukan wide establishing skala kota atau planet dengan insert detail manusia. Gunakan visual metafora dan diagram bersih bila gaya mengizinkan. Pencahayaan berubah per tahap (terang, redup, kacau) sebagai penanda waktu. Kamera sinematik stabil, slow dolly atau orbit, satu fokus visual per panel.",
    visualGuidanceEn: 'Scientific simulation aesthetics, cinematic infographic cutaways, realistic particle physics, civilizational split-screens, and grand planetary scales.',
    globalGuidance:
      "Berdasarkan sains yang mapan: jangan mengarang angka, tahun, atau statistik; pakai rentang umum atau kata kualitatif bila tidak pasti. Realisme fisik dijaga, teori konspirasi tidak disajikan sebagai fakta. Hindari kesan menakut-nakuti berlebihan; fokus pada rasa ingin tahu.",
    globalGuidanceEn:
      'Explore planetary what-if scenarios: temporary loss of gravity, global digital blackouts, or visible soundwaves — combining scientific wonder with cinematic realism.',
    customDirective: "Tanpa dialog; voiceover memimpin dan harus akurat. Anchor: elemen visual yang konsisten (bumi, kota, atau objek sentral) di semua panel. Teks layar maksimal 3: pertanyaan (panel 1), satu istilah kunci (panel 5), kesimpulan (panel 9). Dilarang menampilkan grafik, kutipan, atau sumber palsu.",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'BAGAIMANA JIKA Gravitasi Bumi Hilang Selama 10 Detik? Analisis rantai kehancuran atmosfer, pelepasan rotasi kinetik, dan konklusi stabilitas orbit.',
      'BAGAIMANA JIKA Seluruh Es Kutub Mencair Seketika? Peta baru peradaban pesisir dunia, penghentian sirkulasi arus laut, dan kesimpulan iklim.',
      'BAGAIMANA JIKA Oksigen Bumi Bertambah 2 Kali Lipat? Dampak fisiologis raksasa serangga, risiko kebakaran atmosfer spontan, dan konklusi evolusi.',
    ],
    exampleIdeasEn: [
      'WHAT IF Earth Lost Gravity for 10 Seconds? Atmospheric decompression chain, kinetic inertia release, and orbital stability conclusion.',
      'WHAT IF All Polar Ice Melted Instantly? Sea-level displacement of world coastlines, oceanic conveyor shutdown, and climate equilibrium conclusion.',
      'WHAT IF Earth Oxygen Doubled? Insect gigantism physiology, spontaneous atmospheric wildfires, and evolutionary takeaway.',
    ],
    icon: 'HelpCircle',
  },

  // ─────────────────────────────────────────────────────────────
  //  GROUP 2 — Visual & AI Creativity
  // ─────────────────────────────────────────────────────────────
  {
    id: 'ai-transformation',
    thumbnailUrl: '/previews/categories/07_transformasi-ai-before-after.png',
    name: 'Transformasi AI & Before-After',
    nameEn: 'AI Transformation & Before-After',
    description:
      'Konten yang menampilkan transformasi visual menggunakan AI — dari sebelum ke sesudah, perubahan wajah, aging, glow-up, atau transformasi objek.',
    descriptionEn: 'Visually captivating transformation content powered by AI — glow-ups, aging, historical revivals, and surprising object/place metamorphoses.',
    group: 'Visual & AI Creativity',
    groupEn: 'Visual & AI Creativity',
    subcategories: [
      {
        id: 'ai-transform-person',
        name: 'Transformasi Wajah & Usia Lintas Dimensi',
        nameEn: 'Face, Age & Multiverse Metamorphosis',
        description: 'Melihat evolusi wajah dari balita hingga 100 tahun atau varian multiverse',
        descriptionEn: 'Face evolution from infancy to centenarian or alternate multiverse avatars',
      },
      {
        id: 'ai-transform-place',
        name: 'Transformasi Kota & Landmark Lintas Abad',
        nameEn: 'Landmarks Through Millennia',
        description: 'Sudirman Jakarta tahun 1800 berubah bertahap ke 2150 cyberpunk',
        descriptionEn: 'City street morphing continuously from ancient jungle to 2150 cyberpunk',
      },
      {
        id: 'ai-transform-object',
        name: 'Transformasi Benda Mati Menjadi Karakter Hidup',
        nameEn: 'Inanimate Objects to Living Entities',
        description: 'Secangkir kopi atau jam dinding berubah menjadi monster ramah berjiwa',
        descriptionEn: 'A cup of coffee morphing fluidly into a friendly sentient companion',
      },
      {
        id: 'ai-transform-food',
        name: 'Transformasi Makanan Menjadi Arsitektur Megah',
        nameEn: 'Food to Majestic Architecture',
        description: 'Kue donat berubah menjadi stadion megah dengan detail kue gula',
        descriptionEn: 'A donut pastry expanding into a colossal sugar-glazed arena',
      },
      {
        id: 'ai-transform-artstyle',
        name: 'Transformasi Sketsa Kasar Menjadi Realistis 8K',
        nameEn: 'Rough Sketch to Hyper-Realistic Masterpiece',
        description: 'Coretan pensil anak-anak berubah hidup menjadi dunia sinematik memukau',
        descriptionEn: 'A simple child doodle coming to vivid life with photorealistic rendering',
      },
    ],
    creativeFramework:
      "Metamorfosis bertahap: (1) hook berupa bagian paling mencolok dari hasil akhir; (2) kondisi awal (before) lengkap; (3-5) tiga tahap transformasi yang berbeda; (6) titik balik atau puncak transformasi; (7-8) hasil hampir selesai dengan detail terbaik; (9) reveal final (after) yang bisa ditahan atau di-loop. Framing dijaga sama antar tahap agar perubahan terasa.",
    creativeFrameworkEn: 'REVEAL ARCHITECTURE — Built around the anticipation and payoff of the transformation reveal. Establish the \'before\' baseline, heighten suspense, and unleash a satisfying visual transition.',
    hookStyle:
      "3 detik pertama: teaser sekilas hasil akhir atau momen ajaib pertama (cahaya, partikel) lalu cut ke kondisi awal, atau langsung mulai dari before yang mencolok. Tanpa pengantar panjang.",
    hookStyleEn: 'Display the raw, humble \'before\' state with a high-stakes promise or countdown: \'Watch till the end to see the 50-year leap...\'',
    visualGuidance:
      "Kamera dikunci (locked-off) atau slow push-in dengan framing, sudut, dan jarak identik antar tahap agar before dan after bisa dibandingkan. Gunakan match cut dengan elemen yang sama (garis, bentuk). Pencahayaan konsisten, kontras dan warna naik halus di tahap akhir. Partikel, glow, dan morphing halus diperbolehkan.",
    visualGuidanceEn: 'Seamless morphs, wipes, or particle dissolves. Flat realistic lighting in \'before\' transitioning to dramatic cinematic lighting in \'after\'.',
    globalGuidance:
      "Transformasi harus plausible dan estetis: glow-up, penuaan, restorasi bangunan atau benda, metamorfosis objek. Untuk orang gunakan karakter fiktif; jangan meniru orang nyata atau figur publik, dan jangan menampilkan perubahan tubuh yang tidak sehat. Tanpa klaim kosmetik atau medis.",
    globalGuidanceEn:
      'Futuristic visual metamorphosis across eras: vintage roadsters morphing into cyberpunk hovercrafts, ancient relics turning into quantum devices via fluid particle transitions.',
    customDirective: "Tanpa dialog. Voiceover default nonaktif (musik dan SFX transformasi); aktif hanya bila pengguna memilih bahasa. Anchor = subjek yang berubah (bentuk, ukuran, posisi) ditambah elemen yang tetap. Teks layar maksimal 2: label 'Before' dan 'After' atau judul.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'Transformasi AI: Bagaimana wajah pahlawan nasional Indonesia akan terlihat jika hidup di tahun 2024',
      'Before-After: Warung pinggir jalan ditransformasi AI menjadi restoran bintang 5 tapi menu tetap sama',
      'Mengubah foto lama hitam-putih keluarga menjadi berwarna dan hidup dengan AI',
    ],
    exampleIdeasEn: [
      "AI Transformation: How iconic historical heroes would dress and look in modern 2024 streetwear",
      "Before-After: A rustic street food cart transformed into a Michelin-star dining aesthetic",
      "Restoring and animating a faded 100-year-old black-and-white family photograph into vivid 4K life"
],
    icon: 'Wand2',
  },

  {
    id: 'miniature-giant',
    thumbnailUrl: '/previews/categories/08_dunia-miniatur-raksasa.png',
    name: 'Dunia Miniatur & Raksasa',
    nameEn: 'Miniature Worlds & Giants',
    description:
      'Konten yang bermain dengan skala — menampilkan dunia miniatur yang detail atau objek/makhluk raksasa di dunia nyata, menciptakan efek visual yang memukau.',
    descriptionEn: 'Scale-disrupting visual wonders — intricate miniature universes hidden inside everyday objects or colossal giants roaming modern reality.',
    group: 'Visual & AI Creativity',
    groupEn: 'Visual & AI Creativity',
    subcategories: [
      {
        id: 'miniature-world',
        name: 'Dunia Mikro Liliput di Bawah Meja',
        nameEn: 'Microscopic Lilliput Under the Table',
        description: 'Karakter mini membangun desa di antara kabel charger dan cangkir kopi',
        descriptionEn: 'Tiny inhabitants building settlements amidst charger cables and mugs',
      },
      {
        id: 'giant-world',
        name: 'Karakter Raksasa Melintasi Kota',
        nameEn: 'Colossal Giants Stepping Over Cities',
        description: 'Sosok raksasa bersahabat yang melangkahi jembatan layang dan jalan tol',
        descriptionEn: 'A gentle colossal entity carefully stepping over highway overpasses',
      },
      {
        id: 'scale-illusion',
        name: 'Ilusi Perspektif & Skala Membingungkan',
        nameEn: 'Mind-Bending Forced Perspective',
        description: 'Tangan memegang bulan atau mobil mainan yang berubah jadi mobil asli',
        descriptionEn: 'Holding the moon in palm or toy cars seamlessly becoming real traffic',
      },
      {
        id: 'miniature-culinary',
        name: 'Pesta Makanan Raksasa Karakter Kerdil',
        nameEn: 'Tiny Chefs on Giant Burgers',
        description: 'Puluhan koki mini memanjat burger raksasa menggunakan tali tangga',
        descriptionEn: 'Teams of miniature chefs scaling a giant burger with climbing ropes',
      },
      {
        id: 'macro-nature',
        name: 'Alam Makro: Semut Bergaya Prajurit Kolosal',
        nameEn: 'Macro Odyssey: Insect Kingdoms',
        description: 'Dunia embun dan daun dilihat dari sudut sinematik setara film perang',
        descriptionEn: 'Dewdrops and blade of grass framed with cinematic blockbuster scale',
      },
    ],
    creativeFramework:
      "Pilih satu mode sesuai ide. MINIATUR: (1) benda sehari-hari; (2) zoom masuk ke dunia kecil; (3-5) kehidupan dan detail dunia mini; (6) kejadian kecil yang dramatis; (7-8) spektakel mini di puncak; (9) zoom-out yang membuka skala sebenarnya. RAKSASA: (1) kota biasa; (2) tanda kehadiran (getaran, bayangan); (3-5) raksasa muncul bertahap; (6) interaksi dengan manusia atau kota; (7-8) puncak skala; (9) siluet pergi atau reaksi.",
    creativeFrameworkEn: 'SCALE DISRUPTION — Violate conventional scale rules. Establish standard frame, then zoom into microscopic detail or pull back to reveal a towering presence.',
    hookStyle:
      "3 detik pertama menampilkan kontras skala yang mengejutkan: tangan manusia menyentuh kota mini, atau bayangan raksasa menutupi jalan. Tampilkan benda pembanding skala (tangan, mobil, orang) sejak panel 1.",
    hookStyleEn: 'Frame opens on a seemingly ordinary object, then camera dives in to reveal an entire functioning city inside it.',
    visualGuidance:
      "Miniatur: lensa macro, tilt-shift, depth of field tipis, cahaya hangat praktis (lampu kecil), tekstur nyata. Raksasa: low angle dari jalan, lensa lebar, kabut atau debu atmosferik, orang kecil di foreground. Slow push-in atau orbit; selalu sisakan benda pembanding skala.",
    visualGuidanceEn: 'Extreme tilt-shift depth of field for miniature dioramas; volumetric fog, scale dust particles, and low-angle camera perspective for giants.',
    globalGuidance:
      "Dunia konsisten dalam skala dan fisika visual (bayangan, perspektif, debu); aturan miniatur atau raksasa tidak berubah di tengah video. Jangan memakai monster atau karakter dari franchise yang ada. Adegan kehancuran tanpa korban atau gore dan tidak menyerupai tragedi nyata.",
    globalGuidanceEn:
      'Mind-bending macro-micro scale contrasts: bustling miniature metropolises on a study desk, colossal house cats perched on skyscrapers, and miniature ships navigating everyday basins.',
    customDirective: "Wajib ada objek pembanding skala di setiap panel. Anchor = raksasa atau dunia mini (bentuk, material, warna). Tanpa dialog; voiceover nonaktif secara default. Teks layar maksimal 2.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'Di dalam sepiring nasi goreng ternyata ada seluruh peradaban miniatur yang hidup',
      'Kucing raksasa setinggi Monas berjalan-jalan di Jakarta — penduduk kota bereaksi',
      'Zoom in ke tetes air hujan dan temukan kota miniatur di dalamnya',
    ],
    exampleIdeasEn: [
      "Zooming into a cup of coffee reveals a tiny bustling harbor with miniature ships sailing the foam",
      "A colossal fluffy cat as tall as a skyscraper calmly sunbathing across a downtown financial district",
      "A single droplet of morning rain holding a fully illuminated microscopic fantasy city"
],
    icon: 'Maximize2',
  },

  {
    id: 'fantasy-mythology',
    thumbnailUrl: '/previews/categories/09_fantasi-mitologi.png',
    name: 'Fantasi & Mitologi',
    nameEn: 'Fantasy & Mythology',
    description:
      'Konten yang mengangkat dunia fantasi, makhluk mitologi, legenda, dan cerita rakyat dengan visual AI yang menakjubkan.',
    descriptionEn: 'Mythological sagas, folklore, legendary beasts, and celestial world-building brought to life through spellbinding cinematic AI imagery.',
    group: 'Visual & AI Creativity',
    groupEn: 'Visual & AI Creativity',
    subcategories: [
      {
        id: 'fantasy-nusantara',
        name: 'Mitologi Nusantara & Legenda Mistis',
        nameEn: 'Nusantara Lore & Mythic Entities',
        description: 'Kisah pusaka sakti, ratu samudra, dan penjaga gunung berapi',
        descriptionEn: 'Sacred keris lore, guardian spirits, and mythical mountain deities',
      },
      {
        id: 'fantasy-world',
        name: 'High Fantasy: Ksatria, Naga & Kastil',
        nameEn: 'High Fantasy: Knights & Dragons',
        description: 'Pertarungan sihir di gerbang benteng berbatu kuno',
        descriptionEn: 'Elemental spell duels before ancient obsidian fortress gates',
      },
      {
        id: 'fantasy-original',
        name: 'Dunia Fantasi Baru & Aturan Ajaib',
        nameEn: 'Original Fantasy & Magic Systems',
        description: 'Pulau melayang di udara yang digerakkan oleh kristal pendar waktu',
        descriptionEn: 'Floating celestial isles powered by luminous temporal crystals',
      },
      {
        id: 'fantasy-ancient-gods',
        name: 'Mitologi Dunia Kuno (Yunani & Nordik)',
        nameEn: 'Ancient World Pantheons',
        description: 'Petir Zeus atau palu Thor bertabrakan di puncak badai es',
        descriptionEn: 'Olympian thunderbolts clashing amidst Norse glacial blizzards',
      },
      {
        id: 'fantasy-modern-reincarnation',
        name: 'Ksatria Kuno Bereinkarnasi di Era Modern',
        nameEn: 'Ancient Heroes Reborn Today',
        description: 'Prajurit sakti masa lalu bekerja sebagai kurir atau barista modern',
        descriptionEn: 'A reincarnated legendary warlord adjusting to barista routine today',
      },
    ],
    creativeFramework:
      "Saga ringkas: (1) dunia mitos terbentang; (2) pahlawan atau makhluk utama diperkenalkan; (3) panggilan atau ancaman; (4-5) perjalanan dan ujian; (6) pertemuan dengan kekuatan besar; (7-8) pertempuran atau mukjizat klimaks; (9) akibat legendaris berupa simbol atau kalimat penutup yang membekas.",
    creativeFrameworkEn: 'MYTHIC WORLDBUILDING — Every frame feels lived-in and steeped in deep lore. Mythical beings with clear agency and characterization rather than generic CGI.',
    hookStyle:
      "3 detik pertama: tampilkan visual megah paling ikonik (naga di langit, gerbang cahaya, dewa turun) dengan skala besar dan gerak berani, baru perkenalkan tokoh. Hook = 'wow' visual.",
    hookStyleEn: 'Open with an awe-inspiring, impossible vision — an ancient leviathan breaching clouds or a glowing celestial portal.',
    visualGuidance:
      "Sinematik epik: wide shot skala masif, low angle untuk sang pahlawan, close-up mata atau senjata, slow-motion di momen puncak. Cahaya dramatis (god rays, golden hour, bioluminescent), atmosfer berkabut, palet terbatas per adegan; komposisi simetris atau rule of thirds.",
    visualGuidanceEn: 'Luminous volumetric rays, deep jewel tones (emerald, gold, obsidian), mystical particulate effects, authentic cultural ornamentation.',
    globalGuidance:
      "Gunakan mitologi atau folklor domain publik, atau fantasi orisinal (legenda Nusantara, Yunani, Nordik) dengan hormat pada sumber budayanya. Jangan meniru karakter, makhluk, atau dunia dari franchise berhak cipta. Kekerasan bergaya tanpa gore. Jangan merendahkan simbol agama yang masih dipuja.",
    globalGuidanceEn:
      'Cross-cultural mythic synthesis: Norse deities, Eastern mythical dragons, rainforest folklore spirits, and submerged ancient citadels rendered in high-end cinematic detail.',
    customDirective: "Anchor = protagonis dan makhluk utama, maksimal 2. Dialog opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9; narasi bergaya legenda lebih diutamakan. Teks layar maksimal 3 (judul legenda di panel 1, nama tokoh, penutup).",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Garuda Pancasila terbangun dari tidur panjangnya dan terbang melintasi seluruh Indonesia modern',
      'Sebuah desa menemukan pintu gerbang ke dunia paralel di balik air terjun — versi fantasi Indonesia',
      'Pertarungan epik antara Naga Batak dan makhluk laut dari mitologi Bugis di Samudra Hindia',
    ],
    exampleIdeasEn: [
      "An ancient mythical eagle guardian awakens after centuries to watch over a gleaming modern metropolis",
      "Hidden behind a sacred mountain waterfall lies an undiscovered subterranean civilization",
      "An epic celestial clash between sea dragons and mountain titans over the tempestuous open ocean"
],
    icon: 'Sparkles',
  },

  {
    id: 'satisfying-restoration',
    thumbnailUrl: '/previews/categories/10_video-satisfying-restorasi.png',
    name: 'Video Satisfying & Restorasi',
    nameEn: 'Satisfying Restorations & Process',
    description:
      'Konten visual yang memberikan kepuasan melalui proses restorasi, pembersihan, penyusunan, atau transformasi dari kotor/rusak menjadi bersih/baru.',
    descriptionEn: 'Oddly satisfying visual content featuring deep cleaning, precision craftsmanship, meticulous restorations, and orderly transformations.',
    group: 'Visual & AI Creativity',
    groupEn: 'Visual & AI Creativity',
    subcategories: [
      {
        id: 'satisfying-cleaning',
        name: 'Pembersihan Mendalam (Deep Clean ASMR)',
        nameEn: 'Deep Cleaning ASMR',
        description: 'Lantai karpet penuh lumpur dibersihkan semprotan air tekanan tinggi',
        descriptionEn: 'Mud-caked carpets transformed by satisfying high-pressure water jets',
      },
      {
        id: 'satisfying-organizing',
        name: 'Penataan Ruang & Penyusunan Barang Estetik',
        nameEn: 'Aesthetic Space Reorganization',
        description: 'Kamar berantakan ditata dengan kotak bening dan label rapi berjejer',
        descriptionEn: 'Cluttered workshops sorted into transparent color-coded drawers',
      },
      {
        id: 'satisfying-process',
        name: 'Kerajinan Tangan Presisi & Woodworking',
        nameEn: 'Precision Craft & Wood Turning',
        description: 'Balok kayu kasar dipahat mulus menjadi mangkuk mengkilap sempurna',
        descriptionEn: 'Rough timber turned on a lathe into a polished mirror-smooth bowl',
      },
      {
        id: 'satisfying-antique-restoration',
        name: 'Restorasi Logam & Pisau Berkarat',
        nameEn: 'Rusted Tool & Blade Restoration',
        description: 'Benda berkarat 50 tahun direndam asam dan diasah kembali setajam silet',
        descriptionEn: 'Half-century corroded blades restored to razor-sharp mirror gleam',
      },
      {
        id: 'satisfying-mechanical-repair',
        name: 'Perbaikan Jam Tangan Antik & Gear Rumit',
        nameEn: 'Vintage Watch & Mechanism Repair',
        description: 'Ratusan roda gigi mikroskopis dibersihkan dan berdetak kembali presisi',
        descriptionEn: 'Microscopic gear assemblies ultrasonically cleaned and ticking again',
      },
    ],
    creativeFramework:
      "Proses bersih menuju hasil: (1) hook berupa detail macro paling memuaskan; (2) kondisi awal kotor atau rusak; (3-5) tahap pengerjaan berurutan dengan gerak ritmis; (6) titik balik: perubahan signifikan pertama terlihat; (7-8) penyelesaian presisi dan detail akhir; (9) reveal final dengan perbandingan sekilas. Satu objek, satu proses.",
    creativeFrameworkEn: 'TENSION-RELEASE LOOP — Build visual discomfort through heavy dirt, rust, or chaos, then deliver visceral release through gradual, immaculate cleansing.',
    hookStyle:
      "3 detik pertama: close-up macro tindakan paling memuaskan (kerak terkelupas, busa tersapu, ukiran pertama) dengan suara ASMR jelas. Tanpa penjelasan; satisfying dulu.",
    hookStyleEn: 'Frame 1 presents the most severe grimy condition possible. Crisp tactile ASMR sound right at second zero.',
    visualGuidance:
      "Macro dan close-up dominan, lensa 85-100mm, depth of field tipis; kamera statis di tripod atau slow slider; sudut top-down untuk proses di meja. Cahaya studio lembut tanpa bayangan keras, highlight pada tekstur; framing konsisten antar tahap agar progres terlihat.",
    visualGuidanceEn: 'Macro close-ups on bristles, peeling rust, high-definition water jets, and side-by-side spotless split screens.',
    globalGuidance:
      "Realistis dan taktil: material, alat, dan teknik harus benar (kayu, logam, keramik, karpet, sepatu, dan sebagainya). Hindari bahan atau tindakan berbahaya (bahan kimia keras, api terbuka tanpa pengaman). Tanpa tokoh nyata; tangan pekerja boleh terlihat.",
    globalGuidanceEn:
      'Step-by-step restoration of globally cherished items: centuries-old samurai blades, 90s retro gaming consoles, Swiss timepieces, and power-washed stone terraces with hyper-crisp ASMR audio.',
    customDirective: "Tanpa dialog; voiceover default nonaktif, sound design ASMR (gesekan, tetesan, klik) dituliskan di kolom audio tiap panel. Anchor = objek utama (jenis, warna, material, kondisi awal). Teks layar maksimal 2: judul dan label hasil.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'Restorasi sepatu sneaker putih yang sudah sangat kotor — dari lumpur hingga kembali seperti baru',
      'Membersihkan dan menata ulang warung makan yang berantakan — transformasi total dalam 60 detik',
      'Proses pembuatan jajanan tradisional Indonesia dari awal hingga akhir — satisfying ASMR',
    ],
    exampleIdeasEn: [
      "Restoring heavily mud-caked vintage sneakers back to factory showroom freshness",
      "Deep power-washing 20 years of moss off an ancient stone garden path in 45 seconds",
      "Artisan wood carving and resin polishing of a geometric sculpture — hypnotic ASMR"
],
    icon: 'Brush',
  },

  {
    id: 'scenic-aesthetic',
    thumbnailUrl: '/previews/categories/11_visual-scenic-estetik.png',
    name: 'Visual Scenic & Estetik',
    nameEn: 'Scenic Visuals & Aesthetic Mood',
    description:
      'Konten visual yang indah dan cinematic — pemandangan alam, urban aesthetic, golden hour, dan momen-momen visual yang menenangkan atau memukau.',
    descriptionEn: 'Breathtaking cinematic scenery, tranquil golden-hour landscapes, urban neon aesthetics, and mood-driven visual poetry.',
    group: 'Visual & AI Creativity',
    groupEn: 'Visual & AI Creativity',
    subcategories: [
      {
        id: 'scenic-nature',
        name: 'Keagungan Alam Pegunungan & Laut Zamrud',
        nameEn: 'Majestic Mountain & Emerald Coast',
        description: 'Kabut tipis melayang di atas punggung bukit saat fajar menyingsing',
        descriptionEn: 'Whispering mist rolling over ridge crests as morning breaks',
      },
      {
        id: 'scenic-urban',
        name: 'Atmosfer Kota Hujan Malam Hari (Lofi Vibes)',
        nameEn: 'Rainy Neon Cityscapes',
        description: 'Pantulan lampu neon warna-warni di aspal basah jalanan kota sepi',
        descriptionEn: 'Vibrant neon street reflections shimmering on wet urban asphalt',
      },
      {
        id: 'scenic-mood',
        name: 'Kamar Temaram Hangat & Cozy Corner',
        nameEn: 'Warm Interiors & Cozy Sanctuaries',
        description: 'Cahaya lampu meja kuning hangat dengan derai hujan di kaca jendela',
        descriptionEn: 'Gentle amber desk lamp glowing against rain-streaked window panes',
      },
      {
        id: 'scenic-traditional-village',
        name: 'Ketenangan Desa Asri & Sawah Terasering',
        nameEn: 'Peaceful Rural Valleys',
        description: 'Pematang sawah hijau terbentang dengan hembusan angin sepoi tenang',
        descriptionEn: 'Verdant terraced paddy fields rippling under soft mountain breeze',
      },
      {
        id: 'scenic-night-sky',
        name: 'Langit Bintang Bimasakti & Aurora',
        nameEn: 'Milky Way & Polar Night Glow',
        description: 'Bentangan galaksi bintang berkilau di atas puncak bukit sunyi',
        descriptionEn: 'Unfiltered celestial Milky Way stretching across a silent ridge',
      },
    ],
    creativeFramework:
      "Puisi visual tanpa plot: (1) establishing megah; (2) detail kecil yang membuka suasana; (3-4) bergerak perlahan menyusuri lanskap; (5-6) momen cahaya berubah (golden hour, lampu kota menyala); (7-8) puncak keindahan dalam satu komposisi terbaik; (9) end frame tenang yang bisa di-loop. Tentukan satu mood (tenang, melankolis, megah) dan jaga konsisten.",
    creativeFrameworkEn: 'VISUAL POETRY — Mood and emotional cadence replace conventional dialogue. Every shot stands as fine-art photography synchronized to evocative audio.',
    hookStyle:
      "3 detik pertama berupa satu gambar paling memukau (matahari terbit di balik kabut, jalan neon basah hujan) dengan gerak kamera lambat. Tanpa teks dan tanpa figur di depan kamera. Biarkan visual bernapas.",
    hookStyleEn: 'Begin with a jaw-dropping establishing aerial shot or sunrise breakthrough that commands immediate stillness and wonder.',
    visualGuidance:
      "Gerak kamera lambat dan halus: drone-style reveal, slow dolly atau pan, parallax lapisan depan-tengah-belakang. Komposisi leading lines, rule of thirds, atau simetri; golden atau blue hour, cahaya volumetrik, kabut tipis, refleksi air. Palet terbatas dan harmonis; lensa lebar dan telephoto bergantian.",
    visualGuidanceEn: 'Anamorphic aspect ratio, subtle slow-motion, golden hour/blue hour lighting, smooth gimbal or drone camera trajectories.',
    globalGuidance:
      "Lokasi nyata atau imajiner yang indah dan konsisten, satu wilayah dan satu iklim per video; bila tidak disebut, pilih lanskap yang cocok dengan mood. Tanpa tokoh nyata dan tanpa merek; manusia hanya siluet kecil sebagai skala. Tidak ada elemen perusak mood (sampah, papan reklame, logo).",
    globalGuidanceEn:
      'Tranquil cinematic worldscapes: Icelandic aurora borealis over glacial lakes, glowing lantern-lit Kyoto alleyways, misty highland tea estates, and dramatic Mediterranean cliffside sunsets.',
    customDirective: "Tanpa dialog; voiceover default nonaktif, musik ambient dan SFX alam atau kota. Anchor = elemen lanskap utama (gunung, jalan, pantai) beserta palet cahayanya. Teks layar maksimal 2 (judul lokasi atau mood), kecil dan elegan.",
    suggestedDuration: ['15-30s', '30-60s', '1-3min'],
    exampleIdeas: [
      'Cinematic journey matahari terbit di Gunung Bromo — dari gelap total hingga emas menyala',
      'Jakarta dalam 60 detik: dari kemacetan pagi hingga gemerlap lampu kota di malam hari',
      'Visual poem tentang hujan di desa Indonesia — setiap shot adalah lukisan bergerak',
    ],
    exampleIdeasEn: [
      "A cinematic sunrise across misty volcanic peaks — from pitch-black night to radiant amber dawn",
      "A metropolitan neon odyssey: cruising rainy downtown avenues under reflected streetlights",
      "Visual poem of a tranquil monsoon shower over a secluded mountain cabin"
],
    icon: 'Mountain',
  },

  {
    id: 'kids-animation',
    thumbnailUrl: '/previews/categories/12_animasi-edukasi-cerita-anak.png',
    name: 'Animasi Edukasi & Cerita Anak',
    nameEn: 'Kids Educational & Cheerful Animation',
    description:
      'Video animasi 3D/2D ceria untuk anak dan balita, menampilkan karakter fabel imut, petualangan eksplorasi, dongeng budi pekerti, dan edukasi kebiasaan baik.',
    descriptionEn: 'Vibrant, friendly 2D/3D animations for toddlers and children: adorable animal fables, exploration quests, positive manners, and early learning.',
    group: 'Visual & AI Creativity',
    groupEn: 'Visual & AI Creativity',
    subcategories: [
      {
        id: 'kids-fables-moral',
        name: 'Fabel Hewan Cerdik & Budi Pekerti',
        nameEn: 'Clever Animal Fables & Ethics',
        description: 'Kancil yang bijak, semut gotong royong, dan burung merpati penolong',
        descriptionEn: 'Wise mousedeer tales, cooperative ant colonies, and helpful birds',
      },
      {
        id: 'kids-early-learning',
        name: 'Belajar Angka, Warna & Huruf Ceria',
        nameEn: 'Cheerful ABCs, Numbers & Colors',
        description: 'Balon warna-warni bernyanyi mengenalkan bentuk dan suara ceria',
        descriptionEn: 'Singing balloons and animated shapes introducing colors and phonics',
      },
      {
        id: 'kids-daily-habits',
        name: 'Kebiasaan Baik Sehari-hari & Sopan Santun',
        nameEn: 'Healthy Habits & Polite Manners',
        description: 'Mencuci tangan sebelum makan dan merapikan mainan dengan gembira',
        descriptionEn: 'Washing hands with giggles and joyfully putting toys back in boxes',
      },
      {
        id: 'kids-folklore-cheerful',
        name: 'Cerita Rakyat Nusantara Versi Riang',
        nameEn: 'Cheerful Folktale Adventures',
        description: 'Legenda Nusantara diadaptasi dengan visual ceria dan penuh tawa',
        descriptionEn: 'Archipelago folk legends retold with vibrant humor and warmth',
      },
      {
        id: 'kids-space-adventure',
        name: 'Petualangan Astronot Cilik ke Planet Mainan',
        nameEn: 'Little Astronauts on Toy Planets',
        description: 'Pesawat roket mini mendarat di planet yang terbuat dari permen jelly',
        descriptionEn: 'Mini cardboard rocket touching down on planets made of jelly candy',
      },
    ],
    creativeFramework:
      "Mini-cerita pembelajaran: (1) dunia ceria; (2) tokoh lucu diperkenalkan; (3) tantangan kecil atau pertanyaan; (4-5) mencoba dan salah dengan lucu; (6) bantuan teman atau ide cerdas; (7-8) berhasil dan merayakan; (9) pesan belajar sederhana (angka, warna, sopan santun, kebiasaan baik) diulang sekali lagi.",
    creativeFrameworkEn:
      'CUTE ANIMAL CARTOON ASMR + MORAL STORYTELLING (MASTER WORKFLOW) — ' +
      'Feature recurring cute Baby Elephant (soft blue-grey skin, big brown eyes, pink inner ears, cute trunk) & Baby Duck (fluffy yellow feathers, small orange beak & feet) plus baby animal friends. ' +
      'Arc: Adorable Visual Hook (0-3s) -> Playful Dilemma -> Expressive Actions + Natural ASMR Moments (tiny footsteps, water splashes, mud squishes, gentle crunching, grass/feather rustles) -> Heartwarming Ending & Kid-Friendly Lesson. ' +
      'Keep natural child-friendly dialogue/narration active alongside crisp ASMR sound design.',
    hookStyle:
      "3 detik pertama: tokoh lucu bergerak ceria dengan warna terang dan gerak yang memancing anak (melambai, melompat). Satu pertanyaan sederhana ke penonton bila perlu.",
    hookStyleEn:
      'Adorable visual hook in 0-3s (e.g., Baby Elephant & Baby Duck discovering a giant fruit, mud puddle, or surprise gift) paired with crisp ASMR sounds and cheerful dialogue/reactions.',
    visualGuidance:
      "Kamera stabil dengan framing ramah anak: medium dan close-up wajah, gerak halus. Warna cerah dan jenuh namun lembut, cahaya hangat merata tanpa bayangan gelap. Karakter bulat bermata besar, latar sederhana, props besar dan jelas.",
    visualGuidanceEn:
      'Premium 3D animated cartoon film look: fluffy detailed fur and feathers, oversized expressive eyes, soft natural cinematic lighting, realistic water/mud shadows & reflections, balanced rich colors, accurate anatomy.',
    globalGuidance:
      "Aman dan ramah anak: tidak ada hal menakutkan, kekerasan, kata kasar, atau perilaku berbahaya yang bisa ditiru. Nilai positif (berbagi, sopan, rapi, jujur) dengan budaya yang mengikuti bahasa voiceover. Gunakan hewan atau karakter fiktif; jangan memakai karakter berhak cipta atau wajah anak nyata.",
    globalGuidanceEn:
      'Kids Educational & Cute Animal 3D Cartoon workflow: emotional/funny baby animal stories (Baby Elephant, Baby Duck & friends), satisfying tactile ASMR sound effects, strict character consistency, and natural child-friendly dialogue/narration.',
    customDirective: "Teks layar maksimal 3 item, 4 kata atau kurang, huruf besar dan jelas (angka, warna, atau kata sederhana). Dialog opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9, bernada riang. Anchor = tokoh utama (bentuk, warna, aksesori), maksimal 2 tokoh. Tempo ceria tetapi tidak terlalu cepat.",
    suggestedDuration: ['15-30s', '30-60s', '1-3min'],
    exampleIdeas: [
      'Lomba Balap Lucu Gajah Kecil & Bebek Kecil: Gajah Kecil tersandung daun besar sementara Bebek Kecil terpeleset ke kolam lumpur yang memicu tawa bersama',
      'Pesta Kejutan Ulang Tahun Bebek Kecil: Gajah Kecil dan teman-teman kelinci menyiapkan kue buah beri sambil berusaha menjaga rahasia dengan suara langkah kaki pelan',
      'Misteri Semangka Raksasa di Kebun: Gajah Kecil & Bebek Kecil menemukan semangka sebesar rumah dan memanggil kura-kura untuk membaginya bersama',
    ],
    exampleIdeasEn: [
      "Elephant and Duck's Funny Racing Competition: Baby Elephant trips over a giant leaf while Baby Duck splashes into a squishy mud puddle",
      "The Duck's Surprise Birthday Party: Baby Elephant and baby rabbits sneak around tip-toeing to bake a crisp berry cake",
      'The Giant Watermelon Mystery: Baby Elephant and Baby Duck discover an oversized watermelon and team up with tiny forest friends to share it',
    ],
    icon: 'Sparkles',
  },

  // ─────────────────────────────────────────────────────────────
  //  GROUP 3 — Education, Facts & Mystery
  // ─────────────────────────────────────────────────────────────
  {
    id: 'educational-facts',
    thumbnailUrl: '/previews/categories/13_fakta-edukatif-rasa-ingin-tahu.png',
    name: 'Fakta Edukatif & Rasa Ingin Tahu',
    nameEn: 'Curiosity & Mind-Blowing Facts',
    description:
      'Konten yang menyajikan fakta menarik, penjelasan sains, sejarah, atau fenomena dengan cara yang engaging dan mudah dipahami.',
    descriptionEn: 'Engaging science explainers, astonishing historical trivia, biological wonders, and fascinating revelations behind everyday phenomena.',
    group: 'Education, Facts & Mystery',
    groupEn: 'Education, Facts & Mystery',
    subcategories: [
      {
        id: 'edu-science',
        name: 'Fakta Sains Mengejutkan & Misteri Fisika',
        nameEn: 'Mind-Blowing Science & Physics',
        description: 'Penjelasan sederhana mengapa waktu berjalan lebih lambat di luar angkasa',
        descriptionEn: 'Visualizing why time dilates near gravity wells in simple terms',
      },
      {
        id: 'edu-history',
        name: 'Sisi Tersembunyi Sejarah yang Jarang Dibahas',
        nameEn: 'Overlooked History Mysteries',
        description: 'Kisah penemu hebat yang namanya sempat dihapus dari buku catatan',
        descriptionEn: 'Untold breakthroughs of genius pioneers overlooked by textbooks',
      },
      {
        id: 'edu-nature',
        name: 'Keajaiban Alam Liar & Adaptasi Hewan Ekstrem',
        nameEn: 'Extreme Wildlife Adaptations',
        description: 'Ubur-ubur abadi yang bisa meremajakan sel tubuhnya tanpa henti',
        descriptionEn: 'Immortal jellyfish that biologically reset their lifecycle endlessly',
      },
      {
        id: 'edu-daily',
        name: 'Trivia Sehari-hari yang Sering Salah Paham',
        nameEn: 'Everyday Myths Busted',
        description: 'Membongkar mitos minum air dingin dan cara kerja otak saat lupa',
        descriptionEn: 'Debunking common kitchen myths and how human memory really retrieves',
      },
      {
        id: 'edu-space-universe',
        name: 'Kosmos, Lubang Hitam & Batas Alam Semesta',
        nameEn: 'Cosmos, Black Holes & Cosmic Horrors',
        description: 'Apa yang terjadi jika kamu melangkah masuk melewati horizon lubang hitam',
        descriptionEn: 'What physically unfolds crossing an event horizon into a singularity',
      },
    ],
    creativeFramework:
      "Fakta, penjelasan, lalu kejutan: (1) hook berupa fakta yang terasa mustahil; (2) fenomena atau objek diperkenalkan; (3) mengapa itu terjadi (mekanisme); (4-5) visual penjelasan bertahap; (6) detail paling mengejutkan; (7-8) dampaknya pada kehidupan sehari-hari; (9) takeaway satu kalimat yang membuat penonton bilang 'oh begitu'. Satu fakta saja per video.",
    creativeFrameworkEn: 'CURIOSITY GAP — Spark a knowledge gap with an impossible-sounding fact, then systematically explain it with vivid analogies and accelerating intrigue.',
    hookStyle:
      "3 detik pertama berupa pernyataan atau pertanyaan paling mencengangkan dengan visual besar (misalnya 'Ada hewan yang tidak pernah tidur'). Tegas, tanpa basa-basi 'tahukah kamu'.",
    hookStyleEn: 'Provocative fact or challenging question: \'Did you know that...\' backed by a bold graphic statement.',
    visualGuidance:
      "Visual metafora dan cutaway edukatif: macro, cross-section, zoom dari skala besar ke kecil, ikon atau animasi sederhana bila gaya mengizinkan. Kamera sinematik bersih, satu objek fokus per panel; cahaya terang dan kontras tinggi agar mudah dipahami.",
    visualGuidanceEn: 'Clean kinetic typography, animated infographic overlays, comparative split-screens, dynamic zoom scale diagrams.',
    globalGuidance:
      "Akurat dan bisa diverifikasi: gunakan fakta yang mapan; jangan mengarang statistik, tanggal, atau nama peneliti. Bila tidak yakin, pakai bahasa umum atau kualitatif. Hindari mitos populer dan pseudosains. Pilih contoh yang dekat dengan budaya penonton.",
    globalGuidanceEn:
      'Global science, deep-sea ecology, and cosmic phenomena: black hole thermodynamics, Mariana Trench mysteries, and cellular biology brought to life with sleek 3D visualization.',
    customDirective: "Tanpa dialog; voiceover memimpin dengan kalimat tajam. Teks layar maksimal 3: inti fakta (panel 1), istilah kunci (panel 5), takeaway (panel 9). Dilarang menampilkan grafik, kutipan, atau sumber palsu.",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Kenapa Indonesia punya 17.000 pulau tapi mayoritas penduduknya tinggal di Jawa? Penjelasan geologis dan historis',
      'Apa yang terjadi pada tubuhmu kalau kamu hanya makan Indomie selama 30 hari? Penjelasan ilmiah',
      'Komodo Dragon: satu-satunya naga sungguhan di dunia — fakta yang bikin merinding',
    ],
    exampleIdeasEn: [
      "Why our oceans contain more historical artifacts than all world museums combined",
      "What happens to human cellular biology if you drink only pure water for 7 straight days",
      "The bizarre truth about deep-sea creatures that produce their own bioluminescent headlights"
],
    icon: 'Lightbulb',
  },

  {
    id: 'mystery-horror',
    thumbnailUrl: '/previews/categories/14_misteri-horor-tak-terjelaskan.png',
    name: 'Misteri, Horor & Tak Terjelaskan',
    nameEn: 'Mystery, Horror & Unexplained',
    description:
      'Konten yang mengeksplorasi misteri, cerita horor, fenomena tak terjelaskan, true crime, dan hal-hal yang membuat penonton merinding sekaligus penasaran.',
    descriptionEn: 'Spine-chilling mysteries, psychological horror, unsolved phenomena, atmospheric urban legends, and unsettling true crime enigmas.',
    group: 'Education, Facts & Mystery',
    groupEn: 'Education, Facts & Mystery',
    subcategories: [
      {
        id: 'mystery-unsolved',
        name: 'Misteri Nyata yang Belum Terpecahkan',
        nameEn: 'Unsolved Real-World Enigmas',
        description: 'Pesawat yang lenyap tanpa jejak dan sinyal radio misterius dari laut',
        descriptionEn: 'Aircraft vanishing without radar trace and cryptic deep-ocean signals',
      },
      {
        id: 'mystery-horror-story',
        name: 'Kisah Horor & Teror Rumah Kosong',
        nameEn: 'Haunted Locales & Spine-Chilling Tales',
        description: 'Lampu berkedip di lorong asrama tua dan bayangan di jendela',
        descriptionEn: 'Flickering fluorescent corridors and silhouettes in vacant dorms',
      },
      {
        id: 'mystery-conspiracy',
        name: 'Teori Konspirasi & Ruang Bawah Tanah Rahasia',
        nameEn: 'Conspiracies & Secret Bunkers',
        description: 'Peta rahasia stasiun bawah tanah yang tidak pernah dibuka untuk publik',
        descriptionEn: 'Hidden subterranean transit maps omitted from public records',
      },
      {
        id: 'mystery-glitch-matrix',
        name: 'Glitch in The Matrix & Rekaman CCTV Ganjil',
        nameEn: 'Glitch in The Matrix & Eerie CCTV',
        description: 'Burung yang tampak melayang diam di udara dan mobil yang hilang sekejap',
        descriptionEn: 'Birds suspended motionless mid-air and vehicles evaporating on CCTV',
      },
      {
        id: 'mystery-cryptid-creature',
        name: 'Makhluk Misterius di Hutan Belantara',
        nameEn: 'Cryptids & Uncharted Forest Beings',
        description: 'Jejak raksasa tak dikenal di pegunungan yang tertutup kabut tebal',
        descriptionEn: 'Unidentified massive footprints discovered in misty mountain crests',
      },
    ],
    creativeFramework:
      "Misteri slow-burn: (1) suasana ganjil; (2) tempat atau legenda diperkenalkan; (3) anomali pertama; (4-5) petunjuk bertambah, tensi naik; (6) penemuan yang membuat ragu; (7-8) puncak: sesuatu hampir terungkap; (9) akhir ambigu dengan pertanyaan tak terjawab. Tunjukkan lewat implikasi, bukan sosok yang jelas.",
    creativeFrameworkEn: 'SUSPENSE ARCHITECTURE — Strict control of information. What remains unseen in the shadows terrifies more than what is revealed. Sudden silence followed by ambient chill.',
    hookStyle:
      "3 detik pertama menampilkan detail janggal yang tidak nyaman (pintu terbuka sendiri, bayangan tak sesuai, suara dari ruang kosong) dalam gelap-redup. Tegang sejak awal, tanpa jump scare murahan.",
    hookStyleEn: 'Frame opens on an ordinary setting where one subtle detail is completely wrong, paired with an unsettling ambient frequency.',
    visualGuidance:
      "Low-key lighting, chiaroscuro, kabut, senter atau lampu praktis. Kamera handheld pelan atau slow push-in; frame dengan ruang negatif dan sosok jauh di tepi, Dutch angle sesekali. Palet dingin desaturated dengan satu warna aksen (merah redup atau kuning sodium).",
    visualGuidanceEn: 'Desaturated palettes, deep shadow contrast, vintage film grain, uneasy handheld motion, subtle glitch frames.',
    globalGuidance:
      "Atmosferik, bukan grafis: tanpa gore, mutilasi, atau kekerasan detail. Kasus nyata (true crime) wajib difiksionalisasi: jangan menyebut nama korban atau tersangka nyata, jangan menuduh siapa pun, jangan memakai wajah nyata. Legenda urban lokal boleh dengan hormat; jangan menyerang agama atau kepercayaan.",
    globalGuidanceEn:
      'Atmospheric global thriller and psychological suspense: abandoned subway tunnels, snowbound isolated chalets, cavernous antique archives, and chilling modern urban legends.',
    customDirective: "Tanpa dialog; voiceover, jika aktif, berbisik dan datar. Anchor = lokasi utama ditambah satu objek atau sosok motif berulang. Teks layar maksimal 2 (judul dan pertanyaan penutup). Akhiri tanpa penjelasan tuntas.",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Misteri Pulau Sentinel Utara Indonesia: Mengapa penduduknya menolak semua kontak dengan dunia luar?',
      'Cerita horor POV: Kamu bermalam di rumah nenek di desa dan mendengar suara yang tidak bisa dijelaskan',
      'Fakta mengerikan tentang kedalaman laut Indonesia yang belum pernah dijelajahi manusia',
    ],
    exampleIdeasEn: [
      "The eerie lighthouse mystery where three keepers vanished from an island without a trace",
      "POV Horror: Spending a stormy night at an isolated forest cabin when tapping begins on the roof",
      "Terrifying real discoveries made at the deepest points of the Mariana Trench"
],
    icon: 'Ghost',
  },

  // ─────────────────────────────────────────────────────────────
  //  GROUP 4 — Social & Short-form Formats
  // ─────────────────────────────────────────────────────────────
  {
    id: 'animal-pet',
    thumbnailUrl: '/previews/categories/15_hewan-pov-peliharaan.png',
    name: 'Hewan & POV Peliharaan',
    nameEn: 'Animals & Pet POV',
    description:
      'Konten dari sudut pandang hewan peliharaan atau tentang interaksi menggemaskan antara hewan dan manusia — lucu, menghangatkan hati, dan shareable.',
    descriptionEn: 'Heartwarming, hilarious, and viral pet perspectives, inner-monologue animal humor, and incredible wildlife behavioral moments.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'animal-pov',
        name: 'POV Pikiran Lucu Anabul Kucing & Anjing',
        nameEn: 'Hilarious Inner Thoughts of Pets',
        description: 'Kucing yang memandang majikannya seperti pelayan pribadi yang lamban',
        descriptionEn: 'Cats observing owners like well-meaning but hopelessly sluggish butlers',
      },
      {
        id: 'animal-human',
        name: 'Persahabatan Mengharukan Manusia & Satwa',
        nameEn: 'Heartwarming Bonds With Animals',
        description: 'Anjing setia yang menunggu kepulangan tuannya setiap sore di stasiun',
        descriptionEn: 'Faithful companion awaiting arrival of guardian at twilight station',
      },
      {
        id: 'animal-wild',
        name: 'Satwa Liar Bertingkah Konyol & Menggemaskan',
        nameEn: 'Wild Animals in Silly Moments',
        description: 'Berang-berang yang panik kehilangan kerikil favoritnya di sungai',
        descriptionEn: 'An otter in sheer panic after temporarily misplacing its favorite pebble',
      },
      {
        id: 'animal-talking-interview',
        name: 'Wawancara Lucu dengan Kucing Pemalas',
        nameEn: 'Mock Interviews With House Pets',
        description: 'Kucing diwawancarai mikrofon mini soal alasannya tidur 18 jam sehari',
        descriptionEn: 'House pet questioned with micro-mic on reasons for 18-hour daily naps',
      },
      {
        id: 'animal-superhero',
        name: 'Jika Hewan Peliharaan Punya Misi Rahasia',
        nameEn: 'Pets With Secret Double Lives',
        description: 'Kucing oranye yang saat ditinggal kerja ternyata jadi agen rahasia penyelamat dunia',
        descriptionEn: 'Orange tabby embarking on high-stakes secret agent operations when owners leave',
      },
    ],
    creativeFramework:
      "Dunia lewat mata hewan: (1) rutinitas hewan di rumah atau alam; (2) tokoh hewan dengan keunikannya; (3) pemicu (benda aneh, makanan, tamu); (4-5) rencana dan usaha yang lucu; (6) kekacauan atau kegagalan; (7-8) puncak reaksi; (9) punchline atau momen manis. Boleh monolog batin yang lucu atau perilaku satwa liar yang nyata.",
    creativeFrameworkEn: 'ANTHROPOMORPHIC NARRATION — Give animals a distinct personality and inner monologue. Comedy stems from the gap between their lofty thoughts and goofy actions.',
    hookStyle:
      "3 detik pertama: close-up wajah atau ekspresi hewan yang menggemaskan, atau tingkah mencurigakan (mencuri camilan, menatap kamera). Langsung punya kepribadian.",
    hookStyleEn: 'Close-up on a pet with a deadpan judgmental stare with on-screen monologue text: \'POV: My human was gone for 3 minutes which is 30 dog years...\'',
    visualGuidance:
      "Kamera setinggi mata hewan (low angle), close-up wajah dan kaki, tracking cepat saat bergerak, sesekali over-the-shoulder pemilik. Pencahayaan natural hangat; bulu dan tekstur detail, gerak otot dan telinga ekspresif tetapi realistis.",
    visualGuidanceEn: 'Low camera eye-level matching pet height, warm vibrant hues, snappy comedic zoom-ins on ear twitches or expressive eyes.',
    globalGuidance:
      "Perilaku hewan wajar dan aman: tidak ada penyiksaan, ketakutan berlebihan, atau tindakan berbahaya bagi hewan; satwa liar sesuai habitatnya. Anatomi akurat, tidak antropomorfik berlebihan kecuali gaya animasi memintanya. Jangan memakai hewan karakter berhak cipta.",
    globalGuidanceEn:
      'Charismatic pet and wildlife perspectives: dry-humored feline inner thoughts, energetic canine escapades, and touching animal camaraderie that resonates across pet lovers worldwide.',
    customDirective: "Anchor = hewan (spesies, ras, warna dan pola bulu, ukuran, aksesori seperti kalung); pola bulu tidak boleh berubah. Dialog atau monolog batin opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9 dengan suara yang cocok karakter. Teks layar maksimal 2.",
    suggestedDuration: ['10-15s', '15-30s', '30-60s'],
    exampleIdeas: [
      'POV: Kamu kucing warung kopi yang menilai setiap pelanggan berdasarkan pesanan mereka',
      'Drama seekor kucing kampung yang "diadopsi" oleh 5 rumah berbeda dan menikmati makan gratis di semua tempat',
      'Reaksi anjing kampung pertama kali melihat salju — AI visualisasi momen imajiner',
    ],
    exampleIdeasEn: [
      "POV: You are a neighborhood café cat rating every customer based on how they greet you",
      "A stray puppy strategic masterplan to adopt the most gentle human in the park",
      "A golden retriever inner monologue during its very first encounter with a robot vacuum"
],
    icon: 'Cat',
  },

  {
    id: 'comedy-meme',
    thumbnailUrl: '/previews/categories/16_komedi-meme-reaksi.png',
    name: 'Komedi, Meme & Reaksi',
    nameEn: 'Comedy, Memes & Reactions',
    description:
      'Konten humor murni — meme viral, sketch komedi pendek, reaksi berlebihan, dan format-format lucu yang memicu share dan comment.',
    descriptionEn: 'Pure comedy gold: viral sketch formats, relatable exaggerations, trending meme parodies, and high-energy comedic timing.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'comedy-sketch',
        name: 'Sketsa Komedi Situasi & Obrolan Konyol',
        nameEn: 'Sitcom Sketches & Banter',
        description: 'Percakapan di kasir minimarket yang berakhir rumit karena salah paham',
        descriptionEn: 'Convenience store checkout miscommunications escalating hilariously',
      },
      {
        id: 'comedy-meme-format',
        name: 'Meme Viral Ditransformasi Menjadi Sinematik',
        nameEn: 'Viral Memes Cinematic Treatment',
        description: 'Format meme populer direka ulang dengan pencahayaan film Hollywood 8K',
        descriptionEn: 'Iconic internet memes restaged with high-budget Hollywood dramatic lighting',
      },
      {
        id: 'comedy-reaction',
        name: 'Ekspektasi vs Realita yang Mengocok Perut',
        nameEn: 'Expectation vs Grueling Reality',
        description: 'Membayangkan masak ala MasterChef tapi dapurnya malah berasap pekat',
        descriptionEn: 'Envisioning gourmet cooking only to trigger the smoke detector',
      },
      {
        id: 'comedy-silent-slapstick',
        name: 'Komedi Visual Tanpa Kata Serba Cepat',
        nameEn: 'Silent Visual Slapstick',
        description: 'Kepanikan beruntun saat mencoba menangkap lalat di ruang rapat formal',
        descriptionEn: 'Cascading silent panic trying to swat a persistent fly in a quiet boardroom',
      },
      {
        id: 'comedy-office-drama',
        name: 'Drama Absurd Rekan Kerja & Bos Pelit',
        nameEn: 'Quirky Office Politics Comedy',
        description: 'Perebutan camilan terakhir di kulkas kantor dengan trik spionase',
        descriptionEn: 'Espionage-level operations over the last pastry in the staff fridge',
      },
    ],
    creativeFramework:
      "Struktur setup, eskalasi, punchline: (1) situasi normal; (2) tokoh dan niatnya; (3) setup aturan atau ekspektasi; (4-5) eskalasi absurd dua tahap; (6) hampir berhasil atau salah langkah; (7) benturan; (8) punchline; (9) reaksi atau tag akhir. Aturan tiga: ulangi pola dua kali, patahkan di yang ketiga.",
    creativeFrameworkEn: 'COMEDIC TIMING ENGINE — Setup + Subverted Expectation + Razor Timing. Deliver setup within 4 seconds, subvert sharply at the 12-second mark, hit with an unexpected callback.',
    hookStyle:
      "3 detik pertama langsung ke inti lelucon atau format meme (reaksi wajah, situasi canggung). Tanpa perkenalan. Hook = ekspektasi yang akan dipatahkan.",
    hookStyleEn: 'Immediate plunge into absurdity — outrageous facial reaction, iconic sound cue, zero unnecessary introduction.',
    visualGuidance:
      "Energi tinggi: potongan cepat, zoom crash atau push-in cepat ke wajah, reaction close-up, whip pan, static wide untuk kekacauan. Pencahayaan terang merata, komposisi jelas untuk komedi fisik, properti dan ekspresi dilebih-lebihkan.",
    visualGuidanceEn: 'Vibrant high-saturation tones, rapid cuts (1.5-3 seconds per cut), sudden zooms into deadpan faces, crisp sound effects.',
    globalGuidance:
      "Humor relatable dan aman: tanpa SARA, body shaming, seksual, atau merendahkan kelompok atau orang nyata. Jangan memakai figur publik atau meme berhak cipta yang spesifik; buat format meme orisinal. Konteks budaya mengikuti bahasa voiceover.",
    globalGuidanceEn:
      'Fast-paced internet meme tropes: universal slapstick physical comedy, movie trope parodies, expressive smash-cuts, and universally viral relatable punchlines.',
    customDirective: "Punchline di panel 8, reaksi di panel 9. Dialog opsional: maksimal 3 kata, hanya di panel 1, 4, 5, 6, 9 (punchline boleh lewat gerak atau SFX). Teks layar maksimal 3 (caption meme singkat di panel 1, reaksi di panel 9). SFX komedi boleh di kolom audio.",
    suggestedDuration: ['10-15s', '15-30s'],
    exampleIdeas: [
      'Ekspektasi vs Realita: Masak mengikuti tutorial chef vs hasilnya yang bikin sedih',
      'Reaksi beda generasi saat WiFi mati — Boomer vs Milenial vs Gen Z',
      'Meme format: "Orang Indonesia kalau dengar kata diskon" — escalation dari tenang ke chaos',
    ],
    exampleIdeasEn: [
      "Expectation vs Reality: Cooking from a Michelin-star video tutorial vs the actual kitchen disaster",
      "How different generations react when the home Wi-Fi suddenly disconnects for 10 seconds",
      "Meme Format: People trying to leave an event without saying goodbye to anyone"
],
    icon: 'Laugh',
  },

  {
    id: 'social-relationship',
    thumbnailUrl: '/previews/categories/17_kehidupan-sosial-hubungan.png',
    name: 'Kehidupan Sosial & Hubungan',
    nameEn: 'Social Life & Relationships',
    description:
      'Konten tentang dinamika hubungan — pertemanan, pacaran, pernikahan, keluarga, dan interaksi sosial yang emosional dan relatable.',
    descriptionEn: 'Intimate and relatable explorations of friendships, dating, romance, family dynamics, and workplace camaraderie.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'social-romance',
        name: 'Kisah Cinta Pertama, PDKT & Momen Manis',
        nameEn: 'First Love, Crushes & Sweet Milestones',
        description: 'Berbagi payung saat gerimis dan pesan teks yang ragu-ragu dikirim',
        descriptionEn: 'Sharing an umbrella in sudden drizzle and hesitant drafted texts',
      },
      {
        id: 'social-friendship',
        name: 'Solidaritas Persahabatan Sejati',
        nameEn: 'Unshakable Friendship Bonds',
        description: 'Sahabat yang rela datang jam 3 pagi saat motor mogok di pinggir jalan',
        descriptionEn: 'A true pal showing up at 3 AM to tow a broken-down motorbike',
      },
      {
        id: 'social-family',
        name: 'Kehangatan Kasih Sayang Orang Tua & Anak',
        nameEn: 'Parental Love & Generational Warmth',
        description: 'Bapak yang diam-diam menaruh bekal ekstra di dalam tas ransel anaknya',
        descriptionEn: 'A father discreetly tucking an extra packed lunch into his son pack',
      },
      {
        id: 'social-workplace',
        name: 'Dinamika Pertemanan di Lingkungan Kerja',
        nameEn: 'Workplace Friendships & Alliances',
        description: 'Teman seperjuangan yang saling back up saat presentasi sulit',
        descriptionEn: 'Colleagues silently covering for each other during tough client reviews',
      },
      {
        id: 'social-letting-go',
        name: 'Proses Mengikhlaskan & Melepaskan Masa Lalu',
        nameEn: 'Letting Go & Emotional Closure',
        description: 'Momen tersenyum damai saat mengembalikan barang kenangan lama',
        descriptionEn: 'Smiling in peace while letting go of an old keepsake at long last',
      },
    ],
    creativeFramework:
      "Momen kecil yang bermakna: (1) suasana tempat; (2) dua orang atau kelompok diperkenalkan; (3) interaksi ringan; (4-5) dinamika atau ketegangan halus (canggung, rindu, salah paham); (6) momen jujur; (7-8) resolusi hangat atau pahit-manis; (9) gambar penutup emosional yang tenang.",
    creativeFrameworkEn: 'EMOTIONAL RESONANCE MAPPING — Focus on micro-moments of emotional truth that viewers recognize instantly. Juxtapose humor with authentic vulnerability.',
    hookStyle:
      "3 detik pertama menampilkan interaksi dengan emosi yang terbaca (tatapan, tawa pecah, tangan hampir bersentuhan) pada momen yang spesifik. Tanpa establishing panjang.",
    hookStyleEn: 'Open with a deeply relatable sentiment: \'Tag that one friend who...\' or a touching text screenshot that immediately pulls on heartstrings.',
    visualGuidance:
      "Natural-sinematik: medium two-shot, close-up ekspresi, over-the-shoulder, handheld ringan. Cahaya hangat natural (jendela, lampu kafe, golden hour), depth of field lembut, komposisi yang menekankan jarak atau kedekatan antar tokoh.",
    visualGuidanceEn: 'Warm natural lighting, candid framing, medium close-ups on hands, glances, and genuine micro-expressions.',
    globalGuidance:
      "Hubungan manusia yang realistis dan sehat: keluarga, pertemanan, pacaran, rekan kerja dengan norma budaya sesuai bahasa voiceover. Tanpa konten seksual eksplisit, kekerasan, atau stereotip gender yang merendahkan. Jangan memakai orang nyata.",
    globalGuidanceEn:
      'Authentic human connection: cross-cultural friendships, tender multi-generational family bonds, modern romance complexities, and quiet moments of solidarity in bustling cities.',
    customDirective: "Maksimal 2-3 tokoh dengan anchor lengkap. Dialog opsional: maksimal 3 kata di panel 1, 4, 5, 6, 9; keheningan dan tatapan boleh lebih kuat. Teks layar maksimal 2. Akhir tidak harus bahagia, tetapi harus jujur.",
    suggestedDuration: ['15-30s', '30-60s', '1-3min'],
    exampleIdeas: [
      'Perjalanan hubungan dari "siapa sih ini?" di DM Instagram sampai "bismillah, temuin orangtua"',
      'Saat kamu dan sahabat SMA ketemu lagi setelah 10 tahun — semua berubah tapi persahabatan tetap sama',
      'Chat terakhir dari ibu sebelum kamu berangkat merantau vs chat pertama saat kamu sampai',
    ],
    exampleIdeasEn: [
      "The evolution of a relationship: from awkward direct messages to meeting each other family",
      "Reuniting with your high school best friend after a decade — everything changed yet nothing did",
      "The difference between your first corporate job interview vs your fifth year on the job"
],
    icon: 'Heart',
  },

  {
    id: 'challenges-journey',
    thumbnailUrl: '/previews/categories/18_tantangan-perjalanan-pribadi.png',
    name: 'Tantangan & Perjalanan Pribadi',
    nameEn: 'Personal Challenges & Journeys',
    description:
      'Konten motivasi, transformasi diri, tantangan viral, dan dokumentasi perjalanan pribadi yang menginspirasi dan memicu engagement.',
    descriptionEn: 'Inspiring 30-day challenges, physical and mental transformations, creative growth diaries, and resilience chronicles that inspire action.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'challenge-viral',
        name: 'Tantangan Viral 24 Jam Penuh Keseruan',
        nameEn: '24-Hour Viral Endurance Challenge',
        description: 'Tantangan seru mencoba hal baru selama 24 jam berturut-turut',
        descriptionEn: 'Exciting 24-hour sprints testing new endurance or daily constraints',
      },
      {
        id: 'challenge-transformation',
        name: 'Transformasi Kebiasaan & Fisik 30 Hari',
        nameEn: '30-Day Physical & Habit Shift',
        description: 'Perjalanan konsisten dari malas olahraga hingga bisa lari 10K',
        descriptionEn: 'A gritty day-by-day documentation from sedentary to running 10K',
      },
      {
        id: 'challenge-motivation',
        name: 'Perjalanan Menaklukkan Ketakutan Terbesar',
        nameEn: 'Overcoming Deepest Phobias',
        description: 'Kisah memberanikan diri berbicara di depan ribuan orang',
        descriptionEn: 'A nervous student facing the fear of stepping onto a public stage',
      },
      {
        id: 'challenge-zero-budget',
        name: 'Tantangan Bertahan Hidup Nol Rupiah',
        nameEn: 'Zero-Budget City Survival Challenge',
        description: 'Cara makan dan berkeliling kota mengandalkan kreativitas tanpa uang',
        descriptionEn: 'Navigating city transportation and meals purely through resourceful barter',
      },
      {
        id: 'challenge-skill-mastery',
        name: 'Belajar Skill Sulit dari Nol Sampai Mahir',
        nameEn: 'Learning Complex Skill From Scratch',
        description: 'Mendokumentasikan proses belajar piano dari kunci dasar hingga konser kecil',
        descriptionEn: 'Documenting piano practice from stiff beginner scales to an intimate recital',
      },
    ],
    creativeFramework:
      "Perjalanan progres: (1) hook berupa hasil atau momen kunci; (2) titik awal (hari 1); (3) keputusan untuk memulai; (4-5) montase usaha harian dengan jam atau kalender berganti; (6) hari terberat, hampir menyerah; (7-8) kemajuan nyata mulai terlihat; (9) hasil dan refleksi. Perubahan kecil bertahap, bukan transformasi instan.",
    creativeFrameworkEn: 'PROGRESS NARRATIVE — Track growth from vulnerable rock-bottom to triumphant breakthrough. Highlight the messy middle days where most give up.',
    hookStyle:
      "3 detik pertama: kontras awal dan akhir (hari 1 vs hari 30), atau momen tersulit lalu 'rewind' ke awal. Hook = tujuan atau taruhan yang jelas.",
    hookStyleEn: 'Tease the breathtaking final outcome in second one, then flash back to day 1 with: \'I decided to attempt this for 30 days...\'',
    visualGuidance:
      "Dokumenter-sinematik: close-up usaha dengan handheld (keringat, tulisan, tangan), time-lapse jam atau kalender, match cut antar hari dengan lokasi dan sudut yang sama. Cahaya natural pagi di awal dan hangat di akhir; palet makin cerah seiring progres.",
    visualGuidanceEn: 'Split-screen day-1 vs day-30, dynamic on-screen day counter, tempo-building score shifting from melancholy to triumph.',
    globalGuidance:
      "Tantangan yang realistis dan aman (kebiasaan, olahraga ringan, belajar skill, menabung, menulis). Tanpa diet atau olahraga ekstrem, tanpa klaim medis atau hasil tubuh yang tidak realistis, tanpa angka berat badan atau uang yang menyesatkan. Nilai yang dibawa: konsistensi, bukan perfeksionisme.",
    globalGuidanceEn:
      'Compelling personal growth journeys: 30-day fitness milestones, learning new creative crafts from scratch, zero-waste lifestyle shifts, and uplifting solo travel transformations.',
    customDirective: "Satu protagonis. Anchor memuat ciri visual yang hanya berubah halus sesuai progres (postur, ekspresi), bukan perubahan tubuh dramatis. Dialog opsional maksimal 3 kata; voiceover sebagai catatan harian. Teks layar maksimal 3: 'Hari 1', 'Hari N', dan hasil.",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Tantangan 30 hari: belajar membatik dari nol sampai bisa membuat karya sendiri',
      'Perjalanan seorang anak warung kelontong menjadi founder startup — told in 60 seconds',
      'Challenge: hidup dengan Rp50.000/hari selama seminggu di Jakarta — day by day documentation',
    ],
    exampleIdeasEn: [
      "30-Day Mastery Challenge: Learning digital animation from zero to producing a finished short film",
      "From small-town beginner to thriving creative director: an honest 60-second visual diary",
      "The 7-day smartphone detox challenge: What actually happened to my sleep and productivity"
],
    icon: 'Trophy',
  },

  {
    id: 'food-imagination',
    thumbnailUrl: '/previews/categories/19_makanan-imajinasi.png',
    name: 'Makanan & Imajinasi',
    nameEn: 'Culinary Imagination & Food',
    description:
      'Konten food yang kreatif dan imajinatif — bukan sekadar review makanan, tapi eksplorasi kreatif tentang makanan dengan twist AI, animasi, atau konsep unik.',
    descriptionEn: 'Sensory culinary adventures blending mouthwatering food storytelling with creative AI twists, fusion concepts, and culinary lore.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'food-creative',
        name: 'Visual Makanan Sinematik & ASMR Masak',
        nameEn: 'Cinematic Culinary & ASMR Cooking',
        description: 'Minyak mendesis, pisau mencincang daun bawang dengan presisi indah',
        descriptionEn: 'Sizzling hot oil, razor-sharp knife cutting scallions in slow motion',
      },
      {
        id: 'food-story',
        name: 'Kisah Filosofi Resep Warisan Nenek',
        nameEn: 'Heritage Recipe Storytelling',
        description: 'Bumbu rendang yang diaduk 6 jam dengan cerita perjuangan keluarga',
        descriptionEn: 'Rendang spices simmered for 6 hours carrying family generations history',
      },
      {
        id: 'food-fantasy',
        name: 'Makanan Fiksi Anime Menjadi Nyata',
        nameEn: 'Anime Fantasy Dishes Brought to Life',
        description: 'Ramen uap tebal atau daging bakar raksasa gaya animasi Jepang',
        descriptionEn: 'Steaming shio ramen and colossal roasted meat animated with fairy-tale realism',
      },
      {
        id: 'food-street-vs-luxury',
        name: 'Street Food Lokal Disulap Bintang 5',
        nameEn: 'Local Street Food Elevated to Fine Dining',
        description: 'Gorengan tempe mendoan disajikan dengan teknik plating mewah Michelin',
        descriptionEn: 'Modest street fritters styled with avant-garde Michelin star plating',
      },
      {
        id: 'food-ingredient-voice',
        name: 'Suara Hati Bahan Makanan Saat Dimasak',
        nameEn: 'Inner Monologue of Cooking Ingredients',
        description: 'Telur ceplok yang bersorak saat dibalik di atas wajan panas',
        descriptionEn: 'Sunny-side egg celebrating its golden yolk flip over the hot skillet',
      },
    ],
    creativeFramework:
      "Petualangan rasa: (1) hook berupa sajian atau bahan paling menggugah; (2) bahan dan asal-usul atau legenda singkat; (3) persiapan; (4-5) proses memasak dengan tahap kreatif (twist atau fusi); (6) momen sensori puncak (sizzle, uap, tuangan); (7-8) plating; (9) gigitan atau reveal akhir. Ini cerita kuliner, bukan iklan.",
    creativeFrameworkEn: 'SENSORY STORYTELLING — Engage all senses through the screen: sizzling steam, crisp crunches, velvety textures, and golden sauces.',
    hookStyle:
      "3 detik pertama adalah sensori kuat: close-up cairan menetes, uap mengepul, minyak mendesis, potongan renyah. Suara ASMR makanan; tanpa teks kecuali nama hidangan.",
    hookStyleEn: 'Extreme macro ASMR shot of cheese stretching, sauce drizzling, or hot butter sizzling. Visuals that trigger instant cravings.',
    visualGuidance:
      "Macro food photography 85-100mm dengan depth of field tipis; top-down untuk proses, 45 derajat untuk plating. Cahaya hangat samping atau backlight untuk uap dan kilau; warna makanan jenuh namun natural; slow-motion untuk menuang dan memotong.",
    visualGuidanceEn: 'Macro lenses, warm appetizing lighting, overhead flat-lays, slow-motion pours and chops, deep golden tones.',
    globalGuidance:
      "Makanan tampak higienis dan menggugah; teknik dan bahan masuk akal (fusi kreatif tetap bisa dimakan). Hormati budaya kuliner asal dan pantangan (misalnya halal) bila disebut. Jangan memakai logo atau merek restoran kecuali diberikan pengguna. Tanpa ajakan membeli.",
    globalGuidanceEn:
      'Multi-sensory global gastronomy: sizzling wood-fired grills, velvety cheese stretches, aromatic spice grinding, and elegant high-end dessert plating captured in mouth-watering macro 4K.',
    customDirective: "Anchor = hidangan utama (bahan, warna, plating, wadah). Tanpa dialog; voiceover ringan bergaya bercerita. Teks layar maksimal 2: nama hidangan dan asal atau twist-nya.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'AI membayangkan: bagaimana jika semua 34 provinsi di Indonesia membuat versi Nasi Goreng mereka?',
      'Cerita di balik Rendang — perjalanan dari dapur Minangkabau menjadi makanan terenak di dunia',
      'Makanan fusion impossible: Ramen × Bakso × Taco — AI merancang resep dan tampilannya',
    ],
    exampleIdeasEn: [
      "AI imagines: How 20 world cultures would reimagine the classic comfort noodle bowl",
      "The 12-hour journey of slow-simmered artisanal broth from morning market to evening bowl",
      "An impossible culinary crossover: Mexican street taco meets Japanese ramen bar"
],
    icon: 'ChefHat',
  },

  {
    id: 'product-story',
    thumbnailUrl: '/previews/categories/20_cerita-produk-iklan-ai.png',
    name: 'Cerita Produk & Iklan AI',
    nameEn: 'Product Storytelling & AI Commercials',
    description:
      'Konten yang menceritakan produk atau brand dengan cara kreatif dan non-iklan — storytelling yang membuat penonton engage tanpa merasa sedang ditarget iklan.',
    descriptionEn: 'Cinematic product narratives and brand storytelling that captivate audiences organically without feeling like intrusive advertisements.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'product-origin',
        name: 'Kisah Dibalik Layar & Kelahiran Produk',
        nameEn: 'Behind The Scenes & Origin Story',
        description: 'Dari sketsa coretan di serbet kafe hingga diproduksi massal',
        descriptionEn: 'From a rough napkin sketch to precision assembly on production lines',
      },
      {
        id: 'product-creative-ad',
        name: 'Iklan Komersial Sinematik Standar TV',
        nameEn: 'High-Gloss Studio TV Commercial',
        description: 'Pencahayaan studio dramatis menonjolkan kurva produk dan logo premium',
        descriptionEn: 'Studio key lights sweeping across metallic contours and brand emblems',
      },
      {
        id: 'product-comparison',
        name: 'Uji Ketahanan Ekstrem & Pembuktian Mutu',
        nameEn: 'Extreme Durability Test & Proof',
        description: 'Uji jatuh dari ketinggian, tahan air, dan benturan berat',
        descriptionEn: 'Stress tests dropping from heights, submerged in water, and heavy impacts',
      },
      {
        id: 'product-unboxing-dynamic',
        name: 'Unboxing Futuristik Dinamis',
        nameEn: 'Dynamic Futuristic Unboxing',
        description: 'Kotak terbuka melayang dengan partikel cahaya dan detail rapi',
        descriptionEn: 'Package unfolding mid-air with soft lighting and pristine accessory trays',
      },
      {
        id: 'product-problem-solver',
        name: 'Bagaimana Produk Menyelesaikan Masalahmu',
        nameEn: 'Problem-Solver Transformation Story',
        description: 'Kekacauan yang langsung rapi dan tenang begitu produk digunakan',
        descriptionEn: 'Chaotic everyday frustration vanishing into effortless calm with the product',
      },
    ],
    creativeFramework:
      "Cerita dulu, produk kemudian: (1) momen emosional sebagai hook; (2) tokoh dan kebutuhannya; (3) masalah yang halus; (4) produk hadir secara organik (reveal); (5-6) produk beraksi, dua fitur lewat pengalaman, bukan daftar spesifikasi; (7) hidup yang lebih baik; (8) bukti rasa atau hasil; (9) end card berisi nama brand dan tagline singkat.",
    creativeFrameworkEn: 'STEALTH STORYTELLING — The story is the hero, the product is the tool. Hook with a relatable pain point or emotional quest; reveal the product as an organic turning point.',
    hookStyle:
      "3 detik pertama: momen manusiawi atau visual sinematik yang membuat berhenti scroll; produk belum wajib muncul. Boleh teaser siluet atau detail produk di detik 2-3.",
    hookStyleEn: 'Open with a compelling human dilemma or visual spectacle — never a dry product logo. Let viewers get invested in the journey first.',
    visualGuidance:
      "Sinematik komersial: hero shot produk dengan rim light, macro tekstur material, dolly atau slider halus, depth of field tipis. Cahaya lembut studio atau golden hour; komposisi bersih, produk selalu terbaca jelas dan tidak tertutup teks. Selaras dengan palet brand.",
    visualGuidanceEn: 'Commercial-grade rim lighting, slow-motion turntable product spins, high-end color grading, tactile close-ups.',
    globalGuidance:
      "Produk harus sama persis dengan foto atau referensi (bentuk, warna, logo, kemasan); jangan mengubah desain. Bila tanpa foto, buat desain fiktif dan tandai sebagai rancangan. Klaim jujur: tanpa superlatif tak terbukti, tanpa klaim medis atau keuangan, tanpa testimoni atau diskon palsu, tanpa merek pesaing.",
    globalGuidanceEn:
      'World-class product storytelling: bespoke horology craftsmanship, eco-conscious streetwear origins, high-tech engineering reveals, and farm-to-cup specialty coffee journeys with cinematic studio lighting.',
    customDirective: "Arc iklan (hook, problem, reveal, fitur, CTA) hanya berlaku untuk kategori ini. Teks layar maksimal 3, nama brand dan tagline persis seperti input pengguna. Tanpa dialog; voiceover ringan sesuai suara karakter. CTA lembut di panel 9.",
    suggestedDuration: ['15-30s', '30-60s', '1-3min'],
    exampleIdeas: [
      'Cerita: Nenek di Yogyakarta masih membuat batik tulis selama 50 tahun — produk batiknya kini dikirim ke seluruh dunia',
      'AI commercial: Kopi dari petani di Toraja — dari kebun di pegunungan sampai secangkir latte di Jakarta',
      'Perbandingan kreatif: 5 sunscreen lokal Indonesia diuji di bawah terik matahari Bali — siapa yang menang?',
    ],
    exampleIdeasEn: [
      "The story of a third-generation ceramicist whose handcrafted mugs are now shipped across the globe",
      "Cinematic AI Commercial: Single-origin mountain coffee beans journeying from misty highlands to sunrise espresso",
      "Extreme real-world endurance test: Putting an everyday backpack through torrential rain and rugged mountain terrain"
],
    icon: 'ShoppingBag',
  },

  {
    id: 'affiliate-marketing',
    thumbnailUrl: '/previews/categories/21_affiliate-review-produk.png',
    name: 'Affiliate & Review Produk TikTok/Shopee',
    nameEn: 'Affiliate & TikTok/Shopee Reviews',
    description:
      'Format video komersial berkonversi tinggi untuk kreator affiliate: unboxing dramatis, problem-solution instan, demonstrasi uji ketahanan (stress-test), dan trigger keranjang kuning.',
    descriptionEn: 'High-conversion commercial formats for affiliate creators: dramatic unboxings, instant problem-solving demonstrations, and yellow basket triggers.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'affiliate-problem-solution',
        name: 'Solusi Cepat: Dari Frustrasi ke Beres Seketika',
        nameEn: 'Fast Solution: Frustration to Relief',
        description: 'Masalah sehari-hari yang bikin jengkel langsung tuntas dengan alat ini',
        descriptionEn: 'Annoying daily headaches solved within 3 seconds of showing the tool',
      },
      {
        id: 'affiliate-unboxing-firstlook',
        name: 'First Look & Kemasan Estetik Bikin Penasaran',
        nameEn: 'First Look & Aesthetic Packaging',
        description: 'Kamera menyorot detail tekstur dan kepuasan membuka segel pertama',
        descriptionEn: 'Macro focus gliding over tactile packaging and pristine factory seals',
      },
      {
        id: 'affiliate-before-after',
        name: 'Perbandingan Before vs After yang Sangat Terlihat',
        nameEn: 'Stark Before vs After Contrast',
        description: 'Perbedaan dramatis sebelum dan sesudah memakai barang',
        descriptionEn: 'Split-screen or swift wipe revealing undeniable visual improvement',
      },
      {
        id: 'affiliate-honest-worthit',
        name: 'Review Jujur: Beneran Worth It atau Cuma Hype?',
        nameEn: 'Honest Review: Worth It or Pure Hype?',
        description: 'Ulasan transparan kelebihan dan kekurangan nyata tanpa basa-basi',
        descriptionEn: 'Straight-shooting evaluation of real pros and minor caveats',
      },
      {
        id: 'affiliate-top-features',
        name: '3 Alasan Kenapa Barang Ini Wajib Kamu Checkout',
        nameEn: '3 Reasons Why You Must Checkout Today',
        description: 'Sorotan 3 fitur paling berguna yang tidak ada di barang lain sekelasnya',
        descriptionEn: 'Highlighting 3 game-changing features absent in competitor alternatives',
      },
    ],
    creativeFramework:
      "Konversi cepat: (1) hook berupa masalah atau unboxing dramatis; (2) masalah nyata; (3) produk dibuka atau ditunjukkan; (4) demo solusi instan; (5) close-up fitur utama; (6) before vs after atau hasil; (7) kemudahan atau manfaat harian; (8) reaksi puas atau bukti; (9) CTA jelas (cek keranjang atau link) dengan harga atau promo bila diberikan pengguna.",
    creativeFrameworkEn: 'CONVERSION RETENTION ARC — Pain Point Agitation (0-3s) → Product Reveal WOW Factor (3-8s) → Visual Proof / Demo (8-18s) → Objection Handling (18-24s) → Urgent Call to Action (24-30s).',
    hookStyle:
      "Detik 0-1 menangkap perhatian dengan masalah yang dikenali ('Noda ini nggak bisa hilang?') atau unboxing penuh antusias. Produk harus terlihat dalam 3 detik pertama.",
    hookStyleEn: 'Stop-the-scroll warning hook: \'Don\'t check out that viral gadget until you see this test!\' or dramatic visual demonstration of a problem solved in 2 seconds.',
    visualGuidance:
      "Gaya UGC: handheld vertikal, close-up produk, jari menunjuk fitur, demonstrasi dari sudut POV. Cahaya terang natural atau ring light; produk besar di frame dan terbaca; potongan cepat sekitar satu detik per fakta, tanpa dekorasi berlebihan.",
    visualGuidanceEn: 'Studio ring-light illumination, macro focus on materials, dynamic before-and-after split screens, clean lower-third space for affiliate shopping cart buttons.',
    globalGuidance:
      "Review jujur: tunjukkan fungsi nyata; tanpa klaim berlebihan, tanpa klaim penyembuhan atau medis, tanpa testimoni atau ulasan palsu, tanpa logo pesaing. Produk sesuai foto referensi. Bahasa gaul ringan sesuai bahasa voiceover, tetap sopan.",
    globalGuidanceEn:
      'High-converting product demonstration: instant problem-solving stress tests, crystal-clear before-and-after comparisons, tactile unboxings, and transparent benefit-driven hooks optimized for social commerce.',
    customDirective: "Teks layar maksimal 5 item, 6 kata atau kurang: hook, fitur kunci, harga atau promo (hanya jika diberikan pengguna), CTA. CTA platform (misalnya 'Cek keranjang kuning') ditulis dalam bahasa voiceover. Tanpa dialog; voiceover energik namun ringkas.",
    suggestedDuration: ['10-15s', '15-30s', '30-60s'],
    exampleIdeas: [
      'Alat Pel Putar Otomatis: Tes membersihkan tumpahan kopi kental di lantai keramik hanya dalam 5 detik — tanpa tangan kotor!',
      'Tripod Tracking AI Murah: Bikin kreator solo bisa bikin video jalan-jalan dengan angle sinematik tanpa bantuan kameramen',
      'Termos Stainless 24 Jam: Eksperimen memasukkan es batu di cuaca terik 35°C Jakarta — apakah masih beku sampai malam?',
    ],
    exampleIdeasEn: [
      "Automatic Spin Mop: Cleaning a dark coffee spill on white tiles in 5 seconds flat — hands stay completely clean!",
      "Affordable AI Tracking Tripod: Letting solo creators film dynamic walking videos without a camera operator",
      "24-Hour Stainless Steel Flask: Ice water left in a 38°C hot car all afternoon — does it stay frozen?"
],
    icon: 'ShoppingBag',
  },

  // ─────────────────────────────────────────────────────────────
  //  GROUP 5 — How-To & Viral Knowledge (AI Playbook Framework)
  // ─────────────────────────────────────────────────────────────
  {
    id: 'howto-cooking',
    thumbnailUrl: '/previews/categories/22_memasak-resep-viral.png',
    name: 'Memasak & Resep Viral',
    nameEn: 'Cooking & Viral Culinary Hacks',
    description:
      'Tutorial memasak praktis dan resep viral dengan alur 8-shot infografis: dari bahan baku, proses pengolahan, hingga sajian menggoda.',
    descriptionEn: 'Step-by-step culinary tutorials and viral food hacks structured in an 8-panel infographic storyboard.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'cooking-comfort-food',
        name: 'Resep Praktis Cepat Saji (Cheeseburger, Pizza, Kentang Renyah)',
        nameEn: 'Comfort Food Hacks (Burgers, Pizzas, Crispy Fries)',
        description: 'Trik memasak hidangan favorit dengan tekstur sempurna',
        descriptionEn: 'Hacks to achieve restaurant-grade texture at home',
      },
      {
        id: 'cooking-beverage',
        name: 'Kopi & Minuman Segar (Drip Coffee, Mocktail)',
        nameEn: 'Artisanal Coffee & Beverages',
        description: 'Metode seduh kopi presisi dan kreasi minuman segar',
        descriptionEn: 'Precision coffee brewing and refreshing crafted drinks',
      },
      {
        id: 'cooking-street-food',
        name: 'Street Food & Jajanan Populer',
        nameEn: 'Street Food & Trending Snacks',
        description: 'Cara membuat jajanan viral kaki lima dengan bahan rumah tangga',
        descriptionEn: 'Recreating popular street food using accessible home ingredients',
      },
    ],
    creativeFramework:
      "Resep hack yang jelas dan berurutan: hasil jadi yang menggugah, bahan dan alat, lalu langkah kunci (potong, bumbui, olah, masak, sajikan), diakhiri hasil dan satu tips. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — 8-shot precision sequence: 1. Opener -> 2. Preparation -> 3. First Action -> 4. Transformation -> 5. Progress -> 6. Creative Angle -> 7. Final Step -> 8. Final Reveal with tactile key objects and crisp voiceover.',
    hookStyle:
      "3 detik pertama: hasil akhir yang menggugah (keju melar, kulit renyah) dengan teks judul hack. Kejutan teknik: 'nggak nyangka bisa begini'.",
    hookStyleEn: 'Lead with the mouth-watering finished hero shot within second 0-1 paired with bold punchy recipe title text.',
    visualGuidance:
      "Top-down untuk proses (tangan dan talenan), sudut 45 derajat untuk plating, macro untuk tekstur. Cahaya hangat lembut; satu komposisi jelas per langkah dengan bahan utama di tengah; warna segar. Kamera statis atau slow push-in.",
    visualGuidanceEn: 'Warm high-CRI kitchen lighting, macro focus on sizzle and textures, authentic steam, clean infographic borders.',
    globalGuidance:
      "Teknik, takaran, dan suhu masuk akal dan aman; tampilkan penggunaan pisau, api, dan minyak panas dengan benar. Hormati pantangan (halal, alergen) bila disebut; higienis. Gunakan bahan yang lazim di wilayah penonton.",
    globalGuidanceEn: 'Blend globally popular comfort dishes: artisanal sourdough pizzas, precision espresso pours, and sizzling street delicacies with universally accessible ingredients.',
    customDirective: "Anchor = tangan (warna kulit, kuku bersih, lengan baju) ditambah bahan dan alat kunci (jenis, warna, ukuran) yang bentuknya tidak berubah antar panel. Voiceover menyebut langkah dengan singkat. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Make the Perfect Cheeseburger',
      'How to Brew Perfect Drip Coffee',
      'How to Make Crispy French Fries',
    ],
    exampleIdeasEn: [
      'How to Make the Perfect Cheeseburger',
      'How to Brew Perfect Drip Coffee',
      'How to Make Crispy French Fries',
    ],
    icon: 'ChefHat',
  },

  {
    id: 'howto-diy',
    thumbnailUrl: '/previews/categories/23_diy-kerajinan-kreatif.png',
    name: 'DIY & Kerajinan Kreatif',
    nameEn: 'DIY & Creative Crafting',
    description:
      'Panduan langkah demi langkah membuat alat inovatif dan karya kreatif mandiri dari bahan sederhana di sekitar kita.',
    descriptionEn: 'Step-by-step guides for crafting innovative gadgets and creative projects from simple everyday materials.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'diy-cooler-gadget',
        name: 'Alat Pendingin & Pendingin Es Mandiri',
        nameEn: 'DIY Air Coolers & Ice Fan Hacks',
        description: 'Membuat pendingin ruangan ekonomis menggunakan kipas dan kotak es',
        descriptionEn: 'Crafting budget air coolers from plastic containers and portable fans',
      },
      {
        id: 'diy-home-crafts',
        name: 'Dekorasi & Perabot Rumah Kreatif',
        nameEn: 'Home Decor & Functional Crafts',
        description: 'Kreasi dekorasi fungsional dan estetis untuk ruang tamu',
        descriptionEn: 'Aesthetic and functional home decor made by hand',
      },
      {
        id: 'diy-mini-projects',
        name: 'Proyek Mini & Upcycling Barang Bekas',
        nameEn: 'Upcycling & Mini Inventions',
        description: 'Mengubah barang tak terpakai menjadi alat bernilai tinggi',
        descriptionEn: 'Transforming discarded items into useful creative inventions',
      },
    ],
    creativeFramework:
      "Proyek kerajinan dari bahan sehari-hari: hasil jadi beserta fungsinya, bahan dan alat, lalu langkah (potong, rakit, rekat, hias, uji), diakhiri hasil yang dipakai dan tips. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — 8-shot precision sequence: 1. Opener -> 2. Preparation -> 3. First Action -> 4. Transformation -> 5. Progress -> 6. Creative Angle -> 7. Final Step -> 8. Final Reveal.',
    hookStyle:
      "3 detik pertama: tunjukkan gadget atau kerajinan jadi yang sedang berfungsi (lampu menyala, penyangga HP berdiri), lalu mundur ke bahan bekasnya.",
    hookStyleEn: 'Demonstrate the functioning DIY gadget at second zero with bold high-contrast challenge header.',
    visualGuidance:
      "Top-down di meja kerja, close-up tangan dan alat, cahaya terang merata. Warna bahan kontras terhadap alas netral; satu komposisi per langkah; macro pada sambungan atau lem; slow-motion pada momen 'klik'.",
    visualGuidanceEn: 'Clean workbench layout, organized tools, precise macro assembly cuts, high contrast white border infographics.',
    globalGuidance:
      "Bahan murah dan mudah ditemukan (kardus, botol, kayu, kabel). Proyek aman: tanpa solder, listrik tegangan, atau bahan kimia berbahaya; pisau dan gunting dipakai dengan benar. Jangan meniru produk bermerek.",
    globalGuidanceEn: 'Utilize universally available household items: clear storage tubs, USB fans, PVC elbows, craft blades, and zip ties.',
    customDirective: "Anchor = tangan ditambah bahan utama dan alat kunci. Hasil akhir harus benar-benar terlihat dipakai. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Make a DIY Air Cooler with Ice and a Fan',
      'How to Build a Modern Desk Lamp from Scrap Wood',
      'How to Make an Automatic Plant Watering System',
    ],
    exampleIdeasEn: [
      'How to Make a DIY Air Cooler with Ice and a Fan',
      'How to Build a Modern Desk Lamp from Scrap Wood',
      'How to Make an Automatic Plant Watering System',
    ],
    icon: 'Hammer',
  },

  {
    id: 'howto-survival',
    thumbnailUrl: '/previews/categories/24_survival-alam-terbuka.png',
    name: 'Survival & Alam Terbuka',
    nameEn: 'Wilderness Survival & Bushcraft',
    description:
      'Keterampilan bertahan hidup darurat di alam liar: menyalakan api, membuat kompor kaleng, penjernihan air, dan navigasi alam.',
    descriptionEn: 'Emergency outdoor survival skills: primitive fire-starting, tin-can camp stoves, water purification, and bushcraft hacks.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'survival-camp-stove',
        name: 'Kompor Kaleng & Tungku Portabel',
        nameEn: 'Tin Can Stoves & Pocket Furnaces',
        description: 'Membuat kompor api efisien dari kaleng bekas dan ranting kering',
        descriptionEn: 'Building ultra-light biomass stoves using tin cans and dry kindling',
      },
      {
        id: 'survival-fire-craft',
        name: 'Menyalakan Api Darurat Tanpa Korek',
        nameEn: 'Emergency Fire Starting Hacks',
        description: 'Teknik menyalakan api cepat dengan batu api, gesekan, atau baterai',
        descriptionEn: 'Starting robust campfires using ferro rods, friction, or battery sparks',
      },
      {
        id: 'survival-water-shelter',
        name: 'Filter Air Darurat & Tenda Alam',
        nameEn: 'Water Filtration & Emergency Shelters',
        description: 'Menyaring air keruh menjadi layak minum dengan arang dan pasir',
        descriptionEn: 'Purifying wild water using layered sand, charcoal, and stone filtration',
      },
    ],
    creativeFramework:
      "Keterampilan bertahan: hasil berhasil (api menyala atau air jernih), bahan alam dan alat minimal, lalu langkah teknik berurutan, diakhiri hasil dan peringatan keselamatan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — 8-shot precision sequence focusing on outdoor bushcraft and survival readiness.',
    hookStyle:
      "3 detik pertama: momen 'berhasil' (percikan menjadi api, air keruh menjadi jernih) di alam terbuka. Hook: 'kalau tersesat, ini yang kamu butuhkan'.",
    hookStyleEn: 'Ignite viewer interest with vibrant campfire flames or urgent wilderness dilemmas right at second zero.',
    visualGuidance:
      "Dokumenter outdoor: handheld stabil, close-up tangan, macro percikan atau api, wide hutan sebagai konteks. Cahaya natural (golden hour atau teduh), asap dan uap terlihat; palet bumi (hijau, cokelat); sudut rendah pada api.",
    visualGuidanceEn: 'Forest floor setting, dappled canopy sunlight, tactile steel and rough bark textures, photorealistic smoke plume.',
    globalGuidance:
      "Hanya teknik yang aman, legal, dan umum diajarkan; tampilkan kewaspadaan (area aman untuk api, air harus dimasak atau disaring dengan benar, jangan mengonsumsi tanaman liar tak dikenal). Hindari berburu atau jebakan satwa, bahan mudah meledak, dan tindakan merusak alam. Bila metode berbahaya diminta, ganti dengan alternatif aman.",
    globalGuidanceEn: 'Cross-continental wilderness environments: pine groves, rugged trails, and temperate creeks with standard outdoor gear.',
    customDirective: "Anchor = tangan ditambah alat kunci (pisau lipat, kaleng, ferro rod). Panel terakhir wajib menampilkan tips keselamatan singkat. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Build a Mini Campfire Stove from Tin Cans',
      'How to Start a Fire in the Wild with a Ferro Rod',
      'How to Filter Dirty River Water Using Charcoal & Sand',
    ],
    exampleIdeasEn: [
      'How to Build a Mini Campfire Stove from Tin Cans',
      'How to Start a Fire in the Wild with a Ferro Rod',
      'How to Filter Dirty River Water Using Charcoal & Sand',
    ],
    icon: 'Flame',
  },

  {
    id: 'howto-repair',
    thumbnailUrl: '/previews/categories/25_reparasi-perawatan-mandiri.png',
    name: 'Reparasi & Perawatan Mandiri',
    nameEn: 'DIY Repair & Vehicle Detailing',
    description:
      'Panduan merawat dan memperbaiki barang sehari-hari seperti profesional: cuci mobil detailing, menambal dinding, dan perbaikan perabot.',
    descriptionEn: 'Mastering daily repairs and deep-cleaning maintenance: car wash detailing, wall drywall patching, and hardware fixing.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'repair-car-wash',
        name: 'Cuci & Detailing Mobil Seperti Pro',
        nameEn: 'How to Wash a Car Like a Pro',
        description: 'Teknik cuci dua ember, pembersihan velg, dan pengeringan microfiber anti gores',
        descriptionEn: 'Professional car wash workflow: pre-rinse, foam mitts, wheel deep-clean, and microfiber drying',
      },
      {
        id: 'repair-home-drywall',
        name: 'Menambal Lubang Dinding & Cat Ulang',
        nameEn: 'Patching Holes in Drywall & Seamless Paint',
        description: 'Memperbaiki dinding bolong atau retak agar kembali mulus tanpa bekas',
        descriptionEn: 'Repairing drywall punctures with mesh patches, spackle compound, and sanders',
      },
      {
        id: 'repair-tools-knives',
        name: 'Mengasah Pisau Dapur Setajam Silet',
        nameEn: 'Sharpening Kitchen Knives to Razor Edge',
        description: 'Metode mengasah pisau dapur menggunakan batu asah bertingkat',
        descriptionEn: 'Sharpening dull blades with whetstones to slice paper effortlessly',
      },
    ],
    creativeFramework:
      "Perbaikan terstruktur: hasil mulus atau kinclong, alat dan bahan, lalu langkah (persiapan, perbaikan, pelapisan atau finishing, perapian), diakhiri perbandingan before-after dan tips perawatan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — 8-shot repair and transformation arc with satisfying visual progression.',
    hookStyle:
      "3 detik pertama: split cepat dari before rusak ke after mulus (dinding bolong jadi rata, mobil kusam jadi mengilap). Hook: kejutan hasil.",
    hookStyleEn: 'Present the high-contrast dirty vs mirror-shine condition within the opening split second.',
    visualGuidance:
      "Close-up tangan dan alat, sudut 45 derajat pada permukaan. Cahaya raking untuk menonjolkan tekstur dan cacat; macro pada detail; framing konsisten untuk membandingkan sebelum dan sesudah; kamera stabil.",
    visualGuidanceEn: 'Glossy clear-coat reflections, thick snowy car shampoo suds, high-pressure water beads, plush microfiber towels.',
    globalGuidance:
      "Prosedur realistis (dempul, amplas, cat; sabun, clay bar, wax) dengan urutan yang benar; tampilkan APD (sarung tangan, masker, kacamata) saat perlu. Tanpa pekerjaan listrik tegangan tinggi, gas, atau struktur bangunan berisiko. Tanpa merek asli.",
    globalGuidanceEn: 'Modern clean suburban driveway, paved carports, and organized tool sheds recognized worldwide.',
    customDirective: "Anchor = tangan (dan sarung tangan bila dipakai) ditambah objek yang diperbaiki dalam kondisi awal tertentu. Panel 2 memperlihatkan semua alat sekaligus. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Wash a Car Like a Pro',
      'How to Sharpen a Kitchen Knife Like a Chef',
      'How to Patch a Hole in Drywall in 5 Minutes',
    ],
    exampleIdeasEn: [
      'How to Wash a Car Like a Pro',
      'How to Sharpen a Kitchen Knife Like a Chef',
      'How to Patch a Hole in Drywall in 5 Minutes',
    ],
    icon: 'Wrench',
  },

  {
    id: 'howto-home-hacks',
    thumbnailUrl: '/previews/categories/26_home-hacks-trik-rumah-tangga.png',
    name: 'Home Hacks & Trik Rumah Tangga',
    nameEn: 'Home Hacks & Clever Living',
    description:
      'Trik cerdas menghemat waktu dan tenaga di rumah: melipat baju dalam 2 detik, membersihkan kerak membandel, dan trik penyimpanan rapi.',
    descriptionEn: 'Genius time-saving household hacks: 2-second shirt folding, stubborn stain removal, and clutter-free organization.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'home-folding-wardrobe',
        name: 'Melipat Kaos & Baju dalam 2 Detik',
        nameEn: '2-Second T-Shirt Folding Technique',
        description: 'Trik pinch-and-pull melipat pakaian sekejap mata seperti mesin laundry',
        descriptionEn: 'The pinch-and-fold method to fold shirts perfectly in a single motion',
      },
      {
        id: 'home-deep-clearing',
        name: 'Menghilangkan Noda & Kerak Kamar Mandi',
        nameEn: 'Removing Stubborn Stains & Limescale',
        description: 'Ramuan cuka dan baking soda melenyapkan kerak air secara instan',
        descriptionEn: 'Instant stain dissolving using simple eco-friendly baking soda solutions',
      },
      {
        id: 'home-cable-organizing',
        name: 'Manajemen Kabel & Meja Bebas Kusut',
        nameEn: 'Cable Management & Desk Decluttering',
        description: 'Menyembunyikan kabel semrawut agar meja tampak bersih minimalis',
        descriptionEn: 'Hiding cable clutter for a sleek aesthetic minimalist desk',
      },
    ],
    creativeFramework:
      "Hack rumah tangga: hasil rapi atau bersih instan, masalah dan bahan sehari-hari, lalu gerakan cepat yang jelas, diakhiri hasil dan tips agar bisa diulang. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — Rapid, highly repeatable 8-step daily hacks.',
    hookStyle:
      "3 detik pertama: payoff instan (kaos terlipat rapi, noda hilang) dengan teks judul. Hook: 'kenapa baru tahu sekarang'.",
    hookStyleEn: 'Kick off with lightning-fast finger gestures solving a mess in under 2 seconds.',
    visualGuidance:
      "Top-down dan 45 derajat dengan tangan memenuhi frame; gerak dipercepat dengan jelas (speed ramp) dan slow-motion pada gerakan kunci. Cahaya terang dan bersih khas ruang rumah, latar netral, close-up pada hasil.",
    visualGuidanceEn: 'Bright scandinavian interiors, warm wooden tabletops, soft natural morning light, crisp graphic overlays.',
    globalGuidance:
      "Hanya bahan rumah tangga yang aman; dilarang mencampur bahan kimia (misalnya pemutih dengan amonia atau cuka) dan tindakan berbahaya. Lingkungan rumah realistis sesuai budaya penonton (rumah Indonesia bila voiceover ID).",
    globalGuidanceEn: 'Modern urban domestic spaces, modular storage organizers, and clean contemporary lifestyle settings.',
    customDirective: "Anchor = tangan ditambah benda utama (kaos, pakaian, botol) dengan warna dan ukuran tetap. Gerakan harus bisa ditiru di kehidupan nyata. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Fold a T-Shirt in 2 Seconds Flat',
      'How to Remove Tough Stains with Baking Soda',
      'How to Organize Loose Wires on Your Work Desk',
    ],
    exampleIdeasEn: [
      'How to Fold a T-Shirt in 2 Seconds Flat',
      'How to Remove Tough Stains with Baking Soda',
      'How to Organize Loose Wires on Your Work Desk',
    ],
    icon: 'Sparkles',
  },

  {
    id: 'howto-gardening',
    thumbnailUrl: '/previews/categories/27_berkebun-tanaman-hijau.png',
    name: 'Berkebun & Tanaman Hijau',
    nameEn: 'Gardening & Urban Plant Care',
    description:
      'Panduan menumbuhkan tanaman subur dari biji atau stek: menanam daun basil, memperbanyak monstera, dan menyiram tanaman secara efisien.',
    descriptionEn: 'Urban gardening and botanical care: growing fresh basil at home, plant propagation, and soil nutrition hacks.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'garden-basil-herbs',
        name: 'Menanam Daun Basil & Herba di Dapur',
        nameEn: 'Growing Fresh Basil & Kitchen Herbs',
        description: 'Trik menumbuhkan daun basil rimbun dari potongan batang di ambang jendela',
        descriptionEn: 'Sprouting aromatic kitchen herbs on sunny windowsills from stem cuttings',
      },
      {
        id: 'garden-propagation-leaf',
        name: 'Stek Batang & Perbanyakan Tanaman Hias',
        nameEn: 'Houseplant Propagation Secrets',
        description: 'Menumbuhkan akar baru di dalam air sebelum dipindah ke pot tanah',
        descriptionEn: 'Water-rooting tropical houseplant cuttings before potting',
      },
      {
        id: 'garden-natural-fertilizer',
        name: 'Pupuk Alami dari Ampas Kopi & Kulit Pisang',
        nameEn: 'Organic Fertilizer from Kitchen Scraps',
        description: 'Membuat nutrisi tanah organik dari sisa dapur untuk daun hijau berkilau',
        descriptionEn: 'Enriching potting soil with banana peel and spent coffee compost tea',
      },
    ],
    creativeFramework:
      "Tanam dan rawat: tanaman subur, bahan dan alat sederhana, lalu langkah (siapkan media, tanam atau stek, atur air dan cahaya, rawat), diakhiri pertumbuhan dan tips jadwal. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — Organic green life journey in 8 structured instructional shots.',
    hookStyle:
      "3 detik pertama: tanaman hijau segar di balkon atau jendela. Hook: 'dari sisa dapur jadi kebun', atau time-lapse tumbuh.",
    hookStyleEn: 'Close-up of fresh aromatic herb leaves harvested with a crisp tactile sound at second 0.',
    visualGuidance:
      "Cahaya natural pagi yang lembut, nuansa hijau segar. Close-up tangan menyentuh tanah dan akar, macro daun dan tunas, top-down di meja tanam; time-lapse untuk pertumbuhan; kamera stabil.",
    visualGuidanceEn: 'Lush botanical emerald tones, terracotta pots, glistening dew droplets, warm morning sunbeams.',
    globalGuidance:
      "Teknik hortikultura benar (media, drainase, penyiraman); sesuaikan tanaman dengan iklim penonton (tropis untuk ID). Hindari pestisida kimia berbahaya; tanaman beracun hanya bila disebut dan disertai peringatan.",
    globalGuidanceEn: 'Sunlit apartment balconies, modern kitchen herb racks, and urban terrace gardens.',
    customDirective: "Anchor = tangan ditambah tanaman utama (jenis, ukuran daun, warna) dan pot. Hasil akhir menunjukkan pertumbuhan yang masuk akal. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Grow Unlimited Fresh Basil at Home',
      'How to Propagate Houseplants in Water Jars',
      'How to Revive a Dying Houseplant in 3 Days',
    ],
    exampleIdeasEn: [
      'How to Grow Unlimited Fresh Basil at Home',
      'How to Propagate Houseplants in Water Jars',
      'How to Revive a Dying Houseplant in 3 Days',
    ],
    icon: 'Leaf',
  },

  {
    id: 'howto-outdoor',
    thumbnailUrl: '/previews/categories/28_keterampilan-outdoor-petualangan.png',
    name: 'Keterampilan Outdoor & Petualangan',
    nameEn: 'Outdoor Skills & Knot Tying',
    description:
      'Keahlian praktis untuk kemping, hiking, dan tali-temali: simpul tali terkuat, mendirikan hammock, dan orientasi medan.',
    descriptionEn: 'Essential outdoor mastery: tying the strongest camping knots, shelter rigging, and trailcraft fundamentals.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'outdoor-knots-rigging',
        name: 'Simpul Tali Kemping Terkuat & Cepat Lepas',
        nameEn: 'Tie the Strongest Camping Knot',
        description: 'Trik mengikat simpul bowline atau taut-line hitch yang kokoh namun mudah dibuka',
        descriptionEn: 'Tying unbreakable load-bearing knots with rapid-release loops',
      },
      {
        id: 'outdoor-tarp-setup',
        name: 'Mendirikan Tarp & Flysheet Tahan Badai',
        nameEn: 'Stormproof Tarp Pitching in 3 Minutes',
        description: 'Sudut kemiringan terbaik dan pasak kokoh agar terpal tidak roboh diterpa angin',
        descriptionEn: 'Aerodynamic guy-line anchoring and tarp geometry for torrential downpours',
      },
      {
        id: 'outdoor-pack-organization',
        name: 'Packing Ransel Gunung Efisien & Seimbang',
        nameEn: 'Backpack Weight Distribution Mastery',
        description: 'Menata barang berat di dekat punggung agar hiking berjam-jam tidak pegal',
        descriptionEn: 'Ergonomic backpack loading to preserve center of gravity and stamina',
      },
    ],
    creativeFramework:
      "Keterampilan simpul atau shelter: simpul kuat atau tenda berdiri, tali dan perlengkapan, lalu gerakan tali berurutan, diakhiri uji beban dan tips. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — 8-shot practical outdoor skills visualization.',
    hookStyle:
      "3 detik pertama: demo kekuatan hasil (simpul menahan beban, tenda tegak kuat). Hook: 'simpul paling kuat yang wajib kamu tahu'.",
    hookStyleEn: 'Violent tension test on a paracord knot proving zero slippage at second zero.',
    visualGuidance:
      "Close-up tangan dan tali dengan warna kontras terhadap latar; sudut top-down dan sedikit dari samping; macro pada lilitan. Kamera stabil dan gerak lambat agar arah tali terlihat; cahaya natural outdoor dengan bayangan lembut.",
    visualGuidanceEn: 'High-contrast paracord cordage, overhead top-down rope looping shots, weathered wooden post anchors.',
    globalGuidance:
      "Teknik standar dan aman; jalur lilitan tali harus tergambar benar dan konsisten di tiap panel. Jangan menampilkan simpul untuk menyakiti atau menjerat; beban uji aman.",
    globalGuidanceEn: 'International camp settings: lakeside campgrounds, mountain foothills, and pine trailheads.',
    customDirective: "Anchor = tangan ditambah tali (warna, ketebalan, jenis); jalur tali berurutan antar panel. Tiap panel menampilkan satu perubahan posisi tali yang jelas. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Tie the Strongest Camping Knot (Bowline Hitch)',
      'How to Pitch a Tarp Shelter Against High Winds',
      'How to Pack a 50L Hiking Backpack with Zero Back Pain',
    ],
    exampleIdeasEn: [
      'How to Tie the Strongest Camping Knot (Bowline Hitch)',
      'How to Pitch a Tarp Shelter Against High Winds',
      'How to Pack a 50L Hiking Backpack with Zero Back Pain',
    ],
    icon: 'Compass',
  },

  {
    id: 'howto-science',
    thumbnailUrl: '/previews/categories/29_sains-eksperimen-visual.png',
    name: 'Sains & Eksperimen Visual',
    nameEn: 'Science & Visual Experiments',
    description:
      'Eksperimen fisika dan kimia visual yang mencengangkan dan aman: pusaran air mini, visualisasi gelombang suara, dan kepadatan fluida.',
    descriptionEn: 'Mesmerizing visual physics and chemistry demonstrations: vortex bottles, non-newtonian fluid, and refractive optics.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'science-vortex-fluid',
        name: 'Membuat Pusaran Tornado Air dalam Botol',
        nameEn: 'DIY Tornado in a Water Bottle',
        description: 'Hukum fisika fluida dan momentum sudut dengan dua botol dan konektor air',
        descriptionEn: 'Creating stable vortex swirls demonstrating centripetal physics',
      },
      {
        id: 'science-surface-tension',
        name: 'Ketegangan Permukaan & Kembang Api Susu',
        nameEn: 'Surface Tension Color Explosions',
        description: 'Tetesan sabun pada pewarna susu yang memicu ledakan warna instan',
        descriptionEn: 'Soap disrupting liquid surface tension causing dynamic color blooms',
      },
      {
        id: 'science-refraction-optics',
        name: 'Membalik Arah Panah dengan Segelas Air',
        nameEn: 'Light Refraction Optical Illusion',
        description: 'Prinsip lensa cembung air membalik gambar visual di belakangnya',
        descriptionEn: 'Demonstrating optical light bending through cylinder liquid glasses',
      },
    ],
    creativeFramework:
      "Eksperimen visual: payoff memukau (pusaran, fluida yang menahan beban), bahan dan alat, lalu langkah penyiapan hingga reaksi, diakhiri hasil dan penjelasan sains satu kalimat. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — Mind-expanding visual science demonstrations in 8 shots.',
    hookStyle:
      "3 detik pertama: visual fenomena paling memukau (pusaran air, fluida yang berdiri). Hook: 'kok bisa?'.",
    hookStyleEn: 'Visual optical paradox or rapid fluid vortex unfolding at second 0.',
    visualGuidance:
      "Macro dan close-up pada fenomena, slow-motion untuk gerak fluida. Backlight atau cahaya kontras untuk menonjolkan cairan dan refraksi; latar polos gelap atau putih; kamera tripod stabil; warna fluida kontras.",
    visualGuidanceEn: 'Clean white lab counter, crystalline glassware reflections, vibrant liquid dyes, studio backlight edge definition.',
    globalGuidance:
      "Hanya bahan rumah tangga yang aman (air, pewarna makanan, tepung maizena, botol plastik); tanpa bahan kimia berbahaya, api, listrik, campuran gas, atau ledakan. Penjelasan sains harus akurat dan sederhana, tanpa klaim palsu.",
    globalGuidanceEn: 'Universal visual physics and chemistry principles accessible across homes and classrooms globally.',
    customDirective: "Anchor = tangan ditambah wadah dan bahan utama (warna fluida, bentuk botol). Teks penjelasan fenomena di panel terakhir cukup satu istilah. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Create a Miniature Tornado Inside a Water Bottle',
      'How to Reverse Images with a Single Glass of Water',
      'How to Make Slime with Amazing Non-Newtonian Physics',
    ],
    exampleIdeasEn: [
      'How to Create a Miniature Tornado Inside a Water Bottle',
      'How to Reverse Images with a Single Glass of Water',
      'How to Make Slime with Amazing Non-Newtonian Physics',
    ],
    icon: 'Atom',
  },

  {
    id: 'howto-art',
    thumbnailUrl: '/previews/categories/30_seni-ilustrasi-gambar-kreatif.png',
    name: 'Seni, Ilustrasi & Gambar Kreatif',
    nameEn: 'Art, Drawing & Creative Design',
    description:
      'Metode cepat belajar menggambar karakter, gradasi warna cat air, dan tipografi estetis step-by-step.',
    descriptionEn: 'Step-by-step drawing techniques, watercolor blending hacks, and modern creative lettering for beginners.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'art-character-sketch',
        name: 'Menggambar Wajah & Karakter dengan Angka',
        nameEn: 'Drawing Characters from Numbers Hack',
        description: 'Trik menyulap angka sederhana menjadi ilustrasi kartun memikat dalam hitungan detik',
        descriptionEn: 'Transforming simple digits into expressive cartoon characters',
      },
      {
        id: 'art-watercolor-blending',
        name: 'Gradasi Cat Air Basah-ke-Basah Sempurna',
        nameEn: 'Wet-on-Wet Watercolor Gradient Mastery',
        description: 'Pencampuran pigmen warna lembut di atas kertas bertekstur tanpa garis batas keras',
        descriptionEn: 'Seamless pigment blooming on damp cotton paper',
      },
      {
        id: 'art-perspective-room',
        name: 'Menggambar Perspektif 1 Titik Lenyap',
        nameEn: '1-Point Perspective Room Sketch in 60s',
        description: 'Menciptakan ilusi ruang kamar 3 dimensi yang presisi dengan satu penggaris',
        descriptionEn: 'Creating dramatic interior depth using 1-point focal lines',
      },
    ],
    creativeFramework:
      "Tutorial seni: karya akhir, alat dan media, lalu tahap (sketsa, blok warna, gradasi, detail, finishing), diakhiri karya jadi dan tips latihan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — Visual artistic creation broken into 8 seamless progression panels.',
    hookStyle:
      "3 detik pertama: karya jadi yang berkilau atau momen goresan paling memuaskan. Hook: 'pemula pun bisa'.",
    hookStyleEn: 'Rapid marker stroke instantly outlining an intriguing silhouette at second zero.',
    visualGuidance:
      "Top-down meja kerja dengan tangan dan alat terlihat; close-up goresan kuas atau pensil; macro tekstur cat air. Cahaya lembut merata; framing konsisten agar progres karya terlihat; warna cerah dan bersih.",
    visualGuidanceEn: 'Crisp top-down 90-degree camera angle, textured paper fibers, saturated pigment bleeds, steady artist hand flow.',
    globalGuidance:
      "Teknik seni nyata yang bisa ditiru pemula; jangan meniru karya atau karakter berhak cipta atau gaya seniman hidup secara spesifik; alat aman (cat non-toksik). Karya orisinal.",
    globalGuidanceEn: 'Contemporary sunlit art studio, wooden drawing boards, and universal fine art stationery.',
    customDirective: "Anchor = tangan ditambah media (kertas, palet, kuas) dan karya yang berkembang konsisten. Karya harus berkembang jelas antar panel. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Draw a 3D Hole in Paper that Tricks Your Brain',
      'How to Blend Watercolors Without Hard Edges',
      'How to Draw Expressive Eyes in 3 Simple Strokes',
    ],
    exampleIdeasEn: [
      'How to Draw a 3D Hole in Paper that Tricks Your Brain',
      'How to Blend Watercolors Without Hard Edges',
      'How to Draw Expressive Eyes in 3 Simple Strokes',
    ],
    icon: 'Palette',
  },

  {
    id: 'howto-productivity',
    thumbnailUrl: '/previews/categories/31_produktivitas-alur-kerja-efisien.png',
    name: 'Produktivitas & Alur Kerja Efisien',
    nameEn: 'Productivity & Smart Workflows',
    description:
      'Trik efisiensi kerja dan kebiasaan harian: menata meja kerja bebas distraksi, metode time-blocking 25 menit, dan manajemen catatan cepat.',
    descriptionEn: 'High-impact productivity habits: clutter-free desk ergonomics, 25-minute focus intervals, and rapid note-taking workflows.',
    group: 'How-To & Viral Knowledge',
    groupEn: 'How-To & Viral Knowledge',
    subcategories: [
      {
        id: 'productivity-desk-ergonomics',
        name: 'Setup Meja Kerja Minimalis Anti Capek',
        nameEn: 'Ergonomic Minimalist Desk Setup',
        description: 'Mengatur posisi monitor, keyboard, dan lampu agar fokus berjam-jam tanpa sakit leher',
        descriptionEn: 'Optimal monitor eye-level alignment and lighting angles for deep focus',
      },
      {
        id: 'productivity-digital-zen',
        name: 'Merapikan File Komputer dalam 3 Folder Inti',
        nameEn: 'The 3-Folder Desktop Zero System',
        description: 'Trik merapikan desktop komputer berantakan menjadi bersih dan mudah dicari',
        descriptionEn: 'Organizing digital workspaces into Inbox, Archive, and Active projects',
      },
      {
        id: 'productivity-pomodoro-flow',
        name: 'Ritme Fokus 25 Menit Pomodoro Nyata',
        nameEn: 'Real 25-Minute Focus Sprint Setup',
        description: 'Menyingkirkan ponsel dan menyetel timer analog untuk menuntaskan tugas sulit',
        descriptionEn: 'Setting tactile timers and environmental blocks to eliminate micro-distractions',
      },
    ],
    creativeFramework:
      "Rutinitas efisien: hasil (meja rapi, fokus), masalah dan alat, lalu langkah metode (setup, mulai timer 25 menit, catat cepat, istirahat, tinjau), diakhiri hasil dan tips kebiasaan. Pemetaan panel: untuk 8 panel, 1 = hasil jadi (hook), 2 = bahan dan alat, 3-7 = lima langkah berurutan (satu aksi per panel), 8 = hasil dan satu tips. Untuk 9 panel, 1 = hasil jadi, 2 = bahan dan alat, 3-8 = enam langkah, 9 = hasil dan tips.",
    creativeFrameworkEn: 'AI PLAYBOOK 8-PANEL INFOGRAPHIC FLOW — Streamlined modern workflow habits captured in 8 crisp shots.',
    hookStyle:
      "3 detik pertama: kontras meja berantakan ke rapi, atau layar fokus. Hook berupa janji yang jelas ('25 menit, lebih fokus'), tanpa klaim ilmiah palsu.",
    hookStyleEn: 'Snap transition from chaotic desktop clutter to immaculate zen workspace at second zero.',
    visualGuidance:
      "Top-down desk shot, close-up 45 derajat tangan menulis atau mengetik, macro timer. Cahaya natural atau lampu meja hangat, warna netral dengan satu aksen; UI layar bersih; time-lapse perubahan meja; kamera stabil.",
    visualGuidanceEn: 'Minimalist desk aesthetics, directed warm task lighting, tactile mechanical keyboard action, tidy notebook setups.',
    globalGuidance:
      "Metode produktivitas umum (Pomodoro, time-blocking) tanpa klaim ilmiah atau angka palsu; layar tidak menampilkan data pribadi atau merek yang terbaca. Setting kerja realistis sesuai budaya (kos, kantor, WFH).",
    globalGuidanceEn: 'Contemporary remote-work settings, coffee shop study nooks, and ergonomic home offices globally.',
    customDirective: "Anchor = tangan ditambah meja kerja (laptop, buku catatan, timer) yang konsisten. Hindari kesan hustle culture berlebihan. Teks layar: label langkah 4 kata atau kurang di tiap panel bila master prompt mengizinkan lebih dari 3 teks; jika master membatasi 3, pakai judul (panel 1), satu langkah kunci, dan hasil (panel terakhir). Dialog tidak ada.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'How to Set Up a Distraction-Free Desk in 5 Minutes',
      'How to Master the 25-Minute Deep Work Sprint',
      'How to Clean Your Computer Desktop with the 3-Folder Rule',
    ],
    exampleIdeasEn: [
      'How to Set Up a Distraction-Free Desk in 5 Minutes',
      'How to Master the 25-Minute Deep Work Sprint',
      'How to Clean Your Computer Desktop with the 3-Folder Rule',
    ],
    icon: 'CheckCircle',
  },

];


// ─────────────────────────────────────────────────────────────
//  Helper functions
// ─────────────────────────────────────────────────────────────

/** Find a category by its stable id. Returns `undefined` if not found. */
export function getCategoryById(id: string, lang: 'id' | 'en' = 'id'): ContentCategory | undefined {
  const cat = CONTENT_CATEGORIES.find((c) => c.id === id);
  if (!cat) return undefined;
  if (lang === 'en') {
    return {
      ...cat,
      name: cat.nameEn || cat.name,
      description: cat.descriptionEn || cat.description,
      group: cat.groupEn || cat.group,
      subcategories: cat.subcategories.map((s) => ({
        ...s,
        name: s.nameEn || s.name,
        description: s.descriptionEn || s.description,
      })),
      creativeFramework: cat.creativeFrameworkEn || cat.creativeFramework,
      hookStyle: cat.hookStyleEn || cat.hookStyle,
      visualGuidance: cat.visualGuidanceEn || cat.visualGuidance,
      exampleIdeas: cat.exampleIdeasEn && cat.exampleIdeasEn.length > 0 ? cat.exampleIdeasEn : cat.exampleIdeas,
    };
  }
  return cat;
}

/** Return categories with text localized according to language */
export function getLocalizedCategories(lang: 'id' | 'en' = 'id'): ContentCategory[] {
  if (lang === 'id') return CONTENT_CATEGORIES;
  return CONTENT_CATEGORIES.map((cat) => ({
    ...cat,
    name: cat.nameEn || cat.name,
    description: cat.descriptionEn || cat.description,
    group: cat.groupEn || cat.group,
    subcategories: cat.subcategories.map((s) => ({
      ...s,
      name: s.nameEn || s.name,
      description: s.descriptionEn || s.description,
    })),
    creativeFramework: cat.creativeFrameworkEn || cat.creativeFramework,
    hookStyle: cat.hookStyleEn || cat.hookStyle,
    visualGuidance: cat.visualGuidanceEn || cat.visualGuidance,
    exampleIdeas: cat.exampleIdeasEn && cat.exampleIdeasEn.length > 0 ? cat.exampleIdeasEn : cat.exampleIdeas,
  }));
}

/** Return every category that belongs to a given group. */
export function getCategoriesByGroup(group: string, lang: 'id' | 'en' = 'id'): ContentCategory[] {
  const categories = getLocalizedCategories(lang);
  return categories.filter((c) => c.group === group || (c.groupEn && c.groupEn === group));
}

/**
 * Case-insensitive search across category `name` and `description`.
 * Returns all categories whose name OR description contains the query string.
 */
export function searchCategories(query: string, lang: 'id' | 'en' = 'id'): ContentCategory[] {
  const q = query.toLowerCase();
  const categories = getLocalizedCategories(lang);
  return categories.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      (c.nameEn && c.nameEn.toLowerCase().includes(q)) ||
      (c.descriptionEn && c.descriptionEn.toLowerCase().includes(q)),
  );
}
