/**
 * Fixprom — Registry khusus System Prompt 24 kategori.
 * Tidak ada global engine, archetype prompt, maupun fallback lintas kategori.
 */
import {
  DEFAULT_CATEGORY_PROMPTS,
  getCategoryDialogueGuidance,
} from './category-defaults.mjs';
import { animalHumanlikePrompt, isAnimalHumanlike } from './animal-humanlike.mjs';
import { normalizeCategoryId } from './category-aliases.mjs';
import {
  KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT,
  KIDS_ANIMATION_STORY_SYSTEM_PROMPT,
  KIDS_ANIMATION_VIRAL_BLUEPRINT,
  STICKMAN_VIRAL_BLUEPRINT,
} from './kids-animation-prompt.mjs';
import {
  STICKMAN_CORE_LOCK_RULES,
  buildStickmanSubcategoryDirective,
} from './stickman-profile-registry.mjs';
import { TREND_RADAR_SETTINGS_KEY } from './trend-radar-curator.mjs';

export const CATEGORY_PROMPT_SETTINGS_KEY = 'category_prompt_overrides';

const CATEGORY_PROMPT_FIELDS = Object.freeze([
  'creativeFramework',
  'hookStyle',
  'visualGuidance',
  'globalGuidance',
  'customDirective',
]);

/**
 * Detects prompt-level instruction signatures belonging to a different category.
 * Matches structural signatures only, never ordinary story words (e.g. Titanic or a brand name).
 */
