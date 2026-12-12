/**
 * Fixprom — Trend Radar Curator & Smart Merge Engine
 * Shared between Admin Panel, Trend Store, and Serverless Weekly Auto-Refresh (/api/admin-users).
 *
 * Features:
 * 1. Authoritative normalization & schema sanitization across all 31 Fixprom categories.
 * 2. Smart Merge & Pinning: preserves Admin-pinned (`pinned: true`) and `evergreen` formats
 *    while rotating weekly `verified_trend` and `trend_inspired` slots every 7 days.
 * 3. Live AI Web Search via OpenAI Responses API (`web_search`) with resilient fallback.
 */

import { DEFAULT_CATEGORY_PROMPTS } from './category-defaults.mjs';

export const TREND_RADAR_SETTINGS_KEY = 'trend_radar_config';
export const DEFAULT_REFRESH_INTERVAL_DAYS = 7;
export const REFRESH_ATTEMPT_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour anti-stampede lock

const VALID_PLATFORMS = new Set(['tiktok', 'youtube_shorts', 'instagram_reels', 'multi_platform']);
const VALID_STATUSES = new Set(['verified_trend', 'trend_inspired', 'evergreen', 'unverified']);
export const VALID_TREND_CATEGORY_IDS = Object.keys(DEFAULT_CATEGORY_PROMPTS);
const VALID_CATEGORY_SET = new Set(VALID_TREND_CATEGORY_IDS);

const PLATFORM_DEFAULT_SOURCE_URLS = {
  tiktok: 'https://ads.tiktok.com/business/creativecenter/trends',
  youtube_shorts: 'https://www.youtube.com/trends',
  instagram_reels: 'https://about.instagram.com/creators',
  multi_platform: 'https://ads.tiktok.com/business/creativecenter',
};

export const SEED_EVERGREEN_TRENDS = [
  {
    id: 'trend-ev-01',
    title: 'Stickman Life Lessons & Absurd Comedy',
    titleEn: 'Stickman Life Lessons & Absurd Comedy',
    description:
      'Animasi figur garis sederhana dengan dialog tajam atau situasi canggung sehari-hari yang menyentil realita sosial tanpa membutuhkan aset produksi rumit.',
    descriptionEn:
      'Minimalist stick figure animations delivering sharp satire, witty banter, and relatable social observations with minimal production overhead.',
    platform: 'multi_platform',
    region: 'Indonesia & Global',
    regionEn: 'Indonesia & Global',
    observedAt: '2026-12-04T08:00:00Z',
    sourceUrl: 'https://ads.tiktok.com/business/creativecenter',
    format: 'Vertical 9:16, 20-40 detik',
    formatEn: 'Vertical 9:16, 20-40 seconds',
    evidence:
      'Karakter animasi minimalis mempertahankan rasio share tinggi di WhatsApp & DM Instagram karena pesan mudah dicerna dalam 5 detik pertama.',
    evidenceEn:
      'Minimalist animations consistently lead in direct share rates across WhatsApp & Instagram DMs due to instant message clarity within 5 seconds.',
    status: 'evergreen',
    categoryRelevance: ['stickman', 'comedy-meme', 'challenges-journey'],
    pinned: false,
    isManual: false,
  },
  {
    id: 'trend-ev-02',
    title: 'Food Imagination & Impossible Culinary Fusion',
    titleEn: 'Food Imagination & Impossible Culinary Fusion',
    description:
      'Visualisasi kreasi makanan fiktif yang menggoda selera dengan tekstur hiper-realistis (lelehan keju, uap panas, kilau kuah kental) diiringi audio desis penggorengan yang renyah.',
    descriptionEn:
      'Mouthwatering imaginative culinary creations rendered with hyper-realistic textures (melted cheese, rising steam, rich glaze) and crisp sizzling ASMR.',
    platform: 'multi_platform',
    region: 'Global & Indonesia',
    regionEn: 'Global & Indonesia',
    observedAt: '2026-12-04T08:00:00Z',
    sourceUrl: 'https://www.youtube.com/trends',
    format: 'Vertical 9:16, 15-30 detik',
    formatEn: 'Vertical 9:16, 15-30 seconds',
    evidence:
      'Konten kuliner visual tinggi secara konsisten menempati peringkat retensi teratas di TikTok, Reels, dan Shorts tanpa terpengaruh pergantian musim.',
    evidenceEn:
      'High-sensory culinary visuals consistently rank in top retention percentiles across TikTok, Reels, and Shorts irrespective of seasonal shifts.',
    status: 'evergreen',
    categoryRelevance: ['food-imagination', 'satisfying-restoration', 'pov-experience'],
    pinned: false,
    isManual: false,
  },
];

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Computes human-readable weekly period labels in Indonesian & English.
 */
