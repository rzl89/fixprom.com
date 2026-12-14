/**
 * Fixprom — Authoritative 31-Category Viral & High-Engagement Prompt Matrix (v3.0 — YouTube Shorts, TikTok & Reels Edition)
 *
 * Engineered around real-world short-form creator formats (Historical Selfie Vlog, Interactive First-Person POV Vlogger,
 * Animated Relatable Storytime, Talking Pet Vlog, 3D Visual Simulation Explainer, Tiny Workers Crew, Honest UGC Spill,
 * and Outcome-First Cheat-Sheet Tutorials) + strict continuity locks for AI Image & Video Generators.
 */

export const CAMERA_PERSPECTIVE_MODES = [
  'auto',
  'vlog_host',
  'first_person_pov',
  'cinematic_third_person',
];

export function normalizeCameraMode(rawMode = '') {
  const clean = String(rawMode || '').trim().toLowerCase();
  if (
    clean === 'vlog_host' ||
    clean === 'vlog' ||
    clean === 'selfie_vlog'
  ) {
    return 'vlog_host';
  }
  if (
    clean === 'first_person_pov' ||
    clean === 'pov' ||
    clean === 'pov_vlogger'
  ) {
    return 'first_person_pov';
  }
  if (
    clean === 'cinematic_third_person' ||
    clean === 'cinematic' ||
    clean === 'third_person'
  ) {
    return 'cinematic_third_person';
  }
  return 'auto';
}

/**
 * Builds mandatory camera framing, vlogger interaction, and voiceover/dialogue perspective rules
 * for both Idea Generation (Bahasa Indonesia) and Storyboard Compilation (English execution prompts).
 */
export function buildCameraModeDirective({
  cameraMode = 'auto',
  categoryId = '',
  dialogLanguage = 'indonesian',
  stage = 'ideas', // 'ideas' | 'storyboard'
} = {}) {
  const mode = normalizeCameraMode(cameraMode);
  const cat = String(categoryId || '').trim();
  const isSilent = dialogLanguage === 'none';
  if (cat.trim().toLowerCase() === 'what-if') {
    return stage === 'ideas'
      ? `=== WHAT-IF EXPLANATORY CAMERA & VISUAL RULES ===
- Use neutral explanatory coverage rather than a user-selected camera persona: clear establishing views, close-up details, comparisons, and mechanism views where useful.
- Keep the image focused on the premise, the relevant object/phenomenon, and its immediate consequence. Do not force a vlog host, selfie framing, first-person POV hands, or character-to-camera interaction.
- Choose the clearest visual angle for each explanatory beat; visual clarity takes priority over cinematic spectacle.
=== END WHAT-IF EXPLANATORY CAMERA RULES ===`
      : `=== WHAT-IF EXPLANATORY VISUAL COVERAGE ===
- Use neutral third-person explanatory coverage: clear establishing views, concise detail shots, side-by-side comparisons, and mechanism/cutaway views only when useful to explain the causal chain.
- Do not use selfie-vlog framing, first-person POV hands, direct-to-camera host performance, or forced character interaction.
- Every shot must explain the specific premise or one direct consequence; prioritize legibility and continuity over spectacle.
=== END WHAT-IF EXPLANATORY VISUAL COVERAGE ===`;
  }

  if (mode === 'vlog_host') {
    return stage === 'ideas'
      ? `=== MODE KAMERA & INTERAKSI WAJIB: VLOG HOST ON-CAMERA (SELFIE / HANDHELD VLOGGER) ===
- Konsep visual WAJIB berformat VLOG TRAVELER / KREATOR ON-CAMERA seperti tren viral TikTok & YouTube Shorts.
- Karakter utama / model tampil langsung di depan kamera (memegang kamera selfie setinggi bahu/lengan atau handheld gimbal walk-and-talk) menyusuri lokasi dan menyapa penonton secara santai.
- INTERAKSI DUA ARAH WAJIB: Karakter utama vlogger HARUS berinteraksi langsung (mengajak ngobrol, bertanya penasaran, bercanda, menawar, atau bereaksi spontan) dengan karakter/warga/subjek lain di lokasi yang dikunjungi layaknya vlogger traveling sungguhan!
${isSilent ? '- Karena user memilih tanpa suara, tampilkan interaksi vlogger lewat gestur ekspresif ke kamera & warga sekitar.' : '- Sertakan dialog lisan vlogger & respons singkat karakter di lokasi dalam pratinjau panel.'}
=== AKHIR MODE VLOG ===`
      : `=== MANDATORY CAMERA & ACTING MODE: ON-CAMERA VLOG HOST (SELFIE / HANDHELD VLOGGER) ===
- Every panel's English visual prompt ("imagePrompt", "videoPrompt", "imagePromptJson.panels[].description", "videoPromptJson.timeline[].action") MUST use authentic handheld vlog framing: selfie-angle arm's-length wide lens (20-24mm) or dynamic handheld follow-vlog framing where the main host/protagonist is visible on-camera walking through the scene and speaking expressively toward the camera lens.
- MANDATORY LOCAL INTERACTION: In middle and climax panels, the main vlogger host MUST physically interact, converse, gesture, or react face-to-face with local characters/subjects in that environment (who also glance at the vlog camera naturally like in a real street/travel vlog).
- Keep the main vlogger's face, hairstyle, and outfit 100% consistent across all panels (unless adaptive era wardrobe is active). NEVER hide the vlogger's face in this mode!
${isSilent ? '' : '- Spoken lines MUST sound like a natural, energetic travel/lifestyle vlogger speaking directly to viewers and bantering with characters on location.'}
=== END VLOG MODE ===`;
  }

  if (mode === 'first_person_pov') {
    return stage === 'ideas'
      ? `=== MODE KAMERA & INTERAKSI WAJIB: FIRST-PERSON POV VLOGGER (SUDUT MATA ORANG PERTAMA INTERAKTIF) ===
- Konsep visual WAJIB diambil 100% dari sudut pandang mata orang pertama (First-Person Eye-Level POV — penonton melihat langsung dari mata si kreator/penjelajah, dengan tangan/lengan sesekali terlihat menunjuk, menyentuh, atau menerima sesuatu).
- VOICEOVER & INTERAKSI ORANG PERTAMA ALA VLOGGER: ${isSilent ? 'Gunakan bahasa tubuh tangan POV & tatapan mata lawan bicara langsung ke lensa kamera.' : 'WAJIB menyertakan voiceover / ucapan orang pertama ("Aku / Gue / Guys...") layaknya vlogger traveling yang mengomentari suasana sekitar DAN mengajak bicara langsung karakter/model di lokasi tersebut, sementara karakter di lokasi menoleh menatap lurus ke lensa kamera untuk merespons!'}
=== AKHIR MODE POV ===`
      : `=== MANDATORY CAMERA & ACTING MODE: INTERACTIVE FIRST-PERSON POV VLOGGER ===
- Every panel's English visual prompt ("imagePrompt", "videoPrompt", "imagePromptJson.panels[].description", "videoPromptJson.timeline[].action") MUST strictly use True First-Person Eye-Level POV (18-24mm lens from the protagonist's own eyes; protagonist's hands/forearms enter the lower frame naturally when pointing, holding, or greeting—NEVER show the POV owner's face in third-person).
- DIRECT EYE-CONTACT INTERACTION: Local characters/models in the scene MUST look directly into the camera lens (eye-contact with the viewer) and react/respond as the first-person vlogger approaches and speaks to them!
${isSilent ? '' : '- Voiceover & spoken lines MUST be written in engaging First-Person Vlogger perspective ("Aku / Gue / Guys..." in Indonesian or selected language), actively narrating what they see and talking directly to the characters in front of the lens.'}
=== END POV MODE ===`;
  }

  if (mode === 'cinematic_third_person') {
    return stage === 'ideas'
      ? `=== MODE KAMERA WAJIB: SINEMATIK ORANG KETIGA (MULTI-ANGLE STORYTELLING) ===
- WAJIB memakai penceritaan kamera sinematik orang ketiga (kombinasi wide establishing, medium two-shot, dramatic close-up ekspresi, dan over-the-shoulder).
- DILARANG menggeser menjadi kamera selfie VLOG atau tangan First-Person POV — patuhi penuh pilihan kamera sinematik orang ketiga ini!`
      : `=== MANDATORY CAMERA MODE: THIRD-PERSON CINEMATIC MULTI-ANGLE (HARD OVERRIDE) ===
- Strictly use classic third-person cinema framing (wide, medium, dramatic close-up, over-the-shoulder) with motivated lighting and smooth dolly/tracking camera moves. NEVER override into selfie-stick vlog framing or first-person disembodied POV hands!
=== END CINEMATIC MODE ===`;
  }

  // mode === 'auto': Category-intelligent viral defaults!
  if (cat === 'time-travel') {
    return stage === 'ideas'
      ? `=== MODE OTOMATIS KATEGORI TIME TRAVEL (FLEKSIBEL SESUAI DESKRIPSI USER) ===
- JANGAN membuat konsep klise "tangan menyentuh cermin/jam lalu portal cahaya berubah tanpa interaksi"!
- Pilih format kamera paling kuat yang SELALU patuh pada subjek & deskripsi yang diketik user:
  1. [MODE VLOG LINTAS ZAMAN]: Karakter utama / model tampil memegang kamera selfie/handheld sebagai vlogger modern yang jalan-jalan di era tersebut dan berinteraksi langsung dengan tokoh/warga lokal.
  2. [MODE FIRST-PERSON POV VLOGGER]: Kamera menjadi mata orang pertama dengan voiceover interaktif ("Guys, barusan gue...") yang mengajak ngobrol atau bereaksi langsung ke subjek depan lensa.
  3. [MODE SINEMATIK ORANG KETIGA]: Jika deskripsi user atau kekuatan dramanya lebih cocok difilmkan secara sinematik (wide epic, tracking shot, dramatic close-up), gunakan penceritaan kamera orang ketiga penuh — jangan memaksakan format selfie/POV jika tidak cocok dengan cerita user!
- Bila menghasilkan lebih dari 1 ide dan user tidak mengunci format kamera tertentu, boleh memvariasikan VLOG, POV Interaktif, atau Sinematik Orang Ketiga.
=== AKHIR PANDUAN TIME TRAVEL ===`
      : `=== AUTO VIRAL FORMAT FOR TIME TRAVEL (VLOG, INTERACTIVE POV, OR CINEMATIC THIRD-PERSON) ===
- Match the camera perspective established in the selected idea & user description:
  • If the idea is a VLOG ("vlog", "selfie", on-camera host/character): shoot as an authentic handheld selfie/walk-and-talk travel vlog (20-24mm wide) where the protagonist is visible on-camera interacting face-to-face with characters in that world.
  • If the idea is First-Person POV ("POV"): shoot strictly from eye-level first-person perspective (hands/sleeves visible at bottom edge) with active first-person vlogger speech interacting directly with subjects looking into the lens.
  • If the idea is Cinematic Third-Person: shoot with epic multi-angle third-person cinema framing (wide establishing, dynamic tracking, expressive close-ups) without forcing handheld selfie or POV hands.
=== END TIME TRAVEL FORMAT ===`;
  }

  if (cat === 'pov-experience') {
    return stage === 'ideas'
      ? `=== MODE OTOMATIS PENGALAMAN POV (INTERACTIVE FIRST-PERSON POV) ===
- Wajib dari sudut mata orang pertama (First-Person POV) di mana pemilik POV mengalami situasi secara langsung dan berinteraksi aktif (lewat suara/voiceover orang pertama ala vlogger/pelaku maupun reaksi karakter di depan kamera yang menatap lurus ke lensa).
=== AKHIR PANDUAN POV ===`
      : `=== AUTO FORMAT FOR POV EXPERIENCE ===
- Strictly maintain First-Person Eye-Level POV across all panels; characters in the environment look directly into the camera lens when speaking or reacting to the viewer, paired with natural first-person voiceover/dialogue unless voiceover is disabled.
=== END POV FORMAT ===`;
  }

  if (cat === 'affiliate-marketing' || cat === 'product-story') {
    return stage === 'ideas'
      ? `=== MODE KAMERA OTOMATIS KATEGORI KOMERSIAL & AFFILIATE (${cat}) ===
- ${
          cat === 'affiliate-marketing'
            ? 'Gunakan kombinasi format UGC Creator Handheld On-Camera (kreator bicara jujur ke kamera layaknya review TikTok Shop) dipadu cut-away POV tangan saat mencoba produk dari dekat (macro).'
            : 'Gunakan sinematografi iklan produk dinamis: perpaduan medium shot ekspresi masalah/kepuasan talent, macro extreme close-up tekstur/fitur produk, dan lifestyle shot pemakaian nyata.'
        }
=== AKHIR PANDUAN KAMERA ===`
      : `=== AUTO CAMERA FORMAT FOR COMMERCIAL / AFFILIATE (${cat}) ===
- ${
          cat === 'affiliate-marketing'
            ? 'Combine authentic handheld smartphone UGC creator framing on speaking beats with crisp first-person hands-on macro product demonstration shots.'
            : 'Combine polished commercial talent framing, crisp 100mm macro product hero angles, and natural lifestyle demonstration shots.'
        }
=== END CAMERA FORMAT ===`;
  }

  if (cat === 'satisfying-restoration' || cat.startsWith('howto-') || cat === 'food-imagination') {
    return stage === 'ideas'
      ? `=== MODE KAMERA OTOMATIS TUTORIAL, KULINER & RESTORASI (${cat}) ===
- Utamakan sudut pandang praktikal ber-retensi tinggi: kombinasi First-Person Hands POV (tangan bekerja langsung di meja/dapur), Overhead Flat-Lay (alat & bahan tertata rapi), serta Macro Close-Up tajam pada momen transformasi/tekstur objek${isSilent ? ' (fokus visual murni & ASMR benda).' : ' (disertai sapaan/tips instruktur yang ringkas).'}
=== AKHIR PANDUAN KAMERA ===`
      : `=== AUTO CAMERA FORMAT FOR HOW-TO, CULINARY & RESTORATION (${cat}) ===
- Prioritize clear instructional camera angles across the 8 panels: Hero Outcome Shot (Panel 1), Overhead Flat-Lay of tools/ingredients (Panel 2), First-Person Workbench/Kitchen Hands POV and 100mm Macro Close-Ups on key physical transformations (Panels 3-7), and Clean Final Reveal Shot (Panel 8).
=== END CAMERA FORMAT ===`;
  }

  if (cat === 'challenges-journey' || cat === 'comedy-meme' || cat === 'animal-pet') {
    return stage === 'ideas'
      ? `=== MODE KAMERA OTOMATIS SOSIAL, KOMEDI & VLOG HARIAN (${cat}) ===
- ${
          cat === 'animal-pet'
            ? 'Gunakan sudut kamera sejajar mata hewan peliharaan (eye-level pet cam / paw-selfie vlog) yang menangkap ekspresi menggemaskan dan interaksi dekat dengan pemiliknya.'
            : 'Variasikan antara gaya VLOG Handheld spontan on-camera dan sudut kamera observasional candid jarak dekat agar reaksi komedi atau progres tantangan terasa jujur dan organik.'
        }
=== AKHIR PANDUAN KAMERA ===`
      : `=== AUTO CAMERA FORMAT FOR SOCIAL, PET & CANDID VLOG (${cat}) ===
- ${
          cat === 'animal-pet'
            ? 'Use low eye-level pet perspective and intimate handheld companion framing that highlights authentic animal facial expressions, head tilts, and owner interaction.'
            : 'Use candid smartphone/handheld vlog framing and punchy medium/close-up reaction cuts for maximum short-form relatability.'
        }
=== END CAMERA FORMAT ===`;
  }

  return stage === 'ideas'
    ? `=== MODE KAMERA OTOMATIS SESUAI KATEGORI (${cat || 'storytelling'}) ===
- Pilih sudut kamera sinematik atau interaktif paling efektif untuk kategori ini (variasikan wide establishing, medium two-shot interaksi, dan close-up ekspresi/detail krusial secara dinamis dari Panel 1 hingga Panel akhir).
=== AKHIR PANDUAN KAMERA ===`
    : `=== AUTO CAMERA FORMAT FOR CATEGORY (${cat || 'storytelling'}) ===
- Apply dynamic multi-angle visual storytelling tailored to "${cat || 'storytelling'}": pair crisp establishing composition on Panel 1 with expressive medium/close-up reaction, detail shots on middle beats, and a visually decisive closing frame.
=== END CAMERA FORMAT ===`;
}