export function containsForeignCategoryDirective(categoryId = '', text = '') {
  const id = normalizeCategoryId(String(categoryId || '').trim().toLowerCase());
  const raw = String(text || '');
  if (!raw) return false;
  for (const match of raw.matchAll(
    /(?:WEB CATEGORY \[|SYSTEM PROMPT KHUSUS KATEGORI:\s*|Category Viral Retention Focus \()([\w-]+)/gi,
  )) {
    if (normalizeCategoryId(match[1].toLowerCase()) !== id) return true;
  }
  return (
    (id !== 'time-travel' &&
      /TIME TRAVEL EYEWITNESS|MIXED WITNESS POV|TIME TRAVEL VLOG WORKFLOW/i.test(raw)) ||
    (id !== 'microdrama' && /SHORT DRAMA STUDIO — ABSOLUTE CREATIVE/i.test(raw)) ||
    (id !== 'affiliate-marketing' && /DIRECT VIRAL AFFILIATE SHOWCASE/i.test(raw))
  );
}

function cleanCategoryOverride(categoryId, raw = {}) {
  const categoryDefault = DEFAULT_CATEGORY_PROMPTS[categoryId];
  if (!categoryDefault || !raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const cleaned = {};
  for (const field of CATEGORY_PROMPT_FIELDS) {
    if (typeof raw[field] !== 'string') continue;
    const value = raw[field].trim();
    if ((field === 'creativeFramework' || field === 'hookStyle') && value.length < 20) continue;
    if (containsForeignCategoryDirective(categoryId, value)) continue;
    cleaned[field] = value;
  }
  if (typeof raw.disableBuiltinDirective === 'boolean') {
    cleaned.disableBuiltinDirective = raw.disableBuiltinDirective;
  }
  return cleaned;
}

/**
 * Mengambil prompt default dan override untuk SATU kategori yang sama.
 * Kategori tidak dikenal atau prompt bawaan tidak lengkap tidak boleh fallback ke kategori lain.
 */
export function resolveCategoryPrompt(categoryId = '', overrides = {}) {
  const rawId = String(categoryId || '').trim().toLowerCase();
  const id = normalizeCategoryId(rawId);
  const base = DEFAULT_CATEGORY_PROMPTS[id];
  if (!base || typeof base !== 'object') return null;

  const override = cleanCategoryOverride(
    id,
    overrides?.categories?.[id] || overrides?.categories?.[rawId] || {}
  );
  const resolved = { ...base };
  for (const field of CATEGORY_PROMPT_FIELDS) {
    const value = override[field];
    if (typeof value === 'string') resolved[field] = value;
    else if (typeof base[field] === 'string') resolved[field] = base[field];
  }

  const validCorePrompt =
    typeof resolved.creativeFramework === 'string' && resolved.creativeFramework.trim().length >= 20 &&
    typeof resolved.hookStyle === 'string' && resolved.hookStyle.trim().length >= 20;
  if (!validCorePrompt) return null;

  return {
    ...resolved,
    id,
    disableBuiltinDirective: Boolean(override.disableBuiltinDirective),
    isCustomized: Object.keys(override).length > 0,
  };
}

/**
 * Structured claim-accuracy and AI-disclosure policies wired directly into BOTH
 * Web Studio and MCP System Prompts (never dead metadata).
 */
export const CATEGORY_CLAIM_POLICIES = Object.freeze({
  'affiliate-marketing': Object.freeze({
    claimPolicy:
      'Gunakan hanya fakta produk yang diberikan pengguna atau terlihat jelas di foto. Foto tidak membuktikan bahan terasa adem, anti-kusut, daya tahan, khasiat kesehatan, atau performa tertentu. Dilarang merekayasa testimoni, rating, diskon, atau menyajikan simulasi AI sebagai hasil pengujian nyata.',
    aiDisclosure:
      'Jika bukti performa belum tersedia, tampilkan demo visual yang jujur atau beri label ilustrasi/visualisasi.',
  }),
  'product-story': Object.freeze({
    claimPolicy:
      'Gunakan hanya fakta produk yang diberikan pengguna atau terlihat jelas di foto. Foto tidak membuktikan bahan terasa adem, anti-kusut, daya tahan, khasiat kesehatan, atau performa tertentu. Dilarang merekayasa testimoni atau menyajikan simulasi AI sebagai hasil uji nyata.',
    aiDisclosure:
      'Jika menggunakan adegan simulasi atau ilustrasi konsep, labeli dengan jelas sebagai visualisasi/ilustrasi.',
  }),
  'howto-survival': Object.freeze({
    claimPolicy:
      'Air hasil saringan arang/pasir TIDAK otomatis layak minum. Saringan fisik hanya mengurangi partikel/kekeruhan; pengolahan sesuai standar (seperti perebusan atau disinfeksi) tetap diperlukan, dan kontaminan kimia tidak hilang hanya dengan merebus.',
    aiDisclosure:
      'Sertakan pengingat keselamatan praktis yang jujur pada langkah pengolahan air atau api.',
  }),
  'educational-facts': Object.freeze({
    claimPolicy:
      'Gunakan fakta mapan yang aman dan terverifikasi. Hindari mendorong tantangan/diet ekstrem atau klaim medis tanpa bukti.',
    aiDisclosure:
      'Bedakan dengan jelas antara fakta ilmiah, hipotesis, dan ilustrasi visual.',
  }),
  'satisfying-restoration': Object.freeze({
    claimPolicy:
      'Gunakan metode restorasi yang aman dan relevan (alat kerja dasar, sarung tangan, bahan pembersih wajar). Hindari demonstrasi bahan kimia berbahaya.',
    aiDisclosure:
      'Jangan sajikan hasil rekayasa AI sebagai uji kimia atau restorasi berbahaya.',
  }),
  'mystery-horror': Object.freeze({
    claimPolicy:
      'Bedakan dengan jelas antara kasus terdokumentasi, legenda/urban legend, fiksi, dan rekonstruksi AI.',
    aiDisclosure:
      'Jangan menyajikan rekaman CCTV, foto, atau penampakan buatan AI sebagai bukti nyata. Beri label rekonstruksi/fiksi bila relevan.',
  }),
  'ai-transformation': Object.freeze({
    claimPolicy:
      'Jaga konsistensi identitas subjek di semua tahap perubahan. Prioritaskan karakter fiktif atau generik dan hindari klaim medis/tubuh palsu.',
    aiDisclosure:
      'Visualisasi transformasi merupakan ilustrasi/konsep kreatif AI.',
  }),
  'fantasy-mythology': Object.freeze({
    claimPolicy:
      'Crossover antar-tradisi atau karakter fiksi boleh dibuat sebagai fiksi kreatif yang jelas dilabeli, bukan tradisi budaya atau mitologi asli yang diklaim faktual.',
    aiDisclosure:
      'Tandai elemen fiksi/crossover secara jujur dan hormati simbol budaya setempat.',
  }),
});

export function getCategoryClaimPolicy(categoryId = '') {
  const id = normalizeCategoryId(String(categoryId || '').trim().toLowerCase());
  const policy = CATEGORY_CLAIM_POLICIES[id];
  if (!policy) return null;
  return { categoryId: id, ...policy };
}

const CLOSING_QUESTION_CATEGORIES = new Set([
  'educational-facts',
  'what-if',
  'mystery-horror',
]);

/**
 * Merakit lima direktif kategori dan aturan bawaan kategori menjadi satu system prompt.
 * Tidak menyisipkan prompt/archetype global.
 */
export function buildCategorySystemPrompt(categoryPrompt = {}, options = {}) {
  const id = String(categoryPrompt?.id || '').trim();
  if (!id || !DEFAULT_CATEGORY_PROMPTS[id]) return '';
  const subcategoryId = String(options?.subcategoryId || categoryPrompt?.subcategoryId || '').trim();
  // The explicit fictional theme replaces the ordinary pet creative defaults, not the safety/negative policy.
  if (isAnimalHumanlike(id, subcategoryId)) categoryPrompt = { ...categoryPrompt, ...animalHumanlikePrompt };
  const fields = [
    ['CREATIVE FRAMEWORK', categoryPrompt.creativeFramework],
    ['HOOK STYLE', categoryPrompt.hookStyle],
    ['VISUAL GUIDANCE', categoryPrompt.visualGuidance],
    ['GLOBAL GUIDANCE', categoryPrompt.globalGuidance],
    ['CUSTOM DIRECTIVE', categoryPrompt.customDirective],
    ['NEGATIVE PROMPT', categoryPrompt.negativePrompt],
  ];
  const sections = fields
    .filter(([, value]) => typeof value === 'string' && value.trim())
    .map(([label, value]) => `### ${label}\n${value.trim()}`);
  const claim = getCategoryClaimPolicy(id);
  if (claim) {
    sections.push(
      `### CLAIM POLICY & AI DISCLOSURE\n- Claim Policy: ${claim.claimPolicy}\n- AI Disclosure: ${claim.aiDisclosure}`,
    );
  }
  if (CLOSING_QUESTION_CATEGORIES.has(id)) {
    sections.push(
      '### CLOSING VOICEOVER ENGAGEMENT RULE\nJika mode suara/voiceover aktif, WAJIB akhiri voiceover pada panel terakhir dengan SATU kalimat pertanyaan terbuka lengkap (wajib berakhir dengan tanda tanya `?`, maksimal 10 kata, tidak terpotong di tengah) yang memicu reaksi dan komentar penonton. Pastikan setiap baris VO adalah kalimat utuh tanpa awalan label seperti "Bandingkan:". Lewati aturan ini jika pengguna memilih mode tanpa suara.',
    );
  }
  if (id === 'stickman') {
    // Non-overridable core Stickman 2D lock & subcategory profile: cannot be disabled by disableBuiltinDirective.
    sections.push(
      `### STICKMAN CORE LOCK & SUBCATEGORY RULES\n${buildStickmanSubcategoryDirective({
        subcategoryId,
        panelCount: options?.panelCount,
        durationSeconds: options?.durationSeconds,
        speechMode: options?.speechMode,
        dialogLanguage: options?.dialogLanguage,
      })}`,
    );
  }
  // Microdrama is governed exclusively by the Short Drama Studio rules; the generic
  // per-category dialogue register and every other category layer are intentionally skipped.
  const dialogueGuidance = id === 'microdrama' ? '' : getCategoryDialogueGuidance(id);
  if (dialogueGuidance) {
    sections.push(`### DIALOGUE NATURALNESS (BAHASA INDONESIA)\n${dialogueGuidance}`);
  }
  if (!categoryPrompt.disableBuiltinDirective) {
    const builtin = getBuiltinCategoryDirective(id);
    if (builtin) sections.push(`### CATEGORY-SPECIFIC BUILT-IN RULES\n${builtin}`);
  }
  return `=== SYSTEM PROMPT KHUSUS KATEGORI: ${id} ===\n${sections.join('\n\n')}\n=== AKHIR SYSTEM PROMPT KATEGORI ===`;
}

export function resolveCategoryWithOverrides(categoryObj, overrides = {}) {
  if (!categoryObj?.id) return null;
  const resolvedPrompt = resolveCategoryPrompt(categoryObj.id, overrides);
  if (!resolvedPrompt) return null;
  return {
    ...categoryObj,
    ...resolvedPrompt,
  };
}

/** Direktif ekstra yang hanya berlaku untuk kategori tertentu. */
export function getBuiltinCategoryDirective(categoryId = '') {
  if (categoryId === 'kids-animation') {
    return [
      KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT,
      KIDS_ANIMATION_STORY_SYSTEM_PROMPT,
      KIDS_ANIMATION_VIRAL_BLUEPRINT,
    ].filter(Boolean).join('\n\n');
  }
  if (categoryId === 'stickman') return STICKMAN_VIRAL_BLUEPRINT;
  return '';
}

/** Sinyal tren bersifat konteks aktual, bukan prompt global atau pengganti prompt kategori. */
export function buildLiveTrendDirectiveForCategory(
  trendRadarConfig,
  categoryId = '',
  trendApproach = 'balanced'
) {
  // Archived weekly observations must not be presented as current guidance.
  const refreshedAt = Date.parse(trendRadarConfig?.lastAutoRefreshedAt);
  if (Number.isFinite(refreshedAt) && Date.now() - refreshedAt > 7 * 86400000) {
    return { directiveBlock: '', matchedTrends: [] };
  }
  const items = Array.isArray(trendRadarConfig?.items) ? trendRadarConfig.items : [];
  if (items.length === 0) return { directiveBlock: '', matchedTrends: [] };

  const exactMatches = items.filter(
    (item) => Array.isArray(item?.categoryRelevance) && item.categoryRelevance.includes(categoryId)
  );
  // Never borrow verified trends from another category when there is no exact match.
  const selected = exactMatches.slice(0, 3);
  if (selected.length === 0) return { directiveBlock: '', matchedTrends: [] };

  const periodLabel = trendRadarConfig?.weekLabelId || 'Minggu Berjalan';
  const lines = selected.map((trend, index) => {
    const platform =
      trend.platform === 'tiktok' ? 'TikTok' :
      trend.platform === 'youtube_shorts' ? 'YouTube Shorts' :
      trend.platform === 'instagram_reels' ? 'Instagram Reels' : 'Multi-Platform';
    return `${index + 1}. [${platform}] "${trend.title}" (${trend.format || '9:16'}) — Pola Hook & Retensi: ${trend.description} | Bukti: ${trend.evidence}`;
  });
  const modeInstruction = trendApproach === 'trend_first'
    ? 'Adaptasikan pola hook, pacing, dan pemicu retensi dari sinyal tren berikut secara orisinal, tanpa mengubah identitas prompt kategori.'
    : 'Gunakan sinyal tren berikut sebagai konteks tambahan; jangan menimpa aturan inti kategori atau brief pengguna.';
  const directiveBlock = `=== KONTEKS TREN TERKINI (${periodLabel}) ===\n${lines.join('\n')}\n${modeInstruction}\n=== AKHIR KONTEKS TREN ===`;
  return { directiveBlock, matchedTrends: selected };
}

// Web and MCP run in separate serverless instances. Read the published settings
// on each generation request so a save takes effect across both immediately.
export async function fetchCategoryPromptOverrides(supabaseClient) {
  if (!supabaseClient) return { categories: {} };
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', CATEGORY_PROMPT_SETTINGS_KEY)
      .maybeSingle();
    if (error) return { categories: {} };

    const rawCategories = data?.value?.categories;
    const categories = {};
    if (rawCategories && typeof rawCategories === 'object' && !Array.isArray(rawCategories)) {
      for (const [categoryId, rawOverride] of Object.entries(rawCategories)) {
        if (!DEFAULT_CATEGORY_PROMPTS[categoryId]) continue;
        const cleaned = cleanCategoryOverride(categoryId, rawOverride);
        if (Object.keys(cleaned).length > 0) categories[categoryId] = cleaned;
      }
    }
    return { categories };
  } catch {
    return { categories: {} };
  }
}

export async function fetchActiveTrendRadar(supabaseClient) {
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', TREND_RADAR_SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      return data.value;
    }
  } catch {
    // Trend data is optional context and never replaces a category prompt.
  }
  return null;
}