export function computeWeekLabels(dateInput = new Date()) {
  const d = dateInput instanceof Date && !Number.isNaN(dateInput.getTime()) ? dateInput : new Date();
  const weekOfMonth = Math.min(5, Math.max(1, Math.ceil(d.getUTCDate() / 7)));
  const monthIdx = d.getUTCMonth();
  const year = d.getUTCFullYear();
  return {
    weekLabelId: `Minggu ke-${weekOfMonth} ${ID_MONTHS[monthIdx]} ${year}`,
    weekLabelEn: `Week ${weekOfMonth}, ${EN_MONTHS[monthIdx]} ${year}`,
  };
}

function sanitizeSafeHttpsUrl(rawUrl, platform = 'multi_platform') {
  const fallback = PLATFORM_DEFAULT_SOURCE_URLS[platform] || PLATFORM_DEFAULT_SOURCE_URLS.multi_platform;
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return fallback;
    return parsed.toString();
  } catch {
    return fallback;
  }
}

function normalizeTitleSlug(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/**
 * Normalizes and validates a single TrendObservation item.
 */
export function normalizeTrendItem(raw = {}, index = 0, fallbackNowIso = new Date().toISOString()) {
  const platform = VALID_PLATFORMS.has(String(raw?.platform || '').trim())
    ? String(raw.platform).trim()
    : 'multi_platform';

  const status = VALID_STATUSES.has(String(raw?.status || '').trim())
    ? String(raw.status).trim()
    : 'verified_trend';

  const title = String(raw?.title || '').trim() || `Tren Konten #${index + 1}`;
  const titleEn = String(raw?.titleEn || title).trim();
  const description = String(raw?.description || '').trim() || title;
  const descriptionEn = String(raw?.descriptionEn || description).trim();
  const region = String(raw?.region || 'Indonesia & Global').trim();
  const regionEn = String(raw?.regionEn || region).trim();
  const format = String(raw?.format || 'Vertical 9:16, 15-35 detik').trim();
  const formatEn = String(raw?.formatEn || 'Vertical 9:16, 15-35 seconds').trim();
  const evidence =
    String(raw?.evidence || '').trim() ||
    'Observasi kurasi performa format video pendek mingguan pada metrik retensi & interaksi penonton.';
  const evidenceEn =
    String(raw?.evidenceEn || '').trim() ||
    'Weekly curated short-form video performance observation focused on viewer retention and engagement.';

  let observedAt = fallbackNowIso;
  if (typeof raw?.observedAt === 'string' && raw.observedAt.trim()) {
    const parsedMs = Date.parse(raw.observedAt);
    if (!Number.isNaN(parsedMs)) {
      observedAt = new Date(parsedMs).toISOString();
    }
  }

  const rawCategories = Array.isArray(raw?.categoryRelevance) ? raw.categoryRelevance : [];
  const validCats = [];
  for (const c of rawCategories) {
    const clean = String(c || '').trim();
    if (VALID_CATEGORY_SET.has(clean) && !validCats.includes(clean)) {
      validCats.push(clean);
    }
    if (validCats.length >= 4) break;
  }
  if (validCats.length === 0) {
    validCats.push('pov-experience');
  }

  const id =
    typeof raw?.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `trend-${platform.slice(0, 2)}-${normalizeTitleSlug(title) || index + 1}`;

  return {
    id,
    title,
    titleEn,
    description,
    descriptionEn,
    platform,
    region,
    regionEn,
    observedAt,
    sourceUrl: sanitizeSafeHttpsUrl(raw?.sourceUrl, platform),
    format,
    formatEn,
    evidence,
    evidenceEn,
    status,
    categoryRelevance: validCats,
    pinned: Boolean(raw?.pinned),
    isManual: Boolean(raw?.isManual),
  };
}

/**
 * Normalizes a full TrendRadarConfig object with safe defaults.
 */
export function normalizeTrendRadarConfig(raw = {}, seedItems = [], now = new Date()) {
  const nowIso = now instanceof Date && !Number.isNaN(now.getTime()) ? now.toISOString() : new Date().toISOString();
  const labels = computeWeekLabels(now);
  const intervalDays = Math.min(
    30,
    Math.max(1, Math.round(Number(raw?.refreshIntervalDays) || DEFAULT_REFRESH_INTERVAL_DAYS))
  );

  const rawItems = Array.isArray(raw?.items) && raw.items.length > 0 ? raw.items : seedItems;
  const normalizedItems = (Array.isArray(rawItems) ? rawItems : []).map((item, idx) =>
    normalizeTrendItem(item, idx, nowIso)
  );

  const validSources = new Set(['default', 'ai_web_search', 'ai_llm_fallback', 'admin_manual']);
  const source = validSources.has(raw?.lastRefreshSource) ? raw.lastRefreshSource : 'default';

  return {
    autoRefreshEnabled: raw?.autoRefreshEnabled !== false,
    refreshIntervalDays: intervalDays,
    lastAutoRefreshedAt:
      typeof raw?.lastAutoRefreshedAt === 'string' && !Number.isNaN(Date.parse(raw.lastAutoRefreshedAt))
        ? new Date(Date.parse(raw.lastAutoRefreshedAt)).toISOString()
        : null,
    lastManualSavedAt:
      typeof raw?.lastManualSavedAt === 'string' && !Number.isNaN(Date.parse(raw.lastManualSavedAt))
        ? new Date(Date.parse(raw.lastManualSavedAt)).toISOString()
        : null,
    lastRefreshAttemptAt:
      typeof raw?.lastRefreshAttemptAt === 'string' && !Number.isNaN(Date.parse(raw.lastRefreshAttemptAt))
        ? new Date(Date.parse(raw.lastRefreshAttemptAt)).toISOString()
        : null,
    lastRefreshSource: source,
    weekLabelId:
      typeof raw?.weekLabelId === 'string' && raw.weekLabelId.trim()
        ? raw.weekLabelId.trim()
        : labels.weekLabelId,
    weekLabelEn:
      typeof raw?.weekLabelEn === 'string' && raw.weekLabelEn.trim()
        ? raw.weekLabelEn.trim()
        : labels.weekLabelEn,
    items: normalizedItems,
  };
}

/**
 * Checks whether Trend Radar is due for its weekly automatic refresh.
 * Respects `autoRefreshEnabled`, `refreshIntervalDays` (default 7 days),
 * and `lastRefreshAttemptAt` (1-hour anti-stampede cooldown).
 */
export function isTrendRadarDueForWeeklyRefresh(config = {}, nowMs = Date.now()) {
  if (config?.autoRefreshEnabled === false) return false;

  const intervalDays = Math.min(
    30,
    Math.max(1, Math.round(Number(config?.refreshIntervalDays) || DEFAULT_REFRESH_INTERVAL_DAYS))
  );
  const intervalMs = intervalDays * 24 * 60 * 60 * 1000;

  if (config?.lastRefreshAttemptAt) {
    const attemptMs = Date.parse(config.lastRefreshAttemptAt);
    if (!Number.isNaN(attemptMs) && nowMs - attemptMs < REFRESH_ATTEMPT_COOLDOWN_MS) {
      return false;
    }
  }

  if (!config?.lastAutoRefreshedAt) {
    return true;
  }

  const lastMs = Date.parse(config.lastAutoRefreshedAt);
  if (Number.isNaN(lastMs)) return true;

  return nowMs - lastMs >= intervalMs;
}

/**
 * Smart Merge & Pinning:
 * - Preserves all Admin-pinned (`pinned === true`) items and `evergreen` items.
 * - Replaces unpinned `verified_trend` / `trend_inspired` items with freshly curated weekly items.
 * - Deduplicates by normalized title slug so cards never collide.
 */
export function smartMergeWeeklyTrends(existingItems = [], incomingAiItems = [], nowIso = new Date().toISOString()) {
  const safeExisting = (Array.isArray(existingItems) ? existingItems : []).map((item, idx) =>
    normalizeTrendItem(item, idx, nowIso)
  );
  const safeIncoming = (Array.isArray(incomingAiItems) ? incomingAiItems : []).map((item, idx) =>
    normalizeTrendItem({ ...item, observedAt: nowIso, pinned: false, isManual: false }, idx, nowIso)
  );

  // 1. Preserve pinned items first, then unpinned evergreen items
  const preservedPinned = safeExisting.filter((item) => item.pinned);
  const preservedEvergreen = safeExisting.filter(
    (item) => !item.pinned && item.status === 'evergreen'
  );

  const seenTitleSlugs = new Set();
  const registerSeen = (item) => {
    const s1 = normalizeTitleSlug(item.title);
    const s2 = normalizeTitleSlug(item.titleEn);
    if (s1) seenTitleSlugs.add(s1);
    if (s2) seenTitleSlugs.add(s2);
  };

  preservedPinned.forEach(registerSeen);
  preservedEvergreen.forEach(registerSeen);

  // 2. Collect fresh non-duplicate weekly trends from AI
  const freshWeekly = [];
  const freshEvergreen = [];

  for (const candidate of safeIncoming) {
    const s1 = normalizeTitleSlug(candidate.title);
    const s2 = normalizeTitleSlug(candidate.titleEn);
    if ((s1 && seenTitleSlugs.has(s1)) || (s2 && seenTitleSlugs.has(s2))) {
      continue;
    }
    registerSeen(candidate);
    if (candidate.status === 'evergreen') {
      freshEvergreen.push(candidate);
    } else {
      freshWeekly.push(candidate);
    }
  }

  // Fallback safety: if AI returned 0 weekly items, keep existing weekly items with refreshed timestamp
  if (freshWeekly.length === 0) {
    const fallbackWeekly = safeExisting
      .filter((item) => !item.pinned && item.status !== 'evergreen')
      .map((item) => ({ ...item, observedAt: nowIso }));
    return [...preservedPinned, ...fallbackWeekly, ...preservedEvergreen];
  }

  const combinedEvergreen =
    preservedEvergreen.length > 0
      ? preservedEvergreen
      : freshEvergreen.slice(0, 2);

  return [...preservedPinned, ...freshWeekly.slice(0, 10), ...combinedEvergreen];
}

function extractResponseOutputText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  if (Array.isArray(data?.output)) {
    const chunks = [];
    for (const item of data.output) {
      if (Array.isArray(item?.content)) {
        for (const part of item.content) {
          if (typeof part?.text === 'string') {
            chunks.push(part.text);
          }
        }
      }
    }
    if (chunks.length > 0) return chunks.join('\n').trim();
  }
  const chatContent = data?.choices?.[0]?.message?.content;
  if (typeof chatContent === 'string' && chatContent.trim()) {
    return chatContent.trim();
  }
  return '';
}

