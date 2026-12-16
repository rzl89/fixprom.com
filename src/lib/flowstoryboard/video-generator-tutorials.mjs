/**
 * Fixprom — Official Video Generator Prompt Usage Tutorials (Updated Per 11 December 2026)
 * Single Source of Truth for ALL 12 supported video AI generators.
 * ZERO legacy rules (no Veo 2 limits, no Kling 1.5 rules, no Runway Gen-3/4 rules,
 * no Luma Ray 1.x rules, no Sora 1 limits, no uploading uncropped grid collages as single frames).
 */

export const TUTORIAL_RULES_UPDATED_DATE = '13 Desember 2026';

const LEGACY_TO_DEC2026_MODEL_ID = Object.freeze({
  'google-veo-2': 'google-veo-3-1',
  'google-veo-3': 'google-veo-3-1',
  'kling-1-5': 'kling-3-0',
  'kling-2-1': 'kling-3-0',
  'runway-gen3': 'runway-gen4-5',
  'runway-gen3-alpha': 'runway-gen4-5',
  'runway-gen4-turbo': 'runway-gen4-5',
  'luma-dream-machine': 'luma-ray3-2',
  'luma-ray2-flash': 'luma-ray3-2',
  'wan-2-1': 'wan-2-2',
  'minimax-hailuo': 'minimax-hailuo-2-3',
  'minimax-video-01-live': 'minimax-hailuo-2-3',
  'openai-sora': 'openai-sora-2',
  'openai-sora-turbo': 'openai-sora-2',
  'pika-2-0': 'pika-2-2',
  'pixverse-v3': 'pixverse-v4',
  'tencent-hunyuan': 'hunyuan-turbo',
});

export function normalizeTutorialModelId(rawModelId = 'universal-neutral') {
  const clean = String(rawModelId || 'universal-neutral').trim().toLowerCase();
  if (!clean) return 'universal-neutral';
  return LEGACY_TO_DEC2026_MODEL_ID[clean] || clean;
}