export const DEFAULT_CATEGORY_PROMPTS = {
  "time-travel": {
    "creativeFramework": "Alur 'Vlogger & POV Penjelajah Lintas Zaman' (adaptif 8/9 panel): Pilih salah satu dari 2 format paling viral di TikTok & YouTube Shorts—(A) VLOG LINTAS ZAMAN (karakter utama/model memegang kamera selfie handheld jalan-jalan di era sejarah/masa depan) atau (B) FIRST-PERSON POV VLOGGER (kamera menjadi mata orang pertama dengan voiceover ala vlogger). (Panel 1) Langsung mendarat & berjalan di keramaian lokasi era target sambil menyapa penonton; (Panel 2) Tunjukkan detail mencolok zaman itu (pasar kuno, prajurit, uang kuno, atau kota masa depan); (Panel 3-4) Interaksi langsung & ngobrol santai layaknya travel vlogger dengan warga/pedagang/tokoh lokal di tempat tersebut; (Panel Tengah / Re-Hook detik 8-12) Kejadian tak terduga, aturan unik zaman itu, atau reaksi kaget warga lokal terhadap pertanyaan/gaya bicara si vlogger; (Panel Klimaks) Momen peristiwa ikonik era tersebut terjadi tepat di belakang/depan mereka; (Panel Akhir) Punchline penutup vlogger saat harus buru-buru pindah waktu atau loop mulus ke Panel 1.",
    "hookStyle": "0-3 detik Viral Historical Vlog/POV Hook: Buka langsung di tengah lokasi era sejarah tanpa intro portal lambat! Pada mode VLOG, vlogger menghadap kamera selfie sambil menunjuk latar spektakuler di belakangnya ('Guys, pagi ini gue nyasar di Pelabuhan Sunda Kelapa tahun 1527...'); pada mode POV, mata kamera langsung mendekati warga/aktivitas zaman itu dengan voiceover orang pertama yang penasaran.",
    "visualGuidance": "Jika mode VLOG: kamera handheld selfie arm's-length (20-24mm wide) dengan guncangan langkah kaki organik, wajah & ekspresi karakter utama/model konsisten penuh saat bicara ke kamera lalu memutar/menggeser frame saat ngobrol dengan warga lokal. Jika mode POV: kamera setinggi mata orang pertama (eye-level POV), tangan terlihat menunjuk/menerima barang kuno, dan warga lokal menatap langsung ke lensa kamera saat diajak bicara. Pencahayaan realistis sesuai era (matahari pagi berdebu, obor pasar kuno, atau neon masa depan).",
    "globalGuidance": "Riset detail sejarah & budaya secara hidup dan autentik (Pasar Majapahit 1350, Sunda Kelapa 1527, Batavia 1920, Pompeii 79 M, Mesir Kuno, Era Dinosaurus, atau Jakarta 2120): pakaian warga, makanan jalanan kuno, mata uang, dan arsitektur akurat. Gunakan warga lokal anonim yang ekspresif & ramah/heran diajak ngobrol—jangan memakai wajah tokoh politik/agama nyata dan hindari kekerasan berdarah.",
    "customDirective": "WAJIB INTERAKTIF LAYAKNYA TRAVEL VLOGGER: Baik mode VLOG (wajah vlogger tampil di layar) maupun mode POV (voiceover orang pertama 'Gue/Aku'), karakter utama harus mengomentari suasana & berinteraksi dua arah dengan orang-orang di zaman tersebut—bukan sekadar diam menyentuh benda! Jika foto model IMAGE_A diunggah, kunci identitas wajahnya 100% sebagai sang vlogger penjelajah waktu. Engagement Trigger: sisipkan 1 kebiasaan/fakta unik di zaman itu saat ngobrol dengan warga lokal agar kolom komentar ramai berdiskusi sejarah.",
    "negativePrompt": "anachronistic modern objects, modern skyscrapers or modern cars in ancient historical background, watermark text banners, speech bubbles, garbled subtitles, distorted hands, extra limbs, gore, graphic blood"
  },
  "stickman": {
    "creativeFramework": "Alur 'Pantomim Stickman Ekspresif Tanpa Dialog' (adaptif 8/9 panel): Cerita visual 100% tanpa ucapan lisan atau narator—pesan cerita dan komedinya terbaca langsung dari ekspresi mata/mulut, sikap tubuh, tingkah laku konyol, dan rangkaian kejadian nyata yang langsung bisa ditebak penonton secara tersirat! (Panel 1) Stickman langsung mengalami kejadian ngeselin/absurd atau pamer sikap percaya diri berlebih; (Panel 2-3) Tingkah laku akal-akalan atau perilaku sok jago yang mengundang senyum; (Panel Tengah / Re-Hook detik 8-12) Situasi berbalik 180 derajat atau rahasia terbongkar lewat kejadian fisik tak terduga; (Panel 6-7) Eskalasi bahasa tubuh ekstrem, panik berkeringat dingin, mata melotot, atau kekacauan berantai; (Panel Akhir) Ekspresi deadpan pasrah atau karma kocak yang langsung dimaknai penonton tanpa sepatah kata pun!",
    "hookStyle": "0-3 detik Pure Visual Pantomime Hook (TANPA DIALOG): Buka langsung dengan gerakan atau ekspresi wajah ekstrem stickman (mis. melotot kaget, keringat dingin menetes, atau pose sok kaya yang langsung janggal) di tengah kejadian nyata sehingga penonton langsung paham intinya bahkan tanpa membaca teks atau mendengar suara.",
    "visualGuidance": "Animasi 2D flat bersih berfokus penuh pada akting visual (ekspresi mata melebar/menyipit, alis berkerut, tetes keringat panik, bahu lunglai pasrah, tangan menggaruk kepala atau panik berebut properti sederhana) di atas latar bersih dengan 1-2 aksesoris ikonik (dasi, topi, dompet, ponsel). Setiap adegan HARUS terbaca jelas maknanya murni dari sikap, perilaku, dan interaksi fisik antarkarakter.",
    "globalGuidance": "Angkat realita keseharian penonton Indonesia & generasi digital yang mudah dipahami lewat gestur universal: gengsi traktiran, panik dikejar deadline, sok kuat padahal gemetar, atau drama antrean/parkir/kasir. Aman untuk semua umur, bebas SARA, bebas body shaming, dan tanpa darah.",
    "customDirective": "MODE DEFAULT TANPA DIALOG / PANTOMIM EKSPERSIF: Utamakan cerita bisu visual murni tanpa baris Narator/Dialog (kecuali user mengganti Format Dialog & Suara ke Narasi atau Dialog). Pastikan setiap panel menunjukkan sebab-akibat visual yang jelas melalui perilaku, reaksi wajah, postur tubuh, dan kejadian tak terduga sehingga makna cerita tersirat kuat di benak penonton. Kunci proporsi stickman & aksesoris konsisten di seluruh panel.",
    "negativePrompt": "photorealistic human anatomy, photorealistic human skin, realistic 3D anatomy, cluttered photo background, inconsistent line thickness, speech bubbles, text captions burned on image, graphic blood"
  },
  "pov-experience": {
    "creativeFramework": "Alur 'First-Person POV Interaktif & Imersif' (adaptif 8/9 panel): Menempatkan penonton 100% di balik mata pelaku utama seperti tren POV viral TikTok & Shorts—baik POV Situasi Sosial Relatable (ojol, hari pertama kerja, salah masuk ruangan, dilayani kasir unik) maupun POV Eksplorasi/Profesi Menegangkan (penyelam, pilot, penjelajah gua). (Panel 1) Mata kamera langsung berhadapan dengan situasi/orang di depan lensa yang memulai momen mengejutkan; (Panel 2-3) Pemilik POV merespons lewat suara orang pertama & gerak tangan natural; (Panel Tengah / Re-Hook detik 8-12) Kejutan mendadak—identitas lawan bicara terungkap atau rintangan tak terduga muncul di depan mata; (Panel Klimaks) Puncak ketegangan, tawa canggung, atau pemandangan paling spektakuler dari mata pelaku; (Panel Akhir) Reaksi penutup tak terduga atau seamless loop kembali ke Panel 1.",
    "hookStyle": "0-3 detik Direct Eye-Contact / Action POV Hook: Mulai tepat di tengah kejadian dari sudut mata pelaku—lawan bicara langsung menatap lurus ke lensa kamera mengajak bicara, atau tangan pemilik POV sedang memegang kemudi/alat di detik krusial tanpa establishing shot luar.",
    "visualGuidance": "Kamera first-person setinggi mata (18-24mm wide) dengan pergerakan kepala manusia alami (menoleh, melirik ke bawah melihat tangan sendiri, mundur sedikit saat kaget). Lawan bicara wajib melakukan eye-contact langsung ke lensa kamera saat berbicara. Sepasang tangan/lengan pemilik POV dengan warna kulit & pakaian konsisten sesekali masuk di tepi bawah frame.",
    "globalGuidance": "Skenario harus terasa hidup, imersif, dan aman secara fisik (tidak mempromosikan aksi ilegal berbahaya yang berisiko ditiru). Untuk POV sosial, gunakan latar keseharian yang sangat akrab (lobi kantor, kabin mobil/motor berhenti aman, kafe, ruang kelas); untuk POV profesi/petualangan, tonjolkan detail peralatan autentik.",
    "customDirective": "Dilarang keras berpindah ke kamera orang ketiga yang memperlihatkan punggung/wajah pemilik POV dari jauh! Pertahankan sudut mata orang pertama 100%. Aktifkan voiceover/dialog orang pertama ('Gue/Aku') yang berinteraksi alami dengan orang atau situasi di depan kamera. Engagement Trigger: buat penonton merasa benar-benar berada di posisi tersebut hingga terdorong berkomentar 'kalau gue di posisi itu udah langsung...'.",
    "negativePrompt": "third-person camera showing cameraman from outside, selfie stick visible, floating disembodied hands, stiff lifeless stare, unsafe illegal stunts, burned-in text subtitles"
  },
  "relatable-animated": {
    "creativeFramework": "Alur 'Animated Storytime Kebiasaan Sehari-hari' (adaptif 8/9 panel): Mengadopsi format animasi curhat pendek yang meledak di TikTok & Reels (gaya ilustrasi menggemaskan + VO monolog jujur tentang kelakuan sehari-hari). (Panel 1) Buka dengan kebiasaan mikro super spesifik yang langsung bikin penonton merasa 'kok dia tahu hidup gue?!'; (Panel 2-3) Niat awal yang mulia vs godaan receh di depan mata; (Panel Tengah / Re-Hook detik 8-12) Pembenaran diri yang makin konyol saat rencana mulai gagal total; (Panel Klimaks) Kekacauan puncak dengan ekspresi wajah kartun super dramatis; (Panel Akhir) Momen pasrah kocak yang wajib di-share ke sahabat atau pasangan.",
    "hookStyle": "0-3 detik 'Itu Gue Banget' Storytime Hook: Padukan visual ekspresi karakter animasi yang jujur (mata berkantung jam 2 pagi, panik dengar telepon berdering, pura-pura sibuk lihat HP di tempat ramai) dengan kalimat VO pembuka yang langsung akrab di telinga.",
    "visualGuidance": "Animasi 2D/3D stylized ekspresif bergaya kreator storytime modern: siluet karakter membulat hangat, palet warna cozy (lampu kamar malam, kafe sore, minimarket terang), pergantian dinamis antara ekspresi wajah close-up yang lebay-menggemaskan dengan detail objek keseharian (layar alarm, dompet tipis, es kopi).",
    "globalGuidance": "Angkat keresahan ringan anak muda, pekerja, mahasiswa, dan pasangan muda di Indonesia (introvert kehabisan baterai sosial, overthinking balasan chat singkat, wacana olahraga tiap Minggu, belanja lapar mata). Hangat, menertawakan diri sendiri, tanpa merendahkan pihak mana pun.",
    "customDirective": "Maksimal 2-3 karakter animasi dengan desain wajah, rambut/hijab, dan pakaian rumah/kasual yang terkunci konsisten di semua panel. Gunakan VO storytime Bahasa Indonesia yang luwes seperti teman dekat sedang bercerita, didukung akting ekspresi visual yang tetap lucu walau ditonton tanpa suara. Engagement Trigger: pancing tag teman/pasangan di kolom komentar.",
    "negativePrompt": "dark horror realism, uncanny valley human skin, inconsistent hair or outfit colors, preachy lecturing tone, speech bubbles cluttering the frame"
  },
  "microdrama": {
    "creativeFramework": "Alur 'Microdrama Vertikal & Mini-Seri Hook-Chain' (adaptif 8/9 panel · Mendukung 1/3/5/8 Episode): Mengadopsi struktur retensi tertinggi TikTok Series, YouTube Shorts, Facebook Reels & DramaBox. (Panel 1) Cold Open In Medias Res 0-3 detik—konfrontasi tajam atau bukti fisik mengejutkan langsung diletakkan di meja (untuk Episode 2+ wajib lanjut 1 detik tepat setelah cliffhanger episode sebelumnya TANPA rekap!); (Panel 2-3) Tekanan status/emosi & motif tersembunyi di antara maksimal 2-3 tokoh terkunci; (Panel 4) Detail objek bukti visual (amplop, layar HP, cincin, surat wasiat, tanda identitas) yang terbaca walau ditonton tanpa suara; (Panel 5 / Re-Hook 45-60%) Balikan fakta tak terduga yang membalikkan asumsi penonton; (Panel 6-7) Eskalasi konfrontasi tatap muka jarak dekat; (Panel 8) Hard Cliffhanger menggantung yang memaksa klik Episode berikutnya (pada Episode < Total) ATAU Karma/Payoff Tuntas & Dilema Moral pemicu debat komentar (pada Standalone / Finale).",
    "hookStyle": "0-3 detik In Medias Res Cold Open + Mute-Proof Visual Prop Hook: Haram membuka dengan rutinitas pagi atau sapaan lambat! Mulai tepat saat kalimat tuduhan/pengakuan tajam diucapkan berpadu close-up objek bukti kunci (surat, layar transfer/chat, cincin, kunci, kontrak) dan mikro-ekspresi wajah tegang.",
    "visualGuidance": "Sinematografi drama vertikal sinematik (lensa 50-85mm f/1.8 shallow depth of field): two-shot & shot-reverse-shot intim dengan eye-line menghadap lawan bicara (bukan menatap lensa kamera), over-the-shoulder penekan psikologis, insert macro pada objek bukti tangan, serta pencahayaan kontras hangat-dingin dramatis dalam 1-2 lokasi terkunci.",
    "globalGuidance": "Angkat konflik manusia yang sangat dekat dengan realita penonton Indonesia & global: identitas tersembunyi & karma instan terhadap kesombongan, beban sandwich generation & pengorbanan keluarga yang disalahpahami, pengkhianatan rekan/pasangan dengan kebangkitan bermartabat, serta rahasia warisan/masa lalu. Beri motivasi manusiawi agar penonton terbelah di komentar. Bebas kekerasan fisik/KDRT, bebas SARA, dan bebas konten vulgar.",
    "customDirective": "Kunci 100% identitas wajah, usia, gaya rambut/hijab, dan busana Pemeran Utama (REF_CHARACTER_01 / IMAGE_A) maupun Lawan Main/Antagonis (REF_CHARACTER_02 / IMAGE_COSTAR) di Character Bible serta seluruh panel dan lintas episode! Maksimal 3 karakter bernama dan 1-2 lokasi berkesinambungan. Gunakan dialog pendek tajam (4-10 kata per panel bicara) yang ramah lip-sync AI Video.",
    "negativePrompt": "slapstick comedy expressions, flat sitcom lighting, physical domestic abuse, gore, commercial product placement, inconsistent actor faces, face swapping between protagonist and antagonist, staring blankly at camera lens"
  },
  "what-if": {
    "creativeFramework": "Kerangka What If Eksplanatori (8 panel): Ajukan satu pertanyaan hipotetis yang jelas, tetapkan kondisi awal berdasarkan fakta yang relevan, ubah satu aturan atau kondisi, lalu jelaskan dampak langsung dan konsekuensi tingkat pertama secara berurutan. Batasi cakupan pada hal yang benar-benar mengikuti premis; jangan memperluas ke dampak global atau peradaban kecuali diminta dan punya hubungan sebab-akibat langsung. Pisahkan fakta nyata, asumsi skenario, dan hasil spekulatif. Akhiri dengan jawaban ringkas terhadap pertanyaan awal, bukan twist dramatis.",
    "hookStyle": "0-3 detik: Tampilkan pertanyaan What If yang spesifik bersama objek, kondisi, atau fenomena utamanya. Hook harus memancing rasa ingin tahu melalui pertanyaan dan visual yang jelas, bukan hiperbola atau klaim sensasional.",
    "visualGuidance": "Gunakan visual penjelas yang membantu pemahaman: demonstrasi realistis, perbandingan sebelum-sesudah, perbandingan skala, close-up mekanisme, atau diagram sederhana bila benar-benar diperlukan. Setiap visual harus menjelaskan satu tahap sebab-akibat. Hindari adegan manusia, lokasi, dan aksi yang tidak berhubungan langsung dengan pertanyaan.",
    "globalGuidance": "Pertahankan satu premis hipotetis dan jelaskan hanya konsekuensi langsung yang relevan. Fakta dasar harus akurat; asumsi yang sengaja diubah harus dinyatakan sebagai aturan skenario; hasil yang belum pasti harus diberi batasan. Jangan mengarang angka, hasil riset, mekanisme, atau kesimpulan ilmiah.",
    "customDirective": "Susun 8 panel eksplanatori: (1) pertanyaan dan kondisi awal, (2) fakta dasar, (3) satu perubahan hipotetis, (4) dampak langsung, (5) konsekuensi sebab-akibat berikutnya, (6) mekanisme atau batasan, (7) bagian yang masih tidak pasti atau imajinatif, (8) jawaban ringkas. Narasi Bahasa Indonesia harus alami, lugas, dan mudah dipahami. Jangan menambahkan konflik, twist, atau sub-plot yang tidak dibutuhkan.",
    "negativePrompt": "unrelated subplot, arbitrary dramatic twist, unsupported scientific claims, fabricated statistics, fake research citations, unlimited cascading consequences, global catastrophe without direct causal basis, sensationalist exaggeration, misleading scientific certainty, unnecessary character drama, irrelevant cinematic spectacle"
  },
  "ai-transformation": {
    "creativeFramework": "Alur 'Time-Lapse Evolution & Metamorfosis Terkunci' (adaptif 8/9 panel): Mengikuti format viral AI Transformation di TikTok & Shorts (renovasi ruang terbengkalai Hari 1 ke Hari 100, evolusi kota/zaman lintas dekade, atau objek biasa bertransformasi bertahap menjadi mahakarya futuristik). (Panel 1) Kondisi awal ekstrem yang kontras atau flash-teaser singkat wujud akhir; (Panel 2) Titik nol (Stage 1) terkunci rapi di tengah frame; (Panel 3-4) Perubahan struktur & pembersihan/pembentukan tahap awal; (Panel Tengah / Re-Hook detik 8-12) Lompatan evolusi paling mengejutkan saat elemen mewah/canggih mulai tumbuh; (Panel 6-7) Detail pencahayaan, tekstur 4K, dan kehidupan mulai mengisi ruang/subjek; (Panel Akhir) Reveal wujud paripurna yang memukau & match-cut mulus kembali ke Panel 1 untuk infinite replay loop.",
    "hookStyle": "0-3 detik Locked-Frame Curiosity Hook: Tampilkan kondisi awal yang bikin penasaran ('Ruang bawah tanah lembap tak terpakai ini diubah total dalam 8 tahap...') dengan komposisi kamera simetris terkunci yang membuat penonton tahan menonton sampai perubahan terakhir.",
    "visualGuidance": "Kamera wajib locked-off tripod atau match-cut dengan sudut, focal length, dan titik pusat perspektif yang 100% identik di seluruh 8 panel agar transisi morphing/time-lapse di AI Video Generator terlihat magis dan mulus tanpa lompatan kasar.",
    "globalGuidance": "Fokus pada renovasi interior/arsitektur kreatif, evolusi lanskap kota dari masa ke masa, restorasi megah, atau metamorfosis desain objek/kendaraan konsep. Jangan meniru wajah selebritas nyata dan jangan membuat klaim medis tubuh palsu.",
    "customDirective": "Anchor mutlak = garis perspektif dinding/tanah/kerangka utama subjek tidak boleh bergeser antar panel; hanya material, cahaya, dan tingkat kemegahannya yang berevolusi logis. Audio default mengutamakan efek suara konstruksi/transisi ritmis ASMR (VO aktif bila dipilih user). Engagement Trigger: kontras awal vs akhir yang ekstrem mendorong penonton memutar ulang berkali-kali.",
    "negativePrompt": "camera angle jumping randomly between stages, subject disappearing into unrelated room, distorted geometry, deceptive weight-loss claims, cluttered text stickers"
  },
  "miniature-giant": {
    "creativeFramework": "Alur 'Kru Pekerja Miniatur & Skala Raksasa Viral' (adaptif 8/9 panel): Mengadopsi tren paling viral di TikTok & YouTube Shorts—pilih tegas antara MODE MINIATUR ('Tiny Workers Crew': puluhan pekerja konstruksi mini berhelm proyek membangun/memasak makanan atau gadget ukuran asli dengan crane, ekskavator mini, dan las percikan kecil) ATAU MODE RAKSASA (objek/makhluk kolosal bergerak pelan membelah awan di atas kota nyata). (Panel 1) Kejutan skala instan di detik pertama dengan pembanding ukuran nyata; (Panel 2-3) Aktivitas detail lintas skala yang sibuk & presisi; (Panel Tengah / Re-Hook detik 8-12) Momen kerja sama taktil paling kreatif (misal kru mini mengecat glasir donat dengan kuas rol atau raksasa melangkahi jembatan kota); (Panel Klimaks) Reveal utuh berskala spektakuler; (Panel Akhir) Zoom-out mengejutkan yang memicu seamless loop.",
    "hookStyle": "0-3 detik Instant Scale Shock Hook: Sejak frame pertama wajib terlihat kontras skala ekstrem berdampingan langsung dengan benda nyata (pekerja mini seukuran biji kopi di atas keyboard/burger, atau objek raksasa menjulang di balik gedung apartemen).",
    "visualGuidance": "Mode Miniatur: lensa macro tilt-shift 100mm f/2.8 dengan depth-of-field tipis, tekstur pori roti/logam terlihat raksasa, pencahayaan hangat sinematik. Mode Raksasa: lensa ultra-wide 16mm low-angle dari jalan raya atau jendela gedung dengan perspektif atmosferik dan gerak lambat berbobot berat.",
    "globalGuidance": "Pertahankan rasio ukuran dan fisika skala secara konsisten di semua panel (pekerja mini gesit & terorganisir; objek raksasa bergerak lambat penuh massa). Bebas IP monster/karakter berhak cipta dan tanpa adegan kehancuran tragis/korban manusia.",
    "customDirective": "Wajib di setiap panel: minimal 1 objek pembanding ukuran manusia nyata (tangan, sendok, cangkir, atau mobil/gedung). Anchor = warna seragam kru mini / material subjek utama konsisten. Audio default menonjolkan foley mikro renyah atau dentuman skala besar (VO aktif bila dipilih user). Engagement Trigger: sembunyikan aksi lucu pekerja mini di latar agar penonton pause & berkomentar.",
    "negativePrompt": "missing scale reference object, inconsistent size ratio across panels, copyrighted kaiju monsters, human casualties, blurry miniature faces"
  },
  "fantasy-mythology": {
    "creativeFramework": "Alur 'Legenda Nusantara & Epik Mitologi Sinematik' (adaptif 8/9 panel): (Panel 1) Manifestasi makhluk mitologi, pusaka kuno, atau gerbang kerajaan legendaris langsung membuka video dengan skala megah; (Panel 2) Sang tokoh utama/penjelajah berhadapan dengan atmosfer sakral dunia legenda; (Panel 3-4) Pertanda alam bergejolak atau ujian kuno dimulai; (Panel Tengah / Re-Hook detik 8-12) Rahasia legenda atau kekuatan leluhur bangkit membalikkan keadaan secara tak terduga; (Panel Klimaks) Adegan kolosal sekelas film IMAX dengan pencahayaan dramatis; (Panel Akhir) Simbol abadi legenda & kalimat penutup khidmat yang membuat penonton merinding dan bangga membagikan video.",
    "hookStyle": "0-3 detik Colossal Mythic Spectacle: Buka langsung di puncak keajaiban visual (naga/garuda cahaya menembus kabut gunung berapi, keris/pusaka kuno berpendar membelah air terjun, istana kuno muncul di balik awan) disertai kalimat pembuka penutur legenda yang berwibawa.",
    "visualGuidance": "Sinematografi fantasi epik: low-angle wide shot megah, cahaya volumetrik menembus kabut hutan/kuil batu, partikel bara emas atau embun mistis, ukiran dan tekstil tradisional bertekstur nyata 4K. Jika mode VLOG/POV dipilih, penjelajah merekam langsung pertemuan menakjubkan dengan dunia mitologi.",
    "globalGuidance": "Angkat kekayaan cerita rakyat Nusantara (legenda gunung, kerajaan maritim kuno, penjaga hutan/samudra) maupun mitologi klasik dunia secara terhormat dan sinematik. Jangan memarodikan simbol agama yang dianut masyarakat dan jangan menjiplak desain karakter film/game berhak cipta.",
    "customDirective": "Anchor = wajah & busana/zirah tokoh utama + wujud anatomi makhluk mitologi terkunci konsisten di seluruh panel (maksimal 2 subjek utama agar detail tetap tajam). Gunakan VO narasi sinematik Bahasa Indonesia yang khidmat dan menggugah imajinasi. Engagement Trigger: angkat versi cerita rakyat atau detail budaya yang memicu diskusi hangat di kolom komentar.",
    "negativePrompt": "modern plastic props, modern cars or powerlines, copyrighted superhero armor, disrespectful religious imagery, cheap cartoon shading, graphic gore"
  },
  "satisfying-restoration": {
    "creativeFramework": "Alur 'Deep-Clean & Restorasi Taktil ASMR' (adaptif 8/9 panel): Mengikuti format restorasi jutaan views di TikTok & Shorts. (Panel 1) Teaser macro 2 detik paling memuaskan saat lapisan karat/lumpur tebal terkelupas bersih memperlihatkan kilau asli; (Panel 2) Kondisi utuh barang antik/usang yang tampak hampir mustahil diselamatkan; (Panel 3-4) Pembongkaran presisi & perendaman/penyikatan busa padat; (Panel Tengah / Re-Hook detik 8-12) Momen titik balik memukau ketika permukaan logam/kayu/kulit berubah mulus berkilau; (Panel 6-7) Pengecatan ulang/pemolesan akhir & perakitan klik presisi; (Panel Akhir) Uji fungsi menyala sempurna + perbandingan Before-After tajam yang me-loop ke Panel 1.",
    "hookStyle": "0-3 detik Oddly Satisfying Scrape/Wash Hook: Langsung serang indra visual & telinga penonton lewat extreme close-up pengikisan kotoran/karat atau semprotan pembersih yang membelah permukaan kusam menjadi kinclong dalam satu sapuan.",
    "visualGuidance": "Lensa macro 90-100mm stabil di atas meja kerja bengkel/studio yang rapi; framing konsisten 45 derajat dan top-down dengan pencahayaan samping tajam agar tekstur karat, buih sabun, serutan, dan pantulan cermin hasil poles terlihat sangat nyata.",
    "globalGuidance": "Gunakan objek restorasi yang ikonik & realistis (jam tangan mekanik tua, konsol game retro, sepatu kulit klasik, pisau dapur antik, lentera kuningan) dengan prosedur aman menggunakan sarung tangan kerja. Hindari bahan kimia berbahaya tanpa pengaman.",
    "customDirective": "Voiceover default nonaktif agar foley ASMR murni menjadi bintang utama (suara sikat kawat, desis busa, klik baut presisi, kilap kain mikrofiber)—namun tetap mendukung VO penjelasan singkat bila diaktifkan user. Anchor = bentuk geometri barang & sarung tangan pekerja wajib identik 100% dari awal hingga akhir. Engagement Trigger: kepuasan visual Before-After yang sempurna memicu tingkat Replay & Save tinggi.",
    "negativePrompt": "object morphing into different model mid-video, bare hands in harsh acid, messy chaotic room background, talking head blocking workbench, ad banners"
  },
  "scenic-aesthetic": {
    "creativeFramework": "Alur 'Cinematic Visual Escape & Comfort Loop' (adaptif 8/9 panel): Format video healing/suasana estetik viral di Reels, TikTok & Shorts. (Panel 1) Komposisi pembuka paling membius (jendela kereta menembus pegunungan berkabut, teras kayu saat hujan sore, jalanan kota lampu senja); (Panel 2-3) Detail mikro penuh suasana (uap teh hangat di dekat kaca berembun, riak air memantulkan langit jingga); (Panel Tengah / Re-Hook detik 8-12) Pergeseran cahaya magis saat matahari terbit/senja atau kabut terbuka memperlihatkan panorama luas; (Panel Klimaks) Wide shot mahakarya sinematik paling menenangkan; (Panel Akhir) Transisi gerakan/komposisi yang menyatu mulus kembali ke Panel 1.",
    "hookStyle": "0-3 detik Instant Mood Immersion: Buka dengan frame seindah lukisan hidup berpadu gerakan alam halus (hujan rintik, kabut mengalir, tirai tertiup angin pagi) yang langsung menurunkan detak jantung penonton sehingga berhenti scroll.",
    "visualGuidance": "Komposisi berlapis (foreground objek hangat seperti cangkir/jendela, midground lanskap, background langit dramatis), gerakan kamera slow push-in atau pan ekstra mulus, pencahayaan golden hour, blue hour hujan, atau cahaya pagi tropis berkabut.",
    "globalGuidance": "Jaga satu kesatuan lokasi, cuaca, dan suasana hati dari Panel 1 sampai Panel 8 (misal pagi berkabut di dataran tinggi Nusantara, perpustakaan kayu saat hujan malam, atau pesisir senja yang sunyi). Bebas papan iklan dan bebas kebisingan visual.",
    "customDirective": "Audio default menonjolkan ambient soundscape jernih (rintik hujan, angin pepohonan, kicau burung jauh, deru kereta pelan); bila mode VLOG/POV atau VO diaktifkan user, gunakan monolog reflektif pendek yang tenang. Engagement Trigger: rancang sebagai video penenang yang disimpan (Bookmark/Save) penonton.",
    "negativePrompt": "harsh flat noon glare, commercial billboards, noisy crowd chaos, shaky erratic camera, giant text overlays"
  },
  "kids-animation": {
    "creativeFramework": "Alur 'Petualangan Ceria & Tebak Interaktif Anak' (adaptif 8/9 panel): Mengikuti formula retensi tinggi konten keluarga/anak populer di YouTube Shorts. (Panel 1) Karakter 3D menggemaskan muncul dengan ekspresi ceria & kejutan visual penuh warna; (Panel 2) Misi kecil yang mudah dipahami anak diperkenalkan (menolong teman, mencari benda hilang, menghitung warna buah); (Panel 3-4) Usaha lucu pertama yang memancing tawa aman; (Panel Tengah / Re-Hook detik 8-12) Momen interaktif mengajak anak ikut menunjuk/menebak petunjuk besar yang terlihat jelas di layar; (Panel Klimaks) Berhasil memecahkan masalah bersama dengan lompatan gembira; (Panel Akhir) Pesan kebaikan hangat & lambaian tangan manis.",
    "hookStyle": "0-3 detik Expressive 3D Wonder Hook: Tampilkan karakter lucu bermata bulat berkilau tepat di tengah layar sedang mengalami kejutan ceria (kotak mainan bergerak, gelembung warna-warni, ekspresi kaget menggemaskan) dengan warna kontras cerah.",
    "visualGuidance": "Animasi 3D Pixar/DreamWorks lembut atau buku cerita pastel cerah: proporsi karakter chubby ramah tanpa sudut tajam, pencahayaan global terang-hangat bebas bayangan seram, kamera sejajar tinggi karakter anak/hewan kecil dengan gerakan halus.",
    "globalGuidance": "100% aman untuk anak & keluarga (YouTube Kids safe): ajarkan empati, berbagi, kejujuran, keberanian positif, atau pengenalan alam/angka/warna. Dilarang memakai karakter kartun berhak cipta dan dilarang menampilkan adegan berbahaya yang berisiko ditiru balita.",
    "customDirective": "Anchor mutlak: maksimal 2 karakter utama dengan warna tubuh/bulu, proporsi wajah, dan aksesoris kecil (topi, tas ransel) yang terkunci 100% sama di setiap panel (jika foto IMAGE_A diunggah, ubah subjek foto menjadi tokoh animasi 3D utama). Gunakan VO/dialog Bahasa Indonesia yang ramah, artikulatif, dan ceria. Engagement Trigger: aman diputar berulang kali oleh orang tua bersama anak.",
    "negativePrompt": "scary monsters, scary dark shadows, sharp weapons, crying trauma, violence, realistic adult humans, copyrighted cartoon characters"
  },
  "educational-facts": {
    "creativeFramework": "Alur 'Visual Explainer 3D & Fakta Mencengangkan' (adaptif 8/9 panel): Mengadopsi gaya edukasi viral YouTube Shorts & TikTok (pembedahan mekanisme dekat ala Zack D. Films / Kok Bisa / presenter sains on-location). (Panel 1) Patahkan mitos umum atau tunjukkan fenomena aneh nyata dalam 3 detik pertama; (Panel 2) Konteks benda/tubuh/fenomena di keseharian kita; (Panel 3-4) Zoom masuk / cutaway visual memperlihatkan bagaimana mekanisme di dalamnya bekerja secara fisik; (Panel Tengah / Re-Hook detik 8-12) Fakta lapis kedua yang jauh lebih mencengangkan ('Tapi alasan sebenarnya lebih gila lagi...'); (Panel 6-7) Bukti dampak langsungnya dalam kehidupan nyata; (Panel Akhir) Kesimpulan 1 kalimat tajam yang menyambung kembali ke kalimat pembuka Panel 1 (seamless loop).",
    "hookStyle": "0-3 detik Myth-Busting Visual Hook: Haram menggunakan kalimat klise 'Tahukah kamu?'. Langsung pukul dengan klaim faktual spesifik + visual makro yang memancing rasa penasaran ('Kenapa luka kertas kecil rasanya jauh lebih perih daripada luka pisau besar? Lihat ujung saraf ini...').",
    "visualGuidance": "Perpaduan tajam antara extreme macro fotografi/3D cross-section bersih yang membedah cara kerja objek dari dekat dengan perbandingan skala visual yang langsung dimengerti walau ditonton di layar HP tanpa teks rumit. Jika mode VLOG/POV aktif, presenter menunjuk langsung objek fenomenanya.",
    "globalGuidance": "Fakta sains, anatomi, sejarah, psikologi, atau teknologi wajib akurat dan dapat dipertanggungjawabkan—dilarang mengarang angka statistik palsu atau hoaks medis. Gunakan bahasa sehari-hari yang renyah dan bebas istilah akademik kaku.",
    "customDirective": "Gunakan VO penjelasan Bahasa Indonesia bertempo sigap, jernih, dan langsung ke inti di setiap panel. Anchor = objek/fenomena utama yang dibedah konsisten dari tampilan luar hingga struktur dalamnya. Engagement Trigger: berikan wawasan 'baru tahu sekarang!' yang membuat penonton klik Save & meneruskan video ke grup keluarga/teman.",
    "negativePrompt": "misspelled infographic text labels, pseudoscience medical hoaxes, soap-opera drama, blurry dark visuals, boring static lecture slide"
  },
  "mystery-horror": {
    "creativeFramework": "Alur 'Eksplorasi Malam POV / Urban Legend Merinding' (adaptif 8/9 panel): Mengikuti format misteri & horor paling viral di TikTok & Shorts Indonesia (Found-Footage / Eksplorasi POV malam hari ATAU Storytelling Misteri dengan anomali tersembunyi di latar). (Panel 1) Detail visual ganjil di tempat familiar yang langsung bikin bulu kuduk berdiri; (Panel 2) Tokoh/vlogger menyadari situasi sekitar mendadak sunyi tak wajar; (Panel 3-4) Petunjuk aneh kedua muncul (aturan ganjil tertempel, suara langkah, pintu yang tadinya tertutup kini terbuka sedikit); (Panel Tengah / Re-Hook detik 8-12) Di latar belakang terlihat siluet/perubahan posisi halus yang belum disadari tokoh utama; (Panel Klimaks) Sorot senter/kamera menangkap puncak ketegangan atmosferik; (Panel Akhir) Kejadian menggantung yang memaksa penonton memutar ulang Panel 1-4 untuk mencari petunjuk yang terlewat!",
    "hookStyle": "0-3 detik Creepy Anomaly + Whispered Hook: Hindari jumpscare teriakan murahan di awal. Buka dengan visual tempat biasa (lorong kos jam 02.00, halte tua, jalan berkabut, rekaman kamera malam) dengan 1 kejanggalan nyata disertai kalimat pembuka pelan yang mengunci rasa penasaran.",
    "visualGuidance": "Sinematografi low-key mencekam atau handheld night-vlog autentik: pencahayaan praktis terbatas (sorot senter, lampu neon lorong berkedip, cahaya layar HP, lampu jalan berkabut), ruang gelap di sudut frame yang memancing mata penonton mencari detail tersembunyi.",
    "globalGuidance": "Fokus pada suspense psikologis, misteri tempat terbengkalai, atau urban legend fiktif Nusantara/global yang atmosferik. Dilarang menampilkan darah/mutilasi sadis, dilarang memakai nama/wajah korban kriminal nyata, dan jangan melecehkan simbol agama.",
    "customDirective": "Aktifkan VO narasi misteri Bahasa Indonesia bernada tenang-merinding (atau bisikan panik tertahan pada mode VLOG/POV eksplorasi malam). Anchor = lokasi spesifik, sumber cahaya senter/lampu, dan pakaian tokoh konsisten penuh. Engagement Trigger: selipkan 1 detail anomali halus di latar agar komentar penuh dengan timestamp temuan penonton.",
    "negativePrompt": "graphic blood and gore, mutilation, goofy cartoon ghosts, bright cheerful studio lighting, real crime victims, loud meme stickers"
  },
  "animal-pet": {
    "creativeFramework": "Alur 'Pet Selfie VLOG & Monolog Pikiran Hewan' (adaptif 8/9 panel): Mengadopsi format konten hewan paling meledak di TikTok & YouTube Shorts—pilih antara (A) PET VLOG / TINY MIC (kucing/anjing menggemaskan tampak memegang kamera selfie jalan-jalan, masak mini, atau diwawancarai mikrofon kecil) ATAU (B) POV MONOLOG MAJIKAN VS PELIHARAAN (tingkah konyol/dramatis peliharaan dengan sulih suara isi hati hewan yang julid, polos, atau manja). (Panel 1) Ekspresi close-up hewan paling ikonik + kalimat pembuka lucu; (Panel 2-3) Misi rahasia atau keluhan kocak si hewan di rumah/luar; (Panel Tengah / Re-Hook detik 8-12) Tertangkap basah oleh pemilik atau bertemu hewan lain dengan reaksi tak terduga; (Panel Klimaks) Aksi puncak paling gemas/menggelitik; (Panel Akhir) Tatapan polos tanpa dosa ke kamera yang bikin penonton langsung share.",
    "hookStyle": "0-3 detik Talking/Expressive Pet Hook: Tampilkan wajah hewan jarak dekat (wide-lens selfie kucing/anjing atau tatapan melotot lucu) tepat di detik pertama berpadu kalimat VO karakter hewan yang kocak ('Guys, hari ini babu gue telat ngasih makan 3 menit, jadi gue putuskan kabur ke teras...').",
    "visualGuidance": "Kamera sejajar mata hewan (pet eye-level atau selfie paw-angle 20-28mm yang viral): bulu tampak lembut terterangi cahaya alami, mata jernih ekspresif (catchlight hidup), gerakan anatomis alami yang aman dan menggemaskan.",
    "globalGuidance": "100% mengutamakan kesejahteraan & keamanan hewan: hanya tampilkan hewan sehat, disayang, dan berada di situasi aman/nyaman (tanpa paksaan, tanpa bahaya, tanpa hewan terluka/ketakutan).",
    "customDirective": "Anchor mutlak: spesies, ras, warna & pola belang bulu, warna mata, serta kalung/aksesoris hewan WAJIB 100% identik di seluruh 8 panel (jika foto hewan asli IMAGE_A diunggah, kunci persis corak bulunya!). Gunakan VO monolog hewan atau vlogger Bahasa Indonesia yang jenaka & ekspresif. Engagement Trigger: dorong sesama pecinta kucing/hewan menandai teman di komentar.",
    "negativePrompt": "animal cruelty or distress, injured animals, fur pattern changing between panels, creepy human teeth on animal mouth, copyrighted cartoon mascots"
  },
  "comedy-meme": {
    "creativeFramework": "Alur 'Sketsa Komedi Situasi & Ekspektasi Patah' (adaptif 8/9 panel): Mengikuti pola sketsa komedi kreator TikTok & Reels Indonesia. (Panel 1) Premis receh sehari-hari yang dieksekusi dengan keseriusan tingkat film agen rahasia/sinetron tegang; (Panel 2-3) Tokoh menjalankan strategi konyol demi menjaga gengsi atau menyelesaikan masalah sepele; (Panel Tengah / Re-Hook detik 8-12) Twist komedi pertama saat rencananya ketahuan atau salah sasaran secara memalukan; (Panel 6-7) Usaha ngeles/menyelamatkan muka yang justru bikin situasi makin absurd; (Panel Akhir) Deadpan zoom ke ekspresi pasrah + kalimat punchline singkat yang mengundang tawa di komentar.",
    "hookStyle": "0-3 detik Serious-vs-Silly Contrast Hook: Bangun kontras tajam sejak detik pertama antara sinematografi/akting super serius dengan masalah yang super receh ('Detik-detik menegangkan pura-pura udah bayar parkir padahal uang pas masih di dalam tas...').",
    "visualGuidance": "Timing kamera komedi modern: kombinasi framing sinematik serius dengan potongan cepat ke reaksi wajah datar (deadpan), handheld zoom tipis ala sketsa mockumentary/vlog pada momen canggung, dan bahasa tubuh yang langsung memancing tawa.",
    "globalGuidance": "Komedi observasional sehari-hari yang cerdas, segar, dan aman bagi semua audiens (drama kantor, salah sapa orang di jalan, logika bapak-bapak/ibu-ibu, gengsi nongkrong akhir bulan). Tanpa penghinaan fisik, tanpa SARA, dan tanpa template meme berhak cipta.",
    "customDirective": "Kunci wajah, ekspresi khas, dan pakaian karakter utama maupun lawan mainnya secara konsisten di seluruh panel. Gunakan dialog lisan singkat yang natural dan nendang dalam Bahasa Indonesia santai (jangan menjelaskan lelucon secara bertele-tele). Engagement Trigger: pancing penonton mengutip kalimat terlucu atau berbagi kejadian memalukan serupa.",
    "negativePrompt": "offensive slurs, body shaming, watermarked meme text bars, stiff robotic faces, over-explained text paragraphs"
  },
  "social-relationship": {
    "creativeFramework": "Alur 'Realita Hubungan & Kasih Tak Terucap' (adaptif 8/9 panel): Format cerita hangat/emosional dengan tingkat DM-Share tertinggi di TikTok & Reels. (Panel 1) Satu kalimat atau gestur kecil yang sangat dekat dengan hati (orang tua, pasangan, atau sahabat lama); (Panel 2-3) Kesalahpahaman kecil, gengsi, atau kesibukan yang membuat jarak; (Panel Tengah / Re-Hook detik 8-12) Tokoh tanpa sengaja melihat bukti perhatian/pengorbanan diam-diam dari orang terdekatnya; (Panel Klimaks) Momen hening penuh makna saat ego luruh menjadi rasa syukur/haru; (Panel Akhir) Tindakan balasan sederhana yang hangat & kalimat penutup yang membuat penonton langsung teringat seseorang.",
    "hookStyle": "0-3 detik Heartfelt Relatable Hook: Buka dengan situasi emosional nyata yang pernah dirasakan hampir semua orang ('Dulu gue selalu kesel tiap nyokap nanya udah makan belum—sampai malam itu gue pulang ke rumah kosong...').",
    "visualGuidance": "Sinematografi humanis hangat (lensa 35-50mm natural light): cahaya sore menembus jendela rumah, lampu meja makan malam yang teduh, fokus pada gestur tangan (menyiapkan makanan, merapikan jaket) dan mata yang berbicara jujur tanpa akting berlebihan.",
    "globalGuidance": "Gali budaya kasih sayang khas keluarga Indonesia/Asia & relasi modern di mana cinta sering diungkapkan lewat perbuatan kecil daripada kata-kata puitis. Sehat, tulus, menghormati martabat keluarga, tanpa kekerasan.",
    "customDirective": "Maksimal 2-3 karakter dengan identitas wajah, usia, dan pakaian terkunci utuh di seluruh panel. Padukan dialog percakapan pendek yang tulus atau narasi storytime orang pertama yang hangat dalam Bahasa Indonesia. Engagement Trigger: rancang agar penonton terdorong mengirim video ini ke orang tua, pasangan, atau sahabat mereka.",
    "negativePrompt": "melodramatic soap-opera screaming, domestic violence, explicit adult scenes, artificial green-screen background, product ad pitch"
  },
  "challenges-journey": {
    "creativeFramework": "Alur 'Vlog Dokumenter Tantangan Hari 1 ke Hari 30' (adaptif 8/9 panel): Format dokumentasi progres pribadi yang sangat viral di TikTok & Shorts. (Panel 1) Hook kontras nyata Hari ke-1 yang kaku/ragu vs cuplikan keberhasilan di Hari ke-30 sambil vlogger bicara jujur ke kamera; (Panel 2) Alasan memulai tantangan & kondisi awal tanpa dibuat-buat; (Panel 3-4) Proses latihan konsisten di Hari ke-5 sampai Hari ke-10 (POV/vlog meja belajar, lapangan, atau studio); (Panel Tengah / Re-Hook detik 8-12) Titik terberat di Hari ke-14 saat hampir menyerah karena lelah/gagal namun tetap lanjut; (Panel 6-7) Terobosan nyata ketika kebiasaan/skill mulai terasa ringan; (Panel Akhir) Bukti hasil Hari ke-30 & 1 pelajaran jujur yang memotivasi penonton ikut mencoba.",
    "hookStyle": "0-3 detik Day 1 vs Day 30 Vlogger Hook: Buka dengan vlogger menghadap kamera atau POV tangan memulai aksi disertai kalimat pembuka jujur ('Gue menantang diri sendiri latihan skill ini 30 menit sehari selama sebulan—dan Hari ke-14 hampir bikin gue nyerah').",
    "visualGuidance": "Gaya dokumenter kreator autentik (kombinasi on-camera vlog di ruang latihan, POV tangan mencatat/berlatih, dan match-cut progres di sudut ruangan yang sama dari pagi ke malam) dengan transisi pencahayaan yang semakin cerah dan percaya diri.",
    "globalGuidance": "Fokus pada tantangan pengembangan diri yang sehat, realistis, dan terukur (lari pagi, belajar bahasa/menggambar/gitar, bangun jam 5 pagi, decluttering kamar, public speaking). Dilarang mengklaim diet kelaparan ekstrem atau skema cepat kaya palsu.",
    "customDirective": "Satu karakter utama dengan wajah & lokasi latihan konsisten di semua panel; progres terlihat dari keluwesan teknik, kerapian karya, dan ekspresi percaya diri. Gunakan VO/monolog vlogger Bahasa Indonesia yang jujur dan membumi. Engagement Trigger: ajak penonton menyimpan (Save) video & menulis tantangan Hari ke-1 mereka di komentar.",
    "negativePrompt": "unrealistic overnight body builder morph, extreme starvation diet claims, fake crypto wealth dashboards, inconsistent bedroom layout, supplement sales pitch"
  },
  "food-imagination": {
    "creativeFramework": "Alur 'Kuliner Imajinatif ASMR & Vlogger Eksplorasi Rasa' (adaptif 8/9 panel): Berbeda tegas dari tutorial resep biasa—kategori ini mengangkat 2 format kuliner paling viral di TikTok & Shorts: (A) SURREAL / FANTASY FOOD CINEMA (memotong buah kaca kristal berkilau ASMR, hidangan raksasa/miniatur ajaib, kue awan bercahaya, kuliner dunia Ghibli) ATAU (B) FOOD VLOGGER / MUKBANG EKSPLORASI (vlogger mencicipi street-food unik/legendaris dari dekat dengan reaksi gigitan pertama yang bikin ngiler). (Panel 1) Visual hidangan paling memukau/unik atau gigitan renyah pertama di detik ke-0; (Panel 2-3) Detail tekstur ekstrem (uap, lelehan, kilau kristal/saus); (Panel Tengah / Re-Hook detik 8-12) Kejutan isi di dalam makanan saat dibelah atau twist perpaduan rasa tak terduga; (Panel Klimaks) Momen suapan/penyajian puncak paling memanjakan mata; (Panel Akhir) Reaksi puas vlogger atau seamless loop belahan makanan.",
    "hookStyle": "0-3 detik Sensory Craving / Surreal Food Hook: Langsung tampilkan pisau membelah tekstur makanan unik dengan suara renyah/lumer ekstrem ATAU vlogger kuliner mengangkat porsi hidangan paling menggoda tepat di depan lensa kamera.",
    "visualGuidance": "Lensa macro kuliner 85mm untuk menangkap uap panas, lelehan keju/cokelat, atau kilau tekstur imajinatif dengan cahaya backlight hangat; bila mode VLOG/POV aktif, kombinasikan close-up makanan di tangan dengan reaksi jujur vlogger saat mencicipi di lokasi.",
    "globalGuidance": "Makanan wajib terlihat bersih, menggugah selera, dan memanjakan mata (baik eksplorasi jajanan Nusantara legendaris maupun kreasi kuliner imajinatif artistik). Hormati kepatuhan bahan halal untuk konteks lokal dan jangan menampilkan logo waralaba pihak ketiga.",
    "customDirective": "Anchor = bentuk & warna hidangan utama serta wajah/tangan vlogger konsisten di seluruh panel. Padukan foley kuliner ASMR tajam (crunch, sizzle, pour) dengan VO/komentar vlogger kuliner Bahasa Indonesia yang bikin penonton lapar seketika. Engagement Trigger: wajib lulus 'Midnight Craving Test' yang memicu Share & Save tinggi.",
    "negativePrompt": "grey unappetizing rotten food, dirty unhygienic stall clutter, third-party fast-food brand logos, distorted utensils, hard-sell discount banners"
  },
  "product-story": {
    "creativeFramework": "Alur 'Content-First Brand Commercial' (9-Panel Grid): (Panel 1) Pattern Interrupt Hook 0-3 detik berupa momen masalah nyata yang sangat relate atau visual sinematik produk yang menghentikan scroll; (Panel 2) Gesekan masalah spesifik yang dirasakan target audiens sehari-hari; (Panel 3) Produk hadir secara organik sebagai solusi elegan (hero reveal); (Panel 4) Macro close-up tekstur, material, atau teknologi inti produk; (Panel 5) Produk digunakan secara nyata dengan gerakan natural; (Panel 6 / Objection Killer) Pembuktian visual konkret yang menjawab keraguan utama calon pembeli (jatuh bahan di badan, ketahanan, presisi ukuran); (Panel 7) Perubahan suasana/kenyamanan hidup setelah memakai produk; (Panel 8) Ekspresi puas & percaya diri model; (Panel 9) Clean Brand End-Card dengan produk utuh & ajakan bertindak elegan.",
    "hookStyle": "0-3 detik Story-Driven Commercial Hook: Jangan buka dengan logo statis korporat! Buka langsung dengan adegan masalah konsumen yang dekat dengan keseharian atau close-up sensorik produk sehingga penonton terpikat alurnya sejak detik pertama.",
    "visualGuidance": "Sinematografi iklan komersial modern (Editorial / Quiet Luxury / High-Craft Brand Film): rim lighting bersih pada kontur kemasan/busana, pergerakan kamera dolly/gimbal presisi, produk selalu tajam & proporsional di layar 9:16.",
    "globalGuidance": "Kejujuran visual produk mutlak: geometri kemasan, tipografi label, warna asli, dan potongan busana (termasuk OUTFIT 3 QUARTER VIEW untuk fashion) wajib 100% setia pada foto referensi pengguna. Dilarang mengarang harga, persentase diskon palsu, atau klaim medis berlebihan.",
    "customDirective": "Kunci 100% identitas produk (IMAGE_B) & wajah/pakaian model (IMAGE_A) di seluruh 9 panel. Sertakan minimal 1 panel bukti visual nyata (Panel 6) sebelum penutupan brand. Narasi VO dalam Bahasa Indonesia bernada hangat, meyakinkan, dan berkelas.",
    "negativePrompt": "warped packaging shape, misspelled garbled brand logo, altered product color, invented discount stickers, medical cure claims, messy lighting"
  },
  "affiliate-marketing": {
    "creativeFramework": "Alur 'TikTok Shop & Shopee Viral Product Showcase' (9-Panel Grid · langsung fokus produk — NOL storytelling/drama fiktif): (Panel 1 · 0–2 detik) Tampilkan langsung wujud produk asli dari foto unggahan (dipakai model / dipegang tangan kreator) dengan hook to-the-point soal keunggulan utamanya; (Panel 2) Tampilan utuh siluet/kemasan/warna asli produk dalam cahaya terang alami; (Panel 3) Gerak putar perlahan atau sudut 3-quarter view memperlihatkan jatuh bahan/proporsi asli; (Panel 4) Macro close-up detail tekstur kain, motif bordir/renda, jahitan, kancing, atau label kemasan asli; (Panel 5) Demonstrasi fitur fungsional utama secara nyata (bukaan kancing, bahan adem jatuh, tekstur formula, cara pakai praktis); (Panel 6) Bukti pemakaian nyata / uji gerak ringan (melangkah santai, kibasan kain, usap anti-kusut, atau hasil oles); (Panel 7) Detail sudut lain & kenyamanan saat dipakai seharian; (Panel 8) Pose setengah/tiga-perempat badan yang rapi dan meyakinkan; (Panel 9) Lock visual produk utuh yang bersih sebagai penutup singkat padat.",
    "hookStyle": "0-2 detik Direct Product Hook: DETIK PERTAMA wajib langsung menampilkan produk unggahan di kamera dengan kalimat singkat 5–8 kata yang langsung menjelaskan nilai unggul produk ('Nih lihat jatuhnya bahan gamis ini pas dipakai...'). DILARANG KERAS membuka dengan cerita fiktif, drama lobi, atau basa-basi masalah konsumen.",
    "visualGuidance": "Estetika UGC & Showcase Affiliate Viral TikTok/Shopee yang cerah, bersih, dan fokus penuh ke produk: gunakan dinding studio krem terang / tirai linen lembut bercahaya jendela alami (DILARANG KERAS meletakkan cermin besar atau mirror-selfie di latar belakang agar AI Video tidak memunculkan pantulan klon ganda yang memegang HP!). Selarasakan kamera & audio: hanya tampilkan wajah bicara saat menghadap kamera depan/3-quarter; untuk macro kain/manset/tangan gunakan OFF-CAMERA VO.",
    "globalGuidance": "WAJIB 100% langsung membahas produk yang diunggah tanpa bertele-tele atau mengarang cerita fiktif. Terjemahkan warna & bahan foto secara alami ke Bahasa Indonesia sehari-hari (DILARANG istilah terjemahan kaku seperti 'mauve berdebu', 'sage berdebu', 'lengan padu', atau 'potongannya panjang dan melebar'—tulis 'pink keunguan lembut', 'detail lengan brokatnya rapi banget', 'cutting-nya jatuh adem dan bikin kelihatan jenjang'). Pastikan panel penutup tetap diisi kalimat VO ajakan checkout singkat ('Langsung cek keranjang kuning sekarang') agar akhir video tidak kosong tanpa suara.",
    "customDirective": "Produk (IMAGE_B) dan model kreator (IMAGE_A) wajib terkunci 100% akurat di seluruh panel tanpa cermin latar dan tanpa angka sudut di gambar. Setiap narasi/VO wajib pendek padat (5–8 kata Bahasa Indonesia santai kasual) hingga panel penutup ajakan checkout—NOL storytelling.",
    "negativePrompt": "fictional drama scene, meandering storytelling intro, background floor mirror, arched boutique mirror reflection, twin clone holding phone in mirror, mismatched reflection pose, distorted product bottle or garment, altered fabric motif or missing buttons, multi-panel collage grid in video, corner panel numbers 1 2 3 4, weird literal color labels, fake discount price tags, fake star rating popups, dark blurry clutter, medical miracle claims"
  },
  "howto-cooking": {
    "creativeFramework": "Alur 'Resep Viral Anti-Gagal & Cheat-Sheet Save' (adaptif 8/9 panel): (Panel 1) Hasil matang paling menggoda dibelah/disendok beruap sebagai hook pembuka; (Panel 2) Seluruh bahan & takaran tertata rapi dalam 1 frame bersih (pemicu utama penonton klik tombol Save); (Panel 3-4) Persiapan bumbu/potongan cepat dengan urutan jelas; (Panel Tengah / Re-Hook detik 8-12) Rahasia teknik api/campuran kunci agar tekstur renyah/lembut sempurna dan tidak gagal + momen sizzle di wajan; (Panel Pra-Akhir) Penyelesaian masak hingga warna keemasan menggugah selera; (Panel Akhir) Plating siap santap / suapan pertama + 1 tips variasi praktis.",
    "hookStyle": "0-3 detik Appetite + Easy-Win Hook: Tampilkan hasil masakan paling lumer/renyah di detik pertama disertai janji praktis yang jujur ('Cuma modal bahan kulkas 10 menit, hasilnya seenak resto—ini kuncinya!').",
    "visualGuidance": "Perpaduan sudut POV memasak 45 derajat dan top-down 90 derajat di atas meja dapur terang-bersih; backlight hangat menonjolkan uap panas dan kilau bumbu alami; bila mode VLOG aktif, kreator menyapa singkat saat mencicipi hasil akhir.",
    "globalGuidance": "Urutan memasak, bahan, dan teknik dapur wajib akurat serta aman dipraktikkan di rumah (penggunaan pisau & minyak panas wajar, bahan mudah didapat, menghormati kehalalan & kebersihan makanan).",
    "customDirective": "Anchor = tangan/celemek juru masak, wajan/alat utama, serta perubahan logis bahan dari mentah ke matang tanpa melompat ajaib. VO Bahasa Indonesia padat dan to-the-point memandu langkah & takaran kunci. Engagement Trigger: tata Panel Bahan serapi kartu resep agar rasio Bookmark/Save tinggi.",
    "negativePrompt": "unsafe knife handling, raw food teleporting into unrelated dish, greasy dirty stove, pan changing color mid-recipe, brand sales pitch"
  },
  "howto-diy": {
    "creativeFramework": "Alur 'Kreasi DIY Fungsional & Rapi' (adaptif 8/9 panel): (Panel 1) Barang hasil DIY sedang digunakan & bekerja cerdas sebagai pembuka; (Panel 2) Bahan sederhana & perkakas ditata rapi di atas meja kerja (flat-lay cheat-sheet); (Panel 3-4) Pengukuran dan pemotongan/pembentukan dasar secara presisi; (Panel Tengah / Re-Hook detik 8-12) Momen perakitan kunci ('klik' sambungan presisi) saat bahan sederhana berubah menjadi benda fungsional keren; (Panel Pra-Akhir) Penghalusan & sentuhan akhir estetis; (Panel Akhir) Uji pakai nyata di rumah + perbandingan bahan awal vs hasil jadi.",
    "hookStyle": "0-3 detik Functional Reveal Hook: Tunjukkan kecanggihan/kerapian fungsi hasil jadinya terlebih dahulu di 3 detik pertama sebelum mengungkap bahwa benda itu dibuat sendiri dari bahan sederhana.",
    "visualGuidance": " Sudut POV tangan pengrajin & top-down di atas meja kerja bersih bercahaya terang merata, sehingga setiap ukuran lipatan/sambungan terlihat tajam di layar vertikal.",
    "globalGuidance": "Proyek DIY wajib benar-benar berguna, kokoh, dan aman dipraktikkan (hindari 'fake 5-minute craft' tak berguna, listrik tegangan tinggi terbuka, atau bahan beracun).",
    "customDirective": "Anchor = tangan pembuat, perkakas, dan warna/bentuk bahan dasar yang bertransformasi konsisten dari awal hingga selesai. VO Bahasa Indonesia ringkas memandu ukuran & trik kerapian. Engagement Trigger: solusi fungsional nyata mendorong penonton klik Save untuk proyek akhir pekan.",
    "negativePrompt": "useless fake craft gimmick, exposed dangerous live wires, messy floor clutter, material color changing randomly, tool commercial"
  },
  "howto-survival": {
    "creativeFramework": "Alur 'Teknik Survival & Kesiapsiagaan Alam Teruji' (adaptif 8/9 panel): (Panel 1) Bukti teknik bekerja nyata di alam terbuka (api menyala di ranting lembap, shelter berdiri rapat, air tersaring jernih); (Panel 2) Alat minimal & bahan alam sekitar yang dikumpulkan; (Panel 3-4) Langkah penyusunan struktur dasar secara sistematis; (Panel Tengah / Re-Hook detik 8-12) Kesalahan fatal yang paling sering dilakukan pemula di hutan beserta koreksi teknik fisika yang benar; (Panel Pra-Akhir) Pengujian ketahanan/keberhasilan di lapangan; (Panel Akhir) Hasil bekerja aman + 1 aturan keselamatan wajib.",
    "hookStyle": "0-3 detik Field-Tested Proof Hook: Tampilkan langsung teknik darurat berhasil bekerja di medan luar ruang pada 3 detik pertama disertai kalimat pembuka sigap ('Kalau terjebak hujan di jalur pendakian, jangan tumpuk kayu seperti biasa—pakai susunan ini').",
    "visualGuidance": "Sinematografi outdoor jernih (POV tangan praktisi outdoor atau host lapangan dengan cahaya alami tajam) yang memperlihatkan struktur tali, susunan kayu, atau lapisan saringan secara detail.",
    "globalGuidance": "Ajarkan hanya teknik kesiapsiagaan alam yang benar, legal, dan berprinsip Leave No Trace (air saringan darurat tetap wajib direbus, api dijaga aman & dipadamkan tuntas, tanpa jerat satwa liar dan tanpa memakan tanaman liar tak dikenal).",
    "customDirective": "Anchor = tangan/jaket outdoor praktisi dan peralatan utama (paracord, ferro rod, botol stainless) konsisten di semua panel. VO Bahasa Indonesia tegas, tenang, dan edukatif. Engagement Trigger: ilmu penyelamatan praktis sangat tinggi rasio Bookmark/Save & Share-nya.",
    "negativePrompt": "illegal animal snares, eating unknown wild mushrooms, uncontrolled wildfire hazard, fake indoor plastic plants, dangerous explosives"
  },
  "howto-repair": {
    "creativeFramework": "Alur 'Perbaikan Mandiri Presisi & Hemat Biaya' (adaptif 8/9 panel): (Panel 1) Kontras tajam barang rusak menyebalkan vs hasil perbaikan mulus seperti baru; (Panel 2) Tunjukkan titik kerusakan dari dekat beserta alat/bahan perbaikan yang dibutuhkan; (Panel 3-4) Pembersihan permukaan & langkah perbaikan dasar; (Panel Tengah / Re-Hook detik 8-12) Trik bengkel/tukang berpengalaman agar sambungan kuat dan bekas perbaikan rata tak terlihat; (Panel Pra-Akhir) Finishing rapi; (Panel Akhir) Uji tarik/fungsi kuat + estimasi penghematan praktis.",
    "hookStyle": "0-3 detik Don't-Throw-It-Away Fix Hook: Buka dengan masalah kerusakan harian yang sering bikin orang beli baru atau keluar biaya mahal, lalu tunjukkan sekilas hasil mulusnya ('Engsel lemari jebol jangan langsung ganti pintu—cukup 5 menit pakai trik ini').",
    "visualGuidance": "Sudut POV teknisi 45 derajat dengan pencahayaan samping yang jujur memperlihatkan tekstur kerusakan awal hingga tertutup mulus di titik yang sama persis.",
    "globalGuidance": "Prosedur pertukangan/perbaikan ringan wajib logis dan mengutamakan keselamatan (pakai sarung tangan/kacamata saat mengamplas atau mengelem; dilarang mengutak-atik panel listrik induk PLN, pipa gas bertekanan, atau sistem rem vital).",
    "customDirective": "Anchor = tangan bersarung tangan kerja + objek yang diperbaiki terkunci di titik kerusakan yang konsisten. VO Bahasa Indonesia lugas ala teknisi ramah yang membocorkan trik rapi. Engagement Trigger: solusi hemat pengeluaran rumah tangga memicu tombol Save masif.",
    "negativePrompt": "live mains electrical hazard, gas pipe tampering, bare hands on harsh adhesives, damage spot jumping locations, brand advertisement"
  },
  "howto-home-hacks": {
    "creativeFramework": "Alur 'Trik Rumah Tangga Cerdas 30 Detik' (adaptif 8/9 panel): (Panel 1) Masalah berantakan/merepotkan di rumah langsung beres rapi dalam satu gerakan cerdas; (Panel 2) Kondisi masalah awal & benda sederhana di rumah yang digunakan; (Panel 3-4) Langkah lipat/susun/bersih tahap awal dengan gerakan jelas; (Panel Tengah / Re-Hook detik 8-12) Kunci lipatan atau sudut penataan yang membuat hasilnya mengunci rapi dan tidak mudah berantakan lagi; (Panel Pra-Akhir) Penyelesaian cepat; (Panel Akhir) Perbandingan sudut rumah semrawut vs tertata lega.",
    "hookStyle": "0-3 detik Everyday Home Relief Hook: Sentuh langsung kerepotan harian di rumah/kos dalam 3 detik pertama ('Kabel casan selalu melilit atau sprei karet susah dilipat rapi? Pakai cara kunci sudut ini').",
    "visualGuidance": "Pencahayaan rumah pagi yang terang-hangat (editorial home clean), sudut POV mata/top-down jernih, tempo tangan cukup jelas pada langkah kuncian agar penonton bisa langsung mempraktikkan sambil memegang HP.",
    "globalGuidance": "100% aman untuk keluarga & berdasar fisika nyata: dilarang keras mencampur bahan pembersih berbahaya (seperti pemutih + cuka/amonia) dan dilarang memakai trik edit video mundur palsu.",
    "customDirective": "Anchor = tangan pelaku + warna kain/wadah/meja rumah tangga konsisten di seluruh panel. VO Bahasa Indonesia ramah, jelas, dan cepat. Engagement Trigger: format 'Life-Hack Wajib Simpan' yang sangat sering diteruskan ke grup WA keluarga.",
    "negativePrompt": "mixing bleach and vinegar or ammonia, fake reverse-cleaning trick, dark dirty room clutter, cloth changing color mid-fold, hard-sell detergent ad"
  },
  "howto-gardening": {
    "creativeFramework": "Alur 'Berkebun Subur di Pot & Lahan Sempit' (adaptif 8/9 panel): (Panel 1) Panen cabai/sayur segar atau tanaman hias rimbun sehat di teras sempit sebagai pembuka; (Panel 2) Bibit/sisa dapur, komposisi media tanam gembur, dan pot berlubang drainase; (Panel 3-4) Cara potong pangkal/tanam dengan kedalaman yang tepat; (Panel Tengah / Re-Hook detik 8-12) Kesalahan #1 yang bikin tanaman pemula cepat kuning/busuk akar beserta takaran siram & sinar yang benar; (Panel Pra-Akhir) Pertumbuhan tunas & akar putih sehat secara bertahap; (Panel Akhir) Tanaman rimbun siap panen + rangkuman jadwal perawatan.",
    "hookStyle": "0-3 detik Harvest-in-Small-Space Hook: Tunjukkan hasil panen segar dari pot kecil terlebih dahulu untuk mematahkan anggapan bahwa berkebun butuh halaman luas.",
    "visualGuidance": "Cahaya matahari pagi alami yang segar, close-up tekstur tanah poros, embun di daun hijau cerah, dan pot yang konsisten di sudut balkon/teras asri.",
    "globalGuidance": "Ilmu berkebun wajib akurat secara botani (media poros, drainase, pencahayaan tropis)—tanpa klaim ramuan ajaib berbuah dalam semalam dan tanpa pestisida kimia keras di dalam rumah.",
    "customDirective": "Anchor = jenis tanaman spesifik (bentuk daun & batang tidak berganti spesies di tengah video!), pot yang sama, dan tangan berkebun konsisten. VO Bahasa Indonesia hangat & informatif. Engagement Trigger: takaran media tanam & jadwal siram memicu tingkat Save tinggi.",
    "negativePrompt": "plant morphing into different species mid-growth, fake overnight tree miracle, indoor toxic pesticide spray, artificial plastic leaves"
  },
  "howto-outdoor": {
    "creativeFramework": "Alur 'Simpul Tali & Trik Kemah Anti-Ribet' (adaptif 8/9 panel): (Panel 1) Bukti simpul menahan tarikan beban kencang lalu terbuka bersih hanya dengan 1 tarikan ujung tali; (Panel 2) Tali kontras & tiang/cincin tambatan yang digunakan; (Panel 3-4) Lingkaran pertama & jalur silang tali diperlihatkan perlahan dari dekat; (Panel Tengah / Re-Hook detik 8-12) Lipatan pengunci (quick-release loop) yang membedakan simpul benar vs simpul kusut; (Panel Pra-Akhir) Pengencangan rapi menahan beban tenda/flysheet/barang; (Panel Akhir) Demonstrasi buka-cepat 1 detik + fungsi utamanya di lapangan.",
    "hookStyle": "0-3 detik Lock-and-Quick-Release Hook: Tunjukkan langsung keajaiban fungsional simpul—menegang sekuat baja saat ditarik beban, namun langsung lepas rapi begitu ujung kuncinya ditarik.",
    "visualGuidance": "Wajib menggunakan tali berwarna kontras cerah (oranye/kuning) di depan latar kayu/hutan teduh dari sudut POV atas tangan sehingga alur silang tali terbaca 100% jelas di layar HP.",
    "globalGuidance": "Gunakan simpul standar kepanduan & pengikatan aman (taut-line hitch, trucker's hitch, bowline, Siberian hitch) untuk kemah, ikat barang, atau jemuran—bukan jerat berbahaya.",
    "customDirective": "Anchor mutlak = warna & diameter tali serta batang tambatan tidak berubah di seluruh panel; geometri lilitan tali harus berkesinambungan logis. VO Bahasa Indonesia memandu arah tangan ('silangkan ke atas, masukkan kolong...'). Engagement Trigger: video simpul praktis punya rasio Save & Replay tertinggi di kategori outdoor.",
    "negativePrompt": "impossible tangled rope glitch, rope changing color between shots, dangerous neck noose, motion-blurred hands hiding knot"
  },
  "howto-science": {
    "creativeFramework": "Alur 'Eksperimen Sains Visual Rumah yang Ajaib' (adaptif 8/9 panel): (Panel 1) Momen puncak fenomena fisika/optik tampak melawan logika tepat di depan kamera; (Panel 2) Bahan-bahan rumah tangga aman tertata rapi di meja; (Panel 3-4) Langkah penyiapan & pencampuran dengan takaran jelas; (Panel Tengah / Re-Hook detik 8-12) Pemicu reaksi dijalankan dalam macro slow-motion memperlihatkan perubahan wujud/gerak fluida/cahaya; (Panel Pra-Akhir) Sudut dekat memperjelas bukti ilmiahnya; (Panel Akhir) Penjelasan alasan sainsnya dalam 1 kalimat sederhana yang bikin manggut-manggut.",
    "hookStyle": "0-3 detik Counter-Intuitive Physics Hook: Buka langsung saat reaksi visual paling ajaib terjadi di depan mata tanpa penjelasan panjang di awal ('Air di gelas terbalik ini nggak tumpah setetes pun cuma gara-gara selembar tisu tipis—kok bisa?').",
    "visualGuidance": "Pencahayaan studio bersih berlatar kontras agar kilau air, gelembung, pembiasan cahaya, atau tekstur fluida terlihat jernih; kombinasi macro close-up dan ekspresi takjub presenter/tangan pelaku.",
    "globalGuidance": "100% aman dipraktikkan oleh pelajar, orang tua, dan anak di rumah menggunakan bahan dapur/alat tulis aman. Dilarang keras menampilkan asam keras, ledakan api, gas tertutup bertekanan, atau klaim listrik gratis abadi (free-energy hoax).",
    "customDirective": "Anchor = wadah bening, warna cairan/alat, dan tangan pelaku eksperimen konsisten penuh. VO Bahasa Indonesia antusias menjelaskan langkah sekaligus rahasia fisika di baliknya secara populer. Engagement Trigger: sangat disukai untuk disimpan (Save) sebagai ide eksperimen akhir pekan.",
    "negativePrompt": "hazardous explosive chemicals, lab acid burns, fake free-energy perpetual motion, messy cluttered background, gibberish math formulas"
  },
  "howto-art": {
    "creativeFramework": "Alur 'Trik Menggambar & Lukis Langsung Hidup' (adaptif 8/9 panel): (Panel 1) Perbandingan cara menggambar kaku pemula ( ❌ ) vs hasil berdimensi hidup ( ✓ ) atau sapuan highlight terakhir yang menghidupkan karya; (Panel 2) Kertas bertekstur & alat gambar sederhana di meja; (Panel 3-4) Garis bantu bentuk dasar geometris yang mudah ditiru siapa pun; (Panel Tengah / Re-Hook detik 8-12) Trik penempatan gelap-terang (shading/blend) yang mengubah sketsa datar langsung tampak timbul 3D; (Panel Pra-Akhir) Detail tekstur & titik cahaya (catchlight/highlight); (Panel Akhir) Reveal karya selesai dari dekat + dorongan mencoba sendiri.",
    "hookStyle": "0-3 detik Beginner-vs-Pro Art Fix Hook: Buka dengan kontras visual cepat 'Berhenti menggambar mata/pohon/wajah kaku seperti ini—mulai dari bentuk dasar sederhana ini!' atau reveal sapuan akhir paling memuaskan.",
    "visualGuidance": "Top-down flat-lay bebas bayangan tangan dengan pencahayaan CRI tinggi di atas meja gambar estetik, diselingi macro 30 derajat memperlihatkan goresan pensil/kuas di serat kertas.",
    "globalGuidance": "Objek gambar wajib 100% orisinal (potret karakter fiktif, lanskap alam, perspektif bangunan, bunga, makanan)—jangan menjiplak karakter komik/anime berhak cipta.",
    "customDirective": "Anchor mutlak = posisi gambar di halaman kertas, subjek lukisan yang sama berkembang bertahap secara logis (tidak berubah jadi lukisan lain!), dan alat gambar konsisten. VO Bahasa Indonesia santai membimbing proporsi & trik bayangan. Engagement Trigger: format koreksi cara gambar sangat tinggi rasio Bookmark/Save-nya.",
    "negativePrompt": "drawing morphing into completely different artwork mid-video, copyrighted anime characters, dark hand shadow blocking sketch, digital glitch artifacts"
  },
  "howto-productivity": {
    "creativeFramework": "Alur 'Sistem Fokus & Kerja Rapi Anti-Kewalahan' (adaptif 8/9 panel): (Panel 1) Kontras jujur antara kepala penuh distraksi/daftar tugas menumpuk vs sistem meja & catatan ringkas yang bikin kerjaan beres tepat waktu; (Panel 2) Kesalahan umum penyebab sibuk seharian tapi tak produktif; (Panel 3-4) Setup metode sederhana dalam 2 menit (aturan 3 prioritas inti, blok waktu fokus); (Panel Tengah / Re-Hook detik 8-12) Trik praktis menahan godaan buka HP di menit ke-10 yang jarang disadari orang; (Panel Pra-Akhir) Progres tugas tercentang tuntas satu per satu; (Panel Akhir) Menutup laptop tepat waktu dengan pikiran tenang + ringkasan metode 1-2-3.",
    "hookStyle": "0-3 detik Overwhelmed-to-Clear Hook: Sentuh langsung titik lelah pekerja & mahasiswa ('Merasa capek banget seharian tapi kerjaan utama malah belum kesentuh? Ubah cara nulis to-do list kamu pakai aturan 3-kotak ini').",
    "visualGuidance": "Estetika meja kerja hangat editorial (Warm Desk Setup): cahaya alami jendela, buku catatan kertas & pena tajam tanpa teks cakar ayam berantakan, timer analog, atau mode VLOG tenang kreator di meja kerja.",
    "globalGuidance": "Ajarkan kebiasaan produktivitas yang manusiawi, berkelanjutan, dan menjaga kesehatan mental—hindari glorifikasi begadang jam 3 pagi atau tekanan kerja toksik.",
    "customDirective": "Anchor = tata letak meja kerja, buku catatan, cangkir, dan pakaian/tangan pengguna konsisten di semua panel. VO Bahasa Indonesia jernih, terstruktur, dan menenangkan. Engagement Trigger: tutup dengan kerangka aturan singkat yang langsung ingin di-Save penonton untuk dipakai besok pagi.",
    "negativePrompt": "toxic sleep-deprivation hustle culture, messy illegible text on laptop screen, dirty chaotic desk, aggressive yelling guru style"
  }
};

