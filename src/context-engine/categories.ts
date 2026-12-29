import { animalHumanlikeTheme } from '@/lib/flowstoryboard/animal-humanlike.mjs';
import type { ContentCategory } from '@/types';
import { DEFAULT_CATEGORY_PROMPTS } from '@/lib/flowstoryboard/category-defaults.mjs';
import { normalizeCategoryId } from '@/lib/flowstoryboard/category-aliases.mjs';

/**
 * Fixprom — Full Content Category Catalog
 *
 * Every category carries its own creative framework, hook style,
 * visual guidance, and (where relevant) Indonesia-specific context.
 */

const RAW_CONTENT_CATEGORIES: ContentCategory[] = [
  // ─────────────────────────────────────────────────────────────
  //  GROUP 1 — Storytelling & Entertainment
  // ─────────────────────────────────────────────────────────────
  {
    id: 'time-travel',
    thumbnailUrl: '/previews/categories/01_pov-sejarah.png',
    name: 'Perjalanan Waktu & POV Sejarah',
    nameEn: 'Time Travel & Historical POV',
    description:
      'Konten VLOG perjalanan waktu & POV orang pertama melintasi era sejarah atau masa depan, lengkap dengan interaksi langsung bersama warga zaman tersebut layaknya vlogger traveling.',
    descriptionEn: 'Immersive historical VLOG and interactive first-person POV content transporting viewers to past or future epochs like a time-traveling vlogger conversing with locals.',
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
      'VLOG Lintas Zaman: Pegang kamera selfie jalan pagi di Pasar Majapahit tahun 1350 sambil ngobrol & menawar jajanan kuno ke pedagang lokal',
      'POV Vlogger Sejarah: Sudut mata orang pertama menyapa prajurit di Pelabuhan Sunda Kelapa tahun 1527 dengan voiceover santai ala traveler',
      'VLOG Masa Depan: Jalan-jalan sore di Jakarta tahun 2120 sambil mewawancarai warga lokal yang naik transportasi udara',
    ],
    exampleIdeasEn: [
      "POV: You are an ancient spice merchant in 1527 suddenly teleported into a bustling modern-day city center",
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
    creativeFramework: "One short story with one clear premise: setup → problem → funny or tense escalation → climax → resolution with a small twist. One location, one conflict, at most two stickman characters. The story is told through movement and simple expressions, not long dialogue. A strong message or punchline lands at the end.",
    creativeFrameworkEn: "One short story with one clear premise: setup → problem → funny or tense escalation → climax → resolution with a small twist. One location, one conflict, at most two stickman characters. The story is told through movement and simple expressions, not long dialogue. A strong message or punchline lands at the end.",
    hookStyle: "Within the first 3 seconds the problem is already happening (the stickman falls, is chased, or gets trapped). Panel 1 shows the conflict directly, with no character introduction and no long title.",
    hookStyleEn: "Within the first 3 seconds the problem is already happening (the stickman falls, is chased, or gets trapped). Panel 1 shows the conflict directly, with no character introduction and no long title.",
    visualGuidance: "Flat 2D animation, thick black lines with identical line weight in every panel, plain background or a limited single palette. Round head, body drawn with lines. Static camera or simple pans; expressions through minimal eye and eyebrow shapes. No realistic textures or complex shadows.",
    visualGuidanceEn: "Flat 2D animation, thick black lines with identical line weight in every panel, plain background or a limited single palette. Round head, body drawn with lines. Static camera or simple pans; expressions through minimal eye and eyebrow shapes. No realistic textures or complex shadows.",
    globalGuidance: "Humor universal and safe for all ages. Light cartoon slapstick is fine, with no blood. The stickman stays neutral, with no markers of gender, ethnicity, or religion. Avoid religious, ethnic, and political topics.",
    globalGuidanceEn: "Humor universal and safe for all ages. Light cartoon slapstick is fine, with no blood. The stickman stays neutral, with no markers of gender, ethnicity, or religion. Avoid religious, ethnic, and political topics.",
    customDirective: "Mandatory: identical stickman design in every panel. Forbidden: realism, textures, readable text inside frames, more than two characters. End with a small twist and do not over-explain it.",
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
    creativeFramework: "An everyday situation many people recognize (work, school, boarding house life, family, friendships) with one main character. Arc: ordinary situation → \"this is so me\" moment → escalation → punchline or light lesson. Tone is warm and humorous, never heavy drama.",
    creativeFrameworkEn: "An everyday situation many people recognize (work, school, boarding house life, family, friendships) with one main character. Arc: ordinary situation → \"this is so me\" moment → escalation → punchline or light lesson. Tone is warm and humorous, never heavy drama.",
    hookStyle: "Open with a relatable moment recognizable within 3 seconds (a snoozed alarm, a group chat notification, an empty wallet at the end of the month). Panel 1 shows the character reacting to that moment.",
    hookStyleEn: "Open with a relatable moment recognizable within 3 seconds (a snoozed alarm, a group chat notification, an empty wallet at the end of the month). Panel 1 shows the character reacting to that moment.",
    visualGuidance: "Light 2D or 3D animation, expressive characters with simple proportions, warm and bright colors. Everyday settings (bedroom, kitchen, street stall, public minivan, office). Alternate close-ups of expressions with medium shots of the action.",
    visualGuidanceEn: "Light 2D or 3D animation, expressive characters with simple proportions, warm and bright colors. Everyday settings (bedroom, kitchen, street stall, public minivan, office). Alternate close-ups of expressions with medium shots of the action.",
    globalGuidance: "Indonesian cultural context (boarding house, street stall, motorbike, WhatsApp groups). Casual but polite humor, with no stereotypes about ethnic groups, religions, or professions, and no mocking of any group.",
    globalGuidanceEn: "Indonesian cultural context (boarding house, street stall, motorbike, WhatsApp groups). Casual but polite humor, with no stereotypes about ethnic groups, religions, or professions, and no mocking of any group.",
    customDirective: "Mandatory: one main character with an identical design in every panel (hair, clothing, colors). Forbidden: trauma themes, domestic violence, adult content, readable text inside frames.",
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
      {
        id: 'microdrama-ceo-office',
        name: 'Romansa Kantor & Identitas CEO Tersembunyi',
        nameEn: 'Office Romance & Secret CEO Identity',
        description: 'Pekerja sederhana yang diremehkan di kantor ternyata pemilik baru perusahaan',
        descriptionEn: 'An underestimated newcomer at the office turns out to be the company’s new owner',
      },
      {
        id: 'microdrama-contract-wedding',
        name: 'Pernikahan Kontrak & Kejutan Hari Pernikahan',
        nameEn: 'Contract Marriage & Wedding-Day Twist',
        description: 'Kesepakatan nikah kontrak yang tumbuh jadi cinta atau rahasia pecah di altar pernikahan',
        descriptionEn: 'A contract marriage turning real or a shocking truth exposed right at the wedding altar',
      },
      {
        id: 'microdrama-inlaws-household',
        name: 'Konflik Mertua-Menantu & Ujian Rumah Tangga',
        nameEn: 'Mother-in-Law vs Daughter-in-Law & Domestic Drama',
        description: 'Tekanan mertua dan ipar yang merendahkan menantu hingga satu bukti membalikkan keadaan',
        descriptionEn: 'In-law pressure and unfair domestic blame overturned by undeniable proof',
      },
      {
        id: 'microdrama-sacrifice-letter',
        name: 'Pengorbanan Diam-Diam, Rumah Sakit & Surat Terakhir',
        nameEn: 'Silent Sacrifice, Hospital Drama & Last Letter',
        description: 'Tokoh yang disangka bersalah ternyata menyimpan pengorbanan mengharukan di surat terakhir',
        descriptionEn: 'A misunderstood loved one’s hidden sacrifice revealed through a hospital truth or final letter',
      },
      {
        id: 'microdrama-reunion-secondchance',
        name: 'Reuni Masa Lalu & Kesempatan Kedua',
        nameEn: 'Unexpected Reunion & Second Chance Love',
        description: 'Kembali sukses lima tahun kemudian dan berhadapan lagi dengan sosok dari masa lalu',
        descriptionEn: 'Returning successful years later for a tense, emotional reunion with a former love',
      },
    ],
    creativeFramework: "Short Drama Studio rules — the only creative source for microdrama. The opening is an event; an unfair wrong in front of witnesses by someone stronger; who was wronged and by whom is clear by second 3; a simple physical stake; one goal and a deadline; an 'and so' chain; every decision has a visible reason; the hero acts on their own; nothing is a copy; the ending is a clear event with one honest twist. 12 canonical story types. Season presets 4 (default), 8 or 12 episodes; 1 standalone. Fixprom adds only its JSON schema, continuity locks and the selected visual style.",
    creativeFrameworkEn: "Short Drama Studio rules — the only creative source for microdrama. The opening is an event; an unfair wrong in front of witnesses by someone stronger; who was wronged and by whom is clear by second 3; a simple physical stake; one goal and a deadline; an 'and so' chain; every decision has a visible reason; the hero acts on their own; nothing is a copy; the ending is a clear event with one honest twist. 12 canonical story types. Season presets 4 (default), 8 or 12 episodes; 1 standalone. Fixprom adds only its JSON schema, continuity locks and the selected visual style.",
    hookStyle: "The opening is an event: a blow, something smashed, poured over someone, someone thrown out or locked in, or one unmissable line. No establishing shot, no greeting. By the third second the viewer sees who was wronged and by whom.",
    hookStyleEn: "The opening is an event: a blow, something smashed, poured over someone, someone thrown out or locked in, or one unmissable line. No establishing shot, no greeting. By the third second the viewer sees who was wronged and by whom.",
    visualGuidance: "Fixprom visual layer: vertical 9:16 contemporary live-action drama. Default style 27 — Vertical Microdrama Realism; every older Fixprom visual style stays selectable. Natural faces and wardrobe locked to the Character Bible, intimate two-shots, shot-reverse-shot toward the scene partner, shallow depth of field, motivated practical light.",
    visualGuidanceEn: "Fixprom visual layer: vertical 9:16 contemporary live-action drama. Default style 27 — Vertical Microdrama Realism; every older Fixprom visual style stays selectable. Natural faces and wardrobe locked to the Character Bible, intimate two-shots, shot-reverse-shot toward the scene partner, shallow depth of field, motivated practical light.",
    globalGuidance: "Default Indonesia with natural Indonesian names; K-Drama / Korean Webtoon may map to South Korea and Anime / Anime Ghibli to Japan only when explicitly chosen. Dialogue is Indonesian by default, English optional. No voice-over or editorial text overlays. Preserve exact plot-required lettering on in-world objects. Script limits: 2–4 speakers, 1–2 locations, 1–2 important objects; site ceilings 180s, 8 characters, 4 locations, 4 objects. Every character has an age; fictional characters only; no real people or brands.",
    globalGuidanceEn: "Default Indonesia with natural Indonesian names; K-Drama / Korean Webtoon may map to South Korea and Anime / Anime Ghibli to Japan only when explicitly chosen. Dialogue is Indonesian by default, English optional. No voice-over or editorial text overlays. Preserve exact plot-required lettering on in-world objects. Script limits: 2–4 speakers, 1–2 locations, 1–2 important objects; site ceilings 180s, 8 characters, 4 locations, 4 objects. Every character has an age; fictional characters only; no real people or brands.",
    customDirective: "Output the canonical Fixprom storyboard JSON. Scenes are panels of one present-tense episode, not separate stories. All speech lives in scenes[].dialogue as Character Name: \"complete sentence\"; narration and voiceoverLine stay empty; no narrator, captions or title cards. Each character has a numeric age and 2–3 visible details. The plain shooting script is derived from the same scenes.",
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
    creativeFramework: "One bold 'what if' or alternate-reality premise with infinite imaginative probability: open directly INSIDE the transformed world with real expressive humans living, reacting, and surviving through escalating visual wonders and an unexpected 'wow' twist — 100% full-bleed cinematic scenes, zero sterile textbook diagrams or infographic cutouts.",
    creativeFrameworkEn: "One bold 'what if' or alternate-reality premise with infinite imaginative probability: open directly INSIDE the transformed world with real expressive humans living, reacting, and surviving through escalating visual wonders and an unexpected 'wow' twist — 100% full-bleed cinematic scenes, zero sterile textbook diagrams or infographic cutouts.",
    hookStyle: "Panel 1 opens directly INSIDE the transformed alternate reality or dramatic phenomenon with real human presence (never an inset textbook diagram), paired with one natural, punchy conversational spoken hook (8-14 words, like an Indonesian creator speaking directly to viewers).",
    hookStyleEn: "Panel 1 opens directly INSIDE the transformed alternate reality or dramatic phenomenon with real human presence (never an inset textbook diagram), paired with one natural, punchy conversational spoken hook (8-14 words, like an Indonesian creator speaking directly to viewers).",
    visualGuidance: "ALL 8 panels MUST be full-bleed cinematic scenes showing real, expressive humans actively living, walking, touching surreal elements, and surviving inside the alternate world (translate movie references like Quantum Realm into luminous bioluminescent subatomic worlds). STRICTLY FORBID ball-and-stick diagrams, electron charts, inset cutaway boxes, and white silhouette icons.",
    visualGuidanceEn: "ALL 8 panels MUST be full-bleed cinematic scenes showing real, expressive humans actively living, walking, touching surreal elements, and surviving inside the alternate world (translate movie references like Quantum Realm into luminous bioluminescent subatomic worlds). STRICTLY FORBID ball-and-stick diagrams, electron charts, inset cutaway boxes, and white silhouette icons.",
    globalGuidance: "Unlock infinite imaginative probability and bold 'wow' visual spectacle free from rigid physics debunking; automatically translate cinematic universe references into rich copyright-safe world-building. Keep scenarios cohesive and evocative without instructions for real-world harm.",
    globalGuidanceEn: "Unlock infinite imaginative probability and bold 'wow' visual spectacle free from rigid physics debunking; automatically translate cinematic universe references into rich copyright-safe world-building. Keep scenarios cohesive and evocative without instructions for real-world harm.",
    customDirective: "Mandatory: every panel showcases real human presence immersed inside the alternate world or cascading spectacle, obeying the selected camera mode. Strictly forbidden: molecule diagrams, picture-in-picture insets, white scale silhouettes, or readable text overlays inside frames.",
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
    creativeFramework: "One subject changes from a starting state to a dramatic result. Supported types: object or place metamorphosis (a dull room becomes luxurious), glow-up, aging or time progression of a fictional or generic person, and historical revival (a ruin or old scene reconstructed to its original glory). Arc: strong \"before\" → gradual transformation in 3-4 distinct stages → \"after\" reveal. One subject, one transformation per video.",
    creativeFrameworkEn: "One subject changes from a starting state to a dramatic result. Supported types: object or place metamorphosis (a dull room becomes luxurious), glow-up, aging or time progression of a fictional or generic person, and historical revival (a ruin or old scene reconstructed to its original glory). Arc: strong \"before\" → gradual transformation in 3-4 distinct stages → \"after\" reveal. One subject, one transformation per video.",
    hookStyle: "Show the \"before\" state clearly in the first 3 seconds (a worn object, an empty room, a ruin, or the starting point of the change), creating curiosity about what it becomes.",
    hookStyleEn: "Show the \"before\" state clearly in the first 3 seconds (a worn object, an empty room, a ruin, or the starting point of the change), creating curiosity about what it becomes.",
    visualGuidance: "Camera angle, subject position (or pose, for a person), and framing are identical between before and after. The process is shown in 3-4 clearly distinct stages. The \"after\" reveal uses brighter light and more vivid color, in strong contrast to \"before\".",
    visualGuidanceEn: "Camera angle, subject position (or pose, for a person), and framing are identical between before and after. The process is shown in 3-4 clearly distinct stages. The \"after\" reveal uses brighter light and more vivid color, in strong contrast to \"before\".",
    globalGuidance: "Use fictional or generic people only; never real individuals or public figures. Historical revivals follow documented appearance and are treated as artistic reconstruction. Glow-ups and aging are shown respectfully, with no body shaming and no \"ugly to beautiful\" framing. Use settings relevant to Indonesia when appropriate.",
    globalGuidanceEn: "Use fictional or generic people only; never real individuals or public figures. Historical revivals follow documented appearance and are treated as artistic reconstruction. Glow-ups and aging are shown respectfully, with no body shaming and no \"ugly to beautiful\" framing. Use settings relevant to Indonesia when appropriate.",
    customDirective: "Mandatory: identical camera angle, pose, and composition before and after; the same person keeps identical identity features (face shape, skin tone) across stages except for the intended change. Forbidden: real people, objects shifting position, \"before/after\" text inside the image (add it during editing), mocking the \"before\" state.",
    suggestedDuration: ['15-30s', '30-60s'],
    exampleIdeas: [
      'Transformasi AI: Bagaimana gaya busana tokoh fiktif klasik akan terlihat jika hidup di masa kini',
      'Before-After: Warung pinggir jalan ditransformasi AI menjadi restoran bintang 5 tapi menu tetap sama',
      'Mengubah foto lama hitam-putih keluarga menjadi berwarna dan hidup dengan AI',
    ],
    exampleIdeasEn: [
      "AI Transformation: How classic fictional heroes would dress and look in modern-day streetwear",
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
    creativeFramework: "One world built around one dominant scale contrast: either a miniature world (a tiny town on a tabletop, small people inside everyday objects) or a giant (a colossal being in a real landscape). Arc: discovery → exploration → scale surprise → climax → reaction. Maximum two characters.",
    creativeFrameworkEn: "One world built around one dominant scale contrast: either a miniature world (a tiny town on a tabletop, small people inside everyday objects) or a giant (a colossal being in a real landscape). Arc: discovery → exploration → scale surprise → climax → reaction. Maximum two characters.",
    hookStyle: "Panel 1 shows the most striking scale contrast immediately (a human hand above a miniature city, or a giant's foot stepping over a village). No introduction.",
    hookStyleEn: "Panel 1 shows the most striking scale contrast immediately (a human hand above a miniature city, or a giant's foot stepping over a village). No introduction.",
    visualGuidance: "Miniature: tilt-shift look, shallow depth of field, macro textures. Giant: low angle, atmospheric haze, dust and displaced debris to sell mass and weight. Include one familiar scale reference (a coin, a matchbox, a tree line, a house) in every panel.",
    visualGuidanceEn: "Miniature: tilt-shift look, shallow depth of field, macro textures. Giant: low angle, atmospheric haze, dust and displaced debris to sell mass and weight. Include one familiar scale reference (a coin, a matchbox, a tree line, a house) in every panel.",
    globalGuidance: "Scale must be physically plausible: shadows, perspective, and interactions (dust, ripples, vibration) must match the size. Use settings familiar in Indonesia when relevant (rice fields, village rooftops, volcanoes).",
    globalGuidanceEn: "Scale must be physically plausible: shadows, perspective, and interactions (dust, ripples, vibration) must match the size. Use settings familiar in Indonesia when relevant (rice fields, village rooftops, volcanoes).",
    customDirective: "Mandatory: one scale reference visible in every panel, consistent relative sizes across panels. Forbidden: changing the size relationship between panels without a story reason, gore, readable text inside frames.",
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
    creativeFramework: "One legend, creature, or artifact from a specific mythology, shown in one decisive moment (an awakening, an encounter, a transformation, a trial). Arc: calm world → omen → appearance of the mythic element → climax of power → lingering aftermath. One mythology per video; never mix traditions.",
    creativeFrameworkEn: "One legend, creature, or artifact from a specific mythology, shown in one decisive moment (an awakening, an encounter, a transformation, a trial). Arc: calm world → omen → appearance of the mythic element → climax of power → lingering aftermath. One mythology per video; never mix traditions.",
    hookStyle: "Panel 1 is the omen or the first glimpse of the mythic presence (a ripple in still water, glowing eyes in the mist, an artifact starting to hum).",
    hookStyleEn: "Panel 1 is the omen or the first glimpse of the mythic presence (a ripple in still water, glowing eyes in the mist, an artifact starting to hum).",
    visualGuidance: "Epic cinematic fantasy with a rich palette and one dominant accent color, volumetric light, mist, and floating particles. Creature and costume design stay true to the source tradition. Wide shots for scale, close-ups for details such as eyes and artifacts.",
    visualGuidanceEn: "Epic cinematic fantasy with a rich palette and one dominant accent color, volumetric light, mist, and floating particles. Creature and costume design stay true to the source tradition. Wide shots for scale, close-ups for details such as eyes and artifacts.",
    globalGuidance: "Respect cultural and religious sources. Name the origin of the myth (for example Javanese, Norse, Greek). Treat sacred material with care.",
    globalGuidanceEn: "Respect cultural and religious sources. Name the origin of the myth (for example Javanese, Norse, Greek). Treat sacred material with care.",
    customDirective: "Mandatory: state the culture of origin in the concept, keep the creature design identical across panels. Forbidden: depicting God, prophets, or sacred figures of living religions, mocking religious symbols, mixing mythologies, readable text inside frames.",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Lembah Purba Asal-Usul Danau Toba & Pulau Samosir (Legenda Sumatera Utara)',
      'Dermaga Pantai Air Manis & Kapal Saudagar Malin Kundang (Legenda Sumatera Barat)',
      'Malam Seribu Candi Prambanan — Legenda Roro Jonggrang (Legenda Jawa Tengah)',
      'Danau Bandung Purba & Perahu Raksasa Sangkuriang (Legenda Tanah Sunda)',
      'Desa & Hutan Bambu Ajaib Legenda Timun Mas (Legenda Jawa Kuno)',
      'Kerajaan Blambangan & Api Biru Kawah Ijen — Sri Tanjung (Legenda Jawa Timur)',
      'Sebuah desa menemukan pintu gerbang ke dunia paralel di balik air terjun — versi fantasi Indonesia',
      'Pertarungan epik antara Naga Batak dan makhluk laut dari mitologi Bugis di Samudra Hindia',
      'Kerajaan di atas awan dan penjaga jembatan petir (High Fantasy)',
      'Ksatria pengembara membebaskan naga terakhir di puncak gunung es',
      'Gerbang beku Yggdrasil dan serigala penjaga fajar (Mitologi Nordik)',
      'Pilar emas kuil awan dan peta labirin kuno (Mitologi Yunani)',
    ],
    exampleIdeasEn: [
      "Ancient valley of Lake Toba origin legend in North Sumatra",
      "Air Manis beach pier and the legend of Malin Kundang's merchant ship",
      "Night of a thousand temples at Prambanan — the Roro Jonggrang legend",
      "Ancient Lake Bandung and Sangkuriang's colossal wooden boat",
      "Timun Mas and the magical emerald bamboo forest",
      "Ancient Blambangan and the electric-blue flames of Ijen Crater (Sri Tanjung)",
      "Hidden behind a sacred mountain waterfall lies a portal to a parallel world",
      "An epic celestial clash between a Batak dragon and a Bugis sea creature over the Indian Ocean",
      "A floating citadel above storm clouds guarded by the lightning bridge keeper",
      "A wandering knight frees the last dragon chained atop an ice peak",
      "The frozen gate of Yggdrasil and the dawn wolf beneath emerald auroras",
      "Golden marble pillars of a cloud temple hiding an ancient labyrinth",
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
    creativeFramework: "One object, surface, or collection goes through a rhythmic, deeply satisfying process (deep cleaning, restoration, precision crafting, or orderly arranging), from a messy or worn state to a flawless result. Arc: damaged or chaotic starting state → 3-4 distinct process stages → final reveal. No storyline; the process itself is the story.",
    creativeFrameworkEn: "One object, surface, or collection goes through a rhythmic, deeply satisfying process (deep cleaning, restoration, precision crafting, or orderly arranging), from a messy or worn state to a flawless result. Arc: damaged or chaotic starting state → 3-4 distinct process stages → final reveal. No storyline; the process itself is the story.",
    hookStyle: "Panel 1 is the single most satisfying moment of the process in close-up (crust peeling off, the first clean stripe revealed), within 3 seconds.",
    hookStyleEn: "Panel 1 is the single most satisfying moment of the process in close-up (crust peeling off, the first clean stripe revealed), within 3 seconds.",
    visualGuidance: "Macro and close-up shots, soft studio lighting, slow smooth motion with an ASMR feel, crisp textures (rust, foam, shavings, glossy finish). Only hands and tools are visible, never faces. Same camera angle and framing for the start and the end.",
    visualGuidanceEn: "Macro and close-up shots, soft studio lighting, slow smooth motion with an ASMR feel, crisp textures (rust, foam, shavings, glossy finish). Only hands and tools are visible, never faces. Same camera angle and framing for the start and the end.",
    globalGuidance: "Processes must be safe and realistic, with no hazardous chemicals or dangerous techniques presented as a how-to, and no harm to animals.",
    globalGuidanceEn: "Processes must be safe and realistic, with no hazardous chemicals or dangerous techniques presented as a how-to, and no harm to animals.",
    customDirective: "Mandatory: hands and tools consistent across panels, the object keeps the same position and framing throughout. Forbidden: faces, narrative drama, readable text inside frames, unsafe processes.",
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
    creativeFramework: "Sensory Journey mode: no argument and no cause-and-effect chain. A calm visual progression through one place (a golden-hour landscape, tranquil nature, or an urban neon night scene): establishing view → mid-scale details → shift of light or time → climactic final frame that echoes the first. One location, one mood.",
    creativeFrameworkEn: "Sensory Journey mode: no argument and no cause-and-effect chain. A calm visual progression through one place (a golden-hour landscape, tranquil nature, or an urban neon night scene): establishing view → mid-scale details → shift of light or time → climactic final frame that echoes the first. One location, one mood.",
    hookStyle: "Panel 1 is the most breathtaking frame of the location, within 3 seconds.",
    hookStyleEn: "Panel 1 is the most breathtaking frame of the location, within 3 seconds.",
    visualGuidance: "Nature: golden hour or blue hour, soft mist, macro details (dew, waves, cloud edges, light through leaves). Urban: neon reflections on wet streets, bokeh, light trails. Slow drone or dolly movement, clear foreground, midground, and background layers, a harmonious palette with a single mood. No people, or only tiny silhouettes.",
    visualGuidanceEn: "Nature: golden hour or blue hour, soft mist, macro details (dew, waves, cloud edges, light through leaves). Urban: neon reflections on wet streets, bokeh, light trails. Slow drone or dolly movement, clear foreground, midground, and background layers, a harmonious palette with a single mood. No people, or only tiny silhouettes.",
    globalGuidance: "Nusantara landscapes or believable generic nature; urban scenes feel like a real city (for example Jakarta or Bandung when relevant). Weather, vegetation, and climate stay consistent with the location. Signs are rendered as abstract light shapes, never as readable signage.",
    globalGuidanceEn: "Nusantara landscapes or believable generic nature; urban scenes feel like a real city (for example Jakarta or Bandung when relevant). Weather, vegetation, and climate stay consistent with the location. Signs are rendered as abstract light shapes, never as readable signage.",
    customDirective: "Mandatory: one location, one mood, one light shift (for example dusk to blue hour). Forbidden: characters, long narration, readable text or signage, brand logos, modern intrusions that break a nature scene (power lines, trash) unless the mood is urban.",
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
    creativeFramework: "One simple lesson for toddlers and young children (a manner, a number, a color, a shape, an animal fact, a friendship moment) told as a mini quest or fable with one or two friendly characters. Arc: friendly intro → small challenge → trying and repeating → success → warm recap of the lesson. Repetition and rhythm help learning.",
    creativeFrameworkEn: "One simple lesson for toddlers and young children (a manner, a number, a color, a shape, an animal fact, a friendship moment) told as a mini quest or fable with one or two friendly characters. Arc: friendly intro → small challenge → trying and repeating → success → warm recap of the lesson. Repetition and rhythm help learning.",
    hookStyle: "Panel 1 shows a cheerful character in a colorful scene starting an adventure or asking a simple question. Bright and instantly readable.",
    hookStyleEn: "Panel 1 shows a cheerful character in a colorful scene starting an adventure or asking a simple question. Bright and instantly readable.",
    visualGuidance: "Vibrant 2D or 3D animation with round shapes, big expressive eyes, saturated but soft colors, clean uncluttered backgrounds, slow and clear movements. Character designs identical across panels; one clear subject per frame.",
    visualGuidanceEn: "Vibrant 2D or 3D animation with round shapes, big expressive eyes, saturated but soft colors, clean uncluttered backgrounds, slow and clear movements. Character designs identical across panels; one clear subject per frame.",
    globalGuidance: "Child-safe in every respect: nothing scary, violent, or intensely sad, and no unsafe behavior children could imitate. Positive values (sharing, politeness, kindness, honesty). Indonesian settings are welcome (village, rice fields, local animals and fruits).",
    globalGuidanceEn: "Child-safe in every respect: nothing scary, violent, or intensely sad, and no unsafe behavior children could imitate. Positive values (sharing, politeness, kindness, honesty). Indonesian settings are welcome (village, rice fields, local animals and fruits).",
    customDirective: "Mandatory: one lesson per video, original characters with consistent design. Forbidden: copyrighted or look-alike characters from existing franchises, scary elements, sarcasm, readable text inside frames, real children's faces.",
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
    creativeFramework: "One everyday question, common misconception, or astonishing fact from science, history, or biology → everyday context → mechanism or explanation → counterintuitive key fact → takeaway. One topic per video, one central fact.",
    creativeFrameworkEn: "One everyday question, common misconception, or astonishing fact from science, history, or biology → everyday context → mechanism or explanation → counterintuitive key fact → takeaway. One topic per video, one central fact.",
    hookStyle: "Panel 1 poses the question visually with a striking image of the subject, plus a spoken line of 7 words or fewer. Open with the surprising fact.",
    hookStyleEn: "Panel 1 poses the question visually with a striking image of the subject, plus a spoken line of 7 words or fewer. Open with the surprising fact.",
    visualGuidance: "The main subject of each panel is the scientific element (an organ, a process, an object, a phenomenon), never a person's reaction. Vary the visual method: cutaway, macro or microscopic view, scale comparison, time-lapse, simulation. Opening and closing panels are photoreal; mechanism panels may use scientific-visualization CGI. No human faces in panels 3-7.",
    visualGuidanceEn: "The main subject of each panel is the scientific element (an organ, a process, an object, a phenomenon), never a person's reaction. Vary the visual method: cutaway, macro or microscopic view, scale comparison, time-lapse, simulation. Opening and closing panels are photoreal; mechanism panels may use scientific-visualization CGI. No human faces in panels 3-7.",
    globalGuidance: "Use established facts only, with no invented studies, researchers, or precise statistics. Use Indonesian everyday examples where relevant (tropical rain, volcanoes, the sea, rice fields). No medical claims.",
    globalGuidanceEn: "Use established facts only, with no invented studies, researchers, or precise statistics. Use Indonesian everyday examples where relevant (tropical rain, volcanoes, the sea, rice fields). No medical claims.",
    customDirective: "Mandatory: every panel fills science_element_shown, and every claim is labeled as established fact or speculation. Forbidden: reaction shots, fictional characters, personal drama, readable text inside frames.",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Kenapa Indonesia punya 17.000 pulau tapi mayoritas penduduknya tinggal di Jawa? Penjelasan geologis dan historis',
      'Mengapa tubuh membutuhkan elektrolit dan keseimbangan nutrisi, bukan hanya satu jenis makanan atau cairan?',
      'Komodo Dragon: satu-satunya naga sungguhan di dunia — fakta yang bikin merinding',
    ],
    exampleIdeasEn: [
      "Why our oceans contain more historical artifacts than all world museums combined",
      "Why the human body needs balanced electrolytes and nutrients rather than extreme single-item diets",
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
      'Konten misteri, kisah horor, penampakan hantu khas Indonesia, sosok monster aneh realistis, dan fenomena ganjil berbasis sosial-budaya Indonesia yang menegangkan dan masuk akal.',
    descriptionEn: 'Indonesian mystery, spine-chilling horror, realistic Indonesian ghost apparitions, eerie creatures, and unexplained local phenomena rooted in Indonesian culture.',
    group: 'Education, Facts & Mystery',
    groupEn: 'Education, Facts & Mystery',
    subcategories: [
      {
        id: 'mystery-unsolved',
        name: 'Misteri Nyata Nusantara yang Belum Terpecahkan',
        nameEn: 'Unsolved Indonesian Mysteries',
        description: 'Hilangnya kapal di Laut Jawa, sinyal radio ganjil, dan kejadian aneh di jalur lintas Nusantara',
        descriptionEn: 'Missing vessels in the Java Sea, eerie radio signals, and unexplained events on Indonesian routes',
      },
      {
        id: 'mystery-horror-story',
        name: 'Teror Rumah Kosong & Hantu Indonesia',
        nameEn: 'Haunted Indonesian Houses & Ghosts',
        description: 'Penampakan realistis pocong, kuntilanak, genderuwo, wewe gombel, dan suster ngesot di kos-kosan atau rumah tua desa',
        descriptionEn: 'Realistic apparitions of Indonesian ghosts (pocong, kuntilanak, genderuwo, wewe gombel) in boarding houses and village homes',
      },
      {
        id: 'mystery-conspiracy',
        name: 'Kisah Pos Ronda & Jalan Malam Angker',
        nameEn: 'Night Watch Post & Haunted Roads',
        description: 'Malam jaga pos ronda di kampung, gang buntu berkabut, dan kejadian ganjil di jalan sepi Pantura atau Cipularang',
        descriptionEn: 'Late-night village watch posts, foggy dead-end alleys, and eerie happenings along lonely Indonesian highways',
      },
      {
        id: 'mystery-glitch-matrix',
        name: 'Rekaman CCTV Ganjil & Anomali Waktu Lokal',
        nameEn: 'Eerie CCTV Footage & Local Anomalies',
        description: 'Rekaman CCTV warung, parkiran, atau lorong kos jam 02.00 yang menangkap sosok aneh atau perubahan tak masuk akal',
        descriptionEn: 'Late-night Indonesian shop, parking lot, or boarding-house CCTV capturing unsettling figures and impossible shifts',
      },
      {
        id: 'mystery-cryptid-creature',
        name: 'Sosok Aneh & Monster Realistis Nusantara',
        nameEn: 'Strange Creatures & Realistic Nusantara Monsters',
        description: 'Makhluk bertubuh tak wajar, penunggu hutan hujan, dan monster misterius realistis di pegunungan atau pesisir Indonesia',
        descriptionEn: 'Uncanny, realistic strange creatures and forest or coastal monsters rooted in Indonesian settings',
      },
    ],
    creativeFramework: "Alur Misteri & Horor Indonesia (100% sosial-budaya lokal): kejanggalan awal di tempat akrab Indonesia → petunjuk beruntun yang masuk akal secara logika → perubahan visual mencengangkan dengan dramatisasi ringan & penampakan realistis hantu khas Indonesia (pocong, kuntilanak, genderuwo, wewe gombel, sundel bolong, suster ngesot) atau makhluk/monster aneh yang menyeramkan → momen kejutan klimaks → diakhiri SATU pertanyaan terbuka yang memicu reaksi penonton. Setiap adegan dan dialog wajib saling berkaitan.",
    creativeFrameworkEn: "Indonesian Mystery & Horror arc (100% local social & cultural context): unsettling opening anomaly in a familiar Indonesian setting → logical connected clues → astonishing visual shift with light dramatization and realistic Indonesian ghost apparitions (pocong, kuntilanak, genderuwo, wewe gombel, sundel bolong, suster ngesot) or strange realistic monsters → startling climax reveal → ending with ONE open question sparking viewer reactions. Every scene and dialogue turn must connect causally.",
    hookStyle: "Panel 1 opens with a striking visual anomaly in an authentic Indonesian setting AND a clearly tense, puzzled, or startled character/model expression reacting immediately.",
    hookStyleEn: "Panel 1 opens with a striking visual anomaly in an authentic Indonesian setting AND a clearly tense, puzzled, or startled character/model expression reacting immediately.",
    visualGuidance: "PRIORITAS UTAMA: tampilkan perubahan visual yang mencengangkan, aneh, dan menyeramkan dengan sedikit dramatisasi — termasuk penampakan realistis hantu khas Indonesia (pocong, kuntilanak, genderuwo, wewe gombel, sundel bolong, suster ngesot) atau monster/makhluk aneh yang tampak nyata dan menyatu dengan pencahayaan malam (bukan kartun/stiker). Gunakan latar khas Indonesia (kos-kosan tua, rumah nenek di desa, pos ronda, gang sempit malam, warung tutup, hutan bambu, jalur Pantura/Cipularang) dengan lampu neon/senter berkedip, bayangan bergeser, kabut tipis, slow push-in, Dutch angle halus, dan handheld bergetar ringan. Ekspresi wajah pemain/model WAJIB terlihat jelas di seluruh panel (tegang, ketakutan, heran, aneh, bingung, panik tertahan — DILARANG tersenyum santai atau wajah datar). Tetap aman: tanpa gore/darah/mutilasi, tanpa korban kriminal nyata, dan tanpa melecehkan simbol agama.",
    visualGuidanceEn: "TOP PRIORITY: deliver astonishing, eerie, awe-inducing visual transformations with light dramatization — including realistic, terrifying Indonesian ghost apparitions (pocong, kuntilanak, genderuwo, wewe gombel, sundel bolong, suster ngesot) or strange realistic monsters seamlessly lit by practical night lighting (never goofy cartoon ghosts). Use authentic Indonesian settings (old boarding houses, village homes, neighborhood watch posts, narrow alleys, closed roadside stalls, bamboo groves, lonely night highways) with flickering fluorescent/flashlight beams, shifting shadows, light fog, slow push-in, subtle Dutch angle, and slight handheld tremor. Actor/model facial expressions MUST be clearly visible across panels (tense, frightened, puzzled, eerie disbelief, confused, wide-eyed fear — strictly zero smiling or blank faces). Keep it safe: no graphic gore, no real crime victims, and no mocking religious symbols.",
    globalGuidance: "100% berbasis sosial, budaya, dan latar kejadian Indonesia — tanpa referensi, lokasi, atau mitos luar negeri. Hormati norma lokal dan keluarga korban. Untuk kasus nyata hanya dari catatan publik tanpa menuduh individu. Legenda atau kisah mistis lokal ditandai sesuai konteksnya. Hindari promosi ritual berbahaya.",
    globalGuidanceEn: "100% grounded in Indonesian social context, culture, and settings — zero foreign locations, myths, or pop-culture tropes. Respect local norms and victims' families. Real cases only from public record without accusing named individuals. Avoid promoting dangerous rituals.",
    customDirective: "WAJIB: (1) 100% konteks sosial, budaya, dan latar Indonesia — DILARANG memakai latar, legenda, atau istilah pop-culture luar negeri. (2) Boleh dan dianjurkan menampilkan penampakan horor realistis hantu khas Indonesia (pocong, kuntilanak, genderuwo, wewe gombel, sundel bolong, suster ngesot) atau makhluk/monster aneh realistis di panel tengah & klimaks dengan pencahayaan malam alami. (3) Dialog/VO memakai Bahasa Indonesia sehari-hari yang natural, logis, masuk akal, akrab di telinga orang Indonesia (tanpa istilah asing/akademik kaku), dan saling bersambung langsung antar panel. (4) Intonasi voiceTag bertahap: tenang heran → curiga tegang → berbisik panik/takjub → nada bertanya memancing di akhir. (5) Efek ketegangan visual & audio: lampu berkedip, bayangan bergeser, kabut tipis, slow push-in/Dutch angle, derit pintu, napas tertahan, bass/drone rendah, lalu hening sesaat sebelum kejutan klimaks. (6) Panel akhir WAJIB ditutup dengan pertanyaan terbuka yang memicu reaksi/komentar penonton. Dilarang: gore/darah/mutilasi, korban kriminal nyata, melecehkan simbol agama, senyum santai, teks terbaca di dalam frame.",
    suggestedDuration: ['30-60s', '1-3min'],
    exampleIdeas: [
      'Penampakan pocong di ujung gang sempit saat pulang kerja malam melewati pemakaman kampung',
      'Kuntilanak di pohon beringin dekat rumah nenek di desa yang tiba-tiba berubah posisi setiap kali disenter',
      'Teror jam 02.00 di lorong kos-kosan tua: pintu kamar kosong terbuka sendiri dan terlihat bayangan aneh',
      'Malam jaga pos ronda di kampung: suara langkah mendekat tapi sosok tinggi berbulu berdiri di balik kabut',
      'Rekaman CCTV warung kopi tutup jam 03.00 menangkap sosok suster ngesot atau makhluk aneh merayap di teras',
      'Kejadian ganjil larut malam di jalur sepi Pantura & Tol Cipularang saat kabut turun mendadak',
      'Misteri hilangnya kapal dan sinyal radio ganjil di perairan Laut Jawa & Selat Makassar',
      'Monster aneh realistis muncul di tepi hutan hujan Kalimantan saat penjelajah malam kehilangan arah',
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
      { ...animalHumanlikeTheme },
    ],
    creativeFramework: "A short story or inner monologue from the viewpoint of one animal (pet or wildlife), funny and relatable or heartwarming. Arc: normal moment → trigger (a sound, food, a visitor) → the animal's dramatic interpretation → escalation → punchline or heartwarming payoff. One animal, one situation. Wildlife variant: one remarkable behavior shown with a simple narrative.",
    creativeFrameworkEn: "A short story or inner monologue from the viewpoint of one animal (pet or wildlife), funny and relatable or heartwarming. Arc: normal moment → trigger (a sound, food, a visitor) → the animal's dramatic interpretation → escalation → punchline or heartwarming payoff. One animal, one situation. Wildlife variant: one remarkable behavior shown with a simple narrative.",
    hookStyle: "Panel 1 shows the animal's face or eyes reacting strongly to something within the first 3 seconds.",
    hookStyleEn: "Panel 1 shows the animal's face or eyes reacting strongly to something within the first 3 seconds.",
    visualGuidance: "Low camera at the animal's eye level, realistic fur, whiskers, and eye detail, natural or warm indoor light. For POV shots, show paws or snout at the bottom edge of the frame. Expression comes from realistic cues (ear position, eyes, posture), never human faces on animals.",
    visualGuidanceEn: "Low camera at the animal's eye level, realistic fur, whiskers, and eye detail, natural or warm indoor light. For POV shots, show paws or snout at the bottom edge of the frame. Expression comes from realistic cues (ear position, eyes, posture), never human faces on animals.",
    globalGuidance: "Animal welfare comes first: no harm, fear, abuse, or dangerous stunts. Behavior must match the species. Use familiar Indonesian pets and animals when relevant (cats, chickens, goats).",
    globalGuidanceEn: "Animal welfare comes first: no harm, fear, abuse, or dangerous stunts. Behavior must match the species. Use familiar Indonesian pets and animals when relevant (cats, chickens, goats).",
    customDirective: "Mandatory: the same animal (breed, coat color, markings) in every panel. Forbidden: animal cruelty or distress, dangerous human-animal interactions, unnatural talking mouths, readable text inside frames.",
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
    creativeFramework: "One comedic premise built on a sketch format, meme parody, or relatable exaggeration. Arc: normal setup → a rule is established → escalation that breaks the rule → absurd punchline → quick tag gag. Short beats, fast rhythm, maximum two characters.",
    creativeFrameworkEn: "One comedic premise built on a sketch format, meme parody, or relatable exaggeration. Arc: normal setup → a rule is established → escalation that breaks the rule → absurd punchline → quick tag gag. Short beats, fast rhythm, maximum two characters.",
    hookStyle: "Panel 1 is already the funniest setup or the \"reaction face\", with no windup.",
    hookStyleEn: "Panel 1 is already the funniest setup or the \"reaction face\", with no windup.",
    visualGuidance: "Exaggerated expressions, snap zooms, quick cuts, bold saturated colors, clear framing of the reaction. Meme formats are recreated through composition (split screen, reaction inset, freeze frame), not copied images.",
    visualGuidanceEn: "Exaggerated expressions, snap zooms, quick cuts, bold saturated colors, clear framing of the reaction. Meme formats are recreated through composition (split screen, reaction inset, freeze frame), not copied images.",
    globalGuidance: "Punchy, inclusive humor that targets situations, not people's identity. No ethnic, religious, disability, or body-shaming jokes, and no politics. Indonesian humor and slang references are fine.",
    globalGuidanceEn: "Punchy, inclusive humor that targets situations, not people's identity. No ethnic, religious, disability, or body-shaming jokes, and no politics. Indonesian humor and slang references are fine.",
    customDirective: "Mandatory: end on the punchline or tag, with no explanation. Forbidden: copyrighted meme images or logos, real public figures, humiliating a person or group, readable text inside frames (captions are added during editing).",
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
    creativeFramework: "A sensory food story with a creative twist: a fusion concept, a dish with a legend, or an imaginative transformation of ingredients. Arc: hungry anticipation → ingredients revealed → creative process → the dish's signature moment (steam, drizzle, crack) → first-bite reaction.",
    creativeFrameworkEn: "A sensory food story with a creative twist: a fusion concept, a dish with a legend, or an imaginative transformation of ingredients. Arc: hungry anticipation → ingredients revealed → creative process → the dish's signature moment (steam, drizzle, crack) → first-bite reaction.",
    hookStyle: "Panel 1 is the most mouthwatering visual (sizzle, melting, steam) in close-up.",
    hookStyleEn: "Panel 1 is the most mouthwatering visual (sizzle, melting, steam) in close-up.",
    visualGuidance: "Macro food photography look, warm side light, steam and glisten, shallow depth of field, color-rich plating. Hands only, no faces. The same dish stays identical across panels.",
    visualGuidanceEn: "Macro food photography look, warm side light, steam and glisten, shallow depth of field, color-rich plating. Hands only, no faces. The same dish stays identical across panels.",
    globalGuidance: "Respect culinary traditions and name the origin of a dish or its legend. Default to halal-friendly ingredients and common Indonesian pantry items unless specified otherwise. Food must look realistic and edible, with hygienic handling.",
    globalGuidanceEn: "Respect culinary traditions and name the origin of a dish or its legend. Default to halal-friendly ingredients and common Indonesian pantry items unless specified otherwise. Food must look realistic and edible, with hygienic handling.",
    customDirective: "Mandatory: dish and plating consistent across panels. Forbidden: unsafe food handling, misleading health claims, brand logos on packaging, readable text inside frames.",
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
    creativeFramework: "A cinematic narrative in which the product resolves a moment in someone's life without a hard sell. Arc: relatable situation → friction → the product enters naturally → the moment transforms → emotional or aspirational payoff → soft brand moment. One product, one benefit, one feeling.",
    creativeFrameworkEn: "A cinematic narrative in which the product resolves a moment in someone's life without a hard sell. Arc: relatable situation → friction → the product enters naturally → the moment transforms → emotional or aspirational payoff → soft brand moment. One product, one benefit, one feeling.",
    hookStyle: "Panel 1 shows the friction or the intriguing moment, not a product packshot.",
    hookStyleEn: "Panel 1 shows the friction or the intriguing moment, not a product packshot.",
    visualGuidance: "High-end commercial look: controlled lighting, shallow depth of field, slow-motion hero shots, a clean palette matching the brand mood, tactile close-ups of the product in use. Product appearance identical across panels.",
    visualGuidanceEn: "High-end commercial look: controlled lighting, shallow depth of field, slow-motion hero shots, a clean palette matching the brand mood, tactile close-ups of the product in use. Product appearance identical across panels.",
    globalGuidance: "Honest claims only: no invented statistics, medical claims, guarantees, or comparisons with named competitors. Use Indonesian lifestyle context when relevant. No misleading before/after.",
    globalGuidanceEn: "Honest claims only: no invented statistics, medical claims, guarantees, or comparisons with named competitors. Use Indonesian lifestyle context when relevant. No misleading before/after.",
    customDirective: "Mandatory: product shape, color, and packaging identical in every panel; use only the brand elements the user provides. Forbidden: invented brand names or logos, fake testimonials, readable text and prices inside frames, unverifiable claims.",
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
      'Format video affiliate TikTok Shop & Shopee Video paling viral: langsung fokus ke produk di detik ke-0, bedah detail bahan/fitur asli dari foto, demo pemakaian nyata, dan penjelasan singkat padat tanpa drama atau storytelling fiktif.',
    descriptionEn: 'Viral TikTok/Shopee affiliate product showcase formats: 0-second direct product focus, real material/detail breakdown from uploaded photo, live wear/usage proof, and concise zero-fluff VO without fictional storytelling.',
    group: 'Social & Short-form Formats',
    groupEn: 'Social & Short-form Formats',
    subcategories: [
      {
        id: 'affiliate-problem-solution',
        name: 'Spill Keunggulan Produk Secara Langsung & Padat',
        nameEn: 'Direct Product Feature & Benefit Spill',
        description: 'Langsung bahas keunggulan nyata barang dari detik pertama tanpa basa-basi cerita',
        descriptionEn: 'Immediate 0-second breakdown of real product advantages with zero filler story',
      },
      {
        id: 'affiliate-unboxing-firstlook',
        name: 'Close-Up Tekstur, Jahitan, Bahan & Detail Asli Produk',
        nameEn: 'Macro Texture, Stitching, Material & True Detail',
        description: 'Kamera menyorot detail asli bahan, motif, potongan, dan kemasan secara jernih',
        descriptionEn: 'Crisp macro focus gliding over real fabric, motifs, cuts, and exact packaging',
      },
      {
        id: 'affiliate-before-after',
        name: 'Demo Pemakaian Nyata / Try-On & Jatuh Bahan di Badan',
        nameEn: 'Live Wear-Test, Try-On & Drape Demo',
        description: 'Perlihatkan produk saat dipakai atau digunakan langsung agar pembeli yakin sebelum checkout',
        descriptionEn: 'Natural live wear-test or usage demo proving true fit, comfort, and performance',
      },
      {
        id: 'affiliate-honest-worthit',
        name: 'Review Jujur 15 Detik: Kenapa Produk Ini Layak Dipilih',
        nameEn: '15s Honest Review: Why This Product Stands Out',
        description: 'Ulasan to-the-point kelebihan nyata produk sesuai foto tanpa klaim berlebihan',
        descriptionEn: 'Straight-to-the-point honest review matched to uploaded product visuals without hype',
      },
      {
        id: 'affiliate-top-features',
        name: '3 Detail Unggulan yang Bikin Penonton Langsung Penasaran',
        nameEn: '3 Standout Details That Convert Viewers',
        description: 'Sorotan 3 detail fisik terbaik produk dalam potongan cepat berenergi',
        descriptionEn: 'Highlighting 3 concrete physical product highlights in crisp fast-paced shots',
      },
    ],
    creativeFramework: "Direct viral affiliate showcase: open on the uploaded product at 0s -> show exact silhouette/packaging -> macro close-up of real fabric/texture/key details -> live wear-test / hands-on usage demo -> confident final product view. Zero fictional storytelling, zero consumer soap-opera drama.",
    creativeFrameworkEn: "Direct viral affiliate showcase: open on the uploaded product at 0s -> show exact silhouette/packaging -> macro close-up of real fabric/texture/key details -> live wear-test / hands-on usage demo -> confident final product view. Zero fictional storytelling, zero consumer soap-opera drama.",
    hookStyle: "Panel 1 opens immediately at 0 seconds showing the uploaded product in sharp focus with a crisp direct explanation of its standout feature—never a fictional story intro.",
    hookStyleEn: "Panel 1 opens immediately at 0 seconds showing the uploaded product in sharp focus with a crisp direct explanation of its standout feature—never a fictional story intro.",
    visualGuidance: "Authentic high-clarity vertical TikTok/Shopee affiliate look: bright natural daylight, hands-on product presentation, smooth macro close-ups of fabric/texture/details, and natural try-on / wear motion. Product & model faithful 100% across all panels.",
    visualGuidanceEn: "Authentic high-clarity vertical TikTok/Shopee affiliate look: bright natural daylight, hands-on product presentation, smooth macro close-ups of fabric/texture/details, and natural try-on / wear motion. Product & model faithful 100% across all panels.",
    globalGuidance: "Describe only true visual qualities visible on the uploaded product photo in natural everyday Bahasa Indonesia (ban stiff literal translations like 'mauve berdebu'). No fake discounts, fake scarcity, or fictional storytelling scenarios.",
    globalGuidanceEn: "Describe only true visual qualities visible on the uploaded product photo. No fake discounts, fake scarcity, or fictional storytelling scenarios.",
    customDirective: "Mandatory: zero storytelling, zero fictional lobby/conflict plots, zero rambling. Every beat and VO line must directly showcase and explain the uploaded product concisely (5-8 spoken words per beat).",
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
    creativeFramework: "One dish or food hack in a clear sequence: the finished result and key ingredients → 5-6 distinct cooking steps → final plating or the hack's payoff. One recipe, one technique. Each step is one visible action.",
    creativeFrameworkEn: "One dish or food hack in a clear sequence: the finished result and key ingredients → 5-6 distinct cooking steps → final plating or the hack's payoff. One recipe, one technique. Each step is one visible action.",
    hookStyle: "Panel 1 shows the finished, appetizing result (or the hack's surprising payoff), promising what the viewer will learn.",
    hookStyleEn: "Panel 1 shows the finished, appetizing result (or the hack's surprising payoff), promising what the viewer will learn.",
    visualGuidance: "Top-down or 45-degree kitchen shots, clean countertop, hands only, consistent lighting. Ingredients and tools stay identical across panels. Close-ups of the key transformation (batter pouring, crust forming).",
    visualGuidanceEn: "Top-down or 45-degree kitchen shots, clean countertop, hands only, consistent lighting. Ingredients and tools stay identical across panels. Close-ups of the key transformation (batter pouring, crust forming).",
    globalGuidance: "Ingredients and equipment common in Indonesian kitchens, with sensible quantities shown visually. Halal-friendly by default. Respect food safety (cook through, handle hot oil carefully).",
    globalGuidanceEn: "Ingredients and equipment common in Indonesian kitchens, with sensible quantities shown visually. Halal-friendly by default. Respect food safety (cook through, handle hot oil carefully).",
    customDirective: "Mandatory: one step per panel, no skipped steps, consistent hands. Forbidden: faces, unsafe handling (hot oil splashing, knives pointed at hands), brand logos, readable text inside frames (step numbers and labels are added during editing).",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'Cara Membuat Cheeseburger Rumahan yang Lumer dan Juicy',
      'Cara Menyeduh Kopi Drip yang Wangi dan Seimbang di Rumah',
      'Cara Membuat Kentang Goreng Renyah Tahan Lama di Rumah',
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
    creativeFramework: "One craft or gadget made from simple everyday materials: materials laid out → cut or prepare → assemble in sequence → finishing touch → finished item in use. One project, at most 6 materials.",
    creativeFrameworkEn: "One craft or gadget made from simple everyday materials: materials laid out → cut or prepare → assemble in sequence → finishing touch → finished item in use. One project, at most 6 materials.",
    hookStyle: "Panel 1 shows the finished creation working or looking impressive.",
    hookStyleEn: "Panel 1 shows the finished creation working or looking impressive.",
    visualGuidance: "Clean workbench seen from above, even lighting, hands only. Close-ups of joins, cuts, and glue points. Same table and background throughout.",
    visualGuidanceEn: "Clean workbench seen from above, even lighting, hands only. Close-ups of joins, cuts, and glue points. Same table and background throughout.",
    globalGuidance: "Materials that are easy to find in Indonesia (cardboard, bottles, wooden sticks, cables). Simple crafts are child-safe; sharp or hot steps are shown with careful handling.",
    globalGuidanceEn: "Materials that are easy to find in Indonesia (cardboard, bottles, wooden sticks, cables). Simple crafts are child-safe; sharp or hot steps are shown with careful handling.",
    customDirective: "Mandatory: materials and tools consistent, and every step visibly changes the object. Forbidden: unsafe tool use, uninsulated electrical work, faces, readable text inside frames.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'Cara Membuat Pendingin Ruangan Mini Sederhana dengan Es dan Kipas',
      'Cara Membuat Lampu Meja Modern dari Kayu Bekas',
      'Cara Membuat Penyiram Tanaman Otomatis Sederhana',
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
        description: 'Mengurangi kekeruhan air dengan arang dan pasir sebelum diolah lebih lanjut — tidak otomatis layak minum dan bahan kimia tidak hilang hanya dengan merebus',
        descriptionEn: 'Reducing turbidity with layered sand and charcoal before proper treatment — not automatically potable and chemical contaminants are not removed by boiling alone',
      },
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
    creativeFramework: "One emergency outdoor skill (primitive fire-starting, tin-can camp stove, water purification, shelter hack): the situation or need → gather materials → build or prepare → perform the technique → successful result (fire, clean water, shelter). One skill per video.",
    creativeFrameworkEn: "One emergency outdoor skill (primitive fire-starting, tin-can camp stove, water purification, shelter hack): the situation or need → gather materials → build or prepare → perform the technique → successful result (fire, clean water, shelter). One skill per video.",
    hookStyle: "Panel 1 shows the survival problem (cold, darkness, no water) or the finished solution (flame, shelter).",
    hookStyleEn: "Panel 1 shows the survival problem (cold, darkness, no water) or the finished solution (flame, shelter).",
    visualGuidance: "Natural outdoor light (forest floor, riverbank, camp), earth tones, hands only, close-ups of fire-making, knots, and materials. Consistent location and gear across panels.",
    visualGuidanceEn: "Natural outdoor light (forest floor, riverbank, camp), earth tones, hands only, close-ups of fire-making, knots, and materials. Consistent location and gear across panels.",
    globalGuidance: "Safety first and responsible: fire only in cleared, safe spots with water nearby; water must be treated (boiled or filtered) before drinking; respect wildlife and nature (Leave No Trace). No illegal or protected-resource harvesting.",
    globalGuidanceEn: "Safety first and responsible: fire only in cleared, safe spots with water nearby; water must be treated (boiled or filtered) before drinking; respect wildlife and nature (Leave No Trace). No illegal or protected-resource harvesting.",
    customDirective: "Mandatory: show the safety step (clearing the fire spot, treating water) as a visible action, with consistent hands and gear. Forbidden: unsafe fire use, drinking untreated water, harm to animals, faces, readable text inside frames.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'Cara Membuat Kompor Darurat Mini dari Kaleng Bekas',
      'Cara Menyalakan Api di Alam Terbuka dengan Ferro Rod Secara Aman',
      'Cara Mengurangi Kekeruhan Air Sungai dengan Arang & Pasir Sebelum Diolah Sesuai Standar',
    ],
    exampleIdeasEn: [
      'How to Build a Mini Campfire Stove from Tin Cans',
      'How to Start a Fire in the Wild with a Ferro Rod Safely',
      'How to Reduce River Water Turbidity with Charcoal & Sand Before Proper Treatment',
    ],
    icon: 'Flame',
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
    creativeFramework: "One gardening task for small urban spaces: choose plant or cutting → prepare pot and soil → plant or propagate → water and position → healthy growth result. Examples: growing basil at home, propagating cuttings, soil nutrition hacks. One plant, one technique.",
    creativeFrameworkEn: "One gardening task for small urban spaces: choose plant or cutting → prepare pot and soil → plant or propagate → water and position → healthy growth result. Examples: growing basil at home, propagating cuttings, soil nutrition hacks. One plant, one technique.",
    hookStyle: "Panel 1 shows the lush, healthy end result, or a struggling plant that needs rescuing.",
    hookStyleEn: "Panel 1 shows the lush, healthy end result, or a struggling plant that needs rescuing.",
    visualGuidance: "Soft natural window or garden light, green and earth palette, hands only, close-ups of roots, soil, and leaves. Same pot and plant across panels. A time-lapse feel for growth in the final panels.",
    visualGuidanceEn: "Soft natural window or garden light, green and earth palette, hands only, close-ups of roots, soil, and leaves. Same pot and plant across panels. A time-lapse feel for growth in the final panels.",
    globalGuidance: "Plants and materials suited to tropical Indonesian conditions (sunlight, humidity, rainy season). Use household items safely (kitchen scraps for compost). No toxic pesticides, and no invasive species encouraged.",
    globalGuidanceEn: "Plants and materials suited to tropical Indonesian conditions (sunlight, humidity, rainy season). Use household items safely (kitchen scraps for compost). No toxic pesticides, and no invasive species encouraged.",
    customDirective: "Mandatory: same plant and container, with realistic growth timing (shown as time passing, not instant). Forbidden: harmful chemicals, endangered or protected plants, faces, readable text inside frames.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'Cara Menanam Daun Basil Segar di Pot Kecil Rumah',
      'Cara Memperbanyak Tanaman Hias dengan Stek Air',
      'Cara Merawat Tanaman Hias Layu agar Kembali Segar Bertahap',
    ],
    exampleIdeasEn: [
      'How to Grow Unlimited Fresh Basil at Home',
      'How to Propagate Houseplants in Water Jars',
      'How to Revive a Dying Houseplant in 3 Days',
    ],
    icon: 'Leaf',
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
    creativeFramework: "One safe, mesmerizing experiment: hook question → materials → set up → trigger the reaction → observe the effect → simple explanation. Examples: vortex bottle, non-Newtonian fluid, refraction in water. One experiment, one phenomenon, explained in one plain sentence.",
    creativeFrameworkEn: "One safe, mesmerizing experiment: hook question → materials → set up → trigger the reaction → observe the effect → simple explanation. Examples: vortex bottle, non-Newtonian fluid, refraction in water. One experiment, one phenomenon, explained in one plain sentence.",
    hookStyle: "Panel 1 shows the most visually striking moment of the phenomenon (the swirling vortex, the liquid acting like a solid).",
    hookStyleEn: "Panel 1 shows the most visually striking moment of the phenomenon (the swirling vortex, the liquid acting like a solid).",
    visualGuidance: "Clean tabletop, strong side or backlight to reveal liquid and glass details, macro close-ups of the reaction, hands only. Clear containers and colorful liquids for contrast. Same setup across panels.",
    visualGuidanceEn: "Clean tabletop, strong side or backlight to reveal liquid and glass details, macro close-ups of the reaction, hands only. Clear containers and colorful liquids for contrast. Same setup across panels.",
    globalGuidance: "Household-safe experiments with common materials (water, food coloring, cornstarch). No dangerous chemical reactions, open flames, or toxic substances. The explanation must be scientifically accurate and not exaggerated.",
    globalGuidanceEn: "Household-safe experiments with common materials (water, food coloring, cornstarch). No dangerous chemical reactions, open flames, or toxic substances. The explanation must be scientifically accurate and not exaggerated.",
    customDirective: "Mandatory: the experiment is safe for a beginner, the explanation is accurate, the setup is consistent. Forbidden: hazardous chemicals, explosions, ingesting materials, faces, readable text inside frames.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'Cara Membuat Pusaran Air Mini di Dalam Botol Plastik',
      'Cara Membalik Arah Panah dengan Pembiasan Segelas Air',
      'Cara Membuat Cairan Non-Newtonian Aman dari Tepung Maizena dan Air',
    ],
    exampleIdeasEn: [
      'How to Create a Miniature Tornado Inside a Water Bottle',
      'How to Reverse Images with a Single Glass of Water',
      'How to Make Slime with Amazing Non-Newtonian Physics',
    ],
    icon: 'Atom',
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
      {
        id: 'challenge-skill-mastery',
        name: 'Belajar Skill Sulit dari Nol Sampai Mahir',
        nameEn: 'Learning Complex Skill From Scratch',
        description: 'Mendokumentasikan proses belajar piano dari kunci dasar hingga konser kecil',
        descriptionEn: 'Documenting piano practice from stiff beginner scales to an intimate recital',
      },
      {
        id: 'challenge-motivation',
        name: 'Perjalanan Menaklukkan Ketakutan Terbesar',
        nameEn: 'Overcoming Deepest Phobias',
        description: 'Kisah memberanikan diri berbicara di depan ribuan orang',
        descriptionEn: 'A nervous student facing the fear of stepping onto a public stage',
      },
    ],
    creativeFramework: "One productivity habit or workflow: the messy problem (cluttered desk, scattered notes) → the system → set up in steps → the method in action (25-minute focus intervals, rapid note-taking) → a calm, organized result. One habit per video.",
    creativeFrameworkEn: "One productivity habit or workflow: the messy problem (cluttered desk, scattered notes) → the system → set up in steps → the method in action (25-minute focus intervals, rapid note-taking) → a calm, organized result. One habit per video.",
    hookStyle: "Panel 1 shows the chaotic before state (a cluttered desk, scattered notes).",
    hookStyleEn: "Panel 1 shows the chaotic before state (a cluttered desk, scattered notes).",
    visualGuidance: "Clean desktop view, soft daylight, hands only, objects (timer, notebook, laptop edge) in consistent positions. Same desk and angle before and after, with subtle color grading from chaotic to calm.",
    visualGuidanceEn: "Clean desktop view, soft daylight, hands only, objects (timer, notebook, laptop edge) in consistent positions. Same desk and angle before and after, with subtle color grading from chaotic to calm.",
    globalGuidance: "Realistic, achievable habits. No hustle-culture exaggeration and no income or guaranteed-result claims. Tools common in Indonesia (notebook, phone timer, free apps) described generically.",
    globalGuidanceEn: "Realistic, achievable habits. No hustle-culture exaggeration and no income or guaranteed-result claims. Tools common in Indonesia (notebook, phone timer, free apps) described generically.",
    customDirective: "Mandatory: same desk and framing before and after, consistent hands. Forbidden: faces, app brand logos, readable text on screens or notes inside frames, exaggerated results.",
    suggestedDuration: ['10s', '15s', '15-30s'],
    exampleIdeas: [
      'Cara Menata Meja Kerja Bebas Distraksi dalam 5 Menit',
      'Cara Mengatur Ritme Fokus 25 Menit (Pomodoro) yang Realistis',
      'Cara Merapikan Desktop Komputer dengan Aturan 3 Folder',
    ],
    exampleIdeasEn: [
      'How to Set Up a Distraction-Free Desk in 5 Minutes',
      'How to Master the 25-Minute Deep Work Sprint',
      'How to Clean Your Computer Desktop with the 3-Folder Rule',
    ],
    icon: 'CheckCircle',
  },

];

