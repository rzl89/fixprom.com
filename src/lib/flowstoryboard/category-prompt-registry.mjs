/**
 * Fixprom — Registry khusus System Prompt 24 kategori.
 * Tidak ada global engine, archetype prompt, maupun fallback lintas kategori.
 */
import {
  DEFAULT_CATEGORY_PROMPTS,
  getCategoryDialogueGuidance,
} from './category-defaults.mjs';
import { normalizeCategoryId } from './category-aliases.mjs';
import {
  KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT,
  KIDS_ANIMATION_STORY_SYSTEM_PROMPT,
  KIDS_ANIMATION_VIRAL_BLUEPRINT,
  STICKMAN_VIRAL_BLUEPRINT,
} from './kids-animation-prompt.mjs';
import { TREND_RADAR_SETTINGS_KEY } from './trend-radar-curator.mjs';

export const CATEGORY_PROMPT_SETTINGS_KEY = 'category_prompt_overrides';

const CATEGORY_PROMPT_FIELDS = Object.freeze([
  'creativeFramework',
  'hookStyle',
  'visualGuidance',
  'globalGuidance',
  'customDirective',
]);

function cleanCategoryOverride(categoryId, raw = {}) {
  const categoryDefault = DEFAULT_CATEGORY_PROMPTS[categoryId];
  if (!categoryDefault || !raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const cleaned = {};
  for (const field of CATEGORY_PROMPT_FIELDS) {
    if (typeof raw[field] !== 'string') continue;
    const value = raw[field].trim();
    if ((field === 'creativeFramework' || field === 'hookStyle') && value.length < 20) continue;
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
 * Merakit lima direktif kategori dan aturan bawaan kategori menjadi satu system prompt.
 * Tidak menyisipkan prompt/archetype global.
 */
export function buildCategorySystemPrompt(categoryPrompt = {}) {
  const id = String(categoryPrompt?.id || '').trim();
  if (!id || !DEFAULT_CATEGORY_PROMPTS[id]) return '';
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

let cachedCategoryOverrides = null;
let cachedCategoryOverridesAtMs = 0;
let cachedTrendRadar = null;
let cachedTrendRadarAtMs = 0;
const CACHE_TTL_MS = 60_000;

export function clearCategoryPromptCache() {
  cachedCategoryOverrides = null;
  cachedCategoryOverridesAtMs = 0;
  cachedTrendRadar = null;
  cachedTrendRadarAtMs = 0;
}

export async function fetchCategoryPromptOverrides(supabaseClient) {
  const now = Date.now();
  if (cachedCategoryOverrides && now - cachedCategoryOverridesAtMs < CACHE_TTL_MS) {
    return cachedCategoryOverrides;
  }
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
    cachedCategoryOverrides = { categories };
    cachedCategoryOverridesAtMs = now;
    return cachedCategoryOverrides;
  } catch {
    return { categories: {} };
  }
}

export async function fetchActiveTrendRadar(supabaseClient) {
  const now = Date.now();
  if (cachedTrendRadar && now - cachedTrendRadarAtMs < CACHE_TTL_MS) return cachedTrendRadar;
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', TREND_RADAR_SETTINGS_KEY)
      .maybeSingle();
    if (!error && data?.value && typeof data.value === 'object') {
      cachedTrendRadar = data.value;
      cachedTrendRadarAtMs = now;
      return cachedTrendRadar;
    }
  } catch {
    // Trend data is optional context and never replaces a category prompt.
  }
  return null;
}