/**
 * Categories that rely strictly on pure visual motion, facial/body expression,
 * pantomime behavior, or ASMR soundscape without spoken voiceover by default.
 * NOTE: `time-travel` and `pov-experience` are EXCLUDED here so their voiced
 * VLOG / First-Person POV formats remain enabled by default, while `stickman`
 * defaults to pure silent expressive visual storytelling (overridable via UI).
 */
export const SILENT_BY_DEFAULT_CATEGORIES = new Set([
  'stickman',
  'satisfying-restoration',
  'scenic-aesthetic',
  'ai-transformation',
  'miniature-giant',
]);

export const ALLOWED_VOICE_TAG_MAP = Object.freeze({
  '[excited]': 'in an excited, enthusiastic voice',
  '[curious]': 'in a curious, intrigued tone',
  '[urgent]': 'in an urgent, tense voice',
  '[breathless]': 'in a breathless, urgent voice',
  '[panicked]': 'in a panicked, urgent tone',
  '[rushed]': 'in a fast, rushed delivery',
  '[nervous laugh]': 'with a brief nervous chuckle',
  '[relieved]': 'with a relieved exhale',
  '[warm]': 'in a warm, friendly tone',
  '[playful]': 'in a light, playful tone',
  '[confident]': 'in a calm, confident voice',
  '[skeptical]': 'in a skeptical, questioning tone',
  '[dramatic pause]': 'with a deliberate dramatic pause',
  '[gasps, whispering]': 'in a tense, gasped half-whisper',
  '[awed, low voice]': 'in a slow, awed low voice',
  '[hushed, tense]': 'in a hushed, tense whisper',
  '[soft sigh]': 'with a soft sigh',
});

