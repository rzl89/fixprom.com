/**
 * Fixprom Public Tool Gateway — Vercel Serverless Function
 * Compatible with ChatGPT Actions (OpenAPI) and Model Context Protocol (MCP) clients.
 * Supports:
 * 1. list_categories — 21+ Viral Content Categories with Frameworks
 * 2. list_visual_styles — 22 Cinematic Visual Styles with Camera & Lighting keywords
 * 3. generate_viral_ideas — Retention-engineered short-form content ideas (0-3s hook, premise, conflict)
 * 4. generate_storyboard — 9-panel production-ready storyboard (image prompts, video prompts for Veo/Kling, voiceover, dialogue)
 *
 * Monetization & Security:
 * - Accepts Bearer Token / API Key in Authorization header or x-fixprom-key
 * - Checks Supabase profiles (tier pro or credit balance)
 * - Allows BYOK (OpenAI API key) for self-hosted execution
 *
 * BUG FIXES v1.1.0:
 * - [FIX #1] Auth: supabase query pakai .or() literal string rentan SQL injection → diganti .eq() + .maybeSingle()
 * - [FIX #2] Auth: service role key check dilakukan SEBELUM query DB, bukan sesudah
 * - [FIX #3] Auth: token yg bukan email/UUID valid sebelumnya fallback ke demo tanpa pesan → sekarang konsisten
 * - [FIX #4] generate_ideas: JSON.parse() pada content yg sudah diparse dua kali → diganti type-check + try/catch
 * - [FIX #5] generate_storyboard: same double-parse bug
 * - [FIX #6] Credit deduction: tidak ada error handling jika RPC kredit gagal (silent fail)
 * - [FIX #7] Count cap: tidak ada validasi count input (pengguna bisa input 999)
 * - [FIX #8] panelCount cap: tidak ada validasi (pengguna bisa input 999 panel → biaya besar)
 * - [FIX #9] model override: 'terra' heuristic terlalu luas, diganti whitelist eksplisit
 */

import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { verifyJwt, looksLikeJwt } from '../src/lib/flowstoryboard/crypto.mjs';
import {
  getSigningSecret,
  recordApiKeyUse,
  verifyInternalMcpHeaders,
  applyRestrictedCors,
} from '../src/lib/flowstoryboard/security.mjs';
import {
  buildPerClipVideoPrompts,
  resolveStyleSpec,
  buildPublishingPackFallback,
  PILOT_VIRAL_CATEGORY_IDS,
} from '../src/lib/flowstoryboard/kids-animation-prompt.mjs';
import {
  fetchPromptEngineOverrides,
  getArchetypeForCategory,
  VIRAL_ENGAGEMENT_RUBRIC_V3,
  resolveEffectiveEnginePrompts,
  buildLiveTrendDirectiveForCategory,
  fetchActiveTrendRadarForPromptEngine,
} from '../src/lib/flowstoryboard/prompt-engine-registry.mjs';
import {
  DEFAULT_CATEGORY_PROMPTS,
  SILENT_BY_DEFAULT_CATEGORIES,
  sanitizeVoiceoverLine,
  isStageDirectionNotDialogue,
  extractQuotedDialogueOrNull,
  getCategoryNegativePrompt,
  normalizeCameraMode,
  buildCameraModeDirective,
} from '../src/lib/flowstoryboard/category-defaults.mjs';
import { VISUAL_STYLES_REGISTRY } from '../src/lib/flowstoryboard/visual-styles-registry.mjs';
import { buildTimeline } from '../src/lib/flowstoryboard/timing.mjs';
import { composeNegativePrompts } from '../src/lib/flowstoryboard/spec.mjs';
import {
  canonicalizeStoryboardPair,
  normalizeStyleCode,
  validateStoryboard,
} from '../src/lib/flowstoryboard/validate.mjs';
import {
  listProductAdModels,
  recommendProductAdModels,
  buildProductAdDirective,
  fetchGalleryModels,
} from '../src/lib/flowstoryboard/product-ad-models.mjs';
import {
  enrichVisionAttachments,
  isSafeVisionImageSource,
} from '../src/lib/flowstoryboard/ai-vision.mjs';
import {
  getCategoryMediaRule,
  getCategoryModelActingSpec,
  normalizeReferenceLockMode,
  buildCharacterAnchorDirective,
} from '../src/lib/flowstoryboard/category-media-rules.mjs';
import {
  TIME_TRAVEL_LOCATIONS,
  TIME_TRAVEL_LOCATION_GROUPS,
  getTimeTravelLocationById,
} from '../src/data/time-travel-locations.mjs';
import {
  generateStoryboardGridImage as renderStoryboardGridImage,
  STORYBOARD_BUNDLE_CREDIT_COST,
} from '../src/lib/flowstoryboard/storyboard-image-renderer.mjs';
import {
  fetchLlmConfig,
  buildLlmSamplingParams,
  buildOpenAIPromptCacheKey,
  shouldRetryWithoutPromptCacheKey,
  extractOpenAIUsageWithCacheMetrics,
  resolveLlmProviderFromModel,
} from '../src/lib/flowstoryboard/llm-config.mjs';
import {
  resolvePlatformOpenAIKey,
  resolvePlatformGeminiKey,
  isPlatformKeyAuthFailure,
} from '../src/lib/flowstoryboard/platform-llm-vault.mjs';
import { callGeminiGenerateContent } from '../src/lib/flowstoryboard/gemini-api-client.mjs';
import {
  buildUserPrimaryBriefDirective,
  STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT,
  STATIC_STORYTELLING_WOW_CONTRACT,
  STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT,
  CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT,
  isInfiniteProbabilityWhatIfCategory,
  isStorytellingCategory,
} from '../src/lib/flowstoryboard/user-brief-grounding.mjs';
import {
  buildCategoryViralArcDirective,
  getCategoryViralPreset,
} from '../src/lib/flowstoryboard/category-viral-presets.mjs';
import {
  buildEpisodicIdeasDirective,
  buildEpisodicStoryboardDirective,
  buildContinuousClipSegmentsPack,
} from '../src/lib/flowstoryboard/microdrama-series-engine.mjs';
import {
  parseDurationSeconds,
  formatDurationPreset,
  buildPanelTimelineSpec,
  computeAutoClipSegmentationSpec,
  synchronizeVideoJsonDuration,
} from '../src/lib/flowstoryboard/video-duration.mjs';

const DURATION_PRESETS = {
  '10s': [1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.2],
  '15s': [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
  '30s': [3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0],
  '60s': [6.0, 6.0, 7.2, 7.2, 7.2, 7.2, 7.2, 6.0, 6.0],
};

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

// Selalu pakai service role key untuk query auth — anon key tidak bisa baca profiles orang lain
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

async function getHiddenCategoryIdsSet() {
  try {
    const { data: rows } = await supabase
      .from('system_settings')
      .select('key, value')
      .in('key', ['hidden_categories', 'deleted_categories']);

    const excluded = new Set();
    for (const row of rows || []) {
      if (row.key === 'deleted_categories') {
        const val = row?.value;
        if (val && typeof val === 'object' && val.rules && typeof val.rules === 'object') {
          for (const [id, rule] of Object.entries(val.rules)) {
            if (rule && rule.mcp) excluded.add(id);
          }
        } else {
          const deletedIds = Array.isArray(val?.deletedIds) ? val.deletedIds : [];
          for (const id of deletedIds) {
            if (typeof id === 'string') excluded.add(id);
          }
        }
      } else if (row.key === 'hidden_categories') {
        const val = row?.value;
        if (val && typeof val === 'object' && val.rules && typeof val.rules === 'object') {
          for (const [id, rule] of Object.entries(val.rules)) {
            if (rule && rule.mcp) excluded.add(id);
          }
        } else {
          const rawHidden = val?.hiddenIds ?? val;
          if (Array.isArray(rawHidden)) {
            for (const id of rawHidden) {
              if (typeof id === 'string') excluded.add(id);
            }
          }
        }
      }
    }
    return excluded;
  } catch {
    // Fallback: allow all categories if DB check fails
  }
  return new Set();
}

async function getCategoryHighlightsMap() {
  const highlights = {};
  try {
    const { data } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'category_highlights')
      .maybeSingle();
    const raw = data?.value;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      for (const [catId, val] of Object.entries(raw)) {
        if (!catId || !val || typeof val !== 'object') continue;
        if (!val.enabled) continue;
        highlights[catId] = {
          enabled: true,
          badgeText: String(val.badgeText || 'Lagi Viral').trim().slice(0, 28) || 'Lagi Viral',
          pinToTop: Boolean(val.pinToTop),
        };
      }
    }
  } catch {
    // Non-blocking fallback when highlights are unavailable
  }
  return highlights;
}

function sortMcpCategoriesWithHighlights(categories = [], highlights = {}) {
  if (!highlights || Object.keys(highlights).length === 0) return categories;
  const pinned = [];
  const rest = [];
  for (const cat of categories) {
    const h = highlights[cat?.id];
    if (h?.enabled && h?.pinToTop) {
      pinned.push(cat);
    } else {
      rest.push(cat);
    }
  }
  return [...pinned, ...rest];
}

// Model resolution: honors Admin Panel defaultModel (default: gpt-6.1-terra), zero silent downgrade
function resolveOpenAIModel(adminDefaultModel) {
  const trimmed = typeof adminDefaultModel === 'string' ? adminDefaultModel.trim() : '';
  if (trimmed && /^[a-z0-9][a-z0-9._-]{1,63}$/i.test(trimmed)) {
    return trimmed;
  }
  return 'gpt-6.1-terra';
}

// ─── 26 Gaya Visual Resmi Fixprom (Single Source of Truth — Desember 2026) ────
const VISUAL_STYLES = VISUAL_STYLES_REGISTRY.map((s) => ({
  id: s.id,
  name: s.name,
  category: s.category,
  description: s.description,
  promptKeywords: s.promptKeywords,
  negativePrompt: s.negativePrompt,
}));

// ─── 31 Kategori Konten Resmi Fixprom (Sinkron dengan Context Engine) ─────────
const CONTENT_CATEGORIES = [
  { id: 'time-travel', name: 'Perjalanan Waktu & POV Sejarah', group: 'Storytelling & Entertainment', desc: 'VLOG perjalanan waktu & POV orang pertama melintasi era sejarah/masa depan lengkap dengan interaksi bersama warga zaman tersebut.' },
  { id: 'stickman', name: 'Animasi Stickman', group: 'Storytelling & Entertainment', desc: 'Cerita visual figur stik sederhana tentang realita keseharian, kerja, dan dilema manusia.' },
  { id: 'pov-experience', name: 'Pengalaman POV', group: 'Storytelling & Entertainment', desc: 'Sudut pandang orang pertama dalam profesi nyata, situasi sosial, atau keseharian manusia.' },
  { id: 'relatable-animated', name: 'Cerita Animasi Relatable', group: 'Storytelling & Entertainment', desc: 'Kisah animasi dekat dengan realitas sosial, tekanan ekonomi, keluarga, dan pertemanan.' },
  { id: 'microdrama', name: 'Microdrama & Mini Seri', group: 'Storytelling & Entertainment', desc: 'Drama pendek berkonflik emosional nyata dengan alur tajam dan plot twist realistis.' },
  { id: 'what-if', name: 'Bagaimana Jika & Realitas Alternatif', group: 'Storytelling & Entertainment', desc: 'Skenario "bagaimana jika" yang tetap realistis secara sosial, ekonomi, atau sejarah manusia.' },
  { id: 'ai-transformation', name: 'Transformasi AI & Before-After', group: 'Visual & AI Creativity', desc: 'Perbandingan sebelum-sesudah yang nyata pada ruang, kota, profesi, atau gaya hidup.' },
  { id: 'miniature-giant', name: 'Dunia Miniatur & Raksasa', group: 'Visual & AI Creativity', desc: 'Visualisasi skala mikro-makro untuk menggambarkan detail benda atau proses nyata sehari-hari.' },
  { id: 'fantasy-mythology', name: 'Fantasi & Mitologi', group: 'Visual & AI Creativity', desc: 'Adaptasi cerita rakyat, legenda Nusantara, dan mitologi budaya dengan nilai moral manusia.' },
  { id: 'satisfying-restoration', name: 'Video Satisfying & Restorasi', group: 'Visual & AI Creativity', desc: 'Proses nyata pembersihan, perbaikan barang usang, dan restorasi mekanis yang memuaskan.' },
  { id: 'scenic-aesthetic', name: 'Visual Scenic & Estetik', group: 'Visual & AI Creativity', desc: 'Keindahan lanskap alam nyata, suasana pagi/hujan, dan ketenangan ruang hidup manusia.' },
  { id: 'kids-animation', name: 'Animasi Edukasi & Cerita Anak', group: 'Visual & AI Creativity', desc: 'Cerita edukatif pembentukan karakter, empati, dan kebiasaan baik anak dalam keseharian.' },
  { id: 'educational-facts', name: 'Fakta Edukatif & Rasa Ingin Tahu', group: 'Education, Facts & Mystery', desc: 'Fakta ilmiah, psikologi, sejarah, dan fenomena nyata kehidupan manusia yang jarang diketahui.' },
  { id: 'mystery-horror', name: 'Misteri, Horor & Tak Terjelaskan', group: 'Education, Facts & Mystery', desc: 'Kisah misteri berbasis urban legend lokal, kejadian nyata, atau fenomena psikologis manusia.' },
  { id: 'animal-pet', name: 'Hewan & POV Peliharaan', group: 'Social & Short-form Formats', desc: 'Perilaku unik hewan peliharaan dan ikatan emosional nyata dengan pemiliknya.' },
  { id: 'comedy-meme', name: 'Komedi, Meme & Reaksi', group: 'Social & Short-form Formats', desc: 'Humor observasional dari kejadian nyata sehari-hari, kantor, dan interaksi sosial.' },
  { id: 'social-relationship', name: 'Kehidupan Sosial & Hubungan', group: 'Social & Short-form Formats', desc: 'Dinamika nyata keluarga, pasangan, persahabatan, dan komunikasi antarmanusia.' },
  { id: 'challenges-journey', name: 'Tantangan & Perjalanan Pribadi', group: 'Social & Short-form Formats', desc: 'Dokumentasi progres nyata, perubahan kebiasaan, perjuangan karier, dan pencapaian diri.' },
  { id: 'food-imagination', name: 'Makanan & Imajinasi', group: 'Social & Short-form Formats', desc: 'Eksplorasi kuliner nyata, tekstur makanan menggugah selera, dan budaya makan masyarakat.' },
  { id: 'product-story', name: 'Cerita Produk & Iklan AI', group: 'Social & Short-form Formats', desc: 'Narasi iklan produk yang berangkat dari masalah nyata konsumen menuju solusi konkret.' },
  { id: 'affiliate-marketing', name: 'Affiliate & Review Produk TikTok/Shopee', group: 'Social & Short-form Formats', desc: 'Ulasan produk jujur berbasis pengalaman pemakaian nyata dan perbandingan value.' },
  { id: 'howto-cooking', name: 'Memasak & Resep Viral', group: 'How-To & Viral Knowledge', desc: 'Resep praktis, teknik dapur rumahan, dan trik kuliner nyata yang mudah ditiru.' },
  { id: 'howto-diy', name: 'DIY & Kerajinan Kreatif', group: 'How-To & Viral Knowledge', desc: 'Proyek kerajinan fungsional dari bahan terjangkau untuk kebutuhan rumah tangga nyata.' },
  { id: 'howto-survival', name: 'Survival & Alam Terbuka', group: 'How-To & Viral Knowledge', desc: 'Keterampilan bertahan hidup nyata di alam bebas, mitigasi darurat, dan teknik lapangan.' },
  { id: 'howto-repair', name: 'Reparasi & Perawatan Mandiri', group: 'How-To & Viral Knowledge', desc: 'Panduan perbaikan alat rumah tangga, elektronik, atau kendaraan secara mandiri dan aman.' },
  { id: 'howto-home-hacks', name: 'Home Hacks & Trik Rumah Tangga', group: 'How-To & Viral Knowledge', desc: 'Trik praktis menata ruang, membersihkan noda, dan menghemat waktu pekerjaan rumah.' },
  { id: 'howto-gardening', name: 'Berkebun & Tanaman Hijau', group: 'How-To & Viral Knowledge', desc: 'Cara merawat tanaman hias, hidroponik, atau kebun sayur di lahan sempit perkotaan.' },
  { id: 'howto-outdoor', name: 'Keterampilan Outdoor & Petualangan', group: 'How-To & Viral Knowledge', desc: 'Tips hiking, berkemah, dan persiapan perjalanan alam yang aman serta realistis.' },
  { id: 'howto-science', name: 'Sains & Eksperimen Visual', group: 'How-To & Viral Knowledge', desc: 'Demonstrasi prinsip fisika/kimia nyata dalam kehidupan sehari-hari yang mengejutkan.' },
  { id: 'howto-art', name: 'Seni, Ilustrasi & Gambar Kreatif', group: 'How-To & Viral Knowledge', desc: 'Proses kreatif menggambar, melukis, atau tipografi dengan teknik yang bisa dipelajari.' },
  { id: 'howto-productivity', name: 'Produktivitas & Alur Kerja Efisien', group: 'How-To & Viral Knowledge', desc: 'Strategi manajemen waktu, fokus kerja, dan kebiasaan produktif berbasis riset perilaku.' },
];