export const VIDEO_GENERATOR_TUTORIALS_DEC2026 = Object.freeze({
  'google-veo-3-1': {
    modelId: 'google-veo-3-1',
    displayName: 'Google Flow — Animate Image (Omni Flash 1.2 / Veo 3.1 Lite)',
    maxSingleClipSpec:
      'Rekomendasi Fixprom: maksimal 10 detik per klip. Omni Flash 1.2: 3–10 detik tanpa langganan, hingga 15 detik dengan Google AI Plus/Pro/Ultra. Veo 3.1 Lite: 4, 6, atau 8 detik.',
    referenceSlotsSpec:
      'Animate image — pilih satu gambar di aplikasi Google Flow Android, lalu ketuk Animate',
    audioSpec:
      'Audio/voiceover mengikuti model dan opsi yang aktif; periksa hasil ucapan secara langsung sebelum finalisasi',
    setupSteps: [
      'Buka aplikasi Google Flow di Android, buka project yang ada atau buat project baru, kemudian unggah gambar yang akan dianimasikan.',
      'Pilih gambar yang sudah diunggah pada project, lalu ketuk Animate. Untuk kategori Affiliate, gunakan satu grid storyboard utuh sebagai sumber; untuk kategori lain, gunakan frame tunggal yang sesuai dengan adegan dan aturan kategorinya.',
      'Masukkan prompt gerakan dari Fixprom. Atur Orientation agar sama dengan rasio gambar, gunakan 1 output untuk pengujian awal, lalu pilih model yang tersedia. Gunakan kartu rekomendasi Fixprom untuk merencanakan durasi setiap klip; pada alur Animate, ikuti opsi yang benar-benar ditampilkan untuk model aktif.',
    ],
    promptTips:
      'Tempel prompt gerakan Image-to-Video dari Fixprom tanpa menulis ulang isi prompt atau JSON. Pertahankan tempo, aksi, framing, suara, dan aturan visual sesuai kategori konten yang dipilih. Untuk Affiliate, instruksikan model merekonstruksi panel grid secara berurutan menjadi adegan layar penuh; jangan tampilkan contact sheet, garis pembatas, nomor panel, atau kolase pada frame video.',
    audioMixStep:
      'Negative prompt membatasi risiko salah ucap, tetapi tidak menjamin pelafalan sempurna. Dengarkan seluruh audio hasil render; untuk nama merek, istilah, atau naskah yang harus presisi, gunakan trek voiceover terpisah/rekaman TTS yang sudah diperiksa lalu sinkronkan di editor video.',
    avoidLegacyRules: [
      'JANGAN menggunakan istilah Ingredients sebagai langkah pada tutorial Animate Android. Alur aplikasi Android yang dipandu di sini adalah Upload gambar → pilih gambar → Animate → masukkan prompt gerakan. Antarmuka web/desktop dapat menampilkan pilihan Video, Frames, atau References yang berbeda.',
      'JANGAN memilih durasi lebih dari rekomendasi 10 detik untuk satu klip. Batas model tetap harus diperiksa: Omni Flash 1.2 dan Veo 3.1 Lite memiliki pilihan durasi yang berbeda.',
      'JANGAN menganggap prompt negatif dapat menjamin suara selalu benar. Dengarkan hasil render dan koreksi voiceover secara terpisah bila ada salah ucap.',
      'Untuk Affiliate, grid hanya dipakai sebagai panduan urutan adegan, bukan komposisi yang boleh muncul pada video. Namun generator dapat tetap mempertahankan bentuk grid; periksa hasil dan ulangi dengan instruksi gerakan yang lebih tegas bila perlu.',
    ],
  },
  'kling-3-0': {
    modelId: 'kling-3-0',
    displayName: 'Kling 3.0 Omni (Dec 2026)',
    maxSingleClipSpec: '3–15 detik fleksibel + Multi-Shot (2–6 cut otomatis)',
    referenceSlotsSpec: 'Elements 3.0 (multi-referensi wajah/produk/properti + Element Voice Control)',
    audioSpec: 'Native Audio + Multi-Speaker Lip-Sync bawaan',
    setupSteps: [
      'Buka Kling AI dan pastikan model aktif adalah Kling 3.0 Omni (bukan mode 1.5/2.1 lama).',
      'Masuk ke tab Elements / Omni Reference: unggah Potongan Panel Tunggal, foto model IMAGE_A, dan/atau foto produk IMAGE_B sebagai Element terkunci (tambahkan Element Voice Control jika ingin suara karakter tetap sama antar-shot).',
      'Untuk adegan 10–15 detik berurutan, aktifkan fitur Multi-Shot Storyboarding (2–6 camera cut dalam 1 pass) dan atur durasi tepat 5s, 10s, atau 15s sesuai target.',
    ],
    promptTips:
      'Referensikan setiap Elements/shot dengan jelas memakai bahasa Inggris presisi dari "Prompt Video + VO" atau per-segmen Fixprom; biarkan deskripsi anchor verbatim agar bentuk wajah & produk tidak bergeser.',
    audioMixStep:
      'Kling 3.0 Omni mendukung Native Audio + lip-sync multibahasa. Untuk dialog multi-pembicara panjang (> 15 detik), generate per klip <= 15 detik atau kombinasikan Naskah VO Utuh Fixprom pada editor video.',
    avoidLegacyRules: [
      'JANGAN mengikuti batasan Kling 1.5/1.6 lama (kaku 5s/10s tanpa audio) — Kling 3.0 Omni mendukung rentang 3–15 detik, Elements 3.0, Multi-Shot 2–6 cut, dan Native Audio.',
      'JANGAN mengunggah gambar grid banyak panel tanpa mengaktifkan Multi-Shot / tanpa memotong panel tunggal.',
    ],
  },
  'runway-gen4-5': {
    modelId: 'runway-gen4-5',
    displayName: 'Runway Gen-4.5 Aleph (Dec 2026)',
    maxSingleClipSpec: '2–10 detik per generasi (hingga 4K upscale)',
    referenceSlotsSpec: 'First-Frame Image + Multi-Reference (maks 4 gambar) + Act-One',
    audioSpec: 'Act-One Performance & Synchronized Foley / Dialogue',
    setupSteps: [
      'Buka Runway dan pilih model Gen-4.5 (Aleph), lalu atur rasio dan durasi klip 5 detik atau 10 detik.',
      'Unggah Potongan Panel 1 (atau frame segmen aktif) ke slot First-Frame I2V, serta tambahkan referensi karakter/lokasi (maks 4 gambar pada Multi-Reference).',
      'Jika ada ekspresi bicara/akting wajah ekstrem, gunakan fitur Act-One Performance untuk mengunci mimik karakter sesuai skrip dialog Fixprom.',
    ],
    promptTips:
      'Runway Gen-4.5 sangat patuh pada instruksi fisika, berat benda, dan gerakan kamera. Tempel deskripsi kamera + aksi fisik dari JSON Video / segmen per klip Fixprom.',
    audioMixStep:
      'Sinkronkan Foley/SFX Runway dengan trek Voiceover Fixprom ("Salin Naskah Voiceover") atau gunakan Act-One dialogue saat karakter menghadap kamera.',
    avoidLegacyRules: [
      'JANGAN memakai trik kamera statis Gen-3 Alpha lama atau mengunggah gambar grid 3x3 mentah sebagai First Frame — selalu gunakan 1 panel penuh hasil crop (0 Kredit).',
    ],
  },
  'seedance-2-5': {
    modelId: 'seedance-2-5',
    displayName: 'ByteDance Seedance 2.5 (Dec 2026)',
    maxSingleClipSpec: '4–30 detik kontinu dalam 1 generasi',
    referenceSlotsSpec: 'Multi-Reference Stack masif (hingga 50 aset: gambar/video/audio) atau First+Last Frame',
    audioSpec: 'Native Multi-Scene Audio + Character Voice Continuity',
    setupSteps: [
      'Buka platform BytePlus ModelArk / UI Seedance 2.5 dan pilih resolusi 1080p sesuai rasio storyboard.',
      'Manfaatkan keunggulan Multi-Reference Stack Seedance 2.5: unggah foto model IMAGE_A, foto produk IMAGE_B, dan seluruh Potongan Panel Tunggal sekaligus sebagai stack referensi, atau pakai mode First + Last Frame untuk 2-Keyframe.',
      'Atur durasi 4–30 detik langsung (untuk > 30 detik, pecah menjadi 2 pass kontinu menggunakan panel terakhir sebagai jembatan).',
    ],
    promptTips:
      'Tempel prompt terstruktur Fixprom beserta slot waktu; Seedance 2.5 mampu membaca transisi multi-adegan hingga 30 detik dengan suara bawaan tersinkron.',
    audioMixStep:
      'Native Audio Seedance 2.5 menjaga suara karakter tetap konsisten selama 4–30 detik; periksa hasil dialog Indonesia, atau gabungkan dengan file TTS terpisah bila butuh akurasi pengucapan brand khusus.',
    avoidLegacyRules: [
      'JANGAN membatasi Seedance pada klip 5 detik saja seperti versi awal — Seedance 2.5 mendukung generasi kontinu 4–30 detik dan puluhan aset referensi sekaligus.',
    ],
  },
  'luma-ray3-2': {
    modelId: 'luma-ray3-2',
    displayName: 'Luma Ray 3.2 Dream Machine (Dec 2026)',
    maxSingleClipSpec: '5s / 9s per segmen (+ Extend 5s · hingga 16 Keyframe dalam 1 klip)',
    referenceSlotsSpec: 'Multi-Keyframe (hingga 16 keyframe berurutan) + Camera Motion Presets',
    audioSpec: 'Native SFX Generator + Finishing 4K HDR / 16-bit EXR',
    setupSteps: [
      'Buka Luma Dream Machine dengan model Ray 3.2 aktif.',
      'Gunakan fitur Multi-Keyframe Ray 3.2: potong seluruh panel (4/6/8/9 panel) menggunakan tombol "Potong Panel Tunggal" di Fixprom lalu unggah berurutan ke timeline Keyframe Luma (mendukung hingga 16 keyframe!).',
      'Pilih Camera Motion Control atau tempel instruksi pergerakan kamera Fixprom, lalu generate dengan Extend +5s jika butuh durasi lebih panjang.',
    ],
    promptTips:
      'Untuk Mode 2-Keyframe (Restorasi/Renovasi), masukkan Start Frame di Keyframe 1 dan End Frame di Keyframe terakhir lalu tempel "Salin Prompt Morphing" agar transisi fisika mulus.',
    audioMixStep:
      'Gunakan SFX bawaan Luma Ray 3.2 lalu tambahkan track "Salin Naskah VO Utuh" saat assembly editing karena fokus utama Luma adalah visual sinematik HDR & gerak kamera presisi.',
    avoidLegacyRules: [
      'JANGAN terbatas hanya pada 2 keyframe (Start & End) versi Dream Machine lama — Ray 3.2 mendukung hingga 16 keyframe berurutan dalam satu klip.',
    ],
  },
  'openai-sora-2': {
    modelId: 'openai-sora-2',
    displayName: 'OpenAI Sora 2 (Dec 2026)',
    maxSingleClipSpec: '4s / 8s / 12s per klip (hingga 1080p Sora 2 Pro)',
    referenceSlotsSpec: 'Image-Conditioned First Frame / Reference-Backed Frames + Remix',
    audioSpec: 'Native Synchronized Ambient, Dialogue & Foley Audio',
    setupSteps: [
      'Buka OpenAI Sora 2 / `/v1/videos` dengan aspek rasio 9:16 (vertical) atau 16:9 (widescreen).',
      'Unggah Potongan Panel 1 (atau per segmen <= 12 detik) sebagai Image-Conditioning input, JANGAN unggah gambar kolase 9-kotak sekaligus.',
      'Pilih durasi 8s atau 12s per generasi, lalu tempel prompt aksi per segmen dari tab Prompt Video / Klip Sambung.',
    ],
    promptTips:
      'Sora 2 unggul pada simulasi fisika dunia nyata & konsistensi lingkungan. Gunakan deskripsi setting & pencahayaan dari `global_consistency` + `timeline[].action`.',
    audioMixStep:
      'Sora 2 menyertakan audio Foley & suara bawaan sinkron. Untuk video multi-klip (> 12s), gabungkan hasil klip di editor dan lapis file VO tunggal agar suara narator seragam.',
    avoidLegacyRules: [
      'JANGAN memakai aturan Sora 1 lama yang tidak mendukung audio bawaan atau resolusi 1080p vertikal — Sora 2 sudah mendukung 4s/8s/12s ber-audio sinkron.',
    ],
  },
  'wan-2-2': {
    modelId: 'wan-2-2',
    displayName: 'Alibaba Wan 2.2 Video (Dec 2026)',
    maxSingleClipSpec: '5s / 8s / 10s per klip (16–24 fps MoE architecture)',
    referenceSlotsSpec: 'Image-to-Video (I2V) / Hybrid Text-Image-to-Video (TI2V) hingga 3 referensi',
    audioSpec: 'Native Text-to-Audio & Dialogue Sync (atau external audio)',
    setupSteps: [
      'Pilih model Wan 2.2 (14B MoE Cloud API atau TI2V 5B lokal/ComfyUI) dengan resolusi 720p/1080p.',
      'Unggah 1 gambar Panel Tunggal (bukan grid kolase) ke input Image-to-Video, atur durasi 5s, 8s, atau 10s.',
      'Tempel prompt deskripsi visual + kontrol pencahayaan dari Fixprom pada kolom prompt I2V.',
    ],
    promptTips:
      'Wan 2.2 MoE merespons sangat akurat pada kata kunci pencahayaan, kontras, komposisi lensa, dan negative prompt. Sertakan negative prompt Fixprom agar bebas distorsi tangan.',
    audioMixStep:
      'Aktifkan native dialogue/audio jika tersedia pada endpoint Wan 2.2 Anda, atau gabungkan dengan file TTS Naskah VO Fixprom saat editing.',
    avoidLegacyRules: [
      'JANGAN pakai workflow Wan 2.1 lama yang terbatas 480p tanpa kontrol MoE — Wan 2.2 mendukung MoE motion/structure split dan durasi hingga 8–10 detik.',
    ],
  },
  'minimax-hailuo-2-3': {
    modelId: 'minimax-hailuo-2-3',
    displayName: 'MiniMax Hailuo 2.3 (Dec 2026)',
    maxSingleClipSpec: '6 detik (Standard/Pro) atau 10 detik (Extended)',
    referenceSlotsSpec: 'Image-to-Video First Frame + Subject / Facial Reference (maks 2)',
    audioSpec: 'Ambient Cinematic Audio + Expressive Micro-Expression Lip-Sync',
    setupSteps: [
      'Buka Hailuo AI dan pilih Hailuo 2.3 (Fast untuk iterasi cepat atau Pro 1080p untuk final render).',
      'Unggah 1 frame bersih hasil "Potong Panel Tunggal" Fixprom, pilih durasi 6s atau 10s sesuai panjang segmen.',
      'Tempel prompt per-panel/per-segmen Fixprom (Hailuo 2.3 sangat kuat membaca ekspresi emosi mikro wajah manusia & pergerakan produk e-commerce).',
    ],
    promptTips:
      'Pertahankan petunjuk emosi wajah (mis. "subtle surprised brow raise, authentic eye contact") karena Hailuo 2.3 menonjol pada akting ekspresi wajah natural.',
    audioMixStep:
      'Tambahkan ambient audio dari Hailuo atau lapis Naskah Voiceover Fixprom pada editor agar pengucapan Bahasa Indonesia terdengar jernih.',
    avoidLegacyRules: [
      'JANGAN gunakan limit 6 detik kaku model Hailuo 01 lama — Hailuo 2.3 Pro mendukung hingga 10 detik 1080p dan kontrol mikro-ekspresi jauh lebih stabil.',
    ],
  },
  'pika-2-2': {
    modelId: 'pika-2-2',
    displayName: 'Pika 2.2 — Pikaffects & Pikaframes (Dec 2026)',
    maxSingleClipSpec: '5s / 10s (atau Pikaframes hingga 5 keyframe / rentang 25s)',
    referenceSlotsSpec: 'First Frame I2V / Pikaframes (hingga 5 keyframe terstruktur)',
    audioSpec: 'Native SFX & Lip-Sync Dialogue',
    setupSteps: [
      'Buka Pika dan pilih versi Pika 2.2.',
      'Untuk transisi multi-adegan atau Before-After: pilih mode Pikaframes lalu unggah potongan Start Frame + End Frame (atau 4–5 panel berurutan hingga 5 keyframe).',
      'Atur durasi 5s atau 10s dan tempel prompt transisi / Pikaffects dari Fixprom.',
    ],
    promptTips:
      'Gunakan Pikaframes untuk menjembatani Panel A -> Panel B secara mulus, serta manfaatkan rasio fleksibel Pika 2.2 (`9:16`, `4:5`, `1:1`, `16:9`).',
    audioMixStep:
      'Aktifkan fitur SFX / Lip-Sync Pika 2.2 untuk dialog pendek, atau satukan beberapa klip pendek bersama Naskah VO Utuh Fixprom.',
    avoidLegacyRules: [
      'JANGAN batasi Pika hanya 3 detik klip tunggal versi Pika 1.x/2.0 — Pika 2.2 mendukung 5s/10s penuh dan Pikaframes hingga 5 keyframe.',
    ],
  },
  'pixverse-v4': {
    modelId: 'pixverse-v4',
    displayName: 'PixVerse V4.5 Pro (Dec 2026)',
    maxSingleClipSpec: '5 detik atau 8 detik per klip (1080p / 4K upscale)',
    referenceSlotsSpec: 'Image-to-Video + First & Last Frame + Multi-Reference (maks 3 gambar)',
    audioSpec: 'Auto Sound Effects + Music Generation',
    setupSteps: [
      'Buka PixVerse V4.5 Pro, pilih kualitas 1080p dan durasi 5s atau 8s.',
      'Pilih mode I2V untuk animasi satu panel, atau First & Last Frame untuk mengunci titik awal dan akhir gerakan secara presisi.',
      'Unggah potongan frame bersih dari Fixprom dan tempel prompt adegan beserta negative prompt.',
    ],
    promptTips:
      'PixVerse V4.5 cukup akurat merender detail kemasan & teks produk jika foto produk IMAGE_B jernih pada First Frame.',
    audioMixStep:
      'Nyalakan auto SFX / music di PixVerse V4.5 lalu sinkronkan dengan file Voiceover Fixprom pada pengeditan akhir.',
    avoidLegacyRules: [
      'JANGAN gunakan setting V3 lama tanpa First & Last Frame atau dukungan 1080p/character-lock yang kini tersedia di V4.5 Pro.',
    ],
  },
  'hunyuan-turbo': {
    modelId: 'hunyuan-turbo',
    displayName: 'Tencent Hunyuan Video Turbo (Dec 2026)',
    maxSingleClipSpec: '5s / 8s / 10s per blok sinematik',
    referenceSlotsSpec: 'Image-to-Video (I2V) + HunyuanPortrait (maks 2 referensi)',
    audioSpec: 'Disarankan External Audio / TTS Pipeline',
    setupSteps: [
      'Jalankan Hunyuan Video Turbo (Tencent Cloud API atau ComfyUI I2V) pada resolusi 720p/1080p dengan durasi 5s–10s.',
      'Masukkan 1 gambar Potongan Panel Tunggal ke input Image-to-Video agar komposisi dan grading warna tetap terkunci ketat.',
      'Tempel prompt aksi & pergerakan kamera per-panel/per-segmen dari Fixprom.',
    ],
    promptTips:
      'Fokuskan prompt pada gerakan kamera halus dan aksi subjek; Hunyuan Turbo menjaga komposisi awal tetap stabil tanpa banyak perubahan latar.',
    audioMixStep:
      'Karena audio bawaan bukan kekuatan utama Hunyuan Turbo, salin "Naskah Voiceover" / "Naskah VO Utuh (1 File)" dari Fixprom lalu gabungkan bersama musik & SFX di CapCut / DaVinci / Premiere.',
    avoidLegacyRules: [
      'JANGAN harapkan audio lip-sync langsung dari Hunyuan Video Turbo — gunakan pipeline TTS/audio eksternal agar kualitas suara maksimal.',
    ],
  },
  'universal-neutral': {
    modelId: 'universal-neutral',
    displayName: 'Universal AI Prompt (Semua Video Generator — Dec 2026)',
    maxSingleClipSpec: 'Otomatis: 10–15s per pass atau pecah <= 8s/klip untuk durasi >= 30s',
    referenceSlotsSpec: 'Compatible dengan Image-to-Video, First+Last Frame, & Ingredients/Elements',
    audioSpec: 'Kompatibel Native Audio Generator maupun External TTS (CapCut / ElevenLabs)',
    setupSteps: [
      'Jika Anda menggunakan storyboard grid 4/6/8/9 panel, WAJIB klik tombol "Potong Panel Tunggal (0 Kredit)" di sebelah kiri terlebih dahulu untuk mendapatkan file gambar terpisah per panel tanpa garis grid putih atau angka sudut.',
      'Buka AI Video Generator pilihan Anda (Google Flow Veo 3.1, Kling 3.0 Omni, Seedance 2.5, Runway Gen-4.5, Sora 2, Luma Ray 3.2, dll.) lalu unggah Panel 1 (atau Pasangan Start → End Frame / Elements karakter) sebagai frame sumber.',
      'Untuk durasi >= 25–30 detik: ikuti otomatis "Paket Klip Sambung <= 8 detik" yang sudah disiapkan Fixprom agar wajah karakter & latar tidak melenceng di tengah video.',
    ],
    promptTips:
      'Pilih salah satu dari dropdown Generator di atas panduan ini untuk melihat nama tombol/menu resmi paling ter-update per 11 Desember 2026 untuk engine yang Anda pakai.',
    audioMixStep:
      'Gunakan "Salin Naskah VO Utuh (1 File TTS Natural)" jika ingin suara narator konsisten sempurna di CapCut/ElevenLabs, atau aktifkan Native Audio pada engine yang mendukung (Veo 3.1, Kling 3.0, Seedance 2.5, Sora 2).',
    avoidLegacyRules: [
      'JANGAN mengunggah gambar storyboard grid 8/9 kotak utuh sebagai 1 image input biasa kecuali memang memakai mode multi-grid khusus yang kompatibel — mayoritas generator I2V 2026 memproses gambar kotak sebagai efek zoom/kolase jika belum dipotong.',
      'JANGAN memakai panduan model lawas (Veo 2, Kling 1.5, Gen-3, Sora 1); selalu pilih engine versi terbaru di selector Tutorial.',
    ],
  },
});

