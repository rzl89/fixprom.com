/**
 * ============================================================================
 * FIXPROM CREATIVE DIVERSITY & ANTI-REPETITION ENGINE
 * ============================================================================
 *
 * Provides:
 * 1. Normalized text processing & multi-factor similarity scoring (Jaccard + Levenshtein).
 * 2. Within-batch duplicate filtering & historical anti-repetition detection.
 * 3. Dynamic Creative Dimensions Matrix (Conflicts, POVs, Structures, Tones, Settings).
 * 4. Category-appropriate creative angle assignment.
 */

import type { ContentIdea } from '@/types';
import { normalizeCategoryId } from '@/lib/flowstoryboard/category-aliases.mjs';

// Common Indonesian stopwords for cleaner token similarity
const ID_STOPWORDS = new Set([
  'yang', 'untuk', 'pada', 'ke', 'para', 'namun', 'menurut', 'antara', 'dia', 'mereka',
  'anda', 'kita', 'aku', 'kamu', 'kami', 'ini', 'itu', 'atau', 'dan', 'dengan', 'adalah',
  'yaitu', 'seperti', 'dalam', 'oleh', 'dari', 'akan', 'bisa', 'ada', 'tidak', 'saat',
  'karena', 'jika', 'bila', 'apabila', 'agar', 'supaya', 'sebuah', 'suatu', 'tersebut'
]);

/**
 * Normalizes text: trims, lowercases, strips punctuation and extra whitespace.
 */
export function normalizeText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tokenizes text into a set of meaningful words (minus stopwords).
 */
export function tokenizeMeaningful(text: string): Set<string> {
  const norm = normalizeText(text);
  const words = norm.split(' ');
  const tokens = new Set<string>();
  for (const w of words) {
    if (w.length > 2 && !ID_STOPWORDS.has(w)) {
      tokens.add(w);
    }
  }
  return tokens;
}

/**
 * Calculates Jaccard similarity coefficient between two token sets.
 * Returns value between 0.0 (no overlap) and 1.0 (identical).
 */
export function calculateJaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersectionCount = 0;
  for (const item of setA) {
    if (setB.has(item)) {
      intersectionCount++;
    }
  }
  const unionSize = setA.size + setB.size - intersectionCount;
  return unionSize > 0 ? intersectionCount / unionSize : 0;
}

/**
 * Levenshtein Distance for short string similarity (e.g. titles).
 */