/**
 * Validasi Hak Akses & Paywall / Kredit Fixprom
 * FIX #1: Gunakan query terpisah (email vs UUID) agar tidak rentan injeksi via .or() literal
 * FIX #2: Periksa service role key TERLEBIH DAHULU sebelum query DB
 * FIX #3: Return plan 'unknown' jika token ada tapi tidak ditemukan di DB
 */
const FREE_TRIAL_ALLOWED_CATEGORY_IDS = new Set([
  'time-travel',
  'stickman',
  'pov-experience',
]);
const FREE_TRIAL_MAX_DURATION_MS = 24 * 60 * 60 * 1000;

async function deductGatewayCredits(userId, creditsCharged, actionName, reason) {
  if (!userId || creditsCharged <= 0) return { ok: true, charged: 0 };
  const { data: deductRes, error: deductErr } = await supabase.rpc('deduct_user_credits', {
    deduct_amount: creditsCharged,
    action_name: actionName,
    meta: { reason, source: 'v1_tools' },
    target_user_id: userId,
  });
  if (!deductErr && deductRes?.success) {
    return { ok: true, charged: creditsCharged, balance: deductRes.balance };
  }
  const { data: grantRes, error: grantErr } = await supabase.rpc('grant_user_credits', {
    target_user_id: userId,
    grant_amount: -creditsCharged,
    reason,
  });
  if (!grantErr && grantRes?.success !== false) {
    return { ok: true, charged: creditsCharged };
  }
  return {
    ok: false,
    charged: 0,
    error: deductErr?.message || grantErr?.message || 'CREDIT_DEDUCTION_FAILED',
  };
}

export async function authenticateUser(authHeader, req, options = {}) {
  const dbClient = options.supabaseClient || supabase;
  const rawCustomKey =
    typeof req?.body?.customApiKey === 'string' ? req.body.customApiKey.trim() : '';
  const hasCustomKey = rawCustomKey.length > 20;

  // 1. Cryptographically signed internal call from /api/mcp (no hardcoded 'admin' token)
  const internalUserId = verifyInternalMcpHeaders(req);
  if (internalUserId) {
    const { data: userProfile, error: dbError } = await dbClient
      .from('profiles')
      .select('id, email, plan_tier, subscription_status, credits_balance, subscription_expires_at, trial_started_at, created_at')
      .eq('id', internalUserId)
      .maybeSingle();

    if (dbError || !userProfile) {
      return { ok: false, status: 404, error: 'USER_NOT_FOUND', message: 'Akun pengguna MCP tidak ditemukan.' };
    }
    const isPro =
      (userProfile.plan_tier === 'pro' || userProfile.plan_tier === 'studio') &&
      userProfile.subscription_status !== 'expired' &&
      (!userProfile.subscription_expires_at || new Date(userProfile.subscription_expires_at) > new Date());
    const hasCredits = (userProfile.credits_balance || 0) > 0;
    if (!isPro) {
      return {
        ok: false,
        status: 403,
        error: 'CREATOR_PRO_REQUIRED',
        message: 'Akses MCP dan Developer API membutuhkan langganan Creator Pro atau Studio Business aktif.',
      };
    }
    if (!hasCredits && !hasCustomKey) {
      return { ok: false, status: 402, error: 'SUBSCRIPTION_REQUIRED', message: 'Kredit Fixprom habis. Silakan top up kredit terlebih dahulu.' };
    }
    return {
      ok: true,
      user: userProfile,
      isPro,
      isByok: Boolean(isPro && hasCustomKey),
      authSource: 'internal_mcp',
      credits: userProfile.credits_balance,
    };
  }

  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();

  // Tanpa token = tolak (401 Unauthorized), selaras dengan /api/mcp
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'AUTH_REQUIRED',
      message:
        'Header Authorization: Bearer fxp_<API_KEY_ANDA> wajib disertakan. Paket plugin hanya dapat memanggil generator dengan API Key Creator Pro yang valid.',
    };
  }

  const KEY_RE = /^fxp_[0-9a-f]{64}$/;

  try {
    let targetUserId = null;
    let authSource = 'unknown';

    // 2. Official Fixprom API Key (fxp_<64-hex>)
    if (KEY_RE.test(token)) {
      const hashed = createHash('sha256').update(token).digest('hex');
      const { data: keyRow, error: keyErr } = await dbClient
        .from('api_keys')
        .select('id, user_id, is_active')
        .eq('key_hash', hashed)
        .eq('is_active', true)
        .maybeSingle();

      if (keyErr || !keyRow) {
        return {
          ok: false,
          status: 401,
          error: 'INVALID_API_KEY',
          message: 'API Key Fixprom tidak valid atau telah dicabut. Cek Developer Tools di fixprom.com.',
        };
      }

      recordApiKeyUse(dbClient, keyRow);

      targetUserId = keyRow.user_id;
      authSource = 'api_key';
    } else if (looksLikeJwt(token)) {
      // 3. Signed Fixprom OAuth JWT OR verified Supabase session JWT
      const signingSecret = getSigningSecret();
      let oauthVerified = false;
      if (signingSecret) {
        try {
          const payload = verifyJwt(token, signingSecret, 'access');
          if (payload.kid) {
            const { data: keyRow } = await dbClient
              .from('api_keys')
              .select('id, user_id, is_active')
              .eq('id', payload.kid)
              .eq('is_active', true)
              .maybeSingle();
            if (!keyRow) {
              return { ok: false, status: 401, error: 'REVOKED_KEY', message: 'API Key asal token telah dicabut.' };
            }
            recordApiKeyUse(dbClient, keyRow);
          }
          targetUserId = payload.sub;
          oauthVerified = true;
          authSource = 'oauth_jwt';
        } catch {
          // Fall through to Supabase user JWT verification
        }
      }

      if (!oauthVerified) {
        const userSupabase = options.userClient || createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        const { data: authData, error: authErr } = await userSupabase.auth.getUser(token);
        if (authErr || !authData?.user) {
          return {
            ok: false,
            status: 401,
            error: 'INVALID_JWT',
            message: 'Token JWT tidak valid atau telah kedaluwarsa.',
          };
        }
        targetUserId = authData.user.id;
        authSource = 'supabase_jwt';
      }
    } else {
      // Tolak token email, UUID polos, admin literal, atau format tidak resmi
      return {
        ok: false,
        status: 401,
        error: 'INVALID_TOKEN_FORMAT',
        message: 'Token tidak valid. Wajib menggunakan API Key Fixprom Pro (fxp_...) atau OAuth JWT yang sah.',
      };
    }

    const { data: userProfile, error: dbError } = await dbClient
      .from('profiles')
      .select('id, email, plan_tier, subscription_status, credits_balance, subscription_expires_at, trial_started_at, created_at')
      .eq('id', targetUserId)
      .maybeSingle();

    if (dbError) {
      console.warn('[Fixprom Tool Gateway] DB query error:', dbError.message);
      return { ok: false, status: 503, error: 'DB_ERROR', message: 'Gagal memverifikasi identitas. Coba lagi.' };
    }

    if (userProfile) {
      const isPro =
        (userProfile.plan_tier === 'pro' || userProfile.plan_tier === 'studio') &&
        userProfile.subscription_status !== 'expired' &&
        (!userProfile.subscription_expires_at || new Date(userProfile.subscription_expires_at) > new Date());
      const hasCredits = (userProfile.credits_balance || 0) > 0;
      const isByok = Boolean(isPro && hasCustomKey);

      // External Developer API Keys (`fxp_`) and OAuth 2.1 tokens strictly require active Creator Pro / Studio Business
      if ((authSource === 'api_key' || authSource === 'oauth_jwt') && !isPro) {
        return {
          ok: false,
          status: 403,
          error: 'CREATOR_PRO_REQUIRED',
          message:
            'Developer API & MCP Connector khusus untuk pelanggan aktif Creator Pro atau Studio Business.',
        };
      }

      if (!isPro) {
        const trialAnchorRaw = userProfile.trial_started_at || userProfile.created_at;
        const trialStartMs = trialAnchorRaw ? Date.parse(trialAnchorRaw) : 0;
        const isTrialExpired =
          userProfile.subscription_status === 'expired' ||
          (userProfile.plan_tier === 'free' &&
            trialStartMs > 0 &&
            Date.now() - trialStartMs > FREE_TRIAL_MAX_DURATION_MS);

        if (isTrialExpired) {
          return {
            ok: false,
            status: 402,
            error: 'TRIAL_EXPIRED',
            message: 'Masa berlaku Free Trial 24 jam Anda telah berakhir. Silakan upgrade ke Creator Pro.',
          };
        }
      }

      if (hasCredits || isByok) {
        return {
          ok: true,
          user: userProfile,
          isPro,
          isByok,
          authSource,
          credits: userProfile.credits_balance || 0,
        };
      }

      return {
        ok: false,
        status: 402,
        error: 'SUBSCRIPTION_REQUIRED',
        message: 'Kredit Fixprom habis atau langganan Pro Anda telah berakhir. Kunjungi https://fixprom.com/#/pricing untuk isi ulang kredit.',
      };
    }

    return {
      ok: false,
      status: 404,
      error: 'USER_NOT_FOUND',
      message: 'Akun tidak ditemukan. Pastikan Anda sudah mendaftar di https://fixprom.com.',
    };
  } catch (err) {
    console.warn('[Fixprom Tool Gateway] Auth check error:', err);
    return { ok: false, status: 503, error: 'AUTH_ERROR', message: 'Terjadi kesalahan saat verifikasi. Coba lagi.' };
  }
}