export const SUPPORTED_TUTORIAL_MODELS = Object.freeze([
  'universal-neutral',
  'google-veo-3-1',
  'kling-3-0',
  'runway-gen4-5',
  'seedance-2-5',
  'luma-ray3-2',
  'openai-sora-2',
  'wan-2-2',
  'minimax-hailuo-2-3',
  'pika-2-2',
  'pixverse-v4',
  'hunyuan-turbo',
]);

/**
 * Builds the complete, step-by-step final prompt usage guide grounded in December 11, 2026
 * generator rules without any outdated workflows.
 */
export function buildFinalPromptUsageTutorial({
  targetModel = 'universal-neutral',
  totalSeconds = 15,
  panelCount = 8,
  isAffiliateCategory = false,
  isKeyframeMorph = false,
  isSingleContinuous = false,
  includeVo = true,
  hasSegmentPack = false,
  segmentCount = 1,
  avgClipSeconds = 7.5,
  aspectRatio = '9:16',
} = {}) {
  const canonicalId = normalizeTutorialModelId(targetModel);
  const spec =
    VIDEO_GENERATOR_TUTORIALS_DEC2026[canonicalId] ||
    VIDEO_GENERATOR_TUTORIALS_DEC2026['universal-neutral'];
  const isGoogleFlow = canonicalId === 'google-veo-3-1';

  const step1Prep = isAffiliateCategory
    ? {
        stepNumber: 1,
        title: 'Siapkan Satu Gambar Grid Storyboard (Jangan Dipotong)',
        detail:
          'Gunakan tepat satu gambar grid storyboard utuh sebagai satu-satunya sumber/referensi visual video. Jangan memotong panel, jangan mengunggah panel satu per satu, dan jangan menyiapkan gambar grid lain untuk dipakai sebagai frame pembuka.',
      }
    : isKeyframeMorph
    ? {
        stepNumber: 1,
        title: 'Potong & Unduh Start Frame + End Frame (0 Kredit)',
        detail:
          'Pada panel "Mode 2-Keyframe Start-Frame → End-Frame", klik tombol "Unduh Start Frame" (kiri/atas) dan "Unduh End Frame" (kanan/bawah). Jangan unggah gambar gabungan 2-panel sekaligus.',
      }
    : isSingleContinuous
    ? {
        stepNumber: 1,
        title: 'Unduh 1 Frame Master Resolusi Penuh',
        detail:
          'Klik tombol "Unduh Gambar" di bawah pratinjau storyboard kiri. Karena format ini 1-Shot Continuous, gambar sudah 1 frame penuh dan siap langsung masuk generator video.',
      }
    : {
        stepNumber: 1,
        title: `Potong Grid ${panelCount}-Panel Menjadi Frame Tunggal Bersih (0 Kredit)`,
        detail: `Pada kolom gambar sebelah kiri, buka kotak "Potong Panel Tunggal untuk Image-to-Video (0 Kredit)" lalu klik "Unduh Panel 1" atau "Lihat & Unduh Semua (${panelCount} Panel)". Langkah ini menghapus garis pembatas putih dan nomor sudut agar video AI menganimasikan 1 adegan utuh.`,
      };

  const affiliateReferenceMode =
    canonicalId === 'google-veo-3-1'
      ? 'Ingredients to Video'
      : canonicalId === 'kling-3-0'
      ? 'Elements / Omni Reference'
      : canonicalId === 'seedance-2-5'
      ? 'Multi-Reference Stack'
      : canonicalId === 'runway-gen4-5'
      ? 'Multi-Reference (bukan First Frame)'
      : 'image-reference / Ingredients / Elements / Multi-Reference';

  const step2Upload = {
    stepNumber: 2,
    title: isGoogleFlow
      ? 'Upload Gambar, Pilih Gambar, lalu Ketuk Animate'
      : `Masuk ke ${spec.displayName} & Pasang Referensi`,
    detail: isGoogleFlow
      ? `${spec.setupSteps[0]} ${spec.setupSteps[1]}`
      : isAffiliateCategory
      ? `${spec.setupSteps[0]} Pilih mode ${affiliateReferenceMode} yang memperlakukan gambar sebagai referensi visual, bukan sebagai First Frame / Start Frame. Unggah tepat satu gambar grid storyboard utuh sebagai referensi. Jika model menyediakan beberapa slot, cukup gunakan satu gambar grid ini untuk storyboard; jangan unggah panel-panel hasil crop secara terpisah.`
      : `${spec.setupSteps[0]} ${spec.setupSteps[1]}`,
  };

  let step3CopySource = '';
  if (isGoogleFlow) {
    step3CopySource =
      `Masukkan prompt gerakan dari Fixprom ke kolom prompt Animate. Atur Orientation sesuai rasio gambar (${aspectRatio}), gunakan 1 output untuk pengujian awal, pilih model yang tersedia, dan pilih durasi klip sesuai rekomendasi (maksimal 10 detik). Setelah itu generate. Prompt dan JSON yang sudah dibuat Fixprom tetap dipakai apa adanya; rekomendasi ini tidak mengubah atau memodifikasi kode/prompt tersebut.`;
  } else if (isAffiliateCategory) {
    step3CopySource = hasSegmentPack
      ? `Karena durasi ${totalSeconds} detik > batas klip tunggal, buka blok "Paket Klip Sambung Otomatis (${segmentCount} Segmen × ~${avgClipSeconds}d · Maks 8d/Klip)" lalu tempel prompt tiap segmen secara berurutan. Gunakan gambar grid storyboard utuh yang sama sebagai referensi-only untuk setiap segmen; jangan unggah frame panel hasil crop dan jangan letakkan grid pada slot First Frame / Start Frame.`
      : 'Buka tab "Prompt Image-to-Video & Voiceover", klik "Salin Prompt Image-to-Video" lalu tempel ke kolom prompt generator dengan rasio ' +
        aspectRatio +
        '. Tetap gunakan satu grid utuh pada mode referensi gambar (bukan First Frame / Start Frame).';
  } else if (isKeyframeMorph) {
    step3CopySource =
      'Unggah Start Frame ke slot First Frame dan End Frame ke slot Last Frame, klik "Salin Prompt Morphing", atur durasi <= 10 detik dan rasio ' +
      aspectRatio +
      ', lalu generate.';
  } else if (hasSegmentPack) {
    step3CopySource = `Proyek ${totalSeconds} detik otomatis dipecah menjadi ${segmentCount} segmen (~${avgClipSeconds} detik/klip <= 8d). Unggah frame segmen sesuai panduan ("Panel A → Panel B") secara berurutan, lalu klik "Salin Segmen 1..${segmentCount}" atau "Salin Semua (${segmentCount} Segmen)" — ${spec.setupSteps[2]}`;
  } else {
    step3CopySource = `Atur rasio ${aspectRatio} & durasi ${totalSeconds} detik. Untuk alur multi-adegan cepat, klik "Salin JSON Video" (atau gunakan tab "Ringkasan ${panelCount} Panel" -> "Copy Video" per adegan satu per satu untuk hasil akting & kamera paling stabil). ${spec.promptTips}`;
  }

  const step3Execute = {
    stepNumber: 3,
    title: 'Salin Prompt Final & Jalankan Render Video',
    detail: step3CopySource,
  };

  const step4Audio = includeVo
    ? {
        stepNumber: 4,
        title: 'Sinkronkan Voiceover Natural & Finishing',
        detail: hasSegmentPack
          ? `Untuk suara konsisten tanpa terpotong antar-klip, klik "Salin Naskah VO Utuh (1 File)" (atau pakai segmen VO masing-masing). ${spec.audioMixStep}`
          : `Klik "Salin Naskah Voiceover" untuk melihat naskah bersih siap rekam/TTS. ${spec.audioMixStep}`,
      }
    : {
        stepNumber: 4,
        title: 'Audio SFX / Musik Tanpa Voiceover & Ekspor Final',
        detail:
          'Mode Tanpa Suara/VO aktif: pastikan tidak ada narator berbicara; gunakan efek suara lingkungan (SFX) & backsound sesuai mood musik di Video JSON, lalu rangkai seluruh klip di aplikasi editing (CapCut / Premiere / Scene Builder) dan ekspor.',
      };

  const recommendedFlowParts10 = Math.max(1, Math.ceil(Number(totalSeconds || 0) / 10));
  const recommendedFlowParts8 = Math.max(1, Math.ceil(Number(totalSeconds || 0) / 8));
  const googleFlowRecommendations = isGoogleFlow
    ? {
        recommendedMaxClipSeconds: 10,
        summary:
          'Untuk hasil yang lebih stabil, Fixprom merekomendasikan maksimal 10 detik per klip, meskipun paket berbayar Omni Flash 1.2 dapat menyediakan opsi sampai 15 detik.',
        durationNotice:
          Number(totalSeconds) > 10
            ? `Durasi total ${totalSeconds} detik melebihi rekomendasi satu klip. Jika menggunakan Omni Flash 1.2, rekomendasi maksimal 10 detik per klip: bagi menjadi ${recommendedFlowParts10} bagian (contoh 30 detik = 3 bagian × 10 detik). Jika menggunakan Veo 3.1 Lite, durasi yang tersedia adalah 4, 6, atau 8 detik: maksimal 8 detik per klip, sehingga diperlukan minimal ${recommendedFlowParts8} bagian (contoh 30 detik = 4 klip, misalnya 8 + 8 + 8 + 6 detik). Ikuti opsi yang tersedia pada model aktif. Ini hanya rekomendasi penggunaan; Fixprom tidak mengubah durasi, prompt, atau JSON yang sudah dihasilkan.`
            : `Durasi ${totalSeconds} detik masih sesuai rekomendasi maksimal 10 detik per klip. Untuk Veo 3.1 Lite, ikuti pilihan model 4, 6, atau 8 detik.`,
        parameters: [
          'Model: gunakan Omni Flash 1.2 bila tersedia untuk pilihan klip 3–10 detik; Veo 3.1 Lite memiliki pilihan 4, 6, atau 8 detik. Periksa model aktif sebelum generate.',
          `Orientation: samakan dengan rasio storyboard (${aspectRatio}); jangan mengubah rasio hanya untuk mengikuti preset yang berbeda.`,
          'Outputs: mulai dari 1 output untuk mengecek gerakan dan konsistensi sebelum membuat variasi.',
          'Resolution: gunakan 720p untuk hasil akhir yang lebih jelas; gunakan Omni 360p hanya untuk pratinjau hemat kredit bila tersedia.',
          'Gerakan dan audio: ikuti prompt Fixprom yang sudah disesuaikan dengan kategori; dengarkan hasil voiceover dan periksa pengucapan nama/istilah.',
        ],
        promptIntegrityNote:
          'Rekomendasi durasi dan parameter ini hanya panduan. Fixprom tidak memodifikasi isi prompt, JSON, timeline, atau kode Image-to-Video yang sudah dihasilkan.',
      }
    : null;

  return {
    updatedLabel: `Aturan Ter-update Per ${TUTORIAL_RULES_UPDATED_DATE}`,
    modelId: spec.modelId,
    generatorName: spec.displayName,
    maxSingleClipSpec: spec.maxSingleClipSpec,
    referenceSlotsSpec: isGoogleFlow
      ? spec.referenceSlotsSpec
      : isAffiliateCategory
      ? `Satu gambar grid storyboard utuh sebagai referensi-only melalui ${affiliateReferenceMode}; jangan gunakan First Frame / Start Frame`
      : spec.referenceSlotsSpec,
    audioSpec: spec.audioSpec,
    steps: [step1Prep, step2Upload, step3Execute, step4Audio],
    recommendations: googleFlowRecommendations,
    avoidLegacyRules: isGoogleFlow
      ? [
          ...spec.avoidLegacyRules,
          ...(isAffiliateCategory
            ? [
                'Untuk Affiliate, grid storyboard utuh harus dibaca sebagai daftar urutan adegan, bukan dijadikan satu komposisi gambar yang terlihat di video.',
                'Jangan biarkan garis pembatas, nomor panel, atau kolase grid muncul pada frame pembuka maupun frame berikutnya. Periksa hasil render karena Animate memulai dari gambar yang dipilih dan hasil visual tidak dapat dijamin hanya oleh prompt.',
              ]
            : []),
        ]
      : isAffiliateCategory
      ? [
          'JANGAN menampilkan gambar grid storyboard sebagai frame video, First Frame, atau Start Frame. Grid hanya referensi urutan adegan; hasil video harus berupa shot layar penuh satu per satu.',
          'JANGAN memotong atau mengunggah panel grid satu per satu. Gunakan tepat satu gambar grid utuh sebagai referensi visual pada mode Ingredients / Elements / Multi-Reference / image-reference.',
          'Jika generator hanya mendukung First-Frame Image-to-Video dan tidak menyediakan mode image-reference terpisah, mode tersebut tidak dapat menjamin gambar grid tidak terlihat pada awal video. Gunakan generator atau mode yang mendukung referensi gambar tanpa menjadikannya frame awal.',
        ]
      : spec.avoidLegacyRules,
  };
}