const VOICE_TAG_NAME_PATTERN =
  '(?:breathless|panicked|rushed|nervous\\s+laugh|gasps?,?\\s*whispering|awed,?\\s*low\\s+voice|hushed,?\\s*tense|soft\\s+sigh|urgent|excited|curious|relieved|warm|playful|confident|skeptical|dramatic\\s+pause|whispering)';

/**
 * Extracts a leading English TTS vocal expression tag (e.g. `[breathless]` or `[gasps, whispering]`)
 * without confusing speaker prefixes like `[Raka]:` or structural tags like `[Panel 1]`.
 */
export function extractLeadingVoiceTag(rawText = '') {
  const trimmed = String(rawText || '').trim();
  const re = new RegExp(`^\\[(${VOICE_TAG_NAME_PATTERN})\\]\\s*(.*)$`, 'i');
  const m = re.exec(trimmed);
  if (!m) {
    return { voiceTag: '', cleanedText: trimmed };
  }
  const inner = m[1].toLowerCase().replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').trim();
  return {
    voiceTag: `[${inner}]`,
    cleanedText: String(m[2] || '').trim(),
  };
}

/**
 * Normalizes a panel's TTS vocal cue (`[tag]`) and automatically enforces a cinematic slow/hushed
 * intonation contrast on the final panel when earlier panels carried high energy/panic.
 */