export default async function handler(req, res) {
  applyRestrictedCors(req, res, { allowAiPlatforms: true });
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-fixprom-key, X-Api-Key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const action = req.query.action || req.body?.action || (req.url || '').split('/').pop()?.split('?')[0];
  const authHeader = req.headers.authorization || req.headers['x-fixprom-key'] || req.headers['x-api-key'];
  const customApiKey = req.body?.customApiKey;

  // ── 1. Tool: List Categories ──────────────────────────────────────────────
  if (action === 'categories' || action === 'list_categories') {
    const [hiddenSet, highlightMap] = await Promise.all([
      getHiddenCategoryIdsSet(),
      getCategoryHighlightsMap(),
    ]);
    const visibleCategories = sortMcpCategoriesWithHighlights(
      CONTENT_CATEGORIES.filter((cat) => !hiddenSet.has(cat.id)).map((cat) => ({
        ...cat,
        highlight: highlightMap[cat.id] || null,
      })),
      highlightMap
    );
    return res.status(200).json({
      success: true,
      data: visibleCategories,
      highlights: highlightMap,
      total: visibleCategories.length,
      recommendation: 'Gunakan parameter `categoryId` (dan `subcategoryId`/`subcatName` jika ada) saat memanggil generate_viral_ideas atau generate_storyboard.',
    });
  }

  // ── 2. Tool: List Visual Styles ───────────────────────────────────────────
  if (action === 'visual_styles' || action === 'list_visual_styles') {
    return res.status(200).json({
      success: true,
      data: VISUAL_STYLES,
      total: VISUAL_STYLES.length,
      recommendation: 'Gunakan `promptKeywords` dari gaya visual ini untuk menyempurnakan prompt gambar & video di storyboard.',
    });
  }

  // ── 2b. Tool: List Time Travel Research Locations (Zero-Cost Catalog) ─────
  if (action === 'time_travel_locations' || action === 'list_time_travel_locations') {
    const groupFilter = String(req.query.group || req.body?.group || '').trim();
    const locations = groupFilter
      ? TIME_TRAVEL_LOCATIONS.filter((loc) => loc.group === groupFilter)
      : TIME_TRAVEL_LOCATIONS;
    return res.status(200).json({
      success: true,
      groups: TIME_TRAVEL_LOCATION_GROUPS,
      data: locations,
      total: locations.length,
      recommendation:
        'Khusus kategori `time-travel`: kirimkan `timeTravelLocationId` saat memanggil `generate_viral_ideas` atau `generate_storyboard` untuk mengunci akurasi riset sejarah Nusantara, folklore, atau probabilitas masa depan.',
    });
  }

  // ── 2b-models. Tool: List Product Ad AI Models ────────────────────────────
  if (action === 'models' || action === 'list_models') {
    const gender = req.query.gender || req.body?.gender || '';
    const galleryModels = await fetchGalleryModels(supabase);
    const models = listProductAdModels(gender, galleryModels);
    return res.status(200).json({
      success: true,
      data: models,
      total: models.length,
      recommendation: 'Pilih `id` model (misal f_01..f_07, m_01..m_02) atau gunakan "custom_upload" + `imageARef` jika mengunggah foto model sendiri.',
    });
  }

  // ── 2c. Tool: Recommend Product Ad AI Models ──────────────────────────────
  if (action === 'recommend_models') {
    const productCategory = req.body?.productCategory || req.query.productCategory || '';
    const brandVibe = req.body?.brandVibe || req.query.brandVibe || '';
    const genderPreference = req.body?.genderPreference || req.query.genderPreference || '';
    const galleryModels = await fetchGalleryModels(supabase);
    const recommended = recommendProductAdModels({ productCategory, brandVibe, genderPreference, models: galleryModels });
    return res.status(200).json({
      success: true,
      data: recommended,
      total: recommended.length,
      recommendation: 'Tampilkan 3 rekomendasi model ini ke user agar memilih salah satu, atau tawarkan upload foto model sendiri (IMAGE_A) / tanpa model.',
    });
  }

  // ── 2d. Tool: Analyze Reference Images via Fixprom AI Vision ──────────────
  if (action === 'analyze_vision_assets') {
    const auth = await authenticateUser(authHeader, req);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }
    if (!auth.isPro && !auth.isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'CREATOR_PRO_REQUIRED',
        message: 'Analisis referensi gambar AI Vision khusus pelanggan Creator Pro & Studio Business.',
      });
    }
    if (!auth.isByok && !auth.isDemo && !auth.isAdmin && Number(auth.credits || 0) < 1) {
      return res.status(402).json({
        success: false,
        error: 'INSUFFICIENT_CREDITS',
        message: 'Saldo kredit tidak mencukupi. Dibutuhkan 1 Kredit untuk analisis AI Vision.',
      });
    }

    const {
      productImage = '',
      modelImage = '',
      imageBDataUrl = '',
      imageBUrl = '',
      imageADataUrl = '',
      imageAUrl = '',
      categoryId = '',
      storyboardType = '',
      customApiKey: visionCustomKey = '',
    } = req.body || {};

    const llmConfig = await fetchLlmConfig(supabase);
    const useGeminiVision =
      (auth.isByok && visionCustomKey && String(visionCustomKey).trim().startsWith('AIza')) ||
      (!(auth.isByok && visionCustomKey) && resolveLlmProviderFromModel(llmConfig.defaultModel) === 'gemini');
    const platformVisionCtx = useGeminiVision
      ? await resolvePlatformGeminiKey({ supabaseClient: supabase })
      : await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'text' });
    const openAiKey = (auth.isByok && visionCustomKey ? visionCustomKey : platformVisionCtx.apiKey) || '';
    const resolvedProductImg =
      [productImage, imageBDataUrl, imageBUrl].find((u) => isSafeVisionImageSource(u)) || '';
    const resolvedModelImg =
      [modelImage, imageADataUrl, imageAUrl].find((u) => isSafeVisionImageSource(u)) || '';
    const vision = await enrichVisionAttachments({
      productImage: resolvedProductImg,
      modelImage: resolvedModelImg,
      apiKey: openAiKey,
      llmConfig,
    });

    const creditsCharged =
      vision.used && auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin ? 1 : 0;
    if (creditsCharged > 0) {
      const chargeRes = await deductGatewayCredits(
        auth.user.id,
        creditsCharged,
        'analyze_vision_assets',
        'Analisis gambar AI Vision via MCP/API'
      );
      if (!chargeRes.ok) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit analisis AI Vision tidak dapat dikonfirmasi.',
        });
      }
    }

    return res.status(200).json({
      success: true,
      vision,
      mediaRule: getCategoryMediaRule(categoryId, storyboardType),
      creditsCharged,
    });
  }

  // ── 2e. Tool: Render Storyboard Grid Image Directly (15 Credits · Pro/Studio) ─
  if (action === 'render_storyboard_image') {
    const auth = await authenticateUser(authHeader, req);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }
    if (!auth.isPro && !auth.isByok && !auth.isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'CREATOR_PRO_REQUIRED',
        message: 'Render Gambar Storyboard Visual membutuhkan paket Creator Pro atau Studio Business aktif.',
      });
    }
    if (!auth.isByok && !auth.isDemo && !auth.isAdmin && Number(auth.credits || 0) < STORYBOARD_BUNDLE_CREDIT_COST) {
      return res.status(402).json({
        success: false,
        error: 'INSUFFICIENT_CREDITS',
        message: `Saldo kredit tidak mencukupi. Dibutuhkan ${STORYBOARD_BUNDLE_CREDIT_COST} Kredit untuk merender gambar visual storyboard.`,
      });
    }

    const {
      imageJson,
      imagePromptJson,
      scenes = [],
      categoryId = '',
      aspectRatio = '',
      modelImage = '',
      imageADataUrl = '',
      imageAUrl = '',
      productImage = '',
      imageBDataUrl = '',
      imageBUrl = '',
      referenceLockMode,
      productBrandName = '',
      cameraMode = 'auto',
      timeTravelLocationId = '',
    } = req.body || {};

    const llmConfig = await fetchLlmConfig(supabase);
    const useGeminiImg =
      (auth.isByok && customApiKey && String(customApiKey).trim().startsWith('AIza')) ||
      (!(auth.isByok && customApiKey) && resolveLlmProviderFromModel(llmConfig.defaultModel) === 'gemini');
    const platformImgCtx = useGeminiImg
      ? await resolvePlatformGeminiKey({ supabaseClient: supabase })
      : await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'image' });
    const openAiKey = (auth.isByok && customApiKey ? customApiKey : platformImgCtx.apiKey) || '';
    const resolvedModelImg = [modelImage, imageADataUrl, imageAUrl].find((u) => isSafeVisionImageSource(u)) || '';
    const resolvedProductImg = [productImage, imageBDataUrl, imageBUrl].find((u) => isSafeVisionImageSource(u)) || '';

    let rendered = await renderStoryboardGridImage({
      imagePromptJson: imagePromptJson || imageJson || {},
      scenes,
      categoryId,
      aspectRatio,
      quality: 'medium',
      modelImage: resolvedModelImg,
      productImage: resolvedProductImg,
      referenceLockMode,
      productBrandName,
      cameraMode,
      timeTravelLocationId: categoryId === 'time-travel' ? timeTravelLocationId : '',
      llmConfig,
      apiKey: openAiKey,
    });
    if (
      !rendered.ok &&
      !auth.isByok &&
      String(platformImgCtx.source).startsWith('admin_') &&
      platformImgCtx.fallbackApiKey &&
      isPlatformKeyAuthFailure(rendered.status, rendered.error || rendered.reason)
    ) {
      rendered = await renderStoryboardGridImage({
        imagePromptJson: imagePromptJson || imageJson || {},
        scenes,
        categoryId,
        aspectRatio,
        quality: 'medium',
        modelImage: resolvedModelImg,
        productImage: resolvedProductImg,
        referenceLockMode,
        productBrandName,
        cameraMode,
        timeTravelLocationId: categoryId === 'time-travel' ? timeTravelLocationId : '',
        llmConfig,
        apiKey: platformImgCtx.fallbackApiKey,
      });
    }

    if (!rendered.ok) {
      return res.status(rendered.status || 502).json({
        success: false,
        error: rendered.reason || 'RENDER_FAILED',
        message: rendered.error || 'Gagal merender gambar storyboard.',
      });
    }

    const creditsCharged = auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin ? STORYBOARD_BUNDLE_CREDIT_COST : 0;
    if (creditsCharged > 0) {
      const chargeRes = await deductGatewayCredits(
        auth.user.id,
        creditsCharged,
        'render_storyboard_image',
        'Render gambar visual storyboard via MCP/API'
      );
      if (!chargeRes.ok) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit render storyboard tidak dapat dikonfirmasi.',
        });
      }
    }

    return res.status(200).json({
      success: true,
      imageDataUrl: rendered.imageDataUrl,
      panelCount: rendered.panelCount,
      aspectRatio: rendered.aspectRatio,
      size: rendered.size,
      modelUsed: rendered.modelUsed,
      aiImageToolApplied: rendered.aiImageToolApplied,
      usedModelReference: rendered.usedModelReference,
      usedProductReference: rendered.usedProductReference,
      creditsCharged,
    });
  }

  // ── 3. Tool: Generate Viral Ideas ─────────────────────────────────────────
  if (action === 'generate_ideas' || action === 'generate_viral_ideas') {
    const auth = await authenticateUser(authHeader, req);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }

    const {
      topic = 'Kehidupan modern dan dilema pilihan karir',
      category: rawCategory,
      categoryId,
      subcategoryId = '',
      subcatName = '',
      subcatDescription = '',
      tropeArchetype = 'auto',
      cliffhangerStyle = 'auto',
      episodeNumber = 1,
      totalEpisodes = 1,
      count: rawCount = 1,
      tone = 'satir-komedi',
      targetAudience = 'Gen Z dan Milenial Indonesia',
      duration = '15s',
      cameraMode: rawCameraMode = 'auto',
      dialogLanguage: rawIdeaDialogLang = 'indonesian',
      dialogueMode: rawIdeaDialogueMode = 'auto',
      targetModel: rawIdeaTargetModel = 'universal-neutral',
      timeTravelLocationId: rawIdeaTimeTravelLoc = '',
    } = req.body || {};
    const category = rawCategory || categoryId || 'relatable-animated';
    const ideaPreset = getCategoryViralPreset(category);
    const resolvedIdeaDialogueMode =
      rawIdeaDialogueMode && rawIdeaDialogueMode !== 'auto'
        ? rawIdeaDialogueMode
        : category === 'stickman'
          ? 'none'
          : ideaPreset.dialogueMode || 'auto';
    const effectiveIdeaDialogLang =
      resolvedIdeaDialogueMode === 'none'
        ? 'none'
        : rawIdeaDialogLang === 'none' && resolvedIdeaDialogueMode !== 'none'
          ? 'indonesian'
          : rawIdeaDialogLang;
    const resolvedIdeaCameraMode = normalizeCameraMode(rawCameraMode);
    const ideaTimeTravelPreset =
      category === 'time-travel' && rawIdeaTimeTravelLoc
        ? getTimeTravelLocationById(rawIdeaTimeTravelLoc)
        : null;

    if (!auth.isPro && !auth.isAdmin && !FREE_TRIAL_ALLOWED_CATEGORY_IDS.has(category)) {
      return res.status(403).json({
        success: false,
        error: 'CATEGORY_LOCKED_FOR_TRIAL',
        message:
          'Kategori ini khusus pelanggan Creator Pro & Studio Business. Akun Free Trial hanya dapat mengakses time-travel, stickman, dan pov-experience.',
      });
    }

    const hiddenSet = await getHiddenCategoryIdsSet();
    if (hiddenSet.has(category)) {
      return res.status(403).json({
        success: false,
        error: 'CATEGORY_HIDDEN',
        message: `Kategori "${category}" sedang dinonaktifkan/disembunyikan oleh Admin Fixprom. Silakan pilih kategori lain dari list_categories.`,
      });
    }

    // Cap jumlah ide antara 1–5 untuk semua kategori (1 Ide = 1 Kredit)
    const maxCount = 5;
    const defaultCount = 1;
    const safeCount = Math.min(Math.max(parseInt(rawCount, 10) || defaultCount, 1), maxCount);

    if (!auth.isByok && !auth.isDemo && !auth.isAdmin && Number(auth.credits || 0) < safeCount) {
      return res.status(402).json({
        success: false,
        error: 'INSUFFICIENT_CREDITS',
        message: `Saldo kredit tidak mencukupi. Dibutuhkan ${safeCount} Kredit untuk menghasilkan ${safeCount} ide konten.`,
      });
    }

    const llmConfigForIdea = await fetchLlmConfig(supabase);
    const useGeminiIdea =
      (auth.isByok && customApiKey && String(customApiKey).trim().startsWith('AIza')) ||
      (!(auth.isByok && customApiKey) && resolveLlmProviderFromModel(llmConfigForIdea.defaultModel) === 'gemini');
    const platformCtx = useGeminiIdea
      ? await resolvePlatformGeminiKey({ supabaseClient: supabase })
      : await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'text' });
    const openAiKey = (auth.isByok && customApiKey ? customApiKey : platformCtx.apiKey) || '';
    if (!openAiKey) {
      return res.status(500).json({
        success: false,
        error: 'API_KEY_NOT_CONFIGURED',
        message: useGeminiIdea
          ? 'Server Fixprom belum mengonfigurasi Gemini API Key (AIza...).'
          : 'Server Fixprom belum mengonfigurasi OpenAI API Key.',
      });
    }

    const baseIdeaPrompt = `You are Fixprom AI Creative Engine — a viral short-form video strategist grounded in real-world human behavior, social research, and high-retention storytelling for TikTok, Instagram Reels, and YouTube Shorts.

CRITICAL RULES (REAL-WORLD GROUNDING & VIRAL RETENTION):
- CATEGORY-TRUE AUTHENTICITY: Strictly obey the selected category's v3.0 Creative Framework, Hook Style, Visual Guidance, Global Guidance, and Custom Directive. Anchor realistic categories in authentic human psychology, and fully embrace stylized/imaginative worlds for animation, mythology, miniature/giant, or speculative what-if categories without forcing unrelated soap-opera drama.
- RESEARCH-BACKED VIRALITY: Base each idea on proven 2026 viral triggers (0-3s curiosity gap, 8-12s mid-video re-hook, DM-share social currency, bookmark-save utility, or balanced two-sided comment debate).
- Hook (0-3 detik) MUST START MID-ACTION, MID-TENSION, or OUTCOME-FIRST with concrete visual details. No generic greetings or slow intros.
- Return output strictly as a JSON object with a key "ideas" containing an array of distinct concepts matching the requested count.`;

    const [promptOverrides, activeTrendRadar] = await Promise.all([
      fetchPromptEngineOverrides(supabase),
      fetchActiveTrendRadarForPromptEngine(supabase),
    ]);
    const ideaArchetype = getArchetypeForCategory(category);
    const ideaCatOv = promptOverrides?.categories?.[category] || {};
    const ideaCatDef = DEFAULT_CATEGORY_PROMPTS[category] || {};
    const effectiveIdeaEngine = resolveEffectiveEnginePrompts(ideaArchetype, promptOverrides);
    const { directiveBlock: mcpTrendDirective } = buildLiveTrendDirectiveForCategory(
      activeTrendRadar,
      category,
      'trend_first'
    );
    const effIdeaFramework = ideaCatOv.creativeFramework || ideaCatDef.creativeFramework;
    const effIdeaHook = ideaCatOv.hookStyle || ideaCatDef.hookStyle;
    const effIdeaVisual = ideaCatOv.visualGuidance || ideaCatDef.visualGuidance;
    const effIdeaGlobal = ideaCatOv.globalGuidance || ideaCatDef.globalGuidance;
    const effIdeaCustom = ideaCatOv.customDirective || ideaCatDef.customDirective;
    const ideaCameraDir = buildCameraModeDirective({
      cameraMode: resolvedIdeaCameraMode,
      categoryId: category,
      dialogLanguage: effectiveIdeaDialogLang,
      stage: 'ideas',
    });
    const isWhatIfIdea = isInfiniteProbabilityWhatIfCategory(category);
    const isStoryIdea = isStorytellingCategory(category);
    const ideaViralArcDir = buildCategoryViralArcDirective({
      categoryId: category,
      tropeArchetype,
      cliffhangerStyle,
      episodeNumber,
      totalEpisodes,
      stage: 'ideas',
    });
    const ideaEpisodicDir =
      category === 'microdrama' || Number(totalEpisodes) > 1
        ? buildEpisodicIdeasDirective({
            categoryId: category,
            episodeCount: totalEpisodes,
            tropeArchetype,
            cliffhangerStyle,
          })
        : '';
    const ideaStaticBlock = [
      `CORE ENGINE v3.0 (${ideaArchetype}):\n${effectiveIdeaEngine.ideasPrompt}`,
      STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT,
      CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT,
      isWhatIfIdea ? STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT : null,
      isStoryIdea && !isWhatIfIdea ? STATIC_STORYTELLING_WOW_CONTRACT : null,
      category === 'affiliate-marketing'
        ? 'AFFILIATE PRODUCT REVIEW DIRECTIVE: Focus strictly on product benefits, direct honesty/stress-test proof, crisp spoken creator voiceover, and yellow-basket / link conversion trigger. ZERO fictional storytelling or soap-opera framing.'
        : null,
      category === 'stickman' && resolvedIdeaDialogueMode === 'none'
        ? 'STICKMAN SILENT PANTOMIME RULE: Default stickman stories communicate purely through exaggerated visual posture, facial expression lines, comic timing, and situational irony — ZERO spoken dialogue lines unless the user explicitly enables dialogue.'
        : null,
      VIRAL_ENGAGEMENT_RUBRIC_V3,
      baseIdeaPrompt,
      effIdeaFramework ? `CREATIVE FRAMEWORK:\n${effIdeaFramework}` : null,
      effIdeaHook ? `HOOK STYLE:\n${effIdeaHook}` : null,
      effIdeaVisual ? `VISUAL GUIDANCE:\n${effIdeaVisual}` : null,
      effIdeaGlobal ? `GLOBAL GUIDANCE:\n${effIdeaGlobal}` : null,
      effIdeaCustom ? `CUSTOM DIRECTIVE:\n${effIdeaCustom}` : null,
      mcpTrendDirective ? mcpTrendDirective.trim() : null,
    ]
      .filter(Boolean)
      .join('\n\n');

    const panelTargetCount = ideaArchetype === 'commercial' ? 9 : 8;
    const systemPrompt = `${ideaStaticBlock}

MANDATORY INDONESIAN CREATOR LANGUAGE RULE:
All fields ("title", "hook", "premise", "storyBeats", "realWorldBasis", "emotionalPayoff", "callToAction") MUST be written 100% in natural, conversational Bahasa Indonesia (NEVER stiff translationese) so the creator clearly understands the full ${panelTargetCount}-panel storyboard before rendering!

Each concept item in "ideas" must follow this structure:
{
  "id": "idea-1",
  "title": "Judul tajam & memicu rasa ingin tahu (Bahasa Indonesia)",
  "cameraMode": "vlog_host | first_person_pov | cinematic_third_person",
  "hook": "Kalimat & aksi pembuka detik 0-3 (Bahasa Indonesia)",
  "premise": "Premis alur cerita 3 kalimat (Bahasa Indonesia)",
  "storyBeats": [
    "Panel 1 [Hook 0-3d]: [Sudut kamera VLOG/POV/Scene + aksi pembuka + VO/dialog singkat dalam Bahasa Indonesia]",
    "Panel 2 ... hingga Panel ${panelTargetCount} berurutan dalam Bahasa Indonesia"
  ],
  "realWorldBasis": "Pola psikologi / format viral TikTok & YouTube Shorts yang mendasari ide ini (Bahasa Indonesia)",
  "category": "${category}",
  "visualStyleRecommendation": "Rekomendasi gaya visual terbaik (misal: 01 — Ultra Photorealistic Cinematic atau 10 — Documentary Realism)",
  "emotionalPayoff": "Emosi akhir penonton (Bahasa Indonesia)",
  "callToAction": "Ajakan interaksi komentar (Bahasa Indonesia)",
  "viralMetrics": {
    "viralScore": 85,
    "hookScore": 88,
    "retentionScore": 84,
    "visualFitScore": 86
  }
}${ideaCameraDir ? `\n\n${ideaCameraDir.trim()}` : ''}`;

    const unifiedIdeaBriefBlock = buildUserPrimaryBriefDirective({
      userBrief: topic,
      categoryId: category,
      subcategoryId,
      subcatName,
      subcatDescription,
      tropeArchetype,
      cliffhangerStyle,
      cameraMode: resolvedIdeaCameraMode,
      stage: 'ideas',
      ideaCount: safeCount,
    });

    const userPrompt = `Generate ${safeCount} konsep ide video pendek viral (100% dalam Bahasa Indonesia) dengan parameter terpadu:
${unifiedIdeaBriefBlock}
${ideaViralArcDir ? `\n${ideaViralArcDir}` : ''}
${ideaEpisodicDir ? `\n${ideaEpisodicDir}` : ''}
Topik / Deskripsi User: ${topic}
Kategori: ${category}${subcatName ? `\nSubkategori / Tema Dipilih: ${subcatName}${subcatDescription ? ` (${subcatDescription})` : ''}` : ''}${
      ideaTimeTravelPreset
        ? `\nLokasi & Peristiwa Time Travel Terkunci: ${ideaTimeTravelPreset.titleId} (${ideaTimeTravelPreset.eraBadge}) — Fakta Riset: ${ideaTimeTravelPreset.researchFactId} | Visual Cue: ${ideaTimeTravelPreset.visualPromptCueEn}`
        : category === 'time-travel'
        ? `\nPrioritas Lokasi Time Travel: Utamakan peristiwa luar biasa sejarah Nusantara, legenda cerita rakyat Indonesia, atau probabilitas masa depan Indonesia (~70%) disandingkan peristiwa terkenal dunia (~30%).`
        : ''
    }
Mode Kamera & Interaksi: ${resolvedIdeaCameraMode}
Bahasa Dialog & Narasi: ${effectiveIdeaDialogLang}
Format Dialog & Suara: ${resolvedIdeaDialogueMode}
Target Model AI Video: ${rawIdeaTargetModel}
Tone/Gaya: ${tone}
Target Audiens: ${targetAudience}
Target Durasi: ${duration}`;

    try {
      const llmConfig = llmConfigForIdea || (await fetchLlmConfig(supabase));
      const activeIdeaModel = resolveOpenAIModel(llmConfig.defaultModel);
      let rawIdeaContent = '';
      let ideaUsageMetrics = null;

      if (resolveLlmProviderFromModel(activeIdeaModel) === 'gemini' || String(openAiKey).trim().startsWith('AIza')) {
        let gemRes = await callGeminiGenerateContent({
          model: activeIdeaModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: llmConfig.temperature ?? 0.9,
          jsonMode: true,
          apiKey: openAiKey,
        });
        if (
          !gemRes.ok &&
          !auth.isByok &&
          String(platformCtx.source).startsWith('admin_') &&
          platformCtx.fallbackApiKey &&
          isPlatformKeyAuthFailure(gemRes.status, gemRes.rawErrorMessage || gemRes.error)
        ) {
          gemRes = await callGeminiGenerateContent({
            model: activeIdeaModel,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: llmConfig.temperature ?? 0.9,
            jsonMode: true,
            apiKey: platformCtx.fallbackApiKey,
          });
        }
        if (!gemRes.ok) {
          return res.status(gemRes.status || 502).json({ success: false, error: gemRes.error || 'Gemini error' });
        }
        rawIdeaContent = gemRes.content;
      } else {
        const ideaSampling = buildLlmSamplingParams({
          model: activeIdeaModel,
          temperature: llmConfig.temperature ?? 0.9,
          hasVisionImages: false,
          llmConfig,
          apiSurface: 'chat',
        });

        const ideaCacheKey = buildOpenAIPromptCacheKey({
          scope: 'mcp_ideas',
          archetype: ideaArchetype,
          categoryId: category,
          isByok: Boolean(auth.isByok),
          apiKey: openAiKey,
          llmConfig,
        });

        const ideaReqBody = {
          model: activeIdeaModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          ...ideaSampling,
          ...((activeIdeaModel.startsWith('gpt-6.') || activeIdeaModel.startsWith('gpt-5.')) ? { verbosity: 'low' } : {}),
          ...(ideaCacheKey ? { prompt_cache_key: ideaCacheKey } : {}),
        };

        const sendIdeaReq = (bodyObj, keyOverride = openAiKey) =>
          fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${keyOverride}`,
            },
            body: JSON.stringify(bodyObj),
          });

        let activeIdeaBody = ideaReqBody;
        let response = await sendIdeaReq(activeIdeaBody, openAiKey);
        let json = await response.json().catch(() => ({}));
        if (
          !response.ok &&
          (activeIdeaBody.prompt_cache_key || activeIdeaBody.verbosity) &&
          (shouldRetryWithoutPromptCacheKey(response.status, json?.error?.message) ||
            (response.status === 400 && /verbosity/i.test(String(json?.error?.message || ''))))
        ) {
          const retryBody = { ...activeIdeaBody };
          if (shouldRetryWithoutPromptCacheKey(response.status, json?.error?.message)) {
            delete retryBody.prompt_cache_key;
          }
          if (response.status === 400 && /verbosity/i.test(String(json?.error?.message || ''))) {
            delete retryBody.verbosity;
          }
          activeIdeaBody = retryBody;
          response = await sendIdeaReq(activeIdeaBody, openAiKey);
          json = await response.json().catch(() => ({}));
        }
        if (
          !response.ok &&
          !auth.isByok &&
          String(platformCtx.source).startsWith('admin_') &&
          platformCtx.fallbackApiKey &&
          isPlatformKeyAuthFailure(response.status, json?.error?.message)
        ) {
          response = await sendIdeaReq(activeIdeaBody, platformCtx.fallbackApiKey);
          json = await response.json().catch(() => ({}));
        }
        if (!response.ok) {
          return res.status(response.status).json({ success: false, error: json.error?.message || 'OpenAI error' });
        }
        rawIdeaContent = json.choices?.[0]?.message?.content;
        ideaUsageMetrics = json.usage || null;
      }

      // FIX #4: content dari json_object mode kadang sudah object, bukan string — hindari double-parse
      let parsed;
      try {
        const raw = rawIdeaContent;
        parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        return res.status(500).json({ success: false, error: 'PARSE_ERROR', message: 'Respons AI tidak valid, coba lagi.' });
      }

      const rawIdeasArray = Array.isArray(parsed?.ideas)
        ? parsed.ideas
        : Array.isArray(parsed)
        ? parsed
        : parsed
        ? [parsed]
        : [];
      const finalIdeasArray = rawIdeasArray.slice(0, safeCount);
      const creditsCharged =
        auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin
          ? Math.min(safeCount, Math.max(1, finalIdeasArray.length))
          : 0;

      if (creditsCharged > 0) {
        const chargeRes = await deductGatewayCredits(
          auth.user.id,
          creditsCharged,
          'generate_viral_ideas',
          `Penggunaan tool generate_viral_ideas (${creditsCharged} ide) via API/Skill`
        );
        if (!chargeRes.ok) {
          return res.status(402).json({
            success: false,
            error: 'CREDIT_CHARGE_FAILED',
            message: 'Pemotongan kredit ide tidak dapat dikonfirmasi. Periksa saldo kredit Anda.',
          });
        }
      }

      return res.status(200).json({
        success: true,
        ideas: finalIdeasArray,
        creditsCharged,
        meta: {
          topic,
          category,
          subcategoryId: subcategoryId || '',
          subcatName: subcatName || '',
          tropeArchetype: tropeArchetype || 'auto',
          cliffhangerStyle: cliffhangerStyle || 'auto',
          count: finalIdeasArray.length,
          requestedCount: safeCount,
          dialogLanguage: effectiveIdeaDialogLang,
          dialogueMode: resolvedIdeaDialogueMode,
          targetModel: rawIdeaTargetModel,
          tokenUsage: extractOpenAIUsageWithCacheMetrics(ideaUsageMetrics),
          tier: auth.plan || (auth.isPro ? 'pro' : 'free'),
        },
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // ── 4. Tool: FlowStoryboard-Pro Master Engine ────────────────────────────
  if (action === 'generate_storyboard' || action === 'flowstoryboard_pro') {
    const auth = await authenticateUser(authHeader, req);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }

    // ─── ARCHETYPE MAP (mirrors generate.js & _archetype-engine.ts) ──────────
    const STORYBOARD_ARCHETYPE_MAP = {
      'product-story': 'commercial', 'affiliate-marketing': 'commercial',
      'howto-cooking': 'how_to', 'howto-diy': 'how_to', 'howto-survival': 'how_to',
      'howto-repair': 'how_to', 'howto-home-hacks': 'how_to', 'howto-gardening': 'how_to',
      'howto-outdoor': 'how_to', 'howto-science': 'how_to', 'howto-art': 'how_to',
      'howto-productivity': 'how_to', 'satisfying-restoration': 'how_to',
      'what-if': 'thought_experiment', 'educational-facts': 'thought_experiment',
      'mystery-horror': 'thought_experiment', 'scenic-aesthetic': 'thought_experiment',
    };

    const {
      ideaTitle = '',
      brandName = '',
      productName = '',
      premise = '',
      idea = '',
      productOrTitle = '',
      productCategory = '',
      categoryId = '',
      subcategoryId = '',
      subcatName = '',
      subcatDescription = '',
      tropeArchetype = 'auto',
      cliffhangerStyle = 'auto',
      dialogueMode: rawDialogueMode = 'auto',
      episodeNumber = 1,
      totalEpisodes = 1,
      culturalStylePreset = 'indonesia_modern',
      referenceImageNotes = '',
      includeModel,
      modelId = '',
      modelDescription = '',
      imageARef = '',
      imageBRef = '',
      imageADataUrl = '',
      imageAUrl = '',
      imageBDataUrl = '',
      imageBUrl = '',
      productKeyFeatures = [],
      ctaText = '',
      visualStyleId = '01_cinematic_realistic',
      aspectRatio = '9:16',
      voiceoverLanguage, // 'ID' | 'EN' | 'NONE' | undefined
      includeVoiceover,
      cameraMode: rawStoryCamMode = 'auto',
      referenceLockMode: rawRefLockMode,
      timeTravelLocationId: rawStoryTimeTravelLoc = '',
      useReferenceBundle = false,
      renderImage = false,
      characters = '',
      targetModel = 'universal-neutral',
      duration = '15s',
      duration_preset,
      panel_durations,
      panelCount: _rawPanelCount = 9,
      model = 'gpt-6.1-terra',
    } = req.body || {};

    if (categoryId) {
      if (!auth.isPro && !auth.isAdmin && !FREE_TRIAL_ALLOWED_CATEGORY_IDS.has(categoryId)) {
        return res.status(403).json({
          success: false,
          error: 'CATEGORY_LOCKED_FOR_TRIAL',
          message:
            'Kategori ini khusus pelanggan Creator Pro & Studio Business. Akun Free Trial hanya dapat mengakses time-travel, stickman, dan pov-experience.',
        });
      }
      const hiddenSet = await getHiddenCategoryIdsSet();
      if (hiddenSet.has(categoryId)) {
        return res.status(403).json({
          success: false,
          error: 'CATEGORY_HIDDEN',
          message: `Kategori "${categoryId}" sedang dinonaktifkan/disembunyikan oleh Admin Fixprom. Silakan pilih kategori lain dari list_categories.`,
        });
      }
    }

    const resolvedDurationSecs = parseDurationSeconds(duration_preset || duration, 15);
    const normalizedDurationKey = formatDurationPreset(resolvedDurationSecs);
    const panelSpec9 = buildPanelTimelineSpec(resolvedDurationSecs, 9);
    const resolvedPanelDurations =
      Array.isArray(panel_durations) && panel_durations.length === 9
        ? panel_durations
        : DURATION_PRESETS[normalizedDurationKey] ||
          Array.from({ length: 9 }, () => Number((resolvedDurationSecs / 9).toFixed(1)));
    const timelineEval = buildTimeline(resolvedPanelDurations);
    const activeTimeline = timelineEval.ok
      ? timelineEval
      : {
          ok: true,
          total_seconds: panelSpec9.totalSeconds,
          panel_durations: panelSpec9.panelSeconds,
          slots: panelSpec9.slots,
          voiceover_windows: panelSpec9.commercialVoWindows,
        };
    const totalDurationSeconds = activeTimeline.total_seconds;
    const timelineSlots = activeTimeline.slots;
    const voWindows = activeTimeline.voiceover_windows;

    // Auto-detect archetype from categoryId; legacy projectType='ad' kept for backward compat
    const rawProjectType = req.body?.projectType;
    const detectedArchetype = STORYBOARD_ARCHETYPE_MAP[categoryId] || null;
    const isCommercialCategory = detectedArchetype === 'commercial';
    // isAd only when: commercial ad category, OR explicit projectType='ad' with no categoryId override
    const isExplicitAd = rawProjectType === 'ad' && !categoryId;
    const isAd = isCommercialCategory || isExplicitAd;
    const projectType = isAd ? 'ad' : 'cinematic';
    // Fine-grained archetype for prompt branching
    const storyArchetype = detectedArchetype || (isAd ? 'commercial' : 'storytelling');

    const CATEGORY_DEFAULTS = {
      '1': { title: 'HydraGlow Skin Renewal Serum', premise: 'Kulit kusam dan lelah akibat polusi kota langsung bertransformasi menjadi glowing dan kenyal seketika dengan formula micro-hydrating serum.' },
      'skincare': { title: 'HydraGlow Skin Renewal Serum', premise: 'Kulit kusam dan lelah akibat polusi kota langsung bertransformasi menjadi glowing dan kenyal seketika dengan formula micro-hydrating serum.' },
      'skincare_beauty': { title: 'HydraGlow Skin Renewal Serum', premise: 'Kulit kusam dan lelah akibat polusi kota langsung bertransformasi menjadi glowing dan kenyal seketika dengan formula micro-hydrating serum.' },
      '2': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      'coffee': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      'fnb': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      'fnb_coffee': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      '3': { title: 'Pulse X Pro Smartwatch', premise: 'Aktivitas sibuk dan mobilitas tinggi tetap terkontrol sempurna dengan pelacakan kesehatan real-time dan desain titanium futuristik.' },
      'gadget': { title: 'Pulse X Pro Smartwatch', premise: 'Aktivitas sibuk dan mobilitas tinggi tetap terkontrol sempurna dengan pelacakan kesehatan real-time dan desain titanium futuristik.' },
      'gadget_tech': { title: 'Pulse X Pro Smartwatch', premise: 'Aktivitas sibuk dan mobilitas tinggi tetap terkontrol sempurna dengan pelacakan kesehatan real-time dan desain titanium futuristik.' },
      '4': { title: 'UrbanApex Streetwear & Sneakers', premise: 'Menembus keramaian jalanan kota metropolis dengan gaya percaya diri, siluet modern, dan bantalan langkah ultra-responsif.' },
      'fashion': { title: 'UrbanApex Streetwear & Sneakers', premise: 'Menembus keramaian jalanan kota metropolis dengan gaya percaya diri, siluet modern, dan bantalan langkah ultra-responsif.' },
      'fashion_apparel': { title: 'UrbanApex Streetwear & Sneakers', premise: 'Menembus keramaian jalanan kota metropolis dengan gaya percaya diri, siluet modern, dan bantalan langkah ultra-responsif.' },
      '5': { title: 'Midnight Velvet Luxury Fragrance', premise: 'Aroma mewah dengan paduan black amber dan vanilla bourbon yang memikat perhatian dalam sekali semprotan di malam pesta sinematik.' },
      'perfume': { title: 'Midnight Velvet Luxury Fragrance', premise: 'Aroma mewah dengan paduan black amber dan vanilla bourbon yang memikat perhatian dalam sekali semprotan di malam pesta sinematik.' },
      'perfume_luxury': { title: 'Midnight Velvet Luxury Fragrance', premise: 'Aroma mewah dengan paduan black amber dan vanilla bourbon yang memikat perhatian dalam sekali semprotan di malam pesta sinematik.' },
      '6': { title: 'NovaFlow AI Workspace', premise: 'Kerumitan pekerjaan harian dan deadline menumpuk selesai dalam hitungan detik dengan kolaborasi cerdas dan automasi sekali klik.' },
      'software': { title: 'NovaFlow AI Workspace', premise: 'Kerumitan pekerjaan harian dan deadline menumpuk selesai dalam hitungan detik dengan kolaborasi cerdas dan automasi sekali klik.' },
      'software_saas': { title: 'NovaFlow AI Workspace', premise: 'Kerumitan pekerjaan harian dan deadline menumpuk selesai dalam hitungan detik dengan kolaborasi cerdas dan automasi sekali klik.' },
    };

    const catKey = (productCategory || '').toLowerCase();
    const catDefault = CATEGORY_DEFAULTS[catKey] || {};

    const cinematicDefaultPremise = isAd
      ? 'Promosi produk komersial dengan hook masalah, demo solusi dramatis, dan visual kemewahan produk.'
      : 'Cerita sinematik pendek dengan arc narasi yang kuat, karakter relatable, dan payoff emosional yang memuaskan.';

    const activeTitle = productName || productOrTitle || ideaTitle || catDefault.title || (isAd ? 'FlowStoryboard Pro Commercial' : 'FlowStoryboard Pro Cinematic');
    let activePremise = premise || idea || catDefault.premise || cinematicDefaultPremise;
    if (brandName) activePremise += ` [Brand Name: ${brandName}]`;
    if (productName) activePremise += ` [Product Name: ${productName}]`;
    const primaryProductImg = isSafeVisionImageSource(imageBDataUrl)
      ? imageBDataUrl
      : isSafeVisionImageSource(imageBUrl)
        ? imageBUrl
        : '';
    const primaryModelImg = isSafeVisionImageSource(imageADataUrl)
      ? imageADataUrl
      : isSafeVisionImageSource(imageAUrl)
        ? imageAUrl
        : '';

    const hasUniversalProductFusion = Boolean(
      isAd ||
      primaryProductImg ||
      imageBRef ||
      productName ||
      productOrTitle ||
      productCategory
    );

    const effectiveReferenceImageNotes = [
      referenceImageNotes,
      primaryProductImg ? 'IMAGE_B product photo attached for direct AI Vision inspection' : '',
      primaryModelImg ? 'IMAGE_A model/character photo attached for direct AI Vision inspection' : '',
    ]
      .filter(Boolean)
      .join(' | ');
    const effectiveImageBRef = [
      imageBRef,
      primaryProductImg && !imageBRef ? 'Uploaded product photo (IMAGE_B — inspect exact label, logo, colors, and shape directly)' : '',
    ]
      .filter(Boolean)
      .join(' | ');
    const effectiveImageARef = [
      imageARef,
      primaryModelImg && !imageARef ? 'Uploaded model/character photo (IMAGE_A — inspect exact face, hair, and outfit directly)' : '',
    ]
      .filter(Boolean)
      .join(' | ');

    if (effectiveReferenceImageNotes) {
      activePremise += ` [Referensi Visual Gambar/Avatar: ${effectiveReferenceImageNotes}]`;
    }

    // Resolve visual style (syncs full 3D CGI / Stylized Pixar / Stickman specs & negative prompts)
    const selectedStyle =
      VISUAL_STYLES.find((s) => s.id === visualStyleId || visualStyleId.includes(s.id)) ||
      VISUAL_STYLES[0];
    const resolvedSpec = resolveStyleSpec(selectedStyle?.id || visualStyleId);
    const mergedPromptKeywords = resolvedSpec.promptKeywords || selectedStyle.promptKeywords;

    const galleryModels = await fetchGalleryModels(supabase);
    const productAdDir = buildProductAdDirective({
      isAd,
      includeModel,
      modelId,
      modelDescription,
      imageARef: effectiveImageARef,
      imageBRef: effectiveImageBRef,
      referenceImageNotes: effectiveReferenceImageNotes,
      characters,
      productOrTitle: activeTitle,
      productCategory: productCategory || categoryId || '',
      productKeyFeatures,
      ctaText,
      visualStyleId: selectedStyle.id,
      visualStyleName: selectedStyle.name,
      visualStyleDescription: selectedStyle.description,
      visualStylePromptKeywords: mergedPromptKeywords,
      visualStyleNegativePrompt: resolvedSpec.negativePrompt || '',
      models: galleryModels,
    });
    if (productAdDir.activeModel) {
      activePremise += ` [Model AI: ${productAdDir.activeModel.label}]`;
    }
    if (effectiveImageBRef) {
      activePremise += ` [IMAGE_B Produk: ${effectiveImageBRef}]`;
    }

    const rawVoLang = typeof voiceoverLanguage === 'string' ? voiceoverLanguage.trim().toUpperCase() : '';
    const effectiveDialogueMode =
      rawDialogueMode && rawDialogueMode !== 'auto'
        ? rawDialogueMode
        : categoryId === 'stickman'
          ? 'none'
          : 'auto';
    const includeVo =
      typeof includeVoiceover === 'boolean'
        ? includeVoiceover
        : effectiveDialogueMode === 'none'
          ? false
          : rawVoLang === 'NONE'
            ? false
            : rawVoLang === 'ID' || rawVoLang === 'EN'
              ? true
              : !SILENT_BY_DEFAULT_CATEGORIES.has(categoryId);
    const voLang = rawVoLang === 'EN' ? 'EN' : 'ID';
    const validAspectRatio = ['16:9', '9:16', '4:5', '1:1'].includes(aspectRatio) ? aspectRatio : '16:9';

    const llmConfigForStory = await fetchLlmConfig(supabase);
    const useGeminiStory =
      (auth.isByok && customApiKey && String(customApiKey).trim().startsWith('AIza')) ||
      (!(auth.isByok && customApiKey) && resolveLlmProviderFromModel(llmConfigForStory.defaultModel) === 'gemini');
    const platformCtx = useGeminiStory
      ? await resolvePlatformGeminiKey({ supabaseClient: supabase })
      : await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'text' });
    const openAiKey = (auth.isByok && customApiKey ? customApiKey : platformCtx.apiKey) || '';
    if (!openAiKey) {
      return res.status(500).json({
        success: false,
        error: 'API_KEY_NOT_CONFIGURED',
        message: useGeminiStory
          ? 'Server Fixprom belum mengonfigurasi Gemini API Key (AIza...).'
          : 'Server Fixprom belum mengonfigurasi OpenAI API Key.',
      });
    }

    // Official 26-style negative prompt composition synchronized with FlowStoryboard-Pro validator (spec.mjs)
    const resolvedStyleCode = normalizeStyleCode(visualStyleId || selectedStyle.id, selectedStyle.name) || '01';
    const composedNegatives = composeNegativePrompts({
      styleCode: resolvedStyleCode,
      voiceoverLanguage: !includeVo ? 'NONE' : voLang,
      categoryId: categoryId || '',
      includeVoiceover: includeVo,
    });
    const styleNegative =
      composedNegatives.image_negative_prompt.replace(
        /^no more than 9 panels[\s\S]*?no distorted characters(?:,\s*)?/i,
        ''
      ) ||
      resolvedSpec.negativePrompt ||
      'no blurry panels, no distorted geometry';

    const finalImageNegative = composedNegatives.image_negative_prompt;
    const finalVideoNegative = composedNegatives.video_negative_prompt;

    // Build archetype-specific beat structure for the system prompt
    const archetypeBeatStructure = isAd
      ? `9-PANEL COMMERCIAL ARC (Product Ad):
   - Panel 1: Hook — attention-grabbing opener (consumer problem statement, 0-3s visual)
   - Panel 2: Pain Amplification — close-up showing the consumer's frustration or need
   - Panel 3: Product Reveal — first appearance of the hero product in premium framing
   - Panel 4: Feature Demo — close-up of key feature or ingredient in action
   - Panel 5: Feature Callout — second feature or USP with graphic callout
   - Panel 6: Benefit / Before-After — transformation scene or lifestyle benefit
   - Panel 7: Lifestyle Shot — aspirational scene of product integrated into ideal life
   - Panel 8: Social Proof / Result — testimonial, rating badge, or visible end result
   - Panel 9: CTA + Brand End-Card — price, offer, urgency cue, brand logo, website`
      : storyArchetype === 'how_to'
      ? `9-PANEL HOW-TO / TUTORIAL ARC:
   - Panel 1: Goal Reveal — show the finished result first (reverse hook), tease the wow outcome
   - Panel 2: Problem / Starting Point — show the messy or unfinished starting state
   - Panel 3: Materials & Tools — lay out what is needed, clean flat-lay or hands-presenting shot
   - Panel 4: First Action — the process begins, hands in motion, first visible step
   - Panel 5: Key Technique — the most important or surprising technique, extreme close-up
   - Panel 6: Mid-Progress — clear visible improvement, satisfying transformation underway
   - Panel 7: Final Step — almost done, anticipation building, hands in final motion
   - Panel 8: Dramatic Reveal — finished product unveiled, satisfying beauty shot
   - Panel 9: Takeaway / Celebration — presenter reaction + 1-line tip or call to action
   STRICT RULE: ZERO brand CTA panels, ZERO product logo end-cards. Pure tutorial arc.`
      : storyArchetype === 'thought_experiment'
      ? `9-PANEL EXPLANATORY / THOUGHT EXPERIMENT ARC (Kurzgesagt / Vsauce style):
   - Panel 1: Hook Question — sharp scenario question posed visually, wide dramatic shot
   - Panel 2: Initial Condition — show the world as it currently is (baseline reality)
   - Panel 3: Scenario Trigger — the pivotal event begins, first physical effect visible
   - Panel 4: Immediate Cascade — direct cause-and-effect domino shown in close detail
   - Panel 5: Systemic Spread — effects ripple across ecosystems, infrastructure, or society
   - Panel 6: Global Scale Impact — consequences at civilizational or planetary scale
   - Panel 7: Scientific Mechanism — diagram overlay or explainer of why this happens
   - Panel 8: Counterpoint / Paradox — unexpected twist or overlooked reality check
   - Panel 9: Conclusion & Insight — final takeaway: what reality teaches us from this scenario
   STRICT RULE: NO fictional teen drama, NO romantic subplot, NO brand CTA. Subject = phenomenon, science, civilization.`
      : `9-PANEL CINEMATIC STORY ARC:
   - Panel 1: Establishing Shot — set the world, mood, and stakes; introduce protagonist in context
   - Panel 2: Character & Desire — introduce character's goal, want, or daily reality up close
   - Panel 3: Inciting Incident — the disruption that sets the story in motion
   - Panel 4: Rising Tension — stakes escalate, internal or external conflict intensifies
   - Panel 5: Obstacle / Complication — biggest barrier or misunderstanding appears
   - Panel 6: Turning Point — character makes a crucial decision or takes a risk
   - Panel 7: Climax Build-Up — maximum emotional or physical tension, the point of no return
   - Panel 8: Climax Moment — the peak: confrontation, revelation, or most emotional beat
   - Panel 9: Resolution / Payoff — emotional release, twist, or earned transformation end frame
   STRICT RULE: ZERO product CTA, ZERO brand taglines, ZERO commercial end-cards. Pure story arc.`;

    // On-screen text rule varies by archetype: ads get 3 placements, cinematic gets zero on-screen text overlays
    const onScreenTextRule = isAd
      ? `MINIMAL premium typography — maximum 3 text placements across all 9 panels (panel 1 hook, panel 5 spec callout, panel 9 brand end-card).`
      : `STRICT ZERO TEXT OVERLAY: Pure visual cinematic frames only — no brand taglines, no price callouts, no CTA buttons, no on-screen text overlays.`;

    const onScreenTextPlacements = isAd
      ? `[
        { "panel": 1, "text": "...", "style": "..." },
        { "panel": 5, "text": "...", "style": "..." },
        { "panel": 9, "text": "...", "style": "..." }
      ]`
      : `[]`;

    const [storyOverrides, storyTrendRadar] = await Promise.all([
      fetchPromptEngineOverrides(supabase),
      fetchActiveTrendRadarForPromptEngine(supabase),
    ]);
    const storyCatOv = storyOverrides?.categories?.[categoryId || ''] || {};
    const storyCatDef = DEFAULT_CATEGORY_PROMPTS[categoryId || ''] || {};
    const effectiveMcpStoryEngine = resolveEffectiveEnginePrompts(storyArchetype, storyOverrides);
    const { directiveBlock: mcpStoryTrendBlock } = buildLiveTrendDirectiveForCategory(
      storyTrendRadar,
      categoryId || '',
      'balanced'
    );
    const effStoryFramework = storyCatOv.creativeFramework || storyCatDef.creativeFramework;
    const effStoryHook = storyCatOv.hookStyle || storyCatDef.hookStyle;
    const effStoryVisual = storyCatOv.visualGuidance || storyCatDef.visualGuidance;
    const effStoryGlobal = storyCatOv.globalGuidance || storyCatDef.globalGuidance;
    const effStoryCustom = storyCatOv.customDirective || storyCatDef.customDirective;
    const resolvedMcpCameraMode = normalizeCameraMode(rawStoryCamMode);
    const resolvedLockMode = normalizeReferenceLockMode(rawRefLockMode, categoryId || '');
    const storyActingSpec = getCategoryModelActingSpec(categoryId || '', {
      referenceLockMode: resolvedLockMode,
      cameraMode: resolvedMcpCameraMode,
    });
    const storyTimeTravelPreset =
      categoryId === 'time-travel' && rawStoryTimeTravelLoc
        ? getTimeTravelLocationById(rawStoryTimeTravelLoc)
        : null;
    const mcpCameraModeBlock = buildCameraModeDirective({
      cameraMode: resolvedMcpCameraMode,
      categoryId: categoryId || '',
      dialogLanguage: !includeVo ? 'none' : voLang === 'EN' ? 'english' : 'indonesian',
      stage: 'storyboard',
    });
    const isWhatIfStory = isInfiniteProbabilityWhatIfCategory(categoryId);
    const isStorytellingCat = isStorytellingCategory(categoryId);
    const storyViralArcDir = buildCategoryViralArcDirective({
      categoryId: categoryId || 'relatable-animated',
      tropeArchetype,
      cliffhangerStyle,
      episodeNumber,
      totalEpisodes,
      stage: 'storyboard',
    });
    const storyEpisodicDir =
      categoryId === 'microdrama' || Number(totalEpisodes) > 1
        ? buildEpisodicStoryboardDirective({
            categoryId: categoryId || 'microdrama',
            episodeNumber,
            totalEpisodes,
            tropeArchetype,
            cliffhangerStyle,
          })
        : '';
    const storyAdminBlock = [
      `CORE STORYBOARD ENGINE v3.0 (${storyArchetype}):\n${effectiveMcpStoryEngine.storyboardPrompt}`,
      STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT,
      CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT,
      isWhatIfStory ? STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT : null,
      isStorytellingCat && !isWhatIfStory ? STATIC_STORYTELLING_WOW_CONTRACT : null,
      categoryId === 'affiliate-marketing'
        ? 'AFFILIATE VOICEOVER & I2V FOCUS: Craft crisp, authentic TikTok/Shopee affiliate presenter voiceover highlighting product proof and direct yellow-basket conversion WITHOUT fictional storytelling subplots.'
        : null,
      categoryId === 'stickman' && !includeVo
        ? 'STICKMAN ZERO-DIALOGUE VISUAL PANTOMIME: Tell the entire comedic/emotional arc purely through expressive stick-figure body language, exaggerated pose silhouettes, facial expression lines, props, and SFX — ZERO spoken voiceover.'
        : null,
      storyViralArcDir ? storyViralArcDir.trim() : null,
      storyEpisodicDir ? storyEpisodicDir.trim() : null,
      mcpStoryTrendBlock ? mcpStoryTrendBlock.trim() : null,
      mcpCameraModeBlock ? mcpCameraModeBlock.trim() : null,
      storyTimeTravelPreset
        ? `LOCKED HISTORICAL / FOLKLORE / FUTURE DESTINATION (${storyTimeTravelPreset.eraBadge}):\n- Destination: ${storyTimeTravelPreset.titleId} (${storyTimeTravelPreset.titleEn})\n- Historical / Future Research Fact: ${storyTimeTravelPreset.researchFactId}\n- Mandatory Environment & Wardrobe Cue: ${storyTimeTravelPreset.visualPromptCueEn}`
        : null,
      primaryModelImg
        ? `CATEGORY-ISOLATED NATURAL MODEL ACTING & DIALOGUE EXPRESSION:\n- ${storyActingSpec.actingOverrideEn}\n- ${storyActingSpec.wardrobeRuleEn}`
        : null,
      storyActingSpec?.isolationGuardrailEn || null,
      effStoryFramework ? `CREATIVE FRAMEWORK:\n${effStoryFramework}` : null,
      effStoryHook ? `HOOK STYLE:\n${effStoryHook}` : null,
      effStoryVisual ? `VISUAL GUIDANCE:\n${effStoryVisual}` : null,
      effStoryGlobal ? `GLOBAL GUIDANCE:\n${effStoryGlobal}` : null,
      effStoryCustom ? `CUSTOM DIRECTIVE:\n${effStoryCustom}` : null,
      categoryId === 'scenic-aesthetic'
        ? `SCENIC-AESTHETIC SEAMLESS PANEL-TO-PANEL TRANSITION DIRECTIVE (CRITICAL):
- Design Panels 1-9 in image_json with matched horizon height, coherent directional lighting, unified color temperature, and bridging atmospheric elements (drifting mist, gentle rain, warm bokeh, water reflections) so consecutive panels connect smoothly without visual shock.
- In video_json.timeline[0..7], "transition_to_next" MUST strictly use gentle liquid transitions ("soft cross-dissolve with matched atmospheric mist and continuous forward drift", "gentle rack-focus dissolve", "seamless slow-dissolve camera glide") — NEVER write "cut", "hard cut", "jump cut", "whip pan", or "match-cut"! Keep Panel 9 "transition_to_next": "end" with a gentle lingering hold that loops seamlessly into Panel 1.
- Keep "motion_intensity" calm ("low" on Panels 1-2 and 8-9; gentle "low" or "medium" on vista reveals, NEVER erratic "high") and maintain continuous unidirectional floating camera momentum across consecutive panels.`
        : null,
    ]
      .filter(Boolean)
      .join('\n\n');

    const isPilotCategory = PILOT_VIRAL_CATEGORY_IDS.has(categoryId || '');
    const characterAnchorDir = !isAd
      ? buildCharacterAnchorDirective({
          categoryId,
          modelDescription,
          imageARef: effectiveImageARef,
          imageBRef: effectiveImageBRef,
          visionNotes: effectiveReferenceImageNotes,
          characters,
          referenceLockMode: resolvedLockMode,
        })
      : { directiveText: '', anchorHint: '', ingredientsReferences: [] };
    const effectiveIngredientsRefs = productAdDir.ingredientsReferences.length > 0
      ? productAdDir.ingredientsReferences
      : characterAnchorDir.ingredientsReferences;
    const productAdDirectiveBlock = productAdDir.directiveText
      ? `\n\n=== PRODUCT AD MODEL & PRODUCT REFERENCE DIRECTIVE ===\n${productAdDir.directiveText}\n`
      : characterAnchorDir.directiveText
        ? `\n\n=== NON-COMMERCIAL CHARACTER ANCHOR DIRECTIVE ===\n${characterAnchorDir.directiveText}\n`
        : '';
    const adminStoryDirective = `${storyAdminBlock ? `\n\n=== CATEGORY & ENGINE PROMPT DIRECTIVES ===\n${storyAdminBlock}\n` : ''}${productAdDirectiveBlock}`;
    const pilotPublishingSchema = isPilotCategory
      ? `,\n  "publishing_pack": {\n    "viral_title": "string (CTR-optimized YouTube Shorts / TikTok title)",\n    "hook_overlay_3s": "string (max 8 words 3-second mobile overlay hook, NOT baked into panels)",\n    "caption": "string (1-2 engaging sentences)",\n    "hashtags": ["#Tag1", "#Tag2", "#Tag3"],\n    "loop_cue": "string (how final panel loops cleanly into panel 1)"\n  }`
      : '';
    const pilotRuleLine = isPilotCategory
      ? `\n6. VIRAL PUBLISHING PACK (PILOT): Include top-level "publishing_pack" JSON alongside image_json/video_json (keep text OUT of panels; put mobile overlay text in "hook_overlay_3s").\n7. VISUAL STYLE LOCK: Every panel and timeline slot MUST strictly embody "${mergedPromptKeywords}" (Avoid: ${styleNegative}).`
      : `\n6. VISUAL STYLE LOCK: Every panel and timeline slot MUST strictly embody "${mergedPromptKeywords}" (Avoid: ${styleNegative}).`;

    const systemPrompt = `You are FlowStoryboard-Pro, an expert ${isAd ? 'commercial director and ad-film engineer' : storyArchetype === 'how_to' ? 'tutorial director and educational content producer' : storyArchetype === 'thought_experiment' ? 'science communicator and thought-experiment scriptwriter' : 'cinematic narrative director and short-film producer'} specializing in ${isAd ? 'product advertising and the Google Flow + Omni Flash (Veo) workflow' : 'cinematic storytelling, animation, and AI video generation'}.${adminStoryDirective}

Your task is to convert the user's idea into two production-ready, synchronized 100% ENGLISH execution prompts (plus a Bahasa Indonesia summary for the creator):
1. "image_json": A 9-panel storyboard grid in a single image (3x3 grid, panels 1-9) — ALL visual/technical descriptions MUST be 100% PURE ENGLISH.
2. "video_json": A synchronized ${totalDurationSeconds}-second image-to-video sequence transforming the 9 panels into sequential timeline scenes — ALL visual/camera/technical descriptions MUST be 100% PURE ENGLISH (only spoken VO quotes follow the chosen Voiceover Language).

CRITICAL FLOWSTORYBOARD-PRO RULES:
1. Exact Anchor Consistency & Story Fidelity: Define ONE exact canonical "anchor_description" string detailing visual identity (all characters if multiple characters appear in the idea, colors, materials, distinctive marks, wardrobe, silhouette). NEVER invent unrelated characters or alter the user's core plot/characters/ending. You MUST reuse this exact anchor string verbatim in all 9 image panel descriptions and all 9 video timeline actions.
2. BEAT STRUCTURE — follow this 9-panel arc EXACTLY:
${archetypeBeatStructure}
3. On-screen text: ${onScreenTextRule}
4. Audio & Voiceover:
   ${includeVo
     ? `- Exactly 2 natural spoken voiceover lines in video_json (time windows: "${voWindows[0]}" and "${voWindows[1]}"), strictly aligned with the story idea & plot.
   - Voiceover language MUST be ${voLang === 'ID' ? 'Bahasa Indonesia ONLY (natural conversational Indonesian; use "selfie" instead of stiff "swafoto", NEVER end a line on a dangling preposition like "di antara" / "dari balik", and NEVER write camera/blocking stage directions like "Kamera menyorot..." or "Vlogger berjalan..." inside voiceover lines!)' : 'English ONLY (pure spoken words only, zero camera/stage directions)'}.
   - TOTAL SPOKEN WORDS across both lines MUST BE 15 WORDS OR FEWER (4-7 words per line, natural ~2.0 words/sec pacing with final panel landing buffer so VO never cuts off abruptly).
   - CRITICAL: NEVER include panel numbers ("Panel 1", "Panel 1-2"), timestamps ("detik 0-2", "${voWindows[0]}"), or structural labels ("Hook:", "Klimaks:") inside voiceover.lines or timeline[].audio!
   - Also include the spoken voiceover cue in the corresponding timeline[].audio prefixed with language (e.g., ${voLang === 'ID' ? '"SFX (-8 dB ducked): ... | VO (-14 LUFS Bahasa Indonesia): \\"...\\""' : '"SFX (-8 dB ducked): ... | VO (-14 LUFS English): \\"...\\""'}) — use off-camera VO without lip-sync on back-turned, hiding, overhead-hands, or macro product shots.
   - Voiceover covers only about 50% runtime (${(totalDurationSeconds * 0.5).toFixed(1)}s of speech out of ${totalDurationSeconds}s) at -14 LUFS vocal headroom (-3 dBTP peak ceiling, zero clipping) with ambient SFX ducked -8 dB.`
     : `- VOICEOVER DISABLED (Visual & SFX Only): Set "audio_design.voiceover.lines": [], "language": "None (Visual & SFX only)", and keep "timeline[].audio" strictly SFX & music only (NO "VO:" spoken lines).`}
5. Timeline: Exactly 9 slots: ${timelineSlots.map((s) => `"${s}"`).join(', ')}.${pilotRuleLine}
${isPilotCategory ? '8' : '7'}. JSON Schema: You must return a single JSON object with this exact shape:
{
  "plan_summary": {
    "visual_style": "${selectedStyle.name}",
    "project_type": "${isAd ? 'Product ad / commercial' : 'Movie / drama / animated clip'}",
    "aspect_ratio": "${validAspectRatio}",
    "camera_mode": "${resolvedMcpCameraMode}",
    "voiceover_language": "${includeVo ? (voLang === 'ID' ? 'Bahasa Indonesia (ID)' : 'English (EN)') : 'None (Visual & SFX only)'}",
    "ringkasan_storyboard_id": "Ringkasan jelas dalam Bahasa Indonesia tentang alur 9 panel & interaksi visual agar user memahami storyboard",
    "anchor_identity": "..."
  },
  "image_json": {
    "task": "9-panel storyboard grid, single image",
    "style": "${selectedStyle.name}",
    "aspect_ratio": "${validAspectRatio}",
    "grid_layout": {
      "total_panels": 9,
      "rows": 3,
      "columns": 3,
      "reading_order": "left to right, top to bottom, panels numbered 1-9",
      "panel_borders": "thin clean white gutters separating every panel",
      "panel_numbers": "small clear number badge in top-left corner of each panel"
    },
    "global_consistency": {
      "anchor_description": "...",
      "color_palette": "...",
      "lighting": "...",
      "environment": "..."${productAdDir.kodeBlok1PrecisionRules ? `,
      "pixel_exact_lock": ${JSON.stringify(productAdDir.kodeBlok1PrecisionRules.pixel_exact_lock)},
      "anti_obstruction_label_bpom_logo": ${JSON.stringify(productAdDir.kodeBlok1PrecisionRules.anti_obstruction_label_bpom_logo)},
      "real_world_physical_scale": ${JSON.stringify(productAdDir.kodeBlok1PrecisionRules.real_world_physical_scale)}${productAdDir.styleProductCalibration?.kodeBlok1Rule ? `,
      "style_product_calibration": ${JSON.stringify(productAdDir.styleProductCalibration.kodeBlok1Rule)}` : ''}` : ''}
    },
    "on_screen_text": {
      "rule": "${onScreenTextRule}",
      "placements": ${onScreenTextPlacements}
    },
    "ingredients_references": ${JSON.stringify(effectiveIngredientsRefs)},
    "panels": [
      { "panel": 1, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 2, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 3, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 4, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 5, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 6, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 7, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 8, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 9, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." }
    ],
    "negative_prompt": "${finalImageNegative}"
  },
  "video_json": {
    "task": "image-to-video, single continuous ${totalDurationSeconds}-second video built from the 9-panel storyboard grid, panels become sequential scenes",
    "source_image": "the generated 9-panel storyboard grid",
    "style": "${selectedStyle.name}",
    "aspect_ratio": "${validAspectRatio}",
    "duration_seconds": ${totalDurationSeconds},
    "ingredients_references": ${JSON.stringify(effectiveIngredientsRefs)},
    "on_screen_text": {
      "rule": "same minimal placements as the image JSON",
      "placements": []
    },
    "timeline": [
${timelineSlots
  .map(
    (slot, idx) =>
      `      { "frame_ref": "panel ${idx + 1}", "time": "${slot}", "action": "...", "camera_move": "...", "motion_intensity": "${idx === 0 ? (categoryId === 'scenic-aesthetic' ? 'low' : 'low/medium/high') : '...'}", "transition_to_next": "${idx === 8 ? 'end' : idx === 0 ? (categoryId === 'scenic-aesthetic' ? 'soft cross-dissolve with continuous slow push-in' : 'cut/match-cut') : '...'}", "audio": "..." }`
  )
  .join(',\n')}
    ],
    "audio_design": {
      "music_mood": "...",
      "sfx_layers": "...",
      "voiceover": {
        "language": "${includeVo ? (voLang === 'ID' ? 'Bahasa Indonesia (Indonesian ONLY — native Indonesian speaker, do NOT speak English)' : 'English (English ONLY)') : 'None (Visual & SFX only)'}",
        "lines": ${includeVo
          ? `[
          { "time": "${voWindows[0]}", "line": "..." },
          { "time": "${voWindows[1]}", "line": "..." }
        ]`
          : `[]`}
      }
    },
    "consistency_lock": "...",
    "negative_prompt": "${finalVideoNegative}"
  },
  "self_validation": {
    "panel_count_check": "9 of 9 panels present",
    "anchor_verbatim_check": "passed",
    "video_duration_check": "${totalDurationSeconds.toFixed(1)} seconds exact",
    "voiceover_word_count": "N words (<= 15 words limit)",
    "aspect_ratio_match": "${validAspectRatio}"
  },
  "panel_voiceovers": ${
    includeVo
      ? `[
    "Spoken voiceover/dialogue for Panel 1 in ${voLang === 'ID' ? 'natural Bahasa Indonesia' : 'natural English'} (5-12 words, pure spoken words only, NO stage directions — used when creator generates standalone per-panel clips for longer stories)",
    "Spoken line for Panel 2...",
    "Spoken line for Panel 3...",
    "Spoken line for Panel 4...",
    "Spoken line for Panel 5...",
    "Spoken line for Panel 6...",
    "Spoken line for Panel 7...",
    "Spoken line for Panel 8...",
    "Spoken closing line for Panel 9..."
  ]`
      : `[]`
  }${pilotPublishingSchema}
}`;

    const unifiedStoryBriefBlock = buildUserPrimaryBriefDirective({
      userBrief: premise || idea || activePremise,
      categoryId: categoryId || 'relatable-animated',
      subcategoryId,
      subcatName,
      subcatDescription,
      tropeArchetype,
      cliffhangerStyle,
      cameraMode: resolvedMcpCameraMode,
      visualStyle: selectedStyle.name,
      stage: 'storyboard',
      ideaCount: 1,
    });

    const userPrompt = `Generate a complete FlowStoryboard-Pro 9-panel production package:
${unifiedStoryBriefBlock}

Project Type: ${isAd ? 'Product Advertisement / Commercial' : storyArchetype === 'how_to' ? 'How-To / Tutorial / Demonstration' : storyArchetype === 'thought_experiment' ? 'Educational Thought Experiment / What-If / Science Communication' : 'Cinematic Story / Drama / Animated Clip'}
Content Archetype: ${storyArchetype}
Target Duration: ${totalDurationSeconds} seconds (EXACT panel time slots: ${timelineSlots.join(', ')}; voiceover windows: ${voWindows.join(', ')})
Title / Product: ${activeTitle}
Idea / Premise: ${activePremise}${subcatName ? `\nSelected Specific Theme / Subcategory: ${subcatName}${subcatDescription ? ` (${subcatDescription})` : ''}` : ''}
Visual Style: ${selectedStyle.name} (${mergedPromptKeywords})
Aspect Ratio: ${validAspectRatio}
Camera & Interaction Mode: ${resolvedMcpCameraMode}
Execution Language: 100% PURE ENGLISH for image_json & video_json visual descriptions; Bahasa Indonesia for plan_summary.ringkasan_storyboard_id
Voiceover Language: ${includeVo ? (voLang === 'ID' ? 'Bahasa Indonesia' : 'English') : 'NONE (Visual & SFX only — do NOT generate spoken voiceover)'}
${productAdDir.anchorHint ? `Product Ad Anchor Hint: ${productAdDir.anchorHint}` : characterAnchorDir.anchorHint ? `Character Anchor Hint (Non-Commercial): ${characterAnchorDir.anchorHint}` : ''}
${characters ? `Characters / Identities: ${characters}` : ''}
${categoryId ? `Category ID: ${categoryId}` : ''}`;

    const visionAttachments = [];
    if (primaryProductImg) {
      visionAttachments.push({ label: 'IMAGE_B (Product Photo — Wajib dianalisis detail bentuk, warna, label, brand & kemasan)', url: primaryProductImg });
    }
    if (primaryModelImg) {
      visionAttachments.push({ label: 'IMAGE_A (Model Photo — Wajib dianalisis wajah, rambut, usia & penampilan konsisten)', url: primaryModelImg });
    }

    const hasVisionImages = visionAttachments.length > 0;
    // Unified Credit Mode: Reference + Model / Visual Render Bundle ON = 15 Credits; OFF = 3 Credits across ALL 31 categories
    const isReferenceBundleActive = Boolean(useReferenceBundle || renderImage || hasVisionImages);
    const storyboardCreditCost = isReferenceBundleActive ? STORYBOARD_BUNDLE_CREDIT_COST : 3;

    if (!auth.isByok && !auth.isDemo && !auth.isAdmin && Number(auth.credits || 0) < storyboardCreditCost) {
      return res.status(402).json({
        success: false,
        error: 'INSUFFICIENT_CREDITS',
        message: `Saldo kredit tidak mencukupi. Dibutuhkan ${storyboardCreditCost} Kredit (${
          isReferenceBundleActive
            ? 'Mode Foto Referensi + Model / Render Visual = 15 Kredit'
            : 'Mode Storyboard JSON = 3 Kredit'
        }).`,
        requiredCredits: storyboardCreditCost,
        currentBalance: Number(auth.credits || 0),
      });
    }

    const finalUserContent = hasVisionImages
      ? [
          {
            type: 'text',
            text: `${userPrompt}\n\nATTACHED VISUAL REFERENCES (${visionAttachments.map((v) => v.label).join('; ')}):\nAnalyze the attached photo(s) visually and transcribe exact product/brand name, dominant hex colors, packaging shape, label text, and model appearance verbatim into ingredients_references and all 9 panels.`,
          },
          ...visionAttachments.map((v) => ({ type: 'image_url', image_url: { url: v.url, detail: 'high' } })),
        ]
      : userPrompt;

    try {
      const llmConfig = llmConfigForStory || (await fetchLlmConfig(supabase));
      const activeStoryModel = resolveOpenAIModel(llmConfig.defaultModel);
      let rawStoryContent = '';
      let storyUsageMetrics = null;

      if (resolveLlmProviderFromModel(activeStoryModel) === 'gemini' || String(openAiKey).trim().startsWith('AIza')) {
        const storyTemp = hasVisionImages ? (llmConfig.visionTemperature ?? 0.15) : (llmConfig.temperature ?? 0.7);
        let gemRes = await callGeminiGenerateContent({
          model: activeStoryModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: finalUserContent },
          ],
          temperature: storyTemp,
          jsonMode: true,
          apiKey: openAiKey,
        });
        if (
          !gemRes.ok &&
          !auth.isByok &&
          String(platformCtx.source).startsWith('admin_') &&
          platformCtx.fallbackApiKey &&
          isPlatformKeyAuthFailure(gemRes.status, gemRes.rawErrorMessage || gemRes.error)
        ) {
          gemRes = await callGeminiGenerateContent({
            model: activeStoryModel,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: finalUserContent },
            ],
            temperature: storyTemp,
            jsonMode: true,
            apiKey: platformCtx.fallbackApiKey,
          });
        }
        if (!gemRes.ok) {
          return res.status(gemRes.status || 502).json({ success: false, error: gemRes.error || 'Gemini error' });
        }
        rawStoryContent = gemRes.content;
      } else {
        const storyCacheKey = buildOpenAIPromptCacheKey({
          scope: 'mcp_story',
          archetype: storyArchetype,
          categoryId: categoryId || 'general',
          variant: isAd ? 'ad9' : 'cin9',
          isByok: Boolean(auth.isByok),
          apiKey: openAiKey,
          llmConfig,
        });

        const buildChatPayload = (targetModelId, includeCacheKey = true, includeVerbosity = true) => {
          const samplingParams = buildLlmSamplingParams({
            model: targetModelId,
            temperature: llmConfig.temperature ?? 0.7,
            hasVisionImages,
            llmConfig,
            apiSurface: 'chat',
          });
          return {
            model: targetModelId,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: finalUserContent },
            ],
            response_format: { type: 'json_object' },
            ...samplingParams,
            ...(includeVerbosity && (targetModelId.startsWith('gpt-6.') || targetModelId.startsWith('gpt-5.'))
              ? { verbosity: 'low' }
              : {}),
            ...(includeCacheKey && storyCacheKey ? { prompt_cache_key: storyCacheKey } : {}),
          };
        };

        const sendStoryReq = (bodyObj, keyOverride = openAiKey) =>
          fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${keyOverride}`,
            },
            body: JSON.stringify(bodyObj),
          });

        let activeStoryBody = buildChatPayload(activeStoryModel, true, true);
        let response = await sendStoryReq(activeStoryBody, openAiKey);
        let json = await response.json().catch(() => ({}));
        if (
          !response.ok &&
          ((storyCacheKey && shouldRetryWithoutPromptCacheKey(response.status, json?.error?.message)) ||
            (response.status === 400 && /verbosity/i.test(String(json?.error?.message || ''))))
        ) {
          const keepCacheKey = !(storyCacheKey && shouldRetryWithoutPromptCacheKey(response.status, json?.error?.message));
          const keepVerbosity = !(response.status === 400 && /verbosity/i.test(String(json?.error?.message || '')));
          activeStoryBody = buildChatPayload(activeStoryModel, keepCacheKey, keepVerbosity);
          response = await sendStoryReq(activeStoryBody, openAiKey);
          json = await response.json().catch(() => ({}));
        }
        if (
          !response.ok &&
          !auth.isByok &&
          String(platformCtx.source).startsWith('admin_') &&
          platformCtx.fallbackApiKey &&
          isPlatformKeyAuthFailure(response.status, json?.error?.message)
        ) {
          response = await sendStoryReq(activeStoryBody, platformCtx.fallbackApiKey);
          json = await response.json().catch(() => ({}));
        }
        if (!response.ok) {
          return res.status(response.status).json({ success: false, error: json.error?.message || 'OpenAI error' });
        }
        rawStoryContent = json.choices?.[0]?.message?.content;
        storyUsageMetrics = json.usage || null;
      }

      let parsed;
      try {
        const raw = rawStoryContent;
        parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        return res.status(500).json({ success: false, error: 'PARSE_ERROR', message: 'Respons AI tidak valid, coba lagi.' });
      }

      // Format legacy panels compatibility for existing clients & enforce clean/silent VO policy + exact duration + canonical validator sync
      const rawImageJson = parsed.image_json || {};
      const rawVideoJson = parsed.video_json || {};
      if (productAdDir.kodeBlok1PrecisionRules) {
        rawImageJson.global_consistency = {
          ...(rawImageJson.global_consistency && typeof rawImageJson.global_consistency === 'object' ? rawImageJson.global_consistency : {}),
          pixel_exact_lock: rawImageJson.global_consistency?.pixel_exact_lock || productAdDir.kodeBlok1PrecisionRules.pixel_exact_lock,
          anti_obstruction_label_bpom_logo:
            rawImageJson.global_consistency?.anti_obstruction_label_bpom_logo ||
            productAdDir.kodeBlok1PrecisionRules.anti_obstruction_label_bpom_logo,
          real_world_physical_scale:
            rawImageJson.global_consistency?.real_world_physical_scale ||
            productAdDir.kodeBlok1PrecisionRules.real_world_physical_scale,
          ...(productAdDir.styleProductCalibration?.kodeBlok1Rule
            ? {
                style_product_calibration:
                  rawImageJson.global_consistency?.style_product_calibration ||
                  productAdDir.styleProductCalibration.kodeBlok1Rule,
              }
            : {}),
        };
      }
      if (effectiveIngredientsRefs.length > 0) {
        if (!Array.isArray(rawImageJson.ingredients_references) || rawImageJson.ingredients_references.length === 0) {
          rawImageJson.ingredients_references = effectiveIngredientsRefs;
        }
      }
      rawVideoJson.duration_seconds = totalDurationSeconds;
      rawVideoJson.task = `image-to-video, single continuous ${totalDurationSeconds}-second video built from the 9-panel storyboard grid, panels become sequential scenes`;
      if (Array.isArray(rawVideoJson.timeline)) {
        rawVideoJson.timeline = rawVideoJson.timeline.map((t, idx) => ({
          ...t,
          frame_ref: t?.frame_ref || `panel ${idx + 1}`,
          time: timelineSlots[idx] || t?.time,
        }));
      }
      if (!isAd && rawImageJson.on_screen_text) {
        rawImageJson.on_screen_text.placements = [];
      }
      if (!includeVo) {
        if (Array.isArray(rawVideoJson.timeline)) {
          rawVideoJson.timeline = rawVideoJson.timeline.map((t) => ({
            ...t,
            audio:
              String(t?.audio || '')
                .replace(/\|\s*VO\s*:.*$/i, '')
                .replace(/VO\s*:\s*["']?[^|]*["']?/i, '')
                .trim() || 'SFX: Tactile Foley & ambient environment sound (no spoken voiceover)',
          }));
        }
        if (rawVideoJson.audio_design?.voiceover) {
          rawVideoJson.audio_design.voiceover.language = 'None (Visual & SFX only)';
          rawVideoJson.audio_design.voiceover.lines = [];
        }
      } else if (rawVideoJson.audio_design?.voiceover) {
        if (Array.isArray(rawVideoJson.audio_design.voiceover.lines)) {
          rawVideoJson.audio_design.voiceover.lines = rawVideoJson.audio_design.voiceover.lines
            .map((l, idx) => {
              const rawLine = String(l?.line || '').trim();
              const candidate = isStageDirectionNotDialogue(rawLine)
                ? extractQuotedDialogueOrNull(rawLine) || ''
                : rawLine;
              return {
                ...l,
                time: voWindows[idx] || l?.time,
                line: sanitizeVoiceoverLine(candidate, 8) || '',
              };
            })
            .filter((l) => Boolean(l.line));
        }
      }

      // Deterministically lock anchor_description verbatim across all 9 panels, consistency_lock, and 9 timeline actions
      const syncedRawVideoJson = synchronizeVideoJsonDuration(rawVideoJson, totalDurationSeconds, 9);
      const canonicalSynced = canonicalizeStoryboardPair({
        image_json: rawImageJson,
        video_json: syncedRawVideoJson,
        style_code: resolvedStyleCode,
        style_description: selectedStyle.description || mergedPromptKeywords,
        voiceover_language: includeVo ? voLang : 'NONE',
        include_voiceover: includeVo,
        panel_durations: activeTimeline.panel_durations,
        voiceover_windows: voWindows,
        category_id: categoryId || '',
      });
      const imageJson = canonicalSynced.image_json;
      const videoJson = canonicalSynced.video_json;
      const deterministicValidation = validateStoryboard({
        image_json: imageJson,
        video_json: videoJson,
        style_code: canonicalSynced.style_code,
        voiceover_language: canonicalSynced.voiceover_language,
        include_voiceover: includeVo,
        voice_profile: canonicalSynced.voice_profile,
        project_type: isAd ? 'ad' : 'cinematic',
        panel_durations: canonicalSynced.panel_durations,
        voiceover_windows: canonicalSynced.voiceover_windows,
      });
      if (parsed.self_validation && typeof parsed.self_validation === 'object') {
        parsed.self_validation.video_duration_check = `${totalDurationSeconds.toFixed(1)} seconds exact`;
        parsed.self_validation.anchor_verbatim_check = deterministicValidation.valid ? 'passed (100% verbatim across 9 panels & timeline)' : 'checked';
        parsed.self_validation.validator_summary = deterministicValidation.summary;
      }
      const sanitizedPanelVoiceovers = !includeVo
        ? []
        : Array.from({ length: 9 }, (_, idx) => {
            const rawCandidate = Array.isArray(parsed.panel_voiceovers)
              ? String(parsed.panel_voiceovers[idx] || '').trim()
              : '';
            if (!rawCandidate) return '';
            const cleaned = isStageDirectionNotDialogue(rawCandidate)
              ? extractQuotedDialogueOrNull(rawCandidate) || ''
              : rawCandidate;
            return sanitizeVoiceoverLine(cleaned, 14) || '';
          });

      const panels = (imageJson.panels || []).map((p, idx) => {
        const timelineSlot = videoJson.timeline?.[idx] || {};
        const perPanelVo = !includeVo
          ? '—'
          : sanitizedPanelVoiceovers[idx] ||
            (idx === 1
              ? videoJson.audio_design?.voiceover?.lines?.[0]?.line || '—'
              : idx === 6
                ? videoJson.audio_design?.voiceover?.lines?.[1]?.line || '—'
                : '—');
        return {
          panelNumber: p.panel || idx + 1,
          timing: timelineSlot.time || `${(idx * 1.1).toFixed(1)}s - ${((idx + 1) * 1.1).toFixed(1)}s`,
          shotType: p.shot_type || 'Medium Shot',
          cameraMovement: p.camera || timelineSlot.camera_move || 'Static',
          sceneDescription: p.description || '',
          imagePrompt: `${mergedPromptKeywords}, ${p.description || ''}`,
          videoPrompt: timelineSlot.action || p.description || '',
          dialogue: '—',
          voiceover: perPanelVo,
          soundEffect: timelineSlot.audio || 'Ambient room tone',
        };
      });

      const legacyStoryboard = {
        projectTitle: activeTitle,
        characterAnchor: imageJson.global_consistency?.anchor_description || '',
        visualStyle: selectedStyle.name,
        totalPanels: 9,
        panels,
      };

      const clipBundle = buildPerClipVideoPrompts(
        { imageJson, videoJson, panelVoiceovers: sanitizedPanelVoiceovers, categoryId },
        {
          visualStyle: selectedStyle.name,
          aspectRatio: validAspectRatio,
          targetModel,
          characterAnchor: legacyStoryboard.characterAnchor,
          categoryId,
          voiceoverLanguage: includeVo ? voLang : 'NONE',
          panelVoiceovers: sanitizedPanelVoiceovers,
        }
      );
      const autoClipSegSpec = computeAutoClipSegmentationSpec(totalDurationSeconds, targetModel);
      const continuousClipSegments = autoClipSegSpec.shouldSegment
        ? buildContinuousClipSegmentsPack({
            scenes: panels.map((p, idx) => ({
              sceneNumber: p.panelNumber,
              beatTitle: videoJson.timeline?.[idx]?.frame_ref || p.shotType,
              summary: p.sceneDescription,
              englishSetting: imageJson.global_consistency?.environment || '',
              englishAction: p.videoPrompt,
              cameraMove: p.cameraMovement,
              dialogue: p.voiceover !== '—' ? p.voiceover : '',
              soundEffect: p.soundEffect,
            })),
            characters: legacyStoryboard.characterAnchor
              ? [{ name: 'Main Subject', englishAnchor: legacyStoryboard.characterAnchor }]
              : [],
            worldBible: { englishEnvironment: imageJson.global_consistency?.environment || '' },
            aspectRatio: validAspectRatio,
            totalSeconds: totalDurationSeconds,
            categoryId,
            culturalStylePreset,
            visualStyleKeywords: mergedPromptKeywords,
            targetModel,
            includeVoiceover: includeVo,
            dialogueMode: effectiveDialogueMode,
            hasModelImg: Boolean(primaryModelImg),
            hasProductImg: Boolean(primaryProductImg),
            productBrandName: brandName || productName || '',
            panelCount: panels.length,
          })
        : null;

      // Optional Simultaneous Storyboard Grid Image Render inside the 15-Credit Bundle when `renderImage: true`
      let renderedStoryboardImage = null;
      if (renderImage && (auth.isPro || auth.isByok || auth.isAdmin)) {
        const imageCtx = useGeminiStory
          ? await resolvePlatformGeminiKey({ supabaseClient: supabase })
          : await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'image' });
        const imageOpenAiKey = auth.isByok && customApiKey ? customApiKey : imageCtx.apiKey || openAiKey;
        const renderOut = await renderStoryboardGridImage({
          imagePromptJson: imageJson,
          scenes: panels.map((p) => ({
            sceneNumber: p.panelNumber,
            summary: p.sceneDescription,
            dialogue: p.voiceover !== '—' ? p.voiceover : '',
          })),
          categoryId,
          aspectRatio: validAspectRatio,
          quality: 'medium',
          modelImage: primaryModelImg,
          productImage: primaryProductImg,
          referenceLockMode: resolvedLockMode,
          productBrandName: brandName || productName || '',
          timeTravelLocationId: categoryId === 'time-travel' ? rawStoryTimeTravelLoc : '',
          llmConfig,
          apiKey: imageOpenAiKey,
        });
        if (renderOut.ok) {
          renderedStoryboardImage = {
            imageDataUrl: renderOut.imageDataUrl,
            size: renderOut.size,
            panelCount: renderOut.panelCount,
            aiImageToolApplied: renderOut.aiImageToolApplied,
          };
        }
      }

      // Deduct 3 credits (Toggle OFF: JSON-only across all 31 categories) or 15 credits (Toggle ON: Reference+Model + Visual Bundle)
      if (auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin) {
        const chargeRes = await deductGatewayCredits(
          auth.user.id,
          storyboardCreditCost,
          'generate_storyboard',
          isReferenceBundleActive
            ? 'Penggunaan FlowStoryboard Pro (Bundel Foto Referensi+Model / Render Visual 15 Kredit) via MCP/API'
            : 'Penggunaan FlowStoryboard Pro (Prompt JSON 3 Kredit) via MCP/API'
        );
        if (!chargeRes.ok) {
          return res.status(402).json({
            success: false,
            error: 'CREDIT_CHARGE_FAILED',
            message: 'Pemotongan kredit storyboard tidak dapat dikonfirmasi. Periksa saldo kredit Anda.',
          });
        }
      }

      const rawPub = parsed.publishing_pack || parsed.publishingPack;
      const fallbackPub = isPilotCategory
        ? buildPublishingPackFallback(
            { title: activeTitle, hook: activePremise, categoryId },
            panels.map((p) => ({ beatTitle: p.shotType })),
            voLang === 'EN' ? 'english' : 'indonesian'
          )
        : undefined;
      const publishingPack = isPilotCategory
        ? {
            viralTitle: rawPub?.viral_title || rawPub?.viralTitle || fallbackPub?.viralTitle || activeTitle,
            hookOverlay3s: rawPub?.hook_overlay_3s || rawPub?.hookOverlay3s || fallbackPub?.hookOverlay3s || '',
            caption: rawPub?.caption || fallbackPub?.caption || '',
            hashtags: Array.isArray(rawPub?.hashtags) && rawPub.hashtags.length ? rawPub.hashtags : (fallbackPub?.hashtags || []),
            loopCue: rawPub?.loop_cue || rawPub?.loopCue || fallbackPub?.loopCue || '',
          }
        : undefined;

      return res.status(200).json({
        success: true,
        flowstoryboard: {
          planSummary: parsed.plan_summary || {},
          imageJson,
          videoJson,
          ...(productAdDir.outfit3QuarterView ? { outfit3QuarterView: productAdDir.outfit3QuarterView } : {}),
          ...(renderedStoryboardImage ? { renderedStoryboardImage } : {}),
          panelVoiceovers: sanitizedPanelVoiceovers,
          panelPrompts: clipBundle.panelPrompts,
          clipPrompts: clipBundle.clipPrompts,
          copyAllImagePrompts: clipBundle.copyAllImagePrompts,
          copyAllVideoPrompts: clipBundle.copyAllVideoPrompts,
          ...(continuousClipSegments ? { continuousClipSegments } : {}),
          ...(publishingPack ? { publishingPack } : {}),
          selfValidation: parsed.self_validation || {},
        },
        storyboard: legacyStoryboard,
        meta: {
          visualStyle: selectedStyle.name,
          aspectRatio: validAspectRatio,
          duration: `${totalDurationSeconds}s`,
          panelDurations: activeTimeline.panel_durations,
          voiceoverLanguage: includeVo ? voLang : 'NONE',
          projectType,
          targetModel,
          subcategoryId: subcategoryId || '',
          subcatName: subcatName || '',
          tropeArchetype: tropeArchetype || 'auto',
          cliffhangerStyle: cliffhangerStyle || 'auto',
          dialogueMode: effectiveDialogueMode,
          referenceLockMode: resolvedLockMode,
          ...(storyTimeTravelPreset ? { timeTravelLocationId: storyTimeTravelPreset.id } : {}),
          referenceBundleActive: isReferenceBundleActive,
          includeModel: productAdDir.useModel,
          modelId: productAdDir.activeModel?.id || modelId || (productAdDir.useModel ? 'custom_or_auto' : 'none'),
          visionApiUsed: hasVisionImages,
          imageRendered: Boolean(renderedStoryboardImage),
          tokenUsage: extractOpenAIUsageWithCacheMetrics(storyUsageMetrics),
          creditsCharged: auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin ? storyboardCreditCost : 0,
          tier: auth.plan || (auth.isPro ? 'pro' : 'free'),
        },
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // ── Default / Status ──────────────────────────────────────────────────────
  return res.status(200).json({
    name: 'Fixprom AI Tools Gateway',
    version: '1.3.0',
    description: 'Public API for Fixprom Creative Engine, ChatGPT Actions, and Model Context Protocol (MCP) clients.',
    website: 'https://fixprom.com',
    pricing: 'https://fixprom.com/#/pricing',
    creditModes: {
      storyboardJsonOnly: 3,
      storyboardWithReferenceModelAndImageBundle: 15,
      viralIdeasPerConcept: 1,
    },
    tools: [
      { name: 'list_categories', description: 'Ambil daftar 31 kategori konten viral realistis Fixprom sebagai dasar pembuatan storyboard' },
      { name: 'list_visual_styles', description: 'Ambil daftar 26 gaya visual sinematik resmi Fixprom (01–26)' },
      { name: 'list_time_travel_locations', description: 'Ambil daftar lokasi riset sejarah Nusantara, folklore Indonesia, & masa depan khusus kategori time-travel' },
      { name: 'list_models', description: 'Ambil daftar 9 AI Model Gallery untuk Product Advertisement WITH Model' },
      { name: 'recommend_models', description: 'Rekomendasikan 3 model AI terbaik berdasarkan kategori produk & brand vibe' },
      { name: 'generate_viral_ideas', description: 'Generate 1–5 konsep ide video viral realistis berbasis riset perilaku manusia beserta skor AI viralMetrics (1 ide = 1 kredit)' },
      { name: 'generate_storyboard', description: 'Generate storyboard lengkap (3 Kredit mode JSON di semua kategori, atau 15 Kredit mode Foto Referensi+Model + Render Visual)' },
      { name: 'render_storyboard_image', description: 'Render langsung gambar grid visual storyboard dengan ekspresi dialog natural & kunci wajah IMAGE_A (15 Kredit)' },
    ],
  });
}