function parseJsonTrendArray(rawText = '') {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return [];

  const stripFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (candidate) => {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) return parsed;
      if (Array.isArray(parsed?.trends)) return parsed.trends;
      if (Array.isArray(parsed?.items)) return parsed.items;
    } catch {
      // ignore
    }
    return null;
  };

  const direct = tryParse(stripFences);
  if (direct) return direct;

  const firstBrace = stripFences.indexOf('{');
  const lastBrace = stripFences.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const objParsed = tryParse(stripFences.slice(firstBrace, lastBrace + 1));
    if (objParsed) return objParsed;
  }

  const firstBracket = stripFences.indexOf('[');
  const lastBracket = stripFences.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    const arrParsed = tryParse(stripFences.slice(firstBracket, lastBracket + 1));
    if (arrParsed) return arrParsed;
  }

  return [];
}

/**
 * Calls OpenAI Responses API with live `web_search` (and automatic fallback)
 * to research current-week short-form video trends and map them to Fixprom's 31 categories.
 */
export async function curateWeeklyTrendsWithAi({
  apiKey,
  existingItems = [],
  now = new Date(),
  preferredModel = 'gpt-6.1-terra',
} = {}) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('OPENAI_API_KEY belum dikonfigurasi di server.');
  }

  const nowDate = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const nowIso = nowDate.toISOString();
  const { weekLabelId, weekLabelEn } = computeWeekLabels(nowDate);

  const systemInstruction = `You are Fixprom's Lead Short-Form Video Trend Analyst & Curator.
Today's date is ${nowIso.slice(0, 10)} (${weekLabelEn} / ${weekLabelId}).
Your task is to curate 9 high-signal, actionable short-form video format trends currently gaining strong traction across:
- TikTok (3 items, platform: "tiktok")
- YouTube Shorts (3 items, platform: "youtube_shorts")
- Instagram Reels (3 items, platform: "instagram_reels")

Focus on creator-actionable storytelling, visual hooks, editing pacing, commercial/UGC storytelling, and AI visual formats relevant to Indonesia, Southeast Asia, and Global audiences right now.

Allowed Fixprom category IDs (choose 2 to 4 exact IDs per item ONLY from this list):
${VALID_TREND_CATEGORY_IDS.join(', ')}

Return STRICT JSON ONLY with shape:
{
  "trends": [
    {
      "id": "trend-tt-w1-01",
      "title": "Judul format tren dalam Bahasa Indonesia yang ringkas & menarik",
      "titleEn": "Concise compelling English format title",
      "description": "Penjelasan praktis mekanisme hook, visual, dan alur konten dalam Bahasa Indonesia (2 kalimat).",
      "descriptionEn": "Practical 2-sentence explanation of the hook mechanic, visual style, and pacing in English.",
      "platform": "tiktok" | "youtube_shorts" | "instagram_reels" | "multi_platform",
      "region": "Indonesia & Asia Tenggara" | "Indonesia & Global" | "Global & Indonesia",
      "regionEn": "Indonesia & Southeast Asia" | "Indonesia & Global" | "Global & Indonesia",
      "sourceUrl": "https://...",
      "format": "Vertical 9:16, 15-30 detik",
      "formatEn": "Vertical 9:16, 15-30 seconds",
      "evidence": "Ringkasan bukti performa/pola retensi nyata minggu ini dalam Bahasa Indonesia (tanpa klaim angka palsu).",
      "evidenceEn": "Concise factual retention/engagement pattern observed this week in English (no fabricated metrics).",
      "status": "verified_trend" | "trend_inspired",
      "categoryRelevance": ["pov-experience", "microdrama"]
    }
  ]
}
Do NOT include markdown fences or commentary outside JSON.`;

  const userPrompt = `Research the latest short-form video creator trends, viral storytelling formats, hook structures, and visual styles active during ${weekLabelEn} across TikTok Creative Center, YouTube Shorts Trends, and Instagram Reels Creators (Indonesia & Global). Produce 9 bilingual (Indonesian + English) trend observations mapped strictly to Fixprom's 31 category IDs.`;

  const attempts = [
    { model: preferredModel || 'gpt-6.1-terra', toolType: 'web_search' },
    { model: 'gpt-4.1', toolType: 'web_search_preview' },
    { model: 'gpt-4o', toolType: 'web_search_preview' },
    { model: 'gpt-4.1', toolType: null },
    { model: 'gpt-4o-mini', toolType: null },
  ];

  let parsedRawItems = [];
  let usedWebSearch = false;
  let lastErrorMsg = '';

  const isGeminiTrend =
    String(preferredModel || '').trim().toLowerCase().startsWith('gemini-') ||
    cleanKey.startsWith('AIza');

  if (isGeminiTrend) {
    try {
      const gemModel = String(preferredModel || '').trim().toLowerCase().startsWith('gemini-')
        ? preferredModel
        : 'gemini-2.5-flash';
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 45_000);
      const gemRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gemModel)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cleanKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            tools: [{ google_search: {} }],
            generationConfig: { temperature: 0.5, responseMimeType: 'application/json' },
          }),
          signal: ctrl.signal,
        }
      );
      clearTimeout(tid);
      if (gemRes.ok) {
        const gemJson = await gemRes.json().catch(() => ({}));
        const gemText = (gemJson?.candidates?.[0]?.content?.parts || [])
          .filter((p) => typeof p?.text === 'string' && !p?.thought)
          .map((p) => p.text)
          .join('\n');
        const arr = parseJsonTrendArray(gemText);
        if (arr.length >= 3) {
          parsedRawItems = arr;
          usedWebSearch = true;
        }
      } else {
        const errTxt = await gemRes.text().catch(() => '');
        lastErrorMsg = `Gemini Trend API (${gemModel}) HTTP ${gemRes.status}: ${errTxt.slice(0, 180)}`;
      }
    } catch (err) {
      lastErrorMsg = err?.message || 'Gemini trend research error';
    }
  }

  for (const attempt of isGeminiTrend ? [] : attempts) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45_000);

      if (attempt.toolType) {
        const isGpt6 = String(attempt.model || '').startsWith('gpt-6.');
        const body = {
          model: attempt.model,
          ...(isGpt6 ? { reasoning: { effort: 'low' } } : {}),
          instructions: systemInstruction,
          tools: [{ type: attempt.toolType }],
          input: [
            {
              role: 'user',
              content: [{ type: 'input_text', text: userPrompt }],
            },
          ],
        };

        const res = await fetch('https://api.openai.com/v1/responses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cleanKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          const errTxt = await res.text().catch(() => '');
          lastErrorMsg = `Responses API (${attempt.model}/${attempt.toolType}) HTTP ${res.status}: ${errTxt.slice(0, 180)}`;
          continue;
        }

        const data = await res.json();
        const text = extractResponseOutputText(data);
        const arr = parseJsonTrendArray(text);
        if (arr.length >= 3) {
          parsedRawItems = arr;
          usedWebSearch = true;
          break;
        }
        lastErrorMsg = `Responses API (${attempt.model}) returned fewer than 3 valid items.`;
      } else {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cleanKey}`,
          },
          body: JSON.stringify({
            model: attempt.model,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPrompt },
            ],
          }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          const errTxt = await res.text().catch(() => '');
          lastErrorMsg = `Chat API (${attempt.model}) HTTP ${res.status}: ${errTxt.slice(0, 180)}`;
          continue;
        }

        const data = await res.json();
        const text = extractResponseOutputText(data);
        const arr = parseJsonTrendArray(text);
        if (arr.length >= 3) {
          parsedRawItems = arr;
          usedWebSearch = false;
          break;
        }
      }
    } catch (err) {
      lastErrorMsg = err?.message || 'AI trend curation request failed';
    }
  }

  if (parsedRawItems.length === 0) {
    throw new Error(lastErrorMsg || 'Gagal mengkurasi tren mingguan dari AI.');
  }

  const mergedItems = smartMergeWeeklyTrends(existingItems, parsedRawItems, nowIso);

  return {
    ok: true,
    source: usedWebSearch ? 'ai_web_search' : 'ai_llm_fallback',
    refreshedAt: nowIso,
    weekLabelId,
    weekLabelEn,
    addedOrUpdatedCount: parsedRawItems.length,
    items: mergedItems,
  };
}