export function normalizeSceneVoiceTag(
  rawTag = '',
  { hasSpeech = true, isFinalPanel = false, priorHighEnergy = false } = {}
) {
  if (!hasSpeech) return '';
  let tag = '';
  const candidate = String(rawTag || '').trim();
  if (candidate) {
    const inner = candidate.replace(/^\[+|\]+$/g, '').toLowerCase().replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').trim();
    if (inner && /^[a-z,\s-]+$/.test(inner) && inner.split(/\s+/).length <= 4) {
      const bracketed = `[${inner}]`;
      if (ALLOWED_VOICE_TAG_MAP[bracketed] || new RegExp(`^\\[${VOICE_TAG_NAME_PATTERN}\\]$`, 'i').test(bracketed)) {
        tag = bracketed;
      }
    }
  }

  if (isFinalPanel && priorHighEnergy) {
    if (!tag || /breathless|panicked|rushed|excited|urgent|shout/i.test(tag)) {
      return '[gasps, whispering]';
    }
  }

  return tag;
}

/**
 * Converts a bracketed TTS tag (`[breathless]`) into English vocal delivery prose so video engines
 * (Veo, Kling, Wan) never accidentally read bracketed metadata aloud inside the spoken quote.
 */
export function voiceTagToVideoDeliveryPhrase(voiceTag = '') {
  const norm = String(voiceTag || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!norm) return '';
  if (ALLOWED_VOICE_TAG_MAP[norm]) return ALLOWED_VOICE_TAG_MAP[norm];
  const inner = norm.replace(/^\[+|\]+$/g, '').trim();
  return inner ? `in a ${inner} voice` : '';
}