export function calculateLevenshteinSimilarity(str1: string, str2: string): number {
  const s1 = normalizeText(str1);
  const s2 = normalizeText(str2);
  if (s1 === s2) return 1.0;
  if (!s1 || !s2) return 0.0;

  const track = Array(s2.length + 1)
    .fill(null)
    .map(() => Array(s1.length + 1).fill(null));

  for (let i = 0; i <= s1.length; i += 1) track[0][i] = i;
  for (let j = 0; j <= s2.length; j += 1) track[j][0] = j;

  for (let j = 1; j <= s2.length; j += 1) {
    for (let i = 1; i <= s1.length; i += 1) {
      const indicator = s1[i - 1] === s2[j - 1] ? 0 : 1;
      track[j][i] = Math.min(
        track[j][i - 1] + 1, // deletion
        track[j - 1][i] + 1, // insertion
        track[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  const distance = track[s2.length][s1.length];
  const maxLen = Math.max(s1.length, s2.length);
  return maxLen > 0 ? (maxLen - distance) / maxLen : 0;
}

/**
 * Multi-factor similarity comparison between two content ideas.
 * Weighted:
 * - Title similarity: 25%
 * - Hook similarity: 35%
 * - Premise + Conflict similarity: 40%
 */
export function calculateIdeaSimilarity(
  ideaA: Partial<ContentIdea>,
  ideaB: Partial<ContentIdea>
): number {
  if (!ideaA || !ideaB) return 0;

  // 1. Title similarity (Levenshtein + Token Jaccard)
  const titleTokensA = tokenizeMeaningful(ideaA.title || '');
  const titleTokensB = tokenizeMeaningful(ideaB.title || '');
  const titleJaccard = calculateJaccardSimilarity(titleTokensA, titleTokensB);
  const titleLev = calculateLevenshteinSimilarity(ideaA.title || '', ideaB.title || '');
  const titleScore = (titleJaccard * 0.6) + (titleLev * 0.4);

  // 2. Hook similarity (Token Jaccard)
  const hookTokensA = tokenizeMeaningful(ideaA.hook || '');
  const hookTokensB = tokenizeMeaningful(ideaB.hook || '');
  const hookScore = calculateJaccardSimilarity(hookTokensA, hookTokensB);

  // 3. Premise & Conflict similarity (Token Jaccard)
  const coreA = `${ideaA.premise || ''} ${ideaA.conflict || ''} ${ideaA.synopsis || ''}`;
  const coreB = `${ideaB.premise || ''} ${ideaB.conflict || ''} ${ideaB.synopsis || ''}`;
  const coreTokensA = tokenizeMeaningful(coreA);
  const coreTokensB = tokenizeMeaningful(coreB);
  const coreScore = calculateJaccardSimilarity(coreTokensA, coreTokensB);

  // Combined weighted score
  return (titleScore * 0.25) + (hookScore * 0.35) + (coreScore * 0.40);
}

/**
 * Checks whether a candidate idea is an effective duplicate of any item in an existing list.
 * Threshold defaults to 0.60 (60% composite similarity).
 */
export function isDuplicateIdea(
  candidate: Partial<ContentIdea>,
  existingList: Partial<ContentIdea>[],
  threshold = 0.60
): { isDuplicate: boolean; matchedIdea?: Partial<ContentIdea>; score: number } {
  for (const existing of existingList) {
    const score = calculateIdeaSimilarity(candidate, existing);
    if (score >= threshold) {
      return { isDuplicate: true, matchedIdea: existing, score };
    }
  }
  return { isDuplicate: false, score: 0 };
}

/**
 * Filter an array of candidate ideas to select only distinct, non-duplicate ideas.
 */
export function filterDiverseBatch(
  candidates: ContentIdea[],
  targetCount: number,
  threshold = 0.60
): ContentIdea[] {
  const accepted: ContentIdea[] = [];

  for (const candidate of candidates) {
    if (accepted.length >= targetCount) break;

    const { isDuplicate } = isDuplicateIdea(candidate, accepted, threshold);
    if (!isDuplicate) {
      accepted.push(candidate);
    }
  }

  return accepted;
}

// ─── CREATIVE DIMENSION MATRIX ───────────────────────────────────────────────

export interface CreativeDimension {
  id: string;
  name: string;
  angleDescription: string;
  hookPattern: string;
  conflictType: string;
}

export const CREATIVE_DIMENSIONS: CreativeDimension[] = [
  {
    id: 'in-media-res',
    name: 'Aksi Tengah Konflik (In Media Res)',
    angleDescription: 'Adegan dimulai persis di momen krisis/klimaks tanpa basa-basi pembuka.',
    hookPattern: 'Detik 0 langsung menampilkan konfrontasi atau kepanikan yang sedang memuncak.',
    conflictType: 'Krisis waktu nyata yang harus diselesaikan dalam hitungan detik.'
  },
  {
    id: 'absurd-reversal',
    name: 'Pembalikan Ekspektasi / Ironi Kontras',
    angleDescription: 'Situasi tampak normal atau seram namun berbelok 180 derajat ke hal yang tak terduga.',
    hookPattern: 'Premis awal meyakinkan penonton ke satu arah sebelum twist tajam di detik ke-10.',
    conflictType: 'Kesenjangan antara asumsi karakter dengan realitas kocak/ironis.'
  },
  {
    id: 'first-person-immersion',
    name: 'POV Sensorik Orang Pertama',
    angleDescription: 'Kamera bertindak sebagai mata karakter utama dengan interaksi fisik langsung.',
    hookPattern: 'Tangan karakter berinteraksi dengan benda atau orang lain dari sudut mata sendiri.',
    conflictType: 'Tekanan psikologis langsung yang dirasakan sudut pandang orang pertama.'
  },
  {
    id: 'documentary-investigation',
    name: 'Investigasi / Temuan Fakta Tak Biasa',
    angleDescription: 'Gaya liputan investigatif atau observasi rahasia yang menguak anomali.',
    hookPattern: 'Visual bukti nyata atau dokumen janggal yang belum pernah diketahui publik.',
    conflictType: 'Pertarungan membuktikan kebenaran tersembunyi melawan penyangkalan.'
  },
  {
    id: 'social-tension',
    name: 'Friksi Relasional & Norma Sosial',
    angleDescription: 'Dilema etika atau gesekan interpersonal yang sangat dekat dengan kehidupan sehari-hari.',
    hookPattern: 'Percakapan tenang yang tiba-tiba membeku karena satu kalimat tajam.',
    conflictType: 'Dilema antara menjaga perasaan orang lain atau menegakkan batas pribadi.'
  },
  {
    id: 'surreal-ordinary',
    name: 'Elemen Surealis dalam Keseharian',
    angleDescription: 'Satu aturan dunia nyata dilanggar di tengah kehidupan biasa yang realistis.',
    hookPattern: 'Benda biasa yang bertindak di luar hukum fisika dengan reaksi natural orang sekitar.',
    conflictType: 'Tokoh harus menyembunyikan keajaiban aneh dari tatapan publik normal.'
  },
  {
    id: 'race-against-clock',
    name: 'Hitung Mundur Taruhan Tinggi (Countdown)',
    angleDescription: 'Setiap detik visual berdetak menuju konsekuensi besar yang tak terhindarkan.',
    hookPattern: 'Tampilan jam atau indikator fisik yang menunjukkan sisa waktu genting.',
    conflictType: 'Tuntutan menyelesaikan tugas rumit sebelum batas waktu berakhir.'
  }
];

/**
 * Returns a randomized, distinct slice of creative dimensions for a generation batch.
 */
export function getDiverseAngles(count: number): CreativeDimension[] {
  const shuffled = [...CREATIVE_DIMENSIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}


// ─── CATEGORY-AWARE IDEA ENHANCEMENT DIRECTIONS ──────────────────────────────

export interface IdeaEnhancementDirection {
  id: string;
  label: string;
  instruction: string;
}

const IDEA_ENHANCEMENT_DIRECTION_BANKS: Record<string, IdeaEnhancementDirection[]> = {
  microdrama: [
    { id: 'same-type-new-surface', label: 'Tipe Sama, Permukaan Baru', instruction: 'Pertahankan tipe cerita dan inti ide pengguna. Ganti tokoh utama, lokasi yang punya saksi, dan objek fisik pentingnya supaya tidak mengulang situasi dari film, serial, atau video viral yang sudah dikenal.' },
    { id: 'physical-stake', label: 'Taruhan Fisik yang Terlihat', instruction: 'Ubah taruhan menjadi sesuatu yang bisa difilmkan dan diucapkan: sejumlah uang, cincin, kunci, kartu akses, kursi, atau jam di dinding. Beri satu tujuan dan satu tenggat yang jelas.' },
    { id: 'and-so-chain', label: 'Rantai "Dan Juga"', instruction: 'Susun ulang peristiwa sehingga tiap kejadian dipaksa oleh kejadian sebelumnya. Jika perlu "sementara itu", "kebetulan", atau "ceritanya dulu", ganti dengan sebab yang terlihat di layar.' },
    { id: 'visible-reason', label: 'Alasan yang Terlihat', instruction: 'Pastikan setiap keputusan penting punya alasan fisik yang tampak di episode yang sama: apa yang dikatakan atau dilakukan tokoh sehingga orang lain memilihnya, atau apa yang menyakitinya sampai membelot.' },
    { id: 'honest-twist', label: 'Twist yang Jujur', instruction: 'Pilih twist yang benihnya sudah tampak lebih dulu (objek, kalimat, atau orang), ditunjukkan lewat satu aksi atau satu kalimat tanpa dijelaskan, lalu mengubah siapa yang berkuasa dan meninggalkan pertanyaan.' },
    { id: 'new-cliffhanger', label: 'Cliffhanger Jenis Baru', instruction: 'Kalau ide ini bersambung, akhiri episode dengan potongan yang berbeda jenis dari episode sebelumnya: kebenaran terbongkar, keputusan dituntut, bahaya masuk, semuanya terbalik, orang yang tak boleh melihat masuk, atau waktu habis. Potong tepat setelah kejadian, sebelum jawabannya.' },
  ],
  storytelling: [
    { id: 'consequence-chain', label: 'Konsekuensi Berantai', instruction: 'Bangun ulang jalannya ide dari satu keputusan kecil yang memicu rangkaian konsekuensi tidak terduga; pertahankan subjek utama, tetapi cari jalur sebab-akibat yang berbeda.' },
    { id: 'unexpected-witness', label: 'Sudut Saksi Tak Terduga', instruction: 'Pertahankan tokoh utama, tetapi gunakan sudut saksi atau karakter pendamping yang mengubah cara penonton memahami situasi.' },
    { id: 'role-reversal', label: 'Pembalikan Peran', instruction: 'Ubah dinamika peran atau siapa yang memiliki kendali, tanpa mengganti inti situasi yang diberikan pengguna.' },
    { id: 'moral-dilemma', label: 'Dilema Pilihan', instruction: 'Jadikan pilihan sulit dengan dua konsekuensi yang sama-sama masuk akal sebagai mesin cerita; hindari konflik generik.' },
    { id: 'hidden-cost', label: 'Harga di Balik Kejadian', instruction: 'Tampilkan sisi atau konsekuensi tersembunyi dari premis yang sama, bukan sekadar menambahkan kejutan acak.' },
    { id: 'single-moment', label: 'Satu Momen Penentu', instruction: 'Susun ulang konsep berpusat pada satu momen atau benda spesifik yang mengubah arah kejadian.' },
  ],
  whatIf: [
    { id: 'assumption-break-countdown', label: 'Hook Asumsi Terbantah + Countdown', instruction: 'Buka dengan fakta mengejutkan yang mematahkan dugaan umum penonton di detik 0–3, lalu jalankan hitung mundur waktu (Detik 1 -> Menit 8 -> Jam 24 -> Krisis Puncak) di skala manusia.' },
    { id: 'zack-d-micro-simulation', label: 'Simulasi 3D Tubuh & Benda Dekat', instruction: 'Fokus pada reaksi fisik ekstrem pada benda sehari-hari atau tubuh manusia dari jarak dekat (gaya simulasi 3D Zack D. Films), sebelum meluas ke puncak krisis.' },
    { id: 'first-person-survival-pov', label: 'Simulasi Bertahan Hidup POV', instruction: 'Lempar audiens langsung sebagai penyintas di tengah kejadian; fokus pada sensasi nyata, keputusan bertahan hidup menit demi menit, dan paradoks titik aman tak terduga.' },
    { id: 'reverse-domino-paradox', label: 'Paradoks Domino Tak Terduga', instruction: 'Mulai dari apa yang dianggap aman/sepele, lalu ungkap efek domino terbalik yang berujung pada kesimpulan mengejutkan dan memancing perdebatan.' },
    { id: 'civilization-domino-scale', label: 'Kejutan Global ke Dapur & Jalanan', instruction: 'Hubungkan fenomena raksasa di alam/langit langsung ke hal paling dekat dengan hidup penonton (sinyal HP, listrik rumah, minuman, jalan raya) lalu ke klimaks besar.' },
    { id: 'myth-vs-physics-clash', label: 'Mitos Film vs Fisika Ekstrem', instruction: 'Patahkan mitos populer dari film atau dugaan umum dengan konsekuensi fisika nyata yang ternyata jauh lebih liar dan tidak terduga.' },
    { id: 'sensory-freeze-climax', label: 'Ketegangan Sensorik & Sunyi', instruction: 'Bangun atmosfer lewat detail cahaya yang padam, suara yang lenyap, atau perubahan gravitasi/tekanan secara mendadak hingga klimaks visual yang membekukan.' },
    { id: 'historical-or-social-flip', label: 'Pembalikan Aturan & Sejarah', instruction: 'Sorot satu aturan sosial, hukum ekonomi, atau momen sejarah yang terbalik lalu telusuri efek kupu-kupu paling gila hingga era modern atau klimaks paradoks.' },
  ],
  factual: [
    { id: 'misconception-check', label: 'Uji Miskonsepsi', instruction: 'Mulai dari kesalahpahaman yang umum, lalu luruskan dengan penjelasan dan bukti yang akurat.' },
    { id: 'everyday-demonstration', label: 'Demonstrasi Sehari-hari', instruction: 'Jelaskan konsep lewat satu demonstrasi atau kejadian sehari-hari yang mudah divisualisasikan.' },
    { id: 'comparison-angle', label: 'Perbandingan A/B', instruction: 'Gunakan perbandingan dua kondisi, proses, atau pilihan untuk memperlihatkan mekanisme yang relevan.' },
    { id: 'cause-effect-chain', label: 'Rantai Sebab-Akibat', instruction: 'Telusuri satu mekanisme inti dari penyebab sampai dampaknya, dengan bukti dan batasan yang jelas.' },
    { id: 'case-first', label: 'Kasus Konkret', instruction: 'Buka dengan satu kasus atau gejala konkret lalu ungkap prinsip umum yang menjelaskannya.' },
    { id: 'counterintuitive-fact', label: 'Fakta Kontraintuitif', instruction: 'Pilih satu fakta terverifikasi yang berlawanan dengan dugaan umum, tanpa membesar-besarkan atau membuat klaim palsu.' },
  ],
  howto: [
    { id: 'diagnosis-first', label: 'Diagnosis Sebelum Solusi', instruction: 'Mulai dari gejala atau kesalahan yang sering dialami pemula, kemudian tuntun ke penyebab dan solusi yang aman.' },
    { id: 'common-mistake', label: 'Kesalahan yang Sering Terjadi', instruction: 'Bangun penjelasan di sekitar satu kesalahan umum, cara mengenalinya, dan cara memperbaikinya.' },
    { id: 'tool-choice', label: 'Memilih Alat atau Metode', instruction: 'Jadikan keputusan memilih alat atau metode sebagai sudut utama, dengan kriteria praktis dan batasan yang jujur.' },
    { id: 'before-after-proof', label: 'Bukti Sebelum–Sesudah', instruction: 'Atur konsep sebagai proses yang menunjukkan kondisi awal, langkah penting, dan hasil yang dapat diamati.' },
    { id: 'beginner-first-success', label: 'Keberhasilan Pertama Pemula', instruction: 'Buat jalur paling mudah dipahami untuk pemula, dengan langkah kecil dan satu titik pemeriksaan hasil.' },
    { id: 'constraint-solution', label: 'Solusi dengan Keterbatasan', instruction: 'Gunakan batasan nyata seperti waktu, alat, atau anggaran sebagai sudut penyelesaian yang realistis.' },
  ],
  commercial: [
    { id: 'buyer-objection', label: 'Menjawab Keraguan Pembeli', instruction: 'Mulai dari satu keraguan pembeli yang masuk akal, lalu jawab hanya dengan informasi yang diberikan atau terlihat.' },
    { id: 'use-case-first', label: 'Situasi Pemakaian', instruction: 'Tampilkan konteks pemakaian yang relevan dan bantu calon pembeli menilai kecocokan produk.' },
    { id: 'visible-detail', label: 'Detail yang Terlihat', instruction: 'Jadikan satu detail visual produk sebagai fokus utama; jelaskan nilai yang bisa diamati tanpa mengarang spesifikasi.' },
    { id: 'decision-criteria', label: 'Panduan Memilih', instruction: 'Susun ide sebagai panduan singkat tentang hal yang perlu diperiksa pembeli sebelum memutuskan.' },
    { id: 'honest-demonstration', label: 'Demonstrasi Jujur', instruction: 'Pusatkan konsep pada demonstrasi yang benar-benar dapat dilakukan atau dibuktikan dari informasi produk.' },
    { id: 'styling-context', label: 'Konteks Gaya dan Kebutuhan', instruction: 'Ambil sudut gaya, padu padan, kebutuhan, atau momen penggunaan yang sesuai dengan produk dan audiens.' },
  ],
  restoration: [
    { id: 'mystery-diagnosis', label: 'Petunjuk Kerusakan', instruction: 'Mulai dari petunjuk kecil pada kondisi awal yang mengungkap apa yang perlu diperbaiki.' },
    { id: 'precision-process', label: 'Proses Presisi', instruction: 'Sorot satu tahap pengerjaan presisi yang paling memuaskan atau menentukan hasil.' },
    { id: 'material-reveal', label: 'Perubahan Material', instruction: 'Bangun urutan visual dari kondisi awal menuju perubahan material yang benar-benar terjadi.' },
    { id: 'tool-and-technique', label: 'Alat dan Teknik', instruction: 'Jadikan pemilihan alat atau teknik yang tepat sebagai fokus penjelasan, termasuk alasan dan batasannya.' },
  ],
  mystery: [
    { id: 'clue-first', label: 'Petunjuk Pertama', instruction: 'Buka dengan satu petunjuk spesifik yang tampak sepele tetapi mengubah tafsir kasus.' },
    { id: 'timeline-gap', label: 'Celah Kronologi', instruction: 'Susun pengungkapan dari ketidaksesuaian waktu atau urutan kejadian yang bisa ditelusuri.' },
    { id: 'witness-conflict', label: 'Perbedaan Kesaksian', instruction: 'Gunakan dua sudut pandang atau keterangan yang bertentangan untuk membangun pertanyaan baru.' },
    { id: 'ordinary-object', label: 'Benda Sehari-hari yang Janggal', instruction: 'Jadikan satu objek biasa sebagai pusat misteri, lalu ungkap makna yang sebelumnya luput.' },
  ],
  scenic: [
    { id: 'sensory-anchor', label: 'Satu Detail Sensorik', instruction: 'Fokus pada satu pengalaman sensorik kuat seperti suara, tekstur, embun, pantulan, atau gerak udara.' },
    { id: 'scale-reveal', label: 'Pengungkapan Skala', instruction: 'Mulai dari detail dekat kemudian ungkap skala lingkungan atau lanskap secara bertahap.' },
    { id: 'light-transition', label: 'Perubahan Cahaya', instruction: 'Bangun variasi visual lewat perubahan cahaya, cuaca, bayangan, atau waktu pada lokasi yang sama.' },
    { id: 'human-scale', label: 'Skala Manusia', instruction: 'Gunakan satu gerak atau aktivitas manusia untuk memberi ukuran, ritme, dan konteks pada tempat.' },
  ],
  general: [
    { id: 'contrast-first', label: 'Kontras Sejak Awal', instruction: 'Mulai dari kontras paling kuat yang memang relevan dengan ide, bukan dari pengantar generik.' },
    { id: 'question-led', label: 'Pertanyaan Spesifik', instruction: 'Pilih satu pertanyaan spesifik yang belum terjawab oleh deskripsi awal dan jadikan itu penggerak konsep.' },
    { id: 'process-reveal', label: 'Proses yang Mengungkap', instruction: 'Ungkap inti ide melalui proses atau perubahan yang dapat diikuti penonton.' },
    { id: 'perspective-shift', label: 'Pergeseran Perspektif', instruction: 'Pertahankan topik, tetapi ubah perspektif atau cara penonton memahaminya secara bermakna.' },
  ],
};

const STORY_ENHANCEMENT_CATEGORIES = new Set([
  'time-travel', 'stickman', 'relatable-animated', 'microdrama',
  'ai-transformation', 'miniature-giant', 'fantasy-mythology', 'kids-animation',
  'animal-pet', 'comedy-meme', 'food-imagination',
]);

/**
 * Selects one category-appropriate creative lens for the "Kembangkan Ide Ini" action,
 * excluding any `usedDirectionIds` already tried in the current session when unused lenses remain.
 * A caller may inject a deterministic random function for tests.
 */
export function getIdeaEnhancementDirection(
  categoryId: string,
  random: () => number = Math.random,
  usedDirectionIds: string[] = []
): IdeaEnhancementDirection {
  const category = normalizeCategoryId(String(categoryId || '').trim().toLowerCase());
  const bankKey =
    category === 'microdrama' ? 'microdrama'
      : category === 'what-if' ? 'whatIf'
      : category === 'product-story' || category === 'affiliate-marketing' ? 'commercial'
        : category === 'educational-facts' || category === 'howto-science' ? 'factual'
          : category === 'satisfying-restoration' ? 'restoration'
            : category.startsWith('howto-') ? 'howto'
              : category === 'mystery-horror' ? 'mystery'
                : category === 'scenic-aesthetic' ? 'scenic'
                  : STORY_ENHANCEMENT_CATEGORIES.has(category) ? 'storytelling'
                    : 'general';
  const bank = IDEA_ENHANCEMENT_DIRECTION_BANKS[bankKey];
  const usedSet = new Set(Array.isArray(usedDirectionIds) ? usedDirectionIds : []);
  const freshPool = bank.filter((d) => !usedSet.has(d.id));
  const pool = freshPool.length > 0 ? freshPool : bank;
  const sample = Number(random());
  const index = Number.isFinite(sample)
    ? Math.max(0, Math.min(pool.length - 1, Math.floor(sample * pool.length)))
    : 0;
  return pool[index];
}