/**
 * Formats the usage tutorial as a clean, structured plain-text download.
 * Keeps the on-screen result page quiet; the detailed guide is available as a file.
 */
export function formatFinalPromptUsageTutorialText(
  tutorial = {},
  meta = {}
) {
  const divider = '='.repeat(64);
  const subDivider = '-'.repeat(64);
  const lines = [];
  lines.push('FIXPROM — PANDUAN PENGGUNAAN STORYBOARD');
  lines.push(divider);
  if (meta.projectTitle) lines.push(`Judul       : ${meta.projectTitle}`);
  if (meta.generatorName || tutorial.generatorName) {
    lines.push(`Generator   : ${meta.generatorName || tutorial.generatorName}`);
  }
  if (meta.panelCount) lines.push(`Panel       : ${meta.panelCount}`);
  if (meta.totalSeconds) lines.push(`Durasi      : ${meta.totalSeconds} detik`);
  if (meta.aspectRatio) lines.push(`Rasio       : ${meta.aspectRatio}`);
  if (meta.updatedLabel || tutorial.updatedLabel) {
    lines.push(`Diperbarui  : ${meta.updatedLabel || tutorial.updatedLabel}`);
  }
  lines.push('');

  let sectionNumber = 1;
  lines.push(`${sectionNumber++}. RINGKASAN FORMAT`);
  lines.push(subDivider);
  if (tutorial.maxSingleClipSpec) lines.push(`Batas klip     : ${tutorial.maxSingleClipSpec}`);
  if (tutorial.referenceSlotsSpec) lines.push(`Referensi      : ${tutorial.referenceSlotsSpec}`);
  if (tutorial.audioSpec) lines.push(`Audio          : ${tutorial.audioSpec}`);
  lines.push('');

  if (Array.isArray(tutorial.steps) && tutorial.steps.length > 0) {
    lines.push(`${sectionNumber++}. LANGKAH PENGGUNAAN`);
    lines.push(subDivider);
    for (const step of tutorial.steps) {
      lines.push(`${step.stepNumber || ''}. ${String(step.title || '').trim()}`.trim());
      if (step.detail) lines.push(`   ${String(step.detail).trim()}`);
      lines.push('');
    }
  }

  const recommendations = tutorial.recommendations;
  if (recommendations) {
    lines.push(`${sectionNumber++}. REKOMENDASI TAMBAHAN`);
    lines.push(subDivider);
    if (recommendations.summary) lines.push(String(recommendations.summary).trim());
    if (recommendations.durationNotice) lines.push(String(recommendations.durationNotice).trim());
    if (Array.isArray(recommendations.parameters)) {
      for (const parameter of recommendations.parameters) {
        lines.push(`- ${String(parameter).trim()}`);
      }
    }
    if (recommendations.promptIntegrityNote) lines.push(String(recommendations.promptIntegrityNote).trim());
    lines.push('');
  }

  if (Array.isArray(tutorial.avoidLegacyRules) && tutorial.avoidLegacyRules.length > 0) {
    lines.push(`${sectionNumber++}. YANG HARUS DIHINDARI`);
    lines.push(subDivider);
    for (const rule of tutorial.avoidLegacyRules) {
      lines.push(`- ${String(rule).trim()}`);
    }
    lines.push('');
  }

  lines.push(divider);
  lines.push('Dibuat oleh Fixprom — simpan panduan ini bersama naskah storyboard Anda.');
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