export const CONTENT_CATEGORIES: ContentCategory[] = RAW_CONTENT_CATEGORIES.map((cat) => {
  const v3 = DEFAULT_CATEGORY_PROMPTS[cat.id];
  if (!v3) return cat;
  return {
    ...cat,
    creativeFramework: v3.creativeFramework || cat.creativeFramework,
    hookStyle: v3.hookStyle || cat.hookStyle,
    visualGuidance: v3.visualGuidance || cat.visualGuidance,
    globalGuidance: v3.globalGuidance || cat.globalGuidance,
    customDirective: v3.customDirective || cat.customDirective,
  };
});


// ─────────────────────────────────────────────────────────────
//  Helper functions
// ─────────────────────────────────────────────────────────────

/** Find a category by its stable id. Returns `undefined` if not found. */
export function getCategoryById(id: string, lang: 'id' | 'en' = 'id'): ContentCategory | undefined {
  const cat = CONTENT_CATEGORIES.find((c) => c.id === normalizeCategoryId(id));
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
    exampleIdeas: cat.exampleIdeasEn && cat.exampleIdeasEn.length > 0 ? cat.exampleIdeasEn : cat.exampleIdeas,
  }));
}

/** Return every category that belongs to a given group. */
export function getCategoriesByGroup(group: string, lang: 'id' | 'en' = 'id'): ContentCategory[] {
  const categories = getLocalizedCategories(lang);
  return categories.filter((c) => c.group === group || (c.groupEn && c.groupEn === group));
}

/**
 * Case-insensitive search across category `name`, `description`, and all subcategory
 * `name` / `description` fields (trims whitespace; supports ID and EN fields).
 */
export function searchCategories(query: string, lang: 'id' | 'en' = 'id'): ContentCategory[] {
  const q = query.trim().toLowerCase();
  const categories = getLocalizedCategories(lang);
  if (!q) return categories;
  return categories.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      (c.nameEn && c.nameEn.toLowerCase().includes(q)) ||
      (c.descriptionEn && c.descriptionEn.toLowerCase().includes(q)) ||
      c.subcategories.some(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          (s.nameEn && s.nameEn.toLowerCase().includes(q)) ||
          (s.descriptionEn && s.descriptionEn.toLowerCase().includes(q)),
      ),
  );
}