/**
 * Formats one spoken line for TTS copy-export (ElevenLabs style):
 *   `1. [0.0s-3.7s] [breathless] Raka: "Lari ke tempat lapang!"`
 */
export function formatTtsExportLine({
  index = 1,
  timeSlot = '',
  voiceTag = '',
  line = '',
} = {}) {
  const cleanLine = String(line || '').trim();
  const normTag = String(voiceTag || '').trim();
  const tagPrefix = normTag ? `${normTag} ` : '';
  const speakerMatch = /^([A-ZÀ-ÖØ-Ý][\w\s.'-]{0,22}):\s*(.+)$/i.exec(cleanLine);
  const body = speakerMatch
    ? `${speakerMatch[1].trim()}: "${speakerMatch[2].trim().replace(/^["“”]+|["“”]+$/g, '')}"`
    : `"${cleanLine.replace(/^["“”]+|["“”]+$/g, '')}"`;
  const timePrefix = timeSlot ? `[${timeSlot}] ` : '';
  return `${index}. ${timePrefix}${tagPrefix}${body}`;
}

const STAGE_DIRECTION_PATTERNS = [
  /\bkamera\s+(?:swafoto|selfie|bergeser|melebar|merekam|menyorot|mengikuti|mendekat|menjauh|berputar|bergerak|statis|handheld|pov|orang\s+pertama|di\s+tangan)\b/i,
  /\b(?:sudut\s+kamera|lensa\s+kamera|mata\s+kamera|gerakan\s+kamera|ke\s+arah\s+lensa|transisi\s+(?:kamera|cepat|zoom|cut)|cut\s+ke\s+(?:panel|adegan))\b/i,
  /\b(?:wide\s+shot|close-?up|medium\s+shot|extreme\s+close-?up|tracking\s+shot|crane\s+shot|over-the-shoulder|low\s+angle|high\s+angle|dolly\s+in|push-?in|pull-?out|pan\s+left|pan\s+right|static\s+tripod|handheld\s+selfie|first-person\s+pov|establishing\s+shot|overhead\s+flat-?lay|top-?down\s+shot|macro\s+shot|b-?roll|end-?card)\b/i,
  /\bvlogger\s+(?:menyapa|menunjuk|berjalan|berlari|bersembunyi|menoleh|memegang|merekam|berbisik|melihat|bereaksi|terkejut|panik|mengajak|melangkah)\b/i,
  /^\s*(?:ia|dia|subjek|karakter(?:\s+utama)?|protagonis|kreator|model|host|presenter|narator)\s+(?:menunjuk|memegang\s+(?:kamera|produk)|merekam|menyapa|menoleh(?:\s+ke\s+kamera)?|berjalan\s+menyusuri|melakukan\s+aksi|bersembunyi|mengintip|memperlihatkan\s+produk|menampilkan\s+hasil)\b/i,
  /^\s*(?:tangan\s+(?:kreator|presenter|subjek|model)|layar\s+menampilkan|teks\s+muncul|produk\s+ditampilkan)\b/i,
  /\b(?:adegan\s+ke-\d+|subjek\s+melakukan\s+aksi|subjek\s+menjalankan\s+aksi|reaksi\s+ekspresif\s+yang\s+alami|berlangsung\s+secara\s+berkesinambungan)\b/i,
];

const DANGLING_TAIL_WORDS = new Set([
  // Bahasa Indonesia prepositions, conjunctions, relative markers & incomplete modifiers
  'di', 'ke', 'dari', 'antara', 'balik', 'dalam', 'pada', 'untuk', 'dengan', 'tanpa',
  'menuju', 'hingga', 'sampai', 'seperti', 'bagai', 'oleh', 'tentang', 'terhadap',
  'dan', 'atau', 'serta', 'lalu', 'kemudian', 'sambil', 'ketika', 'saat', 'karena',
  'sebab', 'jika', 'kalau', 'bila', 'agar', 'supaya', 'bahwa', 'namun', 'tetapi', 'tapi',
  'yang', 'hampir', 'sedang', 'akan', 'baru', 'masih', 'sangat', 'amat', 'paling', 'agak',
  'para', 'sang', 'si', 'sebuah', 'seekor', 'seorang',
  // English prepositions, conjunctions & articles
  'in', 'on', 'at', 'to', 'from', 'into', 'onto', 'between', 'behind', 'under', 'over',
  'through', 'across', 'toward', 'towards', 'with', 'without', 'for', 'of', 'by', 'about',
  'and', 'or', 'but', 'nor', 'so', 'yet', 'while', 'when', 'because', 'although', 'if',
  'that', 'which', 'who', 'whose', 'almost', 'very', 'quite', 'the', 'a', 'an',
]);

const OBSCURED_OR_BACK_TURNED_REGEX =
  /\b(?:from\s+behind|back\s+turned|turned\s+away|facing\s+away|walking\s+away|running\s+away|hiding\s+behind|peeking\s+from\s+behind|crouching\s+behind|over-the-shoulder|ots\s+shot|back\s+view|rear\s+view|silhouette|extreme\s+wide|hands\s+only|close-?up\s+of\s+hands|hands\s+(?:slicing|pouring|assembling|mixing|crafting|repairing)|overhead\s+flat-?lay|top-?down(?:\s+flat-?lay|\s+shot)?|tabletop\s+flat-?lay|macro\s+extreme\s+close-?up|product\s+packshot|clean\s+hero\s+end-?card|3d\s+cross-?section|cutaway\s+diagram|microscopic\s+view|membelakangi|dari\s+belakang|berbalik\s+badan|menjauh\s+dari\s+kamera|sembunyi\s+di\s+balik|bersembunyi\s+di\s+balik|mengintip\s+dari\s+balik|dari\s+balik\s+batang|dari\s+balik\s+batu|dari\s+balik\s+pohon|tampak\s+belakang|siluet)\b/i;

const FIRST_PERSON_POV_REGEX =
  /\b(?:first-?person\s+(?:eye-?level\s+)?pov|pov\s+eye-?level|protagonist's\s+own\s+eyes|sudut\s+(?:pandang\s+)?mata\s+orang\s+pertama|mata\s+kamera)\b/i;

/**
 * Extracts explicit quoted dialogue ("...", “...”, '...') from a mixed beat/stage description,
 * returning null if no genuine multi-word spoken quote is found.
 */
export function extractQuotedDialogueOrNull(rawText = '') {
  if (!rawText) return null;
  const text = String(rawText).trim();
  const quoteMatches = [
    ...text.matchAll(/["“”]([^"“”]{4,160})["“”]/g),
    ...text.matchAll(/(?:[:\-–—]\s*|\s)['‘]([^'’]{4,160})['’]/g),
  ];
  for (const match of quoteMatches) {
    const candidate = String(match[1] || '').trim();
    if (candidate.split(/\s+/).filter(Boolean).length >= 2 && !isStageDirectionNotDialogue(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Detects whether a line is actually a visual stage/camera direction or blocking note
 * rather than authentic spoken dialogue or narrator voiceover.
 */
export function isStageDirectionNotDialogue(rawText = '') {
  if (!rawText) return false;
  const text = String(rawText).trim();
  if (!text) return false;
  return STAGE_DIRECTION_PATTERNS.some((rx) => rx.test(text));
}

function stripStructuralVoPrefixes(rawText = '') {
  let text = String(rawText || '').replace(/\s+/g, ' ').trim();
  // Iteratively peel leading bracket tags, Panel/Scene/Beat headers, timestamps, and beat labels
  for (let pass = 0; pass < 4; pass++) {
    const prev = text;
    text = text
      .replace(/^\s*\[[^\]]*\]\s*[:\-–—·]?\s*/g, '')
      .replace(
        /^\s*(?:panel|scene|beat|shot|adegan)\s*\d+(?:\s*[-–—]\s*\d+)?\s*(?:\[[^\]]*\]|\([^)]*\))?\s*(?:,?\s*(?:detik|sec|second|seconds|s|d)\s*\d+(?:\.\d+)?(?:\s*[-–—]\s*\d+(?:\.\d+)?)?\s*(?:detik|sec|s|d)?)?\s*[:\-–—·]*\s*/i,
        ''
      )
      .replace(
        /^\s*(?:detik|sec|seconds?)\s*\d+(?:\.\d+)?(?:\s*[-–—]\s*\d+(?:\.\d+)?)?\s*[:\-–—·]*\s*/i,
        ''
      )
      .replace(
        /^\s*(?:hook(?:\s+[^:\-–—]{1,24})?|setup|eksplorasi(?:\s+lokasi)?|mulai\s+interaksi|eskalasi|escalation|komplikasi|complication|klimaks|climax|penyelesaian|resolusi|resolution|payoff|ending|penutup|punchline(?:\s+penutup)?|loop|twist|intro|outro|vo|voiceover|narasi|dialog|dialogue)\s*[:\-–—·]\s*/i,
        ''
      )
      .trim();
    if (text === prev) break;
  }
  return text;
}

function stripDanglingTailWords(words = [], minKeep = 2) {
  const result = [...words];
  while (result.length > minKeep) {
    const lastClean = result[result.length - 1]
      .toLowerCase()
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (lastClean && DANGLING_TAIL_WORDS.has(lastClean)) {
      result.pop();
    } else {
      break;
    }
  }
  return result;
}

const NON_SPEAKER_LABEL_REGEX =
  /^(?:panel|scene|beat|shot|adegan|detik|sec|seconds?|hook|setup|eksplorasi|mulai|eskalasi|escalation|komplikasi|complication|klimaks|climax|penyelesaian|resolusi|resolution|payoff|ending|penutup|punchline|loop|twist|intro|outro|vo|voiceover|narasi|narration|dialog|dialogue|sfx|audio|camera|kamera)\b/i;

export function stripSpeakerPrefix(rawText = '') {
  const text = String(rawText || '').trim();
  const m = /^\[?([A-ZÀ-ÖØ-Ý][\w\s.'-]{0,22})\]?\s*:\s*(.+)$/i.exec(text);
  if (m && !NON_SPEAKER_LABEL_REGEX.test(m[1].trim())) {
    return m[2].trim();
  }
  return text;
}

/**
 * Strips structural beat prefixes ("Panel 1 [Hook 0-3d]:", "Panel 1-2, detik 0-2 — Hook:", etc.),
 * blocks third-person camera/stage descriptions (extracting embedded quoted speech if present),
 * normalizes stiff unpronounceable translationese ("swafoto" -> "selfie"), and trims cleanly at
 * sentence/clause boundaries without ever leaving dangling prepositions ("di antara", "dari balik").
 */
export function sanitizeVoiceoverLine(rawText = '', maxWords = 12, options = {}) {
  if (!rawText || maxWords <= 0) return '';
  const preserveSpeakerPrefix = Boolean(options?.preserveSpeakerPrefix);

  let workingRaw = String(rawText || '').replace(/\s+/g, ' ').trim();
  workingRaw = extractLeadingVoiceTag(workingRaw).cleanedText;
  let extractedSpeaker = '';

  // Capture speaker prefix before structural bracket peeling so `[Raka]: "..."` or `Raka: "..."` is recognized
  const earlySpeakerMatch = /^\[?([A-ZÀ-ÖØ-Ý][\w\s.'-]{0,22})\]?\s*:\s*(.+)$/i.exec(workingRaw);
  if (earlySpeakerMatch && !NON_SPEAKER_LABEL_REGEX.test(earlySpeakerMatch[1].trim())) {
    const candidateSpeaker = earlySpeakerMatch[1].trim();
    const candidateRest = extractLeadingVoiceTag(earlySpeakerMatch[2].trim()).cleanedText;
    const quotedRest = /^["“”'‘]([^"“”'’]{2,240})["“”'’]\s*$/.exec(candidateRest);
    if (quotedRest) {
      extractedSpeaker = candidateSpeaker;
      workingRaw = extractLeadingVoiceTag(quotedRest[1].trim()).cleanedText;
    } else if (preserveSpeakerPrefix && candidateRest.length >= 2) {
      extractedSpeaker = candidateSpeaker;
      workingRaw = candidateRest;
    }
  }

  let cleaned = stripStructuralVoPrefixes(workingRaw);
  cleaned = extractLeadingVoiceTag(cleaned).cleanedText;
  if (!cleaned) return '';

  // Also check speaker label after structural prefix removal (e.g. `Panel 1: Nadia: "[excited] Guys, lihat ini!"`)
  const speakerQuotedMatch = /^\[?([A-ZÀ-ÖØ-Ý][\w\s.'-]{0,22})\]?\s*:\s*["“”'‘]([^"“”'’]{2,240})["“”'’]\s*$/i.exec(cleaned);
  if (speakerQuotedMatch && !NON_SPEAKER_LABEL_REGEX.test(speakerQuotedMatch[1].trim())) {
    extractedSpeaker = extractedSpeaker || speakerQuotedMatch[1].trim();
    cleaned = extractLeadingVoiceTag(speakerQuotedMatch[2].trim()).cleanedText;
  }

  // Block stage/camera directions from ever being read aloud as VO; rescue embedded quoted speech if present
  if (isStageDirectionNotDialogue(cleaned)) {
    const rescuedQuote = extractQuotedDialogueOrNull(cleaned);
    if (!rescuedQuote) return '';
    cleaned = extractLeadingVoiceTag(stripStructuralVoPrefixes(rescuedQuote)).cleanedText;
  }

  cleaned = polishNaturalIndonesianVo(
    cleaned
      .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
      .replace(/\bswafoto\b/gi, 'selfie')
      .replace(/\bke\s+sisi\s+terbuka\b/gi, 'lari ke tempat lapang')
      .replace(/\bmereka\s+menuju\s+sini\b/gi, 'mereka ke arah kita')
      .replace(/\s+/g, ' ')
      .trim()
  );

  if (!cleaned || isStageDirectionNotDialogue(cleaned)) return '';

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  let selectedWords = words;
  if (words.length > maxWords) {
    const candidate = words.slice(0, maxWords);
    // 1. Prefer ending cleanly at the last full sentence boundary (. ! ?) if at least 3 words
    let cutIdx = -1;
    for (let i = candidate.length - 1; i >= 2; i--) {
      if (/[.!?]["'”’]?$/.test(candidate[i])) {
        cutIdx = i + 1;
        break;
      }
    }
    // 2. Otherwise prefer a natural clause pause (, ; —) near the target budget
    if (cutIdx === -1) {
      const minClauseWords = Math.max(4, maxWords - 2);
      for (let i = candidate.length - 1; i >= minClauseWords - 1; i--) {
        if (/[,;—–]$/.test(candidate[i])) {
          cutIdx = i + 1;
          break;
        }
      }
    }
    selectedWords = cutIdx > 0 ? candidate.slice(0, cutIdx) : candidate;
  }

  const withoutDangling = stripDanglingTailWords(selectedWords, Math.min(2, selectedWords.length));
  // Preserve natural TTS pause punctuation (..., …, !, ?, ?!) while removing broken trailing commas/dashes
  const finalSpeech = withoutDangling
    .join(' ')
    .replace(/[,;:\-–—]+$/g, '')
    .trim();
  if (!finalSpeech) return '';
  if (preserveSpeakerPrefix && extractedSpeaker) {
    return `${extractedSpeaker}: ${finalSpeech}`;
  }
  return finalSpeech;
}

/**
 * Classifies how spoken VO should synchronize with camera framing and subject orientation on a given panel,
 * preventing unnatural front lip-sync when a character has their back turned, hides behind an obstacle,
 * or shoots in First-Person POV.
 */
export function classifyPanelVoiceoverDelivery({
  shot = '',
  angle = '',
  actionText = '',
  cameraMode = 'auto',
} = {}) {
  const mode = normalizeCameraMode(cameraMode);
  const combinedVisual = `${shot} ${angle} ${actionText}`.trim();

  if (mode === 'first_person_pov' || FIRST_PERSON_POV_REGEX.test(combinedVisual)) {
    return {
      mode: 'first_person_pov_vo',
      faceVisible: false,
      audioVoLabel: 'VO [First-Person POV Vlogger — speaker behind lens, NO background lip-sync]',
      actionSyncNote: 'First-person POV — speaker is behind the camera lens; local characters listen/react naturally without mouthing the narrator voiceover.',
    };
  }

  if (OBSCURED_OR_BACK_TURNED_REGEX.test(combinedVisual)) {
    return {
      mode: 'off_camera_vo',
      faceVisible: false,
      audioVoLabel: 'VO [Off-Camera Voiceover — subject facing away, NO lip-sync]',
      actionSyncNote: 'Subject faces away or is obscured — keep mouth/jaw neutral with zero front lip-sync.',
    };
  }

  return {
    mode: 'on_camera_lipsync',
    faceVisible: true,
    audioVoLabel: 'VO [On-Camera Lip-Sync, natural ~130 WPM]',
    actionSyncNote: '',
  };
}

/**
 * Removes robotic "AI slop" clichés, stiff translationese fillers, and awkward punctuation stutter
 * so Bahasa Indonesia voiceover reads like an authentic human creator / storyteller speaking naturally.
 */
export function polishNaturalIndonesianVo(rawText = '') {
  let text = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';

  // Remove cliché robotic AI openers/fillers while preserving real human conversational dialogue
  const aiSlopPatterns = [
    /^(?:dalam video kali ini(?: kita akan)?|mari kita (?:telusuri|selami|simak bersama)|selamat datang di dunia di mana)\s*[,:-]?\s*/i,
    /^(?:pernahkah (?:anda|kamu|kalian) membayangkan(?:\s+(?:jika|kalau|bagaimana))?)\s*[,:-]?\s*/i,
    /^(?:tahukah (?:anda|kamu|kalian))\s*[?,:-]?\s*/i,
    /\s*[,;—–-]?\s*(?:sungguh menakjubkan(?: bukan)?|luar biasa bukan|patut kita ketahui bersama|perlu dicatat bahwa|jadi tunggu apa lagi)\s*[!?.,]*$/i,
  ];
  for (const pat of aiSlopPatterns) {
    text = text.replace(pat, '').trim();
  }

  // Smooth awkward literal translationese & double punctuation without breaking intentional pauses (...)
  text = text
    .replace(/\bAnda sekalian\b/gi, 'kalian')
    .replace(/\bsangat menakjubkan sekali\b/gi, 'gokil banget')
    .replace(/\bmengungkap rahasia tersembunyi\b/gi, 'bongkar rahasianya')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/([!?])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Returns the category-specific negative prompt tokens for any of the 31 categories,
 * or an empty string if the category ID is unknown or unset.
 */
export function getCategoryNegativePrompt(categoryId = '') {
  return DEFAULT_CATEGORY_PROMPTS[categoryId]?.negativePrompt || '';
}
