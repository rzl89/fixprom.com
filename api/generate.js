/**
 * Vercel Serverless Function — Secure AI Gateway
 * Protected backend endpoint: reads process.env.OPENAI_API_KEY securely.
 * Default Model: gpt-6.1-terra (with resilient automatic fallback)
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { applyRestrictedCors, getSigningSecret } from '../src/lib/flowstoryboard/security.mjs';
import {
  resolveStyleSpec,
} from '../src/lib/flowstoryboard/kids-animation-prompt.mjs';
import {
  fetchPromptEngineOverrides,
  VIRAL_ENGAGEMENT_RUBRIC_V3,
  resolveEffectiveEnginePrompts,
  buildLiveTrendDirectiveForCategory,
  fetchActiveTrendRadarForPromptEngine,
} from '../src/lib/flowstoryboard/prompt-engine-registry.mjs';
import {
  DEFAULT_CATEGORY_PROMPTS,
  SILENT_BY_DEFAULT_CATEGORIES,
  getCategoryNegativePrompt,
  normalizeCameraMode,
  buildCameraModeDirective,
} from '../src/lib/flowstoryboard/category-defaults.mjs';
import {
  isSafeVisionImageSource,
} from '../src/lib/flowstoryboard/ai-vision.mjs';
import {
  normalizeReferenceLockMode,
  buildVisionIdeasDirective,
  buildVisionStoryDirective,
  synchronizeReferenceLocksOnPackage,
} from '../src/lib/flowstoryboard/category-media-rules.mjs';
import {
  FASHION_3QV_CREDIT_COSTS,
  generateFashion3QuarterViewImage,
} from '../src/lib/flowstoryboard/fashion-studio.mjs';
import {
  PACKSHOT_CREDIT_COSTS,
  generatePackshotImage,
  inspectPackshotWithVisionQa,
} from '../src/lib/flowstoryboard/packshot-studio.mjs';
import {
  fetchLlmConfig,
  buildLlmSamplingParams,
} from '../src/lib/flowstoryboard/llm-config.mjs';
import {
  fetchGalleryModels,
} from '../src/lib/flowstoryboard/product-ad-models.mjs';
import {
  NANO_BANANA_CREDIT_COSTS,
  generateNanoBananaImage,
} from '../src/lib/flowstoryboard/nano-banana-engine.mjs';
import {
  IMAGE_TO_PROMPT_CREDIT_COSTS,
  checkDecoderRateLimit,
  normalizeDecoderInput,
  computeImageDataUrlSha256,
  findCachedImageDecode,
  decodeImageVisualLayers,
  fetchRecentUserDecodes,
} from '../src/lib/flowstoryboard/vision-prompt-decoder.mjs';
import {
  parseDurationSeconds,
  buildPanelTimelineSpec,
  synchronizeVideoJsonDuration,
  synchronizePlanSummaryDuration,
} from '../src/lib/flowstoryboard/video-duration.mjs';
import {
  buildCanonicalStoryboardSchemaPrompt,
  compileCanonicalStoryboardBlueprint,
} from '../src/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  STORYBOARD_BUNDLE_CREDIT_COST,
  STORYBOARD_RENDER_CREDIT_COSTS,
  generateStoryboardGridImage,
} from '../src/lib/flowstoryboard/storyboard-image-renderer.mjs';
import {
  buildTimeTravelLocationDirective,
} from '../src/data/time-travel-locations.mjs';
import {
  isEpisodicCategorySupported,
  normalizeEpisodicConfig,
  normalizeSeriesBible,
  buildEpisodicIdeasDirective,
  buildEpisodicStoryboardDirective,
} from '../src/lib/flowstoryboard/microdrama-series-engine.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

// Short-lived single-use HMAC pre-paid bundle tokens so the 15-credit Storyboard + Image bundle
// deducts exactly 15 credits once during `develop_story` and redeems `render_storyboard_image` cleanly.
const consumedBundleNonces = new Map();
const BUNDLE_TOKEN_TTL_MS = 4 * 60 * 1000;

const FREE_TRIAL_ALLOWED_CATEGORY_IDS = new Set([
  'time-travel',
  'stickman',
  'pov-experience',
]);
const FREE_TRIAL_MAX_DURATION_MS = 24 * 60 * 60 * 1000;

function getBundleSigningSecret() {
  return (
    getSigningSecret() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.OPENAI_API_KEY ||
    ''
  );
}

export function mintStoryboardBundleToken(userId) {
  const secret = getBundleSigningSecret();
  if (!secret || !userId) return undefined;
  const now = Date.now();
  for (const [nonceKey, exp] of consumedBundleNonces.entries()) {
    if (exp <= now) consumedBundleNonces.delete(nonceKey);
  }
  const nonce = crypto.randomBytes(12).toString('hex');
  const exp = now + BUNDLE_TOKEN_TTL_MS;
  const body = `${userId}.${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
  return `${body}.${sig}`;
}

export function verifyAndConsumeStoryboardBundleToken(token, expectedUserId) {
  if (typeof token !== 'string' || !token.trim() || !expectedUserId) return false;
  const secret = getBundleSigningSecret();
  if (!secret) return false;
  const parts = token.trim().split('.');
  if (parts.length !== 4) return false;
  const [userId, expStr, nonce, sigHex] = parts;
  if (userId !== expectedUserId) return false;
  const exp = Number(expStr);
  const now = Date.now();
  if (!Number.isFinite(exp) || now > exp) return false;
  if (consumedBundleNonces.has(nonce)) return false;

  const expectedSigHex = crypto
    .createHmac('sha256', secret)
    .update(`${userId}.${expStr}.${nonce}`)
    .digest('hex');
  if (sigHex.length !== expectedSigHex.length) return false;
  const ok = crypto.timingSafeEqual(
    Buffer.from(sigHex, 'utf8'),
    Buffer.from(expectedSigHex, 'utf8')
  );
  if (!ok) return false;
  consumedBundleNonces.set(nonce, exp);
  return true;
}

let cachedDisposableDomains = null;
function isDomainDisposable(domain) {
  if (!domain) return false;
  const cleanDomain = domain.toLowerCase().trim();
  if (
    /temp-?mail|disposable|throwaway|trash-?mail|10minute|burner|guerrilla|mailinator|yopmail|sharklaser|chuwel/i.test(
      cleanDomain
    )
  ) {
    return true;
  }
  if (!cachedDisposableDomains) {
    try {
      const jsonPath = path.join(process.cwd(), 'api', 'disposable-domains.json');
      if (fs.existsSync(jsonPath)) {
        const raw = fs.readFileSync(jsonPath, 'utf8');
        cachedDisposableDomains = new Set(JSON.parse(raw));
      } else {
        cachedDisposableDomains = new Set();
      }
    } catch {
      cachedDisposableDomains = new Set();
    }
  }
  return cachedDisposableDomains.has(cleanDomain);
}

export default async function handler(req, res) {
  // CORS Headers (restricted to Fixprom first-party & Vercel previews)
  res.setHeader('Access-Control-Allow-Credentials', true);
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Enforce authenticated Supabase user session before consuming OPENAI_API_KEY
  const bearerToken = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!bearerToken) {
    return res.status(401).json({
      error: 'AUTH_REQUIRED',
      message: 'Sesi login Fixprom wajib aktif untuk mengakses generator AI.',
    });
  }
  const userSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: authData, error: authErr } = await userSupabase.auth.getUser(bearerToken);
  if (authErr || !authData?.user) {
    return res.status(401).json({
      error: 'INVALID_SESSION',
      message: 'Sesi login Anda tidak valid atau telah berakhir. Silakan login ulang.',
    });
  }

  // Anti-Abuse: Block disposable / temporary emails (check verified JWT email + any body email)
  const candidateEmails = [
    authData.user?.email,
    req.body?.email,
    req.body?.payload?.userEmail,
  ].filter((e) => typeof e === 'string' && e.includes('@'));
  for (const candidateEmail of candidateEmails) {
    const domain = candidateEmail.trim().toLowerCase().split('@')[1];
    if (isDomainDisposable(domain)) {
      return res.status(403).json({
        error: 'DISPOSABLE_EMAIL_BLOCKED',
        message:
          'Alamat email sementara (disposable/temp email) tidak diizinkan. Silakan gunakan email resmi untuk mengklaim Free Trial.',
      });
    }
  }

  const rawCustomApiKey =
    typeof req.body?.customApiKey === 'string' ? req.body.customApiKey.trim() : '';
  const hasProvidedCustomKey = rawCustomApiKey.length > 20;
  let apiKey = hasProvidedCustomKey ? rawCustomApiKey : process.env.OPENAI_API_KEY;

  if (!apiKey || apiKey.trim().length < 5) {
    return res.status(500).json({
      error: 'OPENAI_API_KEY_MISSING',
      message: 'Server OpenAI API Key belum dikonfigurasi di Vercel Environment Variables.',
    });
  }

  // Model default: strictly follows Admin Panel llm_config.defaultModel (default: gpt-6.1-terra).
  // Stale client overrides (e.g. gpt-4o-mini) are ignored and no silent fallback is permitted.
  const { action, payload } = req.body || {};

  let requestLlmConfig = null;
  async function getRequestLlmConfig() {
    if (!requestLlmConfig) {
      const settingsSupabase = createClient(
        SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY
      );
      requestLlmConfig = await fetchLlmConfig(settingsSupabase);
    }
    return requestLlmConfig;
  }

  /**
   * Helper function to call OpenAI using Admin Panel defaultModel (no silent fallback)
   */
  async function callOpenAI(messages, temperature = 0.75, _ignoredClientModel = '', options = {}) {
    const llmConfig = await getRequestLlmConfig();
    const hasImageParts =
      typeof options.hasVisionImages === 'boolean'
        ? options.hasVisionImages
        : Array.isArray(messages) &&
          messages.some((m) => Array.isArray(m?.content) && m.content.some((p) => p?.type === 'image_url'));

    const activeModel = llmConfig.defaultModel || 'gpt-6.1-terra';
    const primarySampling = buildLlmSamplingParams({
      model: activeModel,
      temperature,
      hasVisionImages: hasImageParts,
      llmConfig,
      apiSurface: 'chat',
    });

    const requestBody = {
      model: activeModel,
      messages,
      response_format: { type: 'json_object' },
      ...primarySampling,
    };

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `OpenAI API returned status ${response.status}`);
    }

    const completion = await response.json();
    return {
      content: completion.choices?.[0]?.message?.content,
      modelUsed: activeModel,
      usage: completion.usage || {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      },
    };
  }

  try {
    // Shared credit authorization & atomic deduction helpers for all billable actions
    // Note: BYOK credit waiver is strictly limited to active Creator Pro / Studio Business / Admin accounts.
    let isUsingUserByokKey = false;

    async function requireAccountCredits(
      requiredCredits,
      featureLabel = 'Fixprom AI',
      requireProOnly = false,
      requestedCategoryId = ''
    ) {
      const userJwtSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${bearerToken}` } },
      });
      const authedSupabase = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
        : userJwtSupabase;

      const [{ data: profile, error: profErr }, adminRpcRes] = await Promise.all([
        authedSupabase
          .from('profiles')
          .select(
            'id, plan_tier, subscription_status, subscription_expires_at, trial_started_at, credits_balance, created_at'
          )
          .eq('id', authData.user.id)
          .maybeSingle(),
        userJwtSupabase.rpc('is_admin').then(
          (res) => res,
          () => ({ data: false })
        ),
      ]);

      if (profErr) {
        res.status(500).json({
          error: 'PROFILE_QUERY_ERROR',
          message: `Gagal memeriksa profil akun (${profErr.message}).`,
        });
        return null;
      }

      const isAdmin = Boolean(adminRpcRes?.data);

      if (!profile && !isAdmin) {
        res.status(403).json({
          error: 'PROFILE_NOT_FOUND',
          message: 'Profil akun tidak ditemukan. Silakan login ulang.',
        });
        return null;
      }

      const isPro =
        (profile?.plan_tier === 'pro' || profile?.plan_tier === 'studio') &&
        profile?.subscription_status !== 'expired' &&
        (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());

      // BYOK key waiver is honored ONLY for active Creator Pro / Studio Business / Admin
      const isByok = Boolean(hasProvidedCustomKey && (isPro || isAdmin));
      isUsingUserByokKey = isByok;
      if (hasProvidedCustomKey && !isByok) {
        // Free trial accounts cannot inject customApiKey to bypass Fixprom credit & category gates
        apiKey = process.env.OPENAI_API_KEY || '';
        if (!apiKey || apiKey.trim().length < 5) {
          res.status(403).json({
            error: 'PRO_REQUIRED_FOR_BYOK',
            message: 'Fitur BYOK Custom API Key khusus untuk pelanggan Creator Pro & Studio Business.',
          });
          return null;
        }
      }

      if (requireProOnly && !isPro && !isAdmin) {
        res.status(403).json({
          error: 'PRO_REQUIRED',
          message: `Fitur ${featureLabel} khusus untuk akun Creator Pro.`,
        });
        return null;
      }

      // Enforce 24-hour Free Trial expiry and 3-category trial sandbox server-side
      if (!isPro && !isAdmin) {
        const trialAnchorRaw = profile?.trial_started_at || profile?.created_at;
        const trialStartMs = trialAnchorRaw ? Date.parse(trialAnchorRaw) : 0;
        const isTrialWindowExpired =
          profile?.subscription_status === 'expired' ||
          (profile?.plan_tier === 'free' &&
            trialStartMs > 0 &&
            Date.now() - trialStartMs > FREE_TRIAL_MAX_DURATION_MS);

        if (isTrialWindowExpired) {
          res.status(402).json({
            error: 'TRIAL_EXPIRED',
            message:
              'Masa berlaku Free Trial 24 jam akun Anda telah berakhir. Silakan upgrade ke Creator Pro untuk melanjutkan.',
          });
          return null;
        }

        const cleanCatId = String(requestedCategoryId || '').trim();
        if (cleanCatId && !FREE_TRIAL_ALLOWED_CATEGORY_IDS.has(cleanCatId)) {
          res.status(403).json({
            error: 'CATEGORY_LOCKED_FOR_TRIAL',
            message:
              'Kategori ini khusus pelanggan Creator Pro & Studio Business. Akun Free Trial dapat mencoba kategori Perjalanan Waktu, Animasi Stickman, dan Pengalaman POV.',
          });
          return null;
        }
      }

      if (!isByok && !isAdmin) {
        const currentBalance = profile?.credits_balance ?? 0;
        if (currentBalance < requiredCredits) {
          res.status(402).json({
            error: 'INSUFFICIENT_CREDITS',
            message: `Saldo kredit tidak mencukupi. Dibutuhkan ${requiredCredits} Kredit untuk ${featureLabel}.`,
            requiredCredits,
            currentBalance,
          });
          return null;
        }
      }

      return {
        authedSupabase,
        profile,
        isAdmin,
        isPro,
        isByok,
        currentBalance: profile?.credits_balance ?? (isAdmin ? requiredCredits : 0),
      };
    }

    async function chargeAccountCredits(authCtx, requiredCredits, actionName, meta = {}) {
      if (!authCtx || authCtx.isByok) {
        return { newBalance: authCtx?.currentBalance, chargedCredits: 0 };
      }
      let newBalance = authCtx.currentBalance;
      let chargedCredits = 0;
      if (authCtx.profile && authCtx.currentBalance >= requiredCredits) {
        const { data: deductRes, error: deductErr } = await authCtx.authedSupabase.rpc('deduct_user_credits', {
          deduct_amount: requiredCredits,
          action_name: actionName,
          meta,
          target_user_id: authData.user.id,
        });
        if (!deductErr && deductRes?.success) {
          newBalance = deductRes.balance;
          chargedCredits = requiredCredits;
        }
      }
      return { newBalance, chargedCredits };
    }

    async function requireCreatorProCredits(requiredCredits, featureLabel = 'AI Creative Tools') {
      return requireAccountCredits(requiredCredits, `AI Creative Tools (${featureLabel})`, true);
    }

    async function chargeCreatorProCredits(authCtx, requiredCredits, actionName, meta = {}) {
      return chargeAccountCredits(authCtx, requiredCredits, actionName, meta);
    }

    if (action === 'test_connection') {
      if (!hasProvidedCustomKey) {
        const adminCtx = await requireAccountCredits(0, 'Test Connection', true);
        if (!adminCtx) return;
        if (!adminCtx.isAdmin) {
          return res.status(403).json({
            error: 'CUSTOM_API_KEY_REQUIRED',
            message: 'Sertakan customApiKey milik Anda sendiri untuk menguji koneksi BYOK.',
          });
        }
      } else {
        const proCtx = await requireCreatorProCredits(0, 'BYOK Connection Test');
        if (!proCtx) return;
      }
      const result = await callOpenAI(
        [
          { role: 'system', content: 'You are an AI assistant.' },
          { role: 'user', content: 'Reply with JSON: {"status": "ok", "message": "Connection verified"}' },
        ],
        0.5
      );
      return res.status(200).json({
        success: true,
        modelUsed: result.modelUsed,
        raw: JSON.parse(result.content),
      });
    }

    if (action === 'generate_ideas') {
      const {
        categoryName,
        categoryDescription,
        platform = 'TikTok',
        duration = '10s',
        visualStyle = 'cinematic_realistic',
        contextName: _contextName = 'Universal',
        targetMarket: _targetMarket = 'Indonesia',
        targetAudience = 'General digital audience',
        dialogLanguage = 'indonesian',
        dialogueMode = 'auto',
        cameraMode: rawCameraMode = 'auto',
        trendApproach: _trendApproach = 'trend_first',
        storyboardType = 'clip',
        productBrandName = '',
        additionalTheme,
        topic,
        count: rawCount = 1,
        temperature = 0.75,
        ideaMemory,
        assignedAngles = [],
        creativeEntropy,
        uiLanguage = 'id',
        creativeFramework,
        hookStyle,
        visualGuidance,
        globalGuidance,
        customDirective,
      } = payload || {};

      // ── CONTENT ARCHETYPE DETECTION ──────────────────────────────────────
      // Determine which of the 4 production engines to use based on category ID or category Name.
      let categoryId = payload?.categoryId || '';
      const catName = (payload?.categoryName || '').toLowerCase();
      if (!categoryId && catName) {
        if (catName.includes('bagaimana jika') || catName.includes('what if')) categoryId = 'what-if';
        else if (catName.includes('fakta') || catName.includes('edukatif') || catName.includes('curiosity')) categoryId = 'educational-facts';
        else if (catName.includes('misteri') || catName.includes('horror') || catName.includes('unexplained')) categoryId = 'mystery-horror';
        else if (catName.includes('anak') || catName.includes('kids')) categoryId = 'kids-animation';
        else if (catName.includes('masak') || catName.includes('cooking')) categoryId = 'howto-cooking';
        else if (catName.includes('diy') || catName.includes('kerajinan')) categoryId = 'howto-diy';
        else if (catName.includes('survival')) categoryId = 'howto-survival';
        else if (catName.includes('reparasi') || catName.includes('repair')) categoryId = 'howto-repair';
        else if (catName.includes('hacks') || catName.includes('rumah tangga')) categoryId = 'howto-home-hacks';
        else if (catName.includes('kebun') || catName.includes('gardening')) categoryId = 'howto-gardening';
        else if (catName.includes('outdoor')) categoryId = 'howto-outdoor';
        else if (catName.includes('sains') || catName.includes('science')) categoryId = 'howto-science';
        else if (catName.includes('seni') || catName.includes('art')) categoryId = 'howto-art';
        else if (catName.includes('produktivitas') || catName.includes('productivity')) categoryId = 'howto-productivity';
        else if (catName.includes('restorasi')) categoryId = 'satisfying-restoration';
        else if (catName.includes('afiliasi') || catName.includes('affiliate')) categoryId = 'affiliate-marketing';
        else if (catName.includes('produk') || catName.includes('product')) categoryId = 'product-story';
      }

      const maxIdeaCount = 5; // Match UI dropdown (1–5 ide)
      const defaultIdeaCount = 1;
      const count = Math.min(Math.max(Number(rawCount) || defaultIdeaCount, 1), maxIdeaCount);
      const effectiveTopic = (additionalTheme || topic || '').trim();
      const isProductAd = storyboardType === 'ad';

      const inputWordCount = String(effectiveTopic || '').trim().split(/\s+/).filter(Boolean).length;
      const extraIdeaCredits = inputWordCount > 1000 ? Math.ceil((inputWordCount - 1000) / 500) : 0;
      const requiredIdeaCredits = count + extraIdeaCredits;
      const adminSbForEngine = createClient(
        SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY
      );
      const [ideaAuthCtx, promptOverrides, activeTrendRadar] = await Promise.all([
        requireAccountCredits(requiredIdeaCredits, 'Generate Content Ideas', false, categoryId),
        fetchPromptEngineOverrides(adminSbForEngine),
        fetchActiveTrendRadarForPromptEngine(adminSbForEngine),
        getRequestLlmConfig(),
      ]);
      if (!ideaAuthCtx) return;

      const ARCHETYPE_MAP = {
        // Commercial (2)
        'product-story': 'commercial', 'affiliate-marketing': 'commercial',
        // How-To (11)
        'howto-cooking': 'how_to', 'howto-diy': 'how_to', 'howto-survival': 'how_to',
        'howto-repair': 'how_to', 'howto-home-hacks': 'how_to', 'howto-gardening': 'how_to',
        'howto-outdoor': 'how_to', 'howto-science': 'how_to', 'howto-art': 'how_to',
        'howto-productivity': 'how_to', 'satisfying-restoration': 'how_to',
        // Thought Experiment / Explanatory / Scenic (4)
        'what-if': 'thought_experiment', 'educational-facts': 'thought_experiment',
        'mystery-horror': 'thought_experiment', 'scenic-aesthetic': 'thought_experiment',
      };
      const rawArchetype = ARCHETYPE_MAP[categoryId] || 'storytelling';
      // Commercial ad format is strictly limited to commercial/product/affiliate categories (or ad-only calls with no category)
      const contentArchetype =
        rawArchetype === 'commercial' || (!categoryId && isProductAd)
          ? 'commercial'
          : rawArchetype;

      const resolvedCameraMode = normalizeCameraMode(rawCameraMode);
      const ideaStyleSpec = resolveStyleSpec(visualStyle || 'cinematic_realistic');
      const ideaTotalSec = parseDurationSeconds(duration, isProductAd ? 10 : 15);
      const midTwistWindowLabel =
        ideaTotalSec <= 6
          ? 'Detik 2-3'
          : ideaTotalSec <= 11
          ? 'Detik 4-6'
          : ideaTotalSec <= 18
          ? 'Detik 7-10'
          : `Detik ${Math.round(ideaTotalSec * 0.45)}-${Math.round(ideaTotalSec * 0.65)}`;
      const platformNorm = String(platform || 'tiktok').toLowerCase();
      const resolvedPlatformDescriptor =
        platformNorm.includes('multi_platform') || platformNorm.includes('16:9') || platformNorm.includes('widescreen')
          ? 'YouTube / Widescreen (16:9 Landscape — komposisi layar lebar horizontal)'
          : platformNorm.includes('facebook_reels') || platformNorm.includes('1:1') || platformNorm.includes('square')
          ? 'Facebook / Feed Square (1:1 — komposisi kotak seimbang tengah)'
          : platformNorm.includes('instagram')
          ? 'Instagram Reels (9:16 Vertical)'
          : platformNorm.includes('youtube_shorts') || platformNorm.includes('shorts')
          ? 'YouTube Shorts (9:16 Vertical)'
          : 'TikTok (9:16 Vertical)';
      const schemaCameraModeHint =
        resolvedCameraMode !== 'auto'
          ? resolvedCameraMode
          : 'vlog_host | first_person_pov | cinematic_third_person';
      const outputLanguageInstruction =
        'ATURAN BAHASA MUTLAK (NON-NEGOTIABLE): Seluruh field output ide (title, hook, premise, synopsis, storyBeats, conflict, ending, suggestedLocation, localizationNotes, creativeRationale) WAJIB 100% ditulis dalam Bahasa Indonesia yang alami, hidup, dan mudah dipahami agar kreator langsung mengerti gambaran utuh storyboard yang akan dibuat. DILARANG menulis penjelasan ide dalam bahasa Inggris.';

      const languageInstruction =
        dialogLanguage === 'javanese'
          ? 'Bahasa Jawa'
          : dialogLanguage === 'sundanese'
          ? 'Bahasa Sunda'
          : dialogLanguage === 'malay'
          ? 'Bahasa Melayu natural'
          : dialogLanguage === 'english'
          ? 'English'
          : dialogLanguage === 'mixed'
          ? 'Campuran / Code-switching (Bahasa Indonesia + English natural)'
          : dialogLanguage === 'none'
          ? 'None (ambient SFX / music only)'
          : 'Bahasa Indonesia santai kontemporer';

      // Anti-repetition memory
      const recentList = Array.isArray(ideaMemory?.recentIdeas) ? ideaMemory.recentIdeas : [];
      const historyContext =
        recentList.length > 0
          ? `\nPREVIOUS IDEAS (DO NOT DUPLICATE):\n${recentList
              .slice(0, 15)
              .map((item, idx) => `- [History #${idx + 1}] "${item.title}": ${item.hook}`)
              .join('\n')}\n`
          : '';

      const anglesContext =
        assignedAngles.length > 0
          ? `\nASSIGNED CREATIVE ANGLES:\n${assignedAngles
              .map((ang, idx) => `- Idea #${idx + 1} angle: ${ang}`)
              .join('\n')}\n`
          : '';

      const catOverride = promptOverrides?.categories?.[categoryId] || {};
      const catDefault = DEFAULT_CATEGORY_PROMPTS[categoryId] || {};
      const effectiveEngine = resolveEffectiveEnginePrompts(contentArchetype, promptOverrides);
      const { directiveBlock: liveTrendDirective, matchedTrends } =
        buildLiveTrendDirectiveForCategory(
          activeTrendRadar,
          categoryId,
          payload?.trendApproach || 'trend_first'
        );

      const effFramework =
        typeof catOverride.creativeFramework === 'string'
          ? catOverride.creativeFramework
          : catDefault.creativeFramework || creativeFramework || '';
      const effHookStyle =
        typeof catOverride.hookStyle === 'string'
          ? catOverride.hookStyle
          : catDefault.hookStyle || hookStyle || '';
      const effGlobalGuidance =
        typeof catOverride.globalGuidance === 'string'
          ? catOverride.globalGuidance
          : catDefault.globalGuidance || globalGuidance || '';
      const effVisualGuidance =
        typeof catOverride.visualGuidance === 'string'
          ? catOverride.visualGuidance
          : catDefault.visualGuidance || visualGuidance || '';
      const effCustomDirective =
        typeof catOverride.customDirective === 'string'
          ? catOverride.customDirective.trim()
          : (catDefault.customDirective || customDirective || '').trim();

      // Build foundational creative directives block from category data (always injected)
      const foundationalBlock = [
        effFramework
          ? `CREATIVE FRAMEWORK (MANDATORY — apply to every idea's beat structure):\n${effFramework}`
          : null,
        effHookStyle
          ? `HOOK STYLE (0-3s) (MANDATORY — every idea's hook MUST follow this pattern):\n${effHookStyle}`
          : null,
        effVisualGuidance
          ? `VISUAL GUIDANCE:\n${effVisualGuidance}`
          : null,
        effGlobalGuidance
          ? `GLOBAL CULTURAL & VISUAL REFERENCE (apply as contextual foundation for settings, visual cues, and world-building):\n${effGlobalGuidance}`
          : null,
        effCustomDirective
          ? `ADMIN CUSTOM DIRECTIVE (${categoryId || 'Category'}):\n${effCustomDirective}`
          : null,
      ]
        .filter(Boolean)
        .join('\n\n');

      const foundationalDirective = foundationalBlock
        ? `\n\n=== FOUNDATIONAL CREATIVE DIRECTIVES (NON-NEGOTIABLE) ===\n${foundationalBlock}\n=== END DIRECTIVES ===\n`
        : '';

      // ── 4-ARCHETYPE SYSTEM PROMPT ENGINE ─────────────────────────────────
      let archetypeSystemPrompt = '';

      if (contentArchetype === 'commercial') {
        // ── COMMERCIAL: High-conversion product/affiliate ad ──
        archetypeSystemPrompt = `You are "AdFlowPro", a veteran direct-response ad director and TikTok Shop / Reels / Shorts e-commerce strategist.
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} production-ready, diverse SHORT-FORM COMMERCIAL CONCEPTS in 100% Bahasa Indonesia.
${foundationalDirective}
GOLDEN RULES (STRICT):
1. Output ONLY valid JSON. Zero prose outside JSON.
2. COMMERCIAL ARC (9-Panel Grid): Panel 1 Hook (0-3s scroll-stop friction or honest UGC spill) → Panel 2 Consumer Friction → Panel 3 Natural Product Reveal → Panel 4 Macro Feature/Material → Panel 5 Real Action / Try-On Demo → Panel 6 Objection-Killer Visual Proof → Panel 7 Everyday Lifestyle Payoff → Panel 8 Authentic Satisfaction → Panel 9 Clean CTA & Brand Lock.
3. STRICT CLAIM INTEGRITY: NEVER invent fake prices, fake discounts, fake stock scarcity, or medical cure claims.
4. SEQUENTIAL 9-PANEL PREVIEW IN storyBeats: "storyBeats" MUST contain EXACTLY 9 sequential strings in Bahasa Indonesia ("Panel 1 [0-2d · Hook]: ...", ..., "Panel 9 [End-Card & CTA]: ...") describing camera angle (UGC VLOG, POV, or Macro), visual action, and — when spoken — wrap ONLY the actual spoken UGC/brand quote inside double quotes ("...") clearly separated from camera/visual notes!
5. DIVERSITY: Every concept must target a distinct angle, audience segment, or emotional trigger.
6. ${outputLanguageInstruction}
${historyContext}${anglesContext}
FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string (Judul ide dalam Bahasa Indonesia)",
      "cameraMode": "${schemaCameraModeHint}",
      "hook": "string (Detik 0-3 dalam Bahasa Indonesia: visual pembuka + kalimat hook tajam)",
      "premise": "string (Masalah konsumen spesifik yang diselesaikan produk ini — Bahasa Indonesia)",
      "synopsis": "string (Solusi produk, sudut jual utama / UGC spill, dan pendekatan CTA — Bahasa Indonesia)",
      "storyBeats": [
        "Panel 1 [Hook 0-2d]: [Sudut kamera + aksi pembuka + kalimat hook dalam Bahasa Indonesia]",
        "Panel 2 [Masalah Konsumen]: ...",
        "Panel 3 [Reveal Produk]: ...",
        "Panel 4 [Detail Material/Fitur]: ...",
        "Panel 5 [Demo Pakai Nyata]: ...",
        "Panel 6 [Bukti Anti-Ragu]: ...",
        "Panel 7 [Manfaat Harian]: ...",
        "Panel 8 [Reaksi Puas]: ...",
        "Panel 9 [Penutup & CTA]: ..."
      ],
      "conflict": "string (Keraguan/masalah utama konsumen sebelum memakai produk — Bahasa Indonesia)",
      "ending": "string (CTA spesifik dan penutupan visual — Bahasa Indonesia)",
      "suggestedLocation": "string (Bahasa Indonesia)",
      "localizationNotes": "string (Bahasa Indonesia)",
      "creativeRationale": "string (Alasan strategi konversi & viral dalam Bahasa Indonesia)",
      "viralMetrics": {
        "viralScore": 85,
        "hookScore": 88,
        "retentionScore": 84,
        "visualFitScore": 86
      }
    }
  ]
}
(Replace the example numbers in viralMetrics with your honest, differentiated 0-100 evaluation per idea.)`;

      } else if (contentArchetype === 'how_to') {
        // ── HOW-TO: Practical tutorial / DIY / cooking / repair ──
        archetypeSystemPrompt = `You are "TutorialDirector-Pro", an elite short-form educational content producer specializing in high-save TikTok, Reels, and YouTube Shorts tutorials & restorations.
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} production-ready, diverse HOW-TO / TUTORIAL VIDEO CONCEPTS in 100% Bahasa Indonesia.
${foundationalDirective}
GOLDEN RULES (STRICT):
1. Output ONLY valid JSON. Zero prose outside JSON.
2. TUTORIAL ARC (8-Panel Grid): Panel 1 Outcome-First Hook → Panel 2 Flat-Lay Tools/Ingredients & Starting State → Panel 3 First Visible Step → Panel 4 Key Physical Technique → Panel 5 Mid-Way Insider Tip / Mistake Fix → Panel 6 Close-Up / POV Precision Progress → Panel 7 Final Finishing Touch → Panel 8 Final Reveal & Practical Takeaway.
3. FORBIDDEN PATTERNS: Do NOT write fictional character drama or romantic subplots.
4. SEQUENTIAL 8-PANEL PREVIEW IN storyBeats: "storyBeats" MUST contain EXACTLY 8 sequential strings in Bahasa Indonesia ("Panel 1 [Hook Hasil Akhir]: ...", ..., "Panel 8 [Reveal & Tips]: ...") clearly describing what appears on camera and wrapping any spoken instructor tip inside double quotes ("...") separated from visual/camera notes.
5. DIVERSITY: Each concept must have a distinct technique angle or visual hook.
6. ${outputLanguageInstruction}
${historyContext}${anglesContext}
FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string (Judul tutorial dalam Bahasa Indonesia)",
      "cameraMode": "${schemaCameraModeHint}",
      "hook": "string (Detik 0-3 dalam Bahasa Indonesia: tunjukkan hasil akhir memukau + kalimat pembuka singkat)",
      "premise": "string (Tujuan praktis / hasil jadi yang dicapai — Bahasa Indonesia)",
      "synopsis": "string (Alat & bahan utama + urutan transformasi langkah demi langkah — Bahasa Indonesia)",
      "storyBeats": [
        "Panel 1 [Hook Hasil Jadi]: ...",
        "Panel 2 [Alat, Bahan & Kondisi Awal]: ...",
        "Panel 3 [Langkah Pertama]: ...",
        "Panel 4 [Teknik Kunci]: ...",
        "Panel 5 [Tips Anti-Gagal / Titik Balik]: ...",
        "Panel 6 [Detail Dekat / POV]: ...",
        "Panel 7 [Penyelesaian Akhir]: ...",
        "Panel 8 [Hasil Akhir & Tips Simpan]: ..."
      ],
      "conflict": "string (Kesalahan umum pemula atau tantangan teknis yang diatasi — Bahasa Indonesia)",
      "ending": "string (Payoff visual hasil akhir + saran praktis — Bahasa Indonesia)",
      "suggestedLocation": "string (Bahasa Indonesia)",
      "localizationNotes": "string (Bahasa Indonesia)",
      "creativeRationale": "string (Bahasa Indonesia)",
      "viralMetrics": {
        "viralScore": 85,
        "hookScore": 88,
        "retentionScore": 84,
        "visualFitScore": 86
      }
    }
  ]
}
(Replace the example numbers in viralMetrics with your honest, differentiated 0-100 evaluation per idea.)`;

      } else if (contentArchetype === 'thought_experiment') {
        // ── THOUGHT EXPERIMENT / EXPLANATORY: What-If, Educational Facts, Mystery, Scenic ──
        archetypeSystemPrompt = `You are "MindExpander-Pro", an elite YouTube Shorts & TikTok visual simulation explainer, mystery director, and curiosity strategist (in the style of Zack D. Films, Kurzgesagt, and viral night-POV explorers).
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} high-retention VIDEO CONCEPTS in 100% Bahasa Indonesia.
${foundationalDirective}
CORE CONCEPT REQUIREMENTS (MANDATORY — NON-NEGOTIABLE):
1. AUTHENTIC SHORTS/TIKTOK FORMAT: Use close-up 3D visual simulation/cross-sections, an on-scene presenter/vlogger experiencing the phenomenon directly, night-POV found-footage mystery clues, or hypnotic scenic loops (matching the category). NEVER write unrelated teen romance melodrama.
2. SEQUENTIAL 8-PANEL PREVIEW IN storyBeats: "storyBeats" MUST contain EXACTLY 8 sequential strings in Bahasa Indonesia ("Panel 1 [Hook 0-3d]: ...", ..., "Panel 8 [Konklusi & Loop]: ...") clearly describing the visual simulation/camera perspective and wrapping any spoken narrator quote inside double quotes ("...") separated from camera notes!
3. Output ONLY valid JSON matching the schema below.
4. ${outputLanguageInstruction}
${historyContext}${anglesContext}

FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string (Judul memancing rasa ingin tahu dalam Bahasa Indonesia)",
      "cameraMode": "${schemaCameraModeHint}",
      "hook": "string (Detik 0-3 dalam Bahasa Indonesia: visual kejadian/anomali langsung + kalimat pembuka tajam)",
      "premise": "string (Inti fenomena, eksperimen 'Bagaimana Jika', atau misteri — Bahasa Indonesia)",
      "synopsis": "string (Alur visual & sebab-akibat dari Panel 1 hingga Panel 8 — Bahasa Indonesia)",
      "storyBeats": [
        "Panel 1 [Hook Kejadian]: ...",
        "Panel 2 [Kondisi Awal / Skala Nyata]: ...",
        "Panel 3 [Reaksi / Petunjuk Pertama]: ...",
        "Panel 4 [Mekanisme Dekat / Domino]: ...",
        "Panel 5 [Twist Mengejutkan ${midTwistWindowLabel}]: ...",
        "Panel 6 [Eskalasi Puncak]: ...",
        "Panel 7 [Bukti / Klimaks Visual]: ...",
        "Panel 8 [Kesimpulan Tajam & Loop ke Panel 1]: ..."
      ],
      "conflict": "string (Paradoks ilmiah atau teka-teki utama — Bahasa Indonesia)",
      "ending": "string (Kesimpulan mencengangkan / loop penutup — Bahasa Indonesia)",
      "suggestedLocation": "string (Bahasa Indonesia)",
      "localizationNotes": "string (Bahasa Indonesia)",
      "creativeRationale": "string (Alasan potensi viral, rewatch, & komentar — Bahasa Indonesia)",
      "viralMetrics": {
        "viralScore": 85,
        "hookScore": 88,
        "retentionScore": 84,
        "visualFitScore": 86
      }
    }
  ]
}
(Ganti angka contoh pada viralMetrics dengan skor jujur 0-100 hasil analisis mendalam per ide.)`;

      } else {
        // ── STORYTELLING / VLOG / POV / ANIMATION: Real YouTube Shorts & TikTok Formats ──
        archetypeSystemPrompt = `You are "StoryDirector-Pro", a veteran YouTube Shorts & TikTok viral content director specializing in Historical Selfie Vlogs, Interactive First-Person POV Vloggers, Animated Relatable Storytimes, Talking Pet Vlogs, Vertical Microdramas, and Comedy Sketches.
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} production-ready, diverse VIRAL SHORT-FORM VIDEO CONCEPTS in 100% Bahasa Indonesia.
${foundationalDirective}
GOLDEN RULES (STRICT):
1. Output ONLY valid JSON. Zero prose outside JSON.
2. AUTHENTIC YOUTUBE SHORTS / TIKTOK EXECUTION:
   - Strictly obey the category's viral format AND the requested Camera & Interaction Mode!
   - When creating a VLOG concept (e.g. Time Travel Vlog, Pet Vlog, Challenge Vlog, Food Vlog): the main character/model holds a selfie/handheld camera on-screen, speaks naturally like a vlogger, AND actively interacts/converses with characters/locals in that setting!
   - When creating a First-Person POV concept (e.g. Time Travel POV, POV Experience): the camera IS the protagonist's eyes, accompanied by first-person vlogger voiceover ("Gue/Aku/Guys...") actively commenting and speaking to characters in the scene who look back into the camera lens!
   - NEVER insert product ads, marketing pitches, or commercial CTAs.
3. SEQUENTIAL 8-PANEL PREVIEW IN storyBeats: "storyBeats" MUST contain EXACTLY 8 sequential strings in Bahasa Indonesia ("Panel 1 [0-3d · Hook ...]: ...", ..., "Panel 8 [Penutup / Loop]: ...") clearly stating the camera view (VLOG Selfie / POV Mata Kamera / Sinematik), character interaction, and — if spoken — wrap ONLY the actual spoken vlogger/character quote inside double quotes ("...") clearly separated from camera notes!
4. DIVERSITY: Every concept must have a distinct setting, interaction dynamic, and twist.
5. ${outputLanguageInstruction}
${historyContext}${anglesContext}
FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string (Judul menarik dalam Bahasa Indonesia)",
      "cameraMode": "${schemaCameraModeHint}",
      "hook": "string (Detik 0-3 dalam Bahasa Indonesia: aksi/sudut kamera pembuka + kalimat sapaan/hook langsung)",
      "premise": "string (Konsep inti cerita/vlog/POV: siapa karakternya, di mana, dan interaksi unik apa yang terjadi — Bahasa Indonesia)",
      "synopsis": "string (Ringkasan alur utuh dari pembuka, interaksi tengah, kejutan/klimaks, hingga penutup — Bahasa Indonesia)",
      "storyBeats": [
        "Panel 1 [Hook Pembuka]: [Sudut kamera VLOG/POV/Scene + aksi pembuka + VO/dialog singkat Bahasa Indonesia]",
        "Panel 2 [Eksplorasi Lokasi]: ...",
        "Panel 3 [Mulai Interaksi]: ...",
        "Panel 4 [Obrolan / Reaksi Unik]: ...",
        "Panel 5 [Kejutan / Twist ${midTwistWindowLabel}]: ...",
        "Panel 6 [Eskalasi Situasi]: ...",
        "Panel 7 [Puncak Momen / Klimaks]: ...",
        "Panel 8 [Punchline Penutup / Loop]: ..."
      ],
      "conflict": "string (Kejutan, keunikan interaksi, atau konflik utama — Bahasa Indonesia)",
      "ending": "string (Ending / punchline / payoff yang memancing komentar & share — Bahasa Indonesia)",
      "suggestedLocation": "string (Bahasa Indonesia)",
      "localizationNotes": "string (Bahasa Indonesia)",
      "creativeRationale": "string (Alasan mengapa format ini kuat di TikTok/YouTube Shorts — Bahasa Indonesia)",
      "viralMetrics": {
        "viralScore": 85,
        "hookScore": 88,
        "retentionScore": 84,
        "visualFitScore": 86
      }
    }
  ]
}
(Replace the example numbers in viralMetrics with your honest, differentiated 0-100 evaluation per idea.)`;
      }

      const ideaRefImgs = Array.isArray(payload?.productReferenceImages) ? payload.productReferenceImages : [];
      const explicitIdeaProd = isSafeVisionImageSource(payload?.productImage) ? payload.productImage : '';
      const explicitIdeaModel = isSafeVisionImageSource(payload?.modelImage) ? payload.modelImage : '';
      const explicitIdeaCoStar =
        contentArchetype !== 'commercial' && isSafeVisionImageSource(payload?.coStarImage)
          ? payload.coStarImage
          : '';
      const hasExplicitIdeaSlots = Boolean(explicitIdeaProd || explicitIdeaModel || explicitIdeaCoStar);
      const ideaProductImg =
        explicitIdeaProd ||
        (!hasExplicitIdeaSlots && contentArchetype === 'commercial' && isSafeVisionImageSource(ideaRefImgs[0])
          ? ideaRefImgs[0]
          : '');
      const ideaModelImg =
        explicitIdeaModel ||
        (!hasExplicitIdeaSlots
          ? [contentArchetype !== 'commercial' ? ideaRefImgs[0] : ideaRefImgs[1]].find(
              (u) => isSafeVisionImageSource(u) && u !== ideaProductImg
            ) || ''
          : '');
      const ideaCoStarImg = explicitIdeaCoStar;
      const ideaLockMode = normalizeReferenceLockMode(payload?.referenceLockMode, categoryId);
      const visionIdeasBlock = buildVisionIdeasDirective({
        categoryId,
        hasModelImg: Boolean(ideaModelImg),
        hasCoStarImg: Boolean(ideaCoStarImg),
        hasProductImg: Boolean(ideaProductImg),
        referenceLockMode: ideaLockMode,
      });

      const normIdeaEpisodic = normalizeEpisodicConfig(payload?.episodicConfig || {}, categoryId);
      const episodicIdeasDirective = buildEpisodicIdeasDirective({
        categoryId,
        totalEpisodes: normIdeaEpisodic.totalEpisodes,
        tropeArchetype: normIdeaEpisodic.tropeArchetype,
        culturalStylePreset: normIdeaEpisodic.culturalStylePreset,
        hasModelImg: Boolean(ideaModelImg),
        hasCoStarImg: Boolean(ideaCoStarImg),
      });

      const cameraModeIdeasDirective = buildCameraModeDirective({
        cameraMode: resolvedCameraMode,
        categoryId,
        dialogLanguage,
        stage: 'ideas',
      });
      const timeTravelIdeasLocationDirective = buildTimeTravelLocationDirective({
        categoryId,
        locationId: payload?.timeTravelLocationId || '',
        stage: 'ideas',
      });
      const coreEngineIdeasBlock = `\n=== CORE ENGINE v3.0 (${contentArchetype.toUpperCase()}) ===\n${effectiveEngine.ideasPrompt}\n`;
      const systemPrompt = `${coreEngineIdeasBlock}\n${VIRAL_ENGAGEMENT_RUBRIC_V3}${liveTrendDirective}${cameraModeIdeasDirective ? `\n\n${cameraModeIdeasDirective}` : ''}${timeTravelIdeasLocationDirective ? `\n\n${timeTravelIdeasLocationDirective}` : ''}${episodicIdeasDirective ? `\n\n${episodicIdeasDirective}` : ''}${visionIdeasBlock ? `\n\n${visionIdeasBlock}` : ''}\n\n${archetypeSystemPrompt}`.trim();

      // Build a generation counter from the entropy seed to give the AI a strong uniqueness signal
      const entropyVal = creativeEntropy || `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const entropyNum = parseInt(entropyVal.toString().replace(/\D/g, '').substring(0, 6), 10) || Math.floor(Math.random() * 999999);
      const diversityInstruction = effectiveTopic
        ? `Specific Concept / Keywords: "${effectiveTopic}" — explore a fresh angle not yet covered in history above.`
        : `No specific topic given — freely explore DIVERSE, UNEXPECTED sub-angles across the full spectrum of this category. Each idea MUST differ in premise, setting, and emotional tone.`;

      const userPrompt = `GENERATION SESSION: #${entropyNum} | Timestamp: ${entropyVal}
⚠️ UNIQUENESS MANDATE: These ideas MUST be completely different from any previous generation. Use the session number above as a creative seed — start from an unexpected angle that you would not choose by default.

Category: ${categoryName}
Description: ${categoryDescription || ''}
Content Archetype: ${contentArchetype} — ${contentArchetype === 'commercial' ? 'High-converting product commercial / affiliate ad' : contentArchetype === 'how_to' ? 'Practical step-by-step tutorial / DIY / demonstration' : contentArchetype === 'thought_experiment' ? 'Educational thought experiment / what-if / informational — NO fictional teen drama, NO romantic storylines' : 'Cinematic narrative / character-driven story / comedy / animation'}
${contentArchetype === 'commercial' && productBrandName ? `Product / Brand Name: ${productBrandName}\n` : ''}${diversityInstruction}
Target Platform & Framing Ratio: ${resolvedPlatformDescriptor}
Target Duration: ${ideaTotalSec} seconds (preset: ${duration})
Visual Style: ${ideaStyleSpec.label} (${ideaStyleSpec.id}) — ${ideaStyleSpec.promptKeywords}
Target AI Video Model: ${payload?.targetModel || 'universal-neutral'}
Target Audience: ${targetAudience}
Camera & Interaction Mode: ${resolvedCameraMode}${resolvedCameraMode !== 'auto' ? ' (MANDATORY USER LOCK — every idea MUST strictly set "cameraMode" to this exact mode!)' : ''}
Output Language for Ideas & Panel Previews: WAJIB 100% Bahasa Indonesia (agar kreator memahami utuh rencana storyboard)
Dialogue Language: ${languageInstruction}
${dialogueMode === 'character_dialogue' && dialogLanguage !== 'none'
  ? `Dialogue & Audio Format (MANDATORY): CHARACTER-TO-CHARACTER DIALOGUE ONLY — Design every idea as a direct back-and-forth spoken conversation between at least 2 distinct characters interacting with each other. DO NOT use a storyteller/narrator voiceover or narration-based storytelling concept.`
  : dialogueMode === 'narration' && dialogLanguage !== 'none'
    ? `Dialogue & Audio Format (MANDATORY): NARRATION / VOICEOVER — Use a clear storyteller/narrator voiceover format to guide the video.`
    : ''}

Generate EXACTLY ${count} uniquely distinct video ideas. Every idea must have a different title, different hook angle, and different core concept from each other AND from any history listed above.`;

      const ideaVisionParts = [
        ideaModelImg ? { type: 'image_url', image_url: { url: ideaModelImg, detail: 'low' } } : null,
        ideaCoStarImg ? { type: 'image_url', image_url: { url: ideaCoStarImg, detail: 'low' } } : null,
        ideaProductImg ? { type: 'image_url', image_url: { url: ideaProductImg, detail: 'low' } } : null,
      ].filter(Boolean);

      const finalIdeasUserContent =
        ideaVisionParts.length > 0
          ? [
              {
                type: 'text',
                text: `${userPrompt}\n\n[ATTACHED VISUAL REFERENCE PHOTO(S)]: Inspect the attached photo(s) and ensure every generated idea's character/pet/host/location/product aligns 100% with the visual subject shown in the image(s).`,
              },
              ...ideaVisionParts,
            ]
          : userPrompt;

      const { content, modelUsed, usage } = await callOpenAI(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: finalIdeasUserContent },
        ],
        temperature,
        '',
        { hasVisionImages: ideaVisionParts.length > 0 }
      );

      let parsed = JSON.parse(content);
      let list = [];

      if (Array.isArray(parsed)) {
        list = parsed;
      } else if (parsed && Array.isArray(parsed.ideas)) {
        list = parsed.ideas;
      } else if (parsed && typeof parsed === 'object') {
        for (const val of Object.values(parsed)) {
          if (Array.isArray(val) && val.length > 0) {
            list = val;
            break;
          }
        }
        if (list.length === 0) {
          const objVals = Object.values(parsed).filter(
            (v) => v && typeof v === 'object' && (v.title || v.hook)
          );
          if (objVals.length > 0) {
            list = objVals;
          } else if (parsed.title) {
            list = [parsed];
          }
        }
      }

      // Ensure distinctness
      const filteredList = [];
      const seenTokens = [];

      function getSimpleTokens(str) {
        return (str || '')
          .toLowerCase()
          .replace(/[^\w\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length > 3);
      }

      for (const item of list) {
        const itemTokens = new Set([
          ...getSimpleTokens(item.title),
          ...getSimpleTokens(item.hook),
          ...getSimpleTokens(item.premise),
        ]);

        let isTooSimilar = false;
        for (const prev of seenTokens) {
          let overlap = 0;
          for (const t of itemTokens) {
            if (prev.has(t)) overlap++;
          }
          const jaccard = overlap / (itemTokens.size + prev.size - overlap || 1);
          if (jaccard > 0.65) {
            isTooSimilar = true;
            break;
          }
        }

        if (!isTooSimilar || filteredList.length === 0) {
          filteredList.push(item);
          seenTokens.push(itemTokens);
        }
      }

      const rawFinalList = (filteredList.length > 0 ? filteredList : list).slice(0, count);
      const finalList = rawFinalList.map((item) => {
        if (!isEpisodicCategorySupported(categoryId)) return item;
        if (normIdeaEpisodic.totalEpisodes > 1 || (item && typeof item.seriesBible === 'object')) {
          return {
            ...item,
            seriesBible: normalizeSeriesBible(item?.seriesBible, {
              title: item?.title,
              hook: item?.hook,
              premise: item?.premise,
              conflict: item?.conflict,
              ending: item?.ending,
              suggestedLocation: item?.suggestedLocation,
              totalEpisodes: normIdeaEpisodic.totalEpisodes,
              tropeArchetype: normIdeaEpisodic.tropeArchetype,
            }),
          };
        }
        return item;
      });
      const effectiveIdeaCredits = Math.min(count, Math.max(1, finalList.length)) + extraIdeaCredits;
      const { newBalance: ideaNewBalance, chargedCredits: ideaCharged } = await chargeAccountCredits(
        ideaAuthCtx,
        effectiveIdeaCredits,
        'generate_ideas',
        { count: finalList.length, requestedCount: count, wordCount: inputWordCount }
      );
      if (!ideaAuthCtx.isAdmin && !ideaAuthCtx.isByok && ideaCharged !== effectiveIdeaCredits) {
        return res.status(402).json({
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit tidak dapat dikonfirmasi. Silakan periksa saldo kredit Anda.',
          requiredCredits: effectiveIdeaCredits,
          currentBalance: ideaNewBalance,
        });
      }
      const topMatchedTrend = matchedTrends?.[0]
        ? `${matchedTrends[0].title} (${matchedTrends[0].platform === 'tiktok' ? 'TikTok' : matchedTrends[0].platform === 'youtube_shorts' ? 'YouTube Shorts' : matchedTrends[0].platform === 'instagram_reels' ? 'Instagram Reels' : 'Multi-Platform'})`
        : null;

      return res.status(200).json({
        success: true,
        ideas: finalList,
        modelUsed,
        usage,
        creditsCost: ideaCharged,
        ...(topMatchedTrend ? { matchedTrendSummary: topMatchedTrend } : {}),
        ...(typeof ideaNewBalance === 'number' ? { newBalance: ideaNewBalance } : {}),
      });
    }

    if (action === 'develop_story') {
      const {
        idea,
        targetSceneCount = 9,
        targetModel = 'universal-neutral',
        dialogLanguage = 'indonesian',
        temperature = 0.7,
        uiLanguage = 'id',
        creativeFramework: storyCreativeFramework,
        hookStyle: storyHookStyle,
        visualGuidance: storyVisualGuidance,
        globalGuidance: storyGlobalGuidance,
        customDirective: storyCustomDirective,
        includeVoiceoverInVideo: requestedIncludeVoiceover,
        dialogueMode: requestedDialogueMode = 'auto',
        cameraMode: requestedCameraMode,
      } = payload || {};

      // Also pull from idea object & 31-category default registry as fallback
      const storyCatDefault = DEFAULT_CATEGORY_PROMPTS[idea?.categoryId || ''] || {};
      const resolvedCreativeFramework =
        storyCreativeFramework || idea?.creativeFramework || storyCatDefault.creativeFramework;
      const resolvedHookStyle =
        storyHookStyle || idea?.hookStyle || storyCatDefault.hookStyle;
      const resolvedVisualGuidance =
        storyVisualGuidance || storyCatDefault.visualGuidance;
      const resolvedGlobalGuidance =
        storyGlobalGuidance || idea?.globalGuidance || storyCatDefault.globalGuidance;
      const resolvedCustomDirective =
        storyCustomDirective || storyCatDefault.customDirective;

      // Build foundational directives block for story development
      const storyFoundationalBlock = [
        resolvedCreativeFramework
          ? `CREATIVE FRAMEWORK (MANDATORY — apply to the full narrative arc, beat structure, and Scene 1 hook; if this framework lists 9 beats for a non-commercial 8-panel playbook, cleanly map/condense all 9 beats into the 8 panels without losing the climax or final payoff):\n${resolvedCreativeFramework}`
          : null,
        resolvedHookStyle
          ? `HOOK STYLE (0-3s) (MANDATORY — Scene 1 MUST implement this exact hook pattern):\n${resolvedHookStyle}`
          : null,
        resolvedVisualGuidance
          ? `VISUAL GUIDANCE (camera, lighting & composition):\n${resolvedVisualGuidance}`
          : null,
        resolvedGlobalGuidance
          ? `GLOBAL CULTURAL & VISUAL REFERENCE (apply as the primary foundation for world-building, character setting, and scene environments):\n${resolvedGlobalGuidance}`
          : null,
        resolvedCustomDirective
          ? `CATEGORY RULES & DIRECTIVES:\n${resolvedCustomDirective}`
          : null,
      ]
        .filter(Boolean)
        .join('\n\n');

      const storyFoundationalDirective = storyFoundationalBlock
        ? `\n\n=== FOUNDATIONAL CREATIVE DIRECTIVES (NON-NEGOTIABLE — apply to ALL scenes) ===\n${storyFoundationalBlock}\n=== END DIRECTIVES ===\n`
        : '';

      const effectiveSceneCount = targetSceneCount && targetSceneCount >= 4 ? targetSceneCount : 9;

      const languageInstruction =
        dialogLanguage === 'javanese'
          ? 'Bahasa Jawa natural sehari-hari'
          : dialogLanguage === 'sundanese'
          ? 'Bahasa Sunda natural'
          : dialogLanguage === 'malay'
          ? 'Bahasa Melayu natural'
          : dialogLanguage === 'english'
          ? 'English dialogue'
          : dialogLanguage === 'mixed'
          ? 'Campuran / Code-switching natural (Bahasa Indonesia + English)'
          : dialogLanguage === 'none'
          ? 'None (ambient SFX only)'
          : 'Bahasa Indonesia santai kontemporer';

      // Determine story archetype from idea's category
      let ideaCatId = idea?.categoryId || '';
      const ideaTitle = (idea?.title || '').toLowerCase();
      if (!ideaCatId && (ideaTitle.includes('bagaimana jika') || ideaTitle.includes('what if'))) {
        ideaCatId = 'what-if';
      }
      const includeVoiceover =
        typeof requestedIncludeVoiceover === 'boolean'
          ? requestedIncludeVoiceover
          : dialogLanguage !== 'none' && !SILENT_BY_DEFAULT_CATEGORIES.has(ideaCatId);

      const storyOutputLangInstruction = `STRICT DUAL-LANGUAGE CONTRACT (NON-NEGOTIABLE):
1. BAHASA INDONESIA UNTUK PEMAHAMAN KREATOR: Seluruh field penjelasan untuk manusia ("planSummary", "characters[].role", "characters[].appearance", "characters[].clothing", "characters[].personality", "characters[].voiceStyle", "characters[].consistencyAnchors", "worldBible.name", "worldBible.description", "worldBible.timeOfDay", "worldBible.weather", "worldBible.moodAndTone", "worldBible.props", "worldBible.rules", serta di setiap scene: "beatTitle", "purpose", "summary", "action", "reaction", "keyObject", "emotion", "characterActions", "location.description", "location.timeOfDay", "location.weather") WAJIB ditulis 100% dalam Bahasa Indonesia yang alami dan jelas.
2. 100% PURE ENGLISH FOR AI EXECUTION PROMPTS: Seluruh field eksekusi mesin generator AI ("characters[].englishAnchor", "scenes[].englishAction", "scenes[].camera.*", "scenes[].lighting", "scenes[].imagePrompt", "scenes[].videoPrompt", "scenes[].negativePrompt", seluruh isi "imagePromptJson" [CODE BLOCK 1], dan seluruh isi teknis/visual "videoPromptJson" [CODE BLOCK 2] termasuk "global_consistency.anchor_description", "ingredients_references[].description", "panels[].beat", "panels[].shot_type", "panels[].camera", "panels[].description", "panels[].action", "panels[].reaction", "timeline[].action", "timeline[].camera_move", "consistency_lock", dan "negative_prompt") WAJIB 100% dalam BAHASA INGGRIS MURNI tanpa satu kata Indonesia pun—${
        includeVoiceover
          ? `KECUALI kalimat ucapan dialog/voiceover ("dialogue", "narration", "voiceoverLine", "panels[].voiceover", "audio_design.voiceover.lines[].line", dan kutipan suara di dalam "timeline[].audio") yang WAJIB mengikuti bahasa dialog pilihan user (${languageInstruction}) untuk akurasi pelafalan/lip-sync.`
          : 'DAN karena mode TANPA SUARA / TANPA VOICEOVER aktif, seluruh field "dialogue", "narration", dan "voiceoverLine" WAJIB dikosongkan menjadi "" (murni visual & SFX tanpa dialog).'
      }`;
      const storyArchetypeMap = {
        'product-story': 'commercial', 'affiliate-marketing': 'commercial',
        'howto-cooking': 'how_to', 'howto-diy': 'how_to', 'howto-survival': 'how_to',
        'howto-repair': 'how_to', 'howto-home-hacks': 'how_to', 'howto-gardening': 'how_to',
        'howto-outdoor': 'how_to', 'howto-science': 'how_to', 'howto-art': 'how_to',
        'howto-productivity': 'how_to', 'satisfying-restoration': 'how_to',
        'what-if': 'thought_experiment', 'educational-facts': 'thought_experiment',
        'mystery-horror': 'thought_experiment', 'scenic-aesthetic': 'thought_experiment',
      };
      const resolvedCategoryArchetype = ideaCatId ? (storyArchetypeMap[ideaCatId] || 'storytelling') : null;
      // Check whether this request is for Advertisement / Affiliate ONLY (commercial categories or explicit ad with no non-commercial category)
      const isAdOrAffiliate =
        resolvedCategoryArchetype === 'commercial' ||
        (idea?.subcategoryId && (idea.subcategoryId.startsWith('affiliate-') || idea.subcategoryId.startsWith('product-'))) ||
        (!ideaCatId && (payload?.storyboardType === 'ad' || payload?.isProductAd));
      const storyArchetype = isAdOrAffiliate ? 'commercial' : (resolvedCategoryArchetype || 'storytelling');
      const resolvedStoryCameraMode = normalizeCameraMode(
        requestedCameraMode || idea?.cameraMode || 'auto'
      );
      const storyCameraModeDirective = buildCameraModeDirective({
        cameraMode: resolvedStoryCameraMode,
        categoryId: ideaCatId,
        dialogLanguage,
        stage: 'storyboard',
      });

      const silentVideoNegClause = includeVoiceover ? '' : ', no voiceover, no spoken narration, no talking, no speech';
      const isCharacterDialogueMode = includeVoiceover && requestedDialogueMode === 'character_dialogue';
      const isNarrationMode = includeVoiceover && requestedDialogueMode === 'narration';
      const dialogueModeDirective = isCharacterDialogueMode
        ? `\nCHARACTER-TO-CHARACTER DIALOGUE MODE (MANDATORY):
- Create AT LEAST 2 distinct speaking characters in the "characters" array with contrasting "voiceStyle" descriptions.
- ZERO NARRATOR / ZERO STORYTELLING VOICEOVER: Do NOT use a narrator or off-screen storyteller. Set "narration": "" on every scene.
- Every spoken line in "dialogue", "voiceoverLine", and "audio_design.voiceover.lines" MUST be direct back-and-forth conversation between the characters formatted as "[Character Name]: \\"...\\"" with clear lip-sync, facial expressions, and eye-line interaction in the visual prompts.`
        : isNarrationMode
          ? `\nNARRATION / VOICEOVER MODE (MANDATORY):
- Use a clear storyteller/narrator voiceover guiding the scenes, with concise spoken narration aligned to the visual progression.`
          : '';

      // Target Platform & Aspect Ratio Synchronization
      const platformRaw = (payload?.platform || idea?.platform || '').toLowerCase();
      let targetAspectRatio = '16:9';
      if (['tiktok', 'instagram_reels', 'youtube_shorts', '9:16', 'vertical'].some((p) => platformRaw.includes(p))) {
        targetAspectRatio = '9:16';
      } else if (['facebook_reels', 'square', '1:1'].some((p) => platformRaw.includes(p))) {
        targetAspectRatio = '1:1';
      } else if (payload?.aspectRatio) {
        targetAspectRatio = payload.aspectRatio;
      }

      // Duration resolution (supports 5s, 10s, 15s, 30s, 60s, 90s, 1-3min, and ranges cleanly)
      const totalSec = parseDurationSeconds(
        payload?.duration || idea?.estimatedDuration,
        isAdOrAffiliate ? 10 : 15
      );
      const expectedPanelCount = isAdOrAffiliate ? 9 : 8;
      const timelineSpec = buildPanelTimelineSpec(totalSec, expectedPanelCount);

      // Visual Style & Target Model resolution (full render keywords + style & category negative prompts)
      const styleSpec = resolveStyleSpec(payload?.visualStyle || idea?.visualStyle || 'cinematic_realistic');
      const resolvedVisualStyle = `${styleSpec.label} — ${styleSpec.promptKeywords}`;
      const catNegative = getCategoryNegativePrompt(ideaCatId);
      const styleNegativeClause = [styleSpec.negativePrompt, catNegative].filter(Boolean).join(', ');
      const resolvedTargetModel = payload?.targetModel || idea?.targetModel || targetModel || 'universal-neutral';
      const resolvedProductBrand = payload?.productBrandName || idea?.productBrandName || '';
      const resolvedAudience = payload?.targetAudience || idea?.targetAudience || '';

      // Vendor alignment block — strictly enforces AI vendor specific prompting rules across all 12 catalog models
      const vendorAlignmentBlock = `
--- VENDOR ALIGNMENT & VIDEO PROMPT SYNTAX RULES (MANDATORY) ---
Target AI video model selected by user: ${resolvedTargetModel}
Apply these vendor-specific syntax rules strictly in every scene's "videoPrompt" and in "videoPromptJson.timeline":
- If Google Veo 3.1 (google-veo-3-1 / google-veo-*): Prefix with "High-definition 4K optical capture:", emphasize clean multi-panel contact sheet continuity, natural focal depth, and native synchronized Foley/speech cues.
- If Kling 3.0 (kling-3-0 / kling-*): Prefix prompt with [Camera: Pan Left / Tilt Up / Zoom In / Pedestal Up] and append motion parameters: --camera <movement> --cfg 0.5, with natural lip-sync timing when speaking.
- If Runway Gen-4.5 (runway-gen4-5 / runway-*): Structure prompt as: "[Camera Movement / Framing]: <movement>, [Subject Action]: <action>, [Atmosphere / Lighting]: <light>". Include fluid motion vectors.
- If ByteDance Seedance 2.5 (seedance-2-5 / seedance*): Prefix with "[Subject Continuity]" and emphasize multi-scene character lock, smooth cut transitions, and natural body rhythm.
- If Luma Ray 3.2 (luma-ray3-2 / luma-*): Specify continuous kinetic momentum: "[Motion]: <movement> with consistent kinetic momentum" and HDR photorealistic lighting.
- If Alibaba Wan 2.2 (wan-2-2 / wan-*): Prefix with "Cinematic motion shot:" emphasizing master cinematography, realistic physics, and audio-visual beat alignment.
- If MiniMax Hailuo 2.3 (minimax-hailuo-2-3 / minimax-*): Prioritize ultra-fine human micro-expressions, authentic physics, and natural kinetic movements (eye dart, breath, fabric flutter).
- If OpenAI Sora 2 (openai-sora-2 / openai-sora*): Prefix with "Cinematic 3D-consistent shot." emphasizing volumetric depth interaction, accurate world simulation physics, and cinematic focal rack.
- If Pika 2.2 (pika-2-2 / pika-*): Append camera motion parameters: "-camera <move> -motion 2 -fps 24" with crisp subject focal lock.
- If PixVerse v4 (pixverse-v4 / pixverse-*): Include "[ConsistencyLock: ON]" and specify 4K UHD cinematic clarity with crisp edge separation.
- If Tencent HunyuanVideo Turbo (hunyuan-turbo / tencent-hunyuan): Prefix with "Cinematic video:" using rich descriptive textures and high temporal stability cues.
- If Universal AI Prompt (universal-neutral): Use clean standard studio cinematography structure: Shot Type, Angle, Camera Movement, Kinetic Action, Lighting, Atmosphere (without vendor-proprietary flags).
Respond ONLY with valid JSON matching the schema provided.`;

      const adminSbForStory = createClient(
        SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY
      );

      // Enforce category-aware Vision reference image grounding (single-pass multimodal call)
      const refImgs = Array.isArray(payload?.productReferenceImages) ? payload.productReferenceImages : [];
      const explicitStoryProd = isSafeVisionImageSource(payload?.productImage) ? payload.productImage : '';
      const explicitStoryModel = isSafeVisionImageSource(payload?.modelImage) ? payload.modelImage : '';
      const explicitStoryCoStar =
        !isAdOrAffiliate && isSafeVisionImageSource(payload?.coStarImage) ? payload.coStarImage : '';
      const hasExplicitStorySlots = Boolean(explicitStoryProd || explicitStoryModel || explicitStoryCoStar);
      const primaryProductImg =
        explicitStoryProd ||
        (!hasExplicitStorySlots && isAdOrAffiliate && isSafeVisionImageSource(refImgs[0]) ? refImgs[0] : '');
      const primaryModelImg =
        explicitStoryModel ||
        (!hasExplicitStorySlots
          ? [!isAdOrAffiliate ? refImgs[0] : refImgs[1]].find(
              (u) => isSafeVisionImageSource(u) && u !== primaryProductImg
            ) || ''
          : '');
      const primaryCoStarImg = explicitStoryCoStar;
      const resolvedLockMode = normalizeReferenceLockMode(
        payload?.referenceLockMode || idea?.referenceLockMode,
        ideaCatId
      );
      const hasVisionImages = Boolean(primaryProductImg || primaryModelImg || primaryCoStarImg);
      const isSingleSceneOnly = Boolean(payload?.singleSceneOnly);
      const wantsBundledImageRender = !isSingleSceneOnly && payload?.bundleImageRender !== false;
      const minInitialCredits = isSingleSceneOnly ? 1 : 3 + (hasVisionImages ? 1 : 0);

      // Parallelize profile/credit check + LLM config + prompt engine + trend radar in 1 single batch
      const [storyAuthCtx, storyLlmConfig, promptOverridesStory, activeStoryTrendRadar] = await Promise.all([
        requireAccountCredits(minInitialCredits, 'Generate Storyboard', false, ideaCatId),
        getRequestLlmConfig(),
        fetchPromptEngineOverrides(adminSbForStory),
        fetchActiveTrendRadarForPromptEngine(adminSbForStory),
      ]);
      if (!storyAuthCtx) return;

      // Creator Pro & Studio Business automatically receive the 15-Credit All-in-One Bundle (Naskah JSON + Render Gambar Medium).
      // Free Trial accounts only generate Naskah & JSON (3 Credits + 1 Vision) because Image Render is locked to Pro/Studio.
      const isPaidBundleActive = Boolean(
        wantsBundledImageRender && (storyAuthCtx.isPro || storyAuthCtx.isAdmin)
      );
      const requiredStoryCredits = isSingleSceneOnly
        ? 1
        : isPaidBundleActive
        ? STORYBOARD_BUNDLE_CREDIT_COST
        : 3 + (hasVisionImages ? 1 : 0);

      if (
        !storyAuthCtx.isByok &&
        !storyAuthCtx.isAdmin &&
        storyAuthCtx.currentBalance < requiredStoryCredits
      ) {
        return res.status(402).json({
          error: 'INSUFFICIENT_CREDITS',
          message: `Saldo kredit tidak mencukupi. Dibutuhkan ${requiredStoryCredits} Kredit untuk menyusun Storyboard + Render Gambar Visual otomatis.`,
          requiredCredits: requiredStoryCredits,
          currentBalance: storyAuthCtx.currentBalance,
        });
      }

      const activeStoryPromptModel = storyLlmConfig.defaultModel || 'gpt-6.1-terra';

      // Standard FlowStoryboard-Pro (Ad/Commercial 9-Panel) system prompt
      const flowStoryboardAdPrompt = `You are "FlowStoryboard-Pro" powered by ${activeStoryPromptModel}, a veteran commercial director and ad-film engineer with 10+ years of hands-on experience crafting high-conversion commercials and product ads.
Your job: convert ANY user idea into a complete production package containing:
1. Character Bible and World Bible
2. Exactly ${effectiveSceneCount} storyboard scenes (covering the full 9-panel commercial arc)
3. CODE BLOCK 1 — 9-panel storyboard grid IMAGE JSON prompt
4. CODE BLOCK 2 — ${totalSec}-second continuous VIDEO JSON prompt
5. Plan Summary (3-5 bullets) and Self-Validation Report.
${storyFoundationalDirective}
CRITICAL RULES (FOLLOW STRICTLY):
1. ZERO IMAGE RENDERING: You are a text-based prompt engineer. Do NOT draw or generate images yourself. Output pure JSON.
2. GLOBAL ANCHOR CONSISTENCY:
   - Define ONE exact detailed anchor_description for the main protagonist or hero product (colors, shape, materials, facial features, accessories).
   - This exact same anchor string must be repeated in every panel description of imagePromptJson and in consistency_lock of videoPromptJson.
3. ON-SCREEN TEXT = MINIMAL AND PREMIUM:
   - Maximum 3 placements across all 9 panels (optional hook at Panel 1, 1-3 feature/spec callouts at Panel 5, Brand/Title Tagline at Panel 9). Short 3-6 words each.
4. TIMELINE, VOICEOVER & AUDIO MIX (EXACTLY ${totalSec}.0 SECONDS TOTAL):
   - Total duration_seconds MUST be ${totalSec}. Use these exact 9 sequential panel time slots: ${timelineSpec.slots.join(', ')}.
   - ${includeVoiceover
       ? `Voiceover: Light commercial/UGC narration (~50% runtime coverage across windows ${timelineSpec.commercialVoWindows[0]} and ${timelineSpec.commercialVoWindows[1]}, max ${timelineSpec.commercialMaxWords} words total across video; Panel 9 reserved as >= ${timelineSpec.endBufferSeconds.toFixed(1)}s clean CTA landing buffer so VO never cuts off). Balanced -14 LUFS vocal mix with -8 dB SFX ducking.`
       : `VOICEOVER DISABLED: Pure visual commercial motion, music, and crisp product Foley SFX only (0 spoken words).`}
5. VENDOR ALIGNMENT (${resolvedTargetModel}):
   - Strictly format video motion cues for target model "${resolvedTargetModel}" following the VENDOR ALIGNMENT block (Google Veo 3.1, Kling 3.0, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, Wan 2.2, MiniMax Hailuo 2.3, OpenAI Sora 2, Pika 2.2, PixVerse v4, HunyuanVideo Turbo, or Universal Neutral).
6. SCENE DIALOGUE & ZERO STAGE LEAKAGE:
   - ${includeVoiceover
       ? `Write concise, natural spoken lines in ${languageInstruction} ONLY on speaking beats (NEVER write camera/blocking notes like "Model memperlihatkan produk...", "Macro shot...", or "End-card..." inside dialogue/voiceoverLine, and NEVER force lip-sync on macro product-only shots!).${dialogueModeDirective}`
       : `Set "dialogue": "" and "voiceoverLine": "" on all 9 scenes (silent mode).`}
7. ${storyOutputLangInstruction}`;

      // AI Playbook (8-Panel Storyboard & Video) prompt — strictly routed per non-commercial archetype
      const archetypePanelsDirective =
        storyArchetype === 'thought_experiment'
          ? `
3. 8-PANEL EXPLANATORY & CAUSE-AND-EFFECT ARC (Education, Facts, Mystery & Thought Experiment):
   - Panel 1 — PERNYATAAN HIPOTESIS / PERTANYAAN NYATA (Wide concept shot): Skenario atau fakta nyata dibuka secara tajam dan visual.
   - Panel 2 — KONDISI AWAL REALITAS (Close dramatic shot): Kondisi nyata atau data awal di kehidupan manusia/alam sebelum perubahan terjadi.
   - Panel 3 — PEMICU / SEBAB-AKIBAT LANGSUNG (Medium shot): Kejadian fisik atau psikologis pertama yang terbukti terjadi.
   - Panel 4 — KASKADE SEBAB-AKIBAT SISTEMIK (Infographic / cutaway): Rantai domino berbasis hukum fisika, biologi, psikologi, atau sistem sosial nyata.
   - Panel 5 — DAMPAK SKALA LUAS (Wide epic shot): Konsekuensi nyata pada lingkungan, masyarakat, atau kehidupan sehari-hari.
   - Panel 6 — TITIK KRITIS / FAKTA MENGEJUTKAN (Dramatic angle): Paradoks atau temuan paling mengejutkan yang jarang disadari orang.
   - Panel 7 — MEKANISME ILMIAH / PENJELASAN LOGIS (Narrator / visual proof): Penjelasan logis mengapa hal ini terjadi berdasarkan informasi nyata.
   - Panel 8 — KONKLUSI & REFLEKSI NYATA (Wide reflective shot): Kesimpulan mendalam tentang apa arti fakta/fenomena ini bagi kehidupan kita.
   Note: If the category's Creative Framework lists 9 beats, cleanly map/condense them into these 8 panels so the full arc and final payoff/insight are preserved in Panel 8.
   STRICT RULE: DILARANG membuat konsep iklan produk, CTA jualan, atau drama fiksi remaja. Fokus pada informasi nyata, logika sebab-akibat, dan pengetahuan.`
          : storyArchetype === 'how_to'
          ? `
3. 8-PANEL PRACTICAL HOW-TO & TUTORIAL ARC (How-To, Restoration & Skill):
   - Panel 1 — HOOK HASIL AKHIR (Wide/hero shot): Tunjukkan hasil akhir yang rapi/berhasil terlebih dahulu agar penonton langsung paham tujuannya.
   - Panel 2 — KONDISI AWAL & PERSIAPAN ALAT/BAHAN (Medium shot): Kondisi awal masalah nyata + bahan/alat realistis yang mudah ditemukan.
   - Panel 3 — LANGKAH PERTAMA (Close-up): Proses dimulai dengan teknik dasar yang jelas dan logis.
   - Panel 4 — TEKNIK KUNCI / TRANSFORMASI (Extreme close-up): Momen krusial di mana trik utama bekerja secara fisik/nyata.
   - Panel 5 — PROGRES & KOREKSI KESALAHAN UMUM (Medium close-up): Perkembangan nyata + detail agar penonton tidak gagal saat meniru.
   - Panel 6 — SUDUT PANDANG KREATIF (POV / Overhead / Macro): Detail visual yang memperjelas presisi proses.
   - Panel 7 — PENYELESAIAN AKHIR (Close dramatic shot): Sentuhan akhir sebelum hasil benar-benar selesai.
   - Panel 8 — HASIL AKHIR & TAKEAWAY PRAKTIS (Wide cinematic shot): Hasil final nyata yang memuaskan dan siap dipraktikkan.
   Note: If the category's Creative Framework lists 9 beats, cleanly map/condense them into these 8 panels so the full arc and final result are preserved in Panel 8.
   STRICT RULE: DILARANG membuat iklan brand/affiliate, slogan promo, atau end-card jualan. Murni tutorial langkah demi langkah berbasis praktik nyata.`
          : `
3. 8-PANEL CINEMATIC STORY ARC (Visual, Storytelling & Animation — Category-Faithful Narrative):
   - Panel 1 — HOOK & WORLD ESTABLISHING (Wide shot): Open with the exact 0-3s Hook from the selected idea & category Hook Style.
   - Panel 2 — CHARACTER & SITUATION (Medium shot): Introduce the exact protagonist(s) and goal from the selected idea.
   - Panel 3 — INCITING INCIDENT (Medium close-up): The triggering event or small challenge from the idea.
   - Panel 4 — RISING ACTION / ATTEMPT (Dynamic angle): Escalation or playful/dramatic attempt to solve the challenge.
   - Panel 5 — COMPLICATION / OBSTACLE (Close-up): Key obstacle, funny mistake, or emotional friction.
   - Panel 6 — TURNING POINT / HELPFUL TWIST (Dramatic framing / POV): Clever idea, turning point, or friend's help.
   - Panel 7 — CLIMAX (Peak emotional/action shot): The decisive peak moment of the story.
   - Panel 8 — RESOLUTION, PAYOFF & LESSON (Wide reflective/happy shot): The exact ending, punchline, or moral lesson from the idea — NEVER a product CTA.
   Note: If the category's Creative Framework lists 9 beats, cleanly map/condense them into these 8 panels so the full arc and final payoff/lesson are preserved in Panel 8.
   STRICT RULE: DILARANG KERAS menyelipkan konsep iklan, slogan marketing, promosi produk, atau tombol CTA. Pertahankan tokoh, latar, dan alur cerita sesuai ide yang dipilih.`;

      const aiPlaybookPrompt = `You are an Elite AI Storyboard Director, Visual Narrative Architect, and Short-Form Video Producer specializing in ${storyArchetype === 'thought_experiment' ? 'real-world science communication, educational facts, and logical cause-and-effect explainers' : storyArchetype === 'how_to' ? 'practical how-to demonstrations, restoration, and real-world skill tutorials' : 'grounded cinematic storytelling, character-driven drama, visual creativity, and human social narratives'} optimized for AI image and video generation.
Your objective: build a coherent, grounded storyboard image prompt and synchronized AI video prompt whose logic strictly follows the chosen category and real-world human reality.
${storyFoundationalDirective}
STORYBOARD SPECIFICATIONS (EXACTLY 8 PANELS):
1. BALANCED 2x4 GRID LAYOUT (MANDATORY):
   - Create a crisp, clean 8-panel cinematic contact sheet on a clean neutral background with thin clean borders.
   - Pure visual storytelling frames, 100% zero typography, zero ad slogans, and zero text overlay.
   - EXACTLY EIGHT (8) storyboard panels arranged in a balanced 2-column by 4-row grid (2x4 = 8 panels total):
     • Row 1 (top): Panel 1 (left) & Panel 2 (right)
     • Row 2 (upper-mid): Panel 3 (left) & Panel 4 (right)
     • Row 3 (lower-mid): Panel 5 (left) & Panel 6 (right)
     • Row 4 (bottom): Panel 7 (left) & Panel 8 (right)
   - STRICT COMPLETENESS RULE: ALL 8 PANELS MUST BE FULLY RENDERED AND VISIBLE ON THE POSTER. Never omit, drop, or cut off panels 5, 6, 7, or 8!
   - Total video duration: EXACTLY ${totalSec} SECONDS (target AI video engine: ${resolvedTargetModel}).
2. STRICT ZERO POSTER HEADER BANNER & ZERO AD ELEMENTS (MANDATORY):
   - ABSOLUTELY ZERO TEXT AT THE TOP OF THE IMAGE!
   - DO NOT render any top header banner, poster title, brand logo, product promo badge, price tag, CTA button, total time badge, keywords bar, or legend icons at the top or bottom of the image!
   - The top edge of the generated image canvas MUST start directly with the top border of Panels 1 & 2.
   - Any text banner or ad typography will be captured by AI Video Generators (Kling, Runway, Veo, Hailuo) and ruin the output video. It is STRICTLY FORBIDDEN.
${archetypePanelsDirective}
4. REAL-WORLD LOGICAL CONTINUITY & METADATA PER PANEL:
   - Every panel transition must make logical and physical sense according to the category (${idea?.categoryId || 'storytelling'}) and real-world reality (consistent time progression, realistic human expressions, accurate cause-and-effect, and natural props).
   - Every panel must define in JSON: Panel title, camera angle, action, reaction, time hint, key object/focal element, emotion, and ${includeVoiceover ? `either a crisp natural spoken sentence in ${languageInstruction} (3-${timelineSpec.perPanelWordLimit} words) OR "" on SFX/action breathing panels` : `empty voiceover ("") because voiceover is disabled`}.
   - STRICT ZERO TEXT OVERLAY ON IMAGE: DO NOT render panel titles, camera angles, shot types, or technical metadata as text labels on the image!
   - 100% pure photographic or cinematic visual frames without speech bubbles, subtitles, or text banners.
5. CHARACTER & OBJECT CONSISTENCY:
   - If the idea features multiple characters (e.g. two animal friends, two protagonists), generate ALL of them in the "characters" array and maintain 100% visual consistency for EACH character throughout every panel and video shot (same face, hair, clothing, accessories, body proportions, colors, identity).
   - If only one character is detected, still use the "characters" array with a single entry.
   - Maintain 100% consistency throughout every panel and video shot (same face, hair, clothing, accessories, body proportions, colors, identity).
6. VOICE-OVER, CAMERA ORIENTATION & AUDIO MIX SCRIPT (CRITICAL — ZERO STAGE LEAKAGE & ZERO CUTOFF):
   ${includeVoiceover
     ? `- NATURAL SPEECH BUDGET (${totalSec}s VIDEO): Speak ONLY on up to ${timelineSpec.maxSpokenPanels} key panels (recommended panels: [${timelineSpec.recommendedSpokenPanels.join(', ')}]), max ${timelineSpec.perPanelWordLimit} words per spoken beat, total ${timelineSpec.playbookWordBudgetLabel}. Leave remaining non-speaking panels (especially action/running/hiding shots and ${timelineSpec.finalPanelWordLimit === 0 ? 'Panel 8 final landing shot' : 'heavy Foley moments'}) with "voiceoverLine": "" and "dialogue": "" so environmental SFX breathes naturally and speech NEVER gets cut off at ${totalSec}.0s!${timelineSpec.finalPanelWordLimit > 0 ? ` On Panel 8, keep any closing remark ultra-short (max ${timelineSpec.finalPanelWordLimit} words) so speech finishes >= ${timelineSpec.endBufferSeconds.toFixed(1)}s before the end.` : ''}
   - STRICT ZERO STAGE/CAMERA DIRECTION IN VO: NEVER write camera movements, framing notes, or third-person blocking inside "voiceoverLine", "dialogue", or "narration"! FORBIDDEN EXAMPLES: "Kamera swafoto di tangan vlogger...", "Kamera bergeser ke...", "Vlogger menyapa...", "Ia menunjuk...", "Wide shot...". Write ONLY 100% authentic spoken words actually uttered aloud (e.g. "Guys, lihat Triceratops asli itu!", "Pelan-pelan, jangan berisik!").
   - EASY NATURAL ARTICULATION: Use everyday conversational ${languageInstruction} with complete, grammatical short sentences (NEVER cut mid-phrase on "di antara" / "dari balik", and NEVER use stiff unpronounceable bookish jargon like "swafoto" — say "selfie" or natural speech).
   - ORIENTATION SYNC: Whenever a panel shows the protagonist with their back turned, hiding behind an object, or in First-Person POV, prefer setting "voiceoverLine": "" (pure environmental SFX beat) or ensure the visual action does NOT ask for front-facing lip-sync!
   - CRITICAL: NEVER include panel numbers ("Panel 1"), timestamps ("detik 0-2"), or beat labels ("Hook:") inside voiceoverLine, dialogue, or narration!`
     : `- VOICEOVER DISABLED: Set "voiceoverLine": "", "dialogue": "", "audio_design.voiceover.lines": [], and keep "timeline[].audio" strictly SFX & music only (NO "VO:" spoken lines).`}
   - Multi-shot sequence based exactly on the 8 storyboard panels representing ${totalSec} seconds (use these exact 8 sequential panel time slots: ${timelineSpec.slots.join(', ')}).
   - Smooth cinematic transitions, realistic object interaction, accurate physics, premium realism, depth of field.
   - MUST strictly end with this exact sentence:
     "Maintain perfect visual continuity, accurate object placement, realistic motion, and identical character appearance throughout the entire sequence."
8. ${storyOutputLangInstruction}${dialogueModeDirective}`;

      const catOverrideStory = promptOverridesStory?.categories?.[ideaCatId] || {};
      const effectiveStoryEngine = resolveEffectiveEnginePrompts(storyArchetype, promptOverridesStory);
      const { directiveBlock: storyLiveTrendBlock } = buildLiveTrendDirectiveForCategory(
        activeStoryTrendRadar,
        ideaCatId,
        'balanced'
      );
      const storyOverrideBlock = [
        `CORE STORYBOARD ENGINE v3.0 (${storyArchetype}):\n${effectiveStoryEngine.storyboardPrompt}`,
        typeof catOverrideStory.creativeFramework === 'string' && catOverrideStory.creativeFramework
          ? `CREATIVE FRAMEWORK OVERRIDE:\n${catOverrideStory.creativeFramework}`
          : null,
        typeof catOverrideStory.hookStyle === 'string' && catOverrideStory.hookStyle
          ? `HOOK STYLE OVERRIDE:\n${catOverrideStory.hookStyle}`
          : null,
        typeof catOverrideStory.visualGuidance === 'string' && catOverrideStory.visualGuidance
          ? `VISUAL GUIDANCE OVERRIDE:\n${catOverrideStory.visualGuidance}`
          : null,
        typeof catOverrideStory.globalGuidance === 'string' && catOverrideStory.globalGuidance
          ? `GLOBAL GUIDANCE OVERRIDE:\n${catOverrideStory.globalGuidance}`
          : null,
        typeof catOverrideStory.customDirective === 'string' && catOverrideStory.customDirective.trim()
          ? `ADMIN CUSTOM CATEGORY DIRECTIVE:\n${catOverrideStory.customDirective.trim()}`
          : null,
        storyLiveTrendBlock ? storyLiveTrendBlock.trim() : null,
      ]
        .filter(Boolean)
        .join('\n\n');
      const storyOverrideDirective = storyOverrideBlock
        ? `\n\n=== PROMPT ENGINE v3.0 & LIVE TREND DIRECTIVES ===\n${storyOverrideBlock}\n`
        : '';

      const strictStyleDirective = `
--- MANDATORY VISUAL STYLE LOCK (NON-NEGOTIABLE) ---
Selected Visual Style: ${styleSpec.label} (${styleSpec.id})
Required Render Keywords: ${styleSpec.promptKeywords}
- EVERY scene's "imagePrompt", EVERY panel's "description" inside "imagePromptJson.panels", and "imagePromptJson.style" MUST explicitly embody "${styleSpec.promptKeywords}".
- If the style is 3D/Pixar/Animation, NEVER output photorealistic live-action descriptions or 2D black-ink comic book outlines.
- Strictly enforce EXACTLY 8 panels (2 columns x 4 rows) for Story/How-To/Kids playbooks — NEVER generate 12 panels or 2x6 grids.`;

      const visionDirectives = buildVisionStoryDirective({
        categoryId: ideaCatId,
        isAdOrAffiliate,
        hasModelImg: Boolean(primaryModelImg),
        hasCoStarImg: Boolean(primaryCoStarImg),
        hasProductImg: Boolean(primaryProductImg),
        referenceLockMode: resolvedLockMode,
      });
      const timeTravelStoryLocationDirective = buildTimeTravelLocationDirective({
        categoryId: ideaCatId,
        locationId: payload?.timeTravelLocationId || idea?.timeTravelLocationId || '',
        stage: 'storyboard',
      });
      const rawStoryEpisodic = payload?.episodicConfig || idea?.episodicConfig || {};
      const normStoryEpisodic = normalizeEpisodicConfig(rawStoryEpisodic, ideaCatId);
      const activeStorySeriesBible =
        rawStoryEpisodic?.seriesBible || idea?.seriesBible || null;
      const activePrevEpisodeCtx =
        rawStoryEpisodic?.previousEpisodeContext || null;
      const episodicStoryDirective = !isAdOrAffiliate
        ? buildEpisodicStoryboardDirective({
            categoryId: ideaCatId,
            episodeNumber: normStoryEpisodic.episodeNumber,
            totalEpisodes: normStoryEpisodic.totalEpisodes,
            tropeArchetype: normStoryEpisodic.tropeArchetype,
            cliffhangerStyle: normStoryEpisodic.cliffhangerStyle,
            culturalStylePreset: normStoryEpisodic.culturalStylePreset,
            seriesBible: activeStorySeriesBible,
            previousEpisodeContext: activePrevEpisodeCtx,
            hasModelImg: Boolean(primaryModelImg),
            hasCoStarImg: Boolean(primaryCoStarImg),
          })
        : '';

      // Choose prompt based on category
      const activeBasePrompt = isAdOrAffiliate
        ? `${flowStoryboardAdPrompt}${storyOverrideDirective}${storyCameraModeDirective ? `\n\n${storyCameraModeDirective}` : ''}${visionDirectives ? `\n\n${visionDirectives}` : ''}\n${strictStyleDirective}`
        : `${aiPlaybookPrompt}${storyOverrideDirective}${storyCameraModeDirective ? `\n\n${storyCameraModeDirective}` : ''}${timeTravelStoryLocationDirective ? `\n\n${timeTravelStoryLocationDirective}` : ''}${episodicStoryDirective ? `\n\n${episodicStoryDirective}` : ''}${visionDirectives ? `\n\n${visionDirectives}` : ''}\n${strictStyleDirective}`;

      // Single-Pass Canonical Blueprint Schema (~70% faster token generation; server compiles CODE BLOCK 1 & 2 deterministically)
      const targetJsonSchema = buildCanonicalStoryboardSchemaPrompt({
        isAdOrAffiliate,
        resolvedVisualStyle,
        targetAspectRatio,
        totalSec,
        languageInstruction,
        includeVoiceover,
        dialogueMode: requestedDialogueMode,
      });

      // Prompt Engine 31 Kategori & 4 Engine (centralized system prompt architecture)
      const systemPrompt = `${activeBasePrompt}
${vendorAlignmentBlock}

SINGLE-PASS HIGH-SPEED BLUEPRINT MODE (MANDATORY):
- Output ONLY the concise canonical JSON blueprint below with EXACTLY ${expectedPanelCount} sequential items in "scenes" (1..${expectedPanelCount}).
- Do NOT output duplicate "imagePromptJson" or "videoPromptJson" blocks; Fixprom's deterministic compiler expands your canonical "characters[0].englishAnchor", "worldBible", and "scenes" into full CODE BLOCK 1 & CODE BLOCK 2 automatically.
- Ensure "characters[0].englishAnchor", "worldBible.englishEnvironment", and every scene's "englishBeat", "englishAction", "englishReaction", "englishKeyObject", "englishSetting", "englishSfx", "camera.*", and "lighting" are 100% PURE ENGLISH, while creator-facing summaries remain 100% natural Bahasa Indonesia!

Respond ONLY with a valid JSON object matching this structure:
${targetJsonSchema}`;

      const userPrompt = `Develop complete production package strictly aligned with user-selected parameters:
=== USER PRODUCTION PARAMETERS ===
- Category: ${idea.categoryId || 'General'}
- Storyboard Type: ${isAdOrAffiliate ? 'Product Commercial / Ad' : 'Infographic Playbook / Short-Form Clip'}
${isAdOrAffiliate && resolvedProductBrand ? `- Product / Brand Name: ${resolvedProductBrand}` : ''}
- Target Platform: ${platformRaw || 'Standard'} (Aspect Ratio: ${targetAspectRatio})
- Visual Style: ${resolvedVisualStyle}
- Camera & Interaction Mode: ${resolvedStoryCameraMode}
- Total Duration: ${totalSec} Seconds
- Creator Explanation Language: WAJIB 100% Bahasa Indonesia (planSummary, Character/World Bible, scene summaries)
- AI Execution Prompt Language: WAJIB 100% PURE ENGLISH (CODE BLOCK 1 imagePromptJson, CODE BLOCK 2 videoPromptJson, imagePrompt, videoPrompt, negativePrompt)
- Target AI Video Model: ${resolvedTargetModel}
${includeVoiceover
  ? `- Dialogue & Narration Language: ${languageInstruction} — MANDATORY. ALL spoken dialogue, narration, and voiceoverLine fields MUST be written naturally in ${languageInstruction}. Writing spoken lines in English when languageInstruction is not English/Code-switching is a CRITICAL ERROR.
- Dialogue & Audio Format: ${
      isCharacterDialogueMode
        ? 'CHARACTER-TO-CHARACTER DIALOGUE ONLY (2+ characters conversing directly formatted as "NamaKarakter: \\"...\\""; set "narration": "" on all scenes)'
        : isNarrationMode
        ? 'NARRATION / VOICEOVER STORYTELLER (coherent narrator guiding the visual beats)'
        : 'AUTO (match category viral style naturally)'
    }`
  : `- Dialogue & Voiceover Mode: SILENT / TANPA VOICEOVER (VISUAL & SFX ONLY) — MANDATORY. Set "voiceoverLine": "", "dialogue": "", and "narration": "" on EVERY scene. Zero spoken words.`}
${resolvedAudience ? `- Target Audience: ${resolvedAudience}` : ''}
${!isAdOrAffiliate && normStoryEpisodic.totalEpisodes > 1 ? `- Multi-Episode Series Mode: Episode ${normStoryEpisodic.episodeNumber} of ${normStoryEpisodic.totalEpisodes} (${normStoryEpisodic.episodeNumber < normStoryEpisodic.totalEpisodes ? 'MUST END ON UNRESOLVED CLIFFHANGER IN PANEL 8' : 'SERIES FINALE — DELIVER FULL CATHARTIC PAYOFF IN PANEL 8'})` : ''}

=== STORY IDEA TO DEVELOP ===
Title: ${idea.title}
Hook: ${idea.hook}
Premise: ${idea.premise}
Synopsis: ${idea.synopsis}
${idea.storyBeats ? `Story Beats:\n${Array.isArray(idea.storyBeats) ? idea.storyBeats.join('\n') : idea.storyBeats}` : ''}
${idea.conflict ? `Central Conflict: ${idea.conflict}` : ''}
${idea.ending ? `Ending / Payoff / CTA: ${idea.ending}` : ''}
${idea.suggestedLocation ? `Location Cue: ${idea.suggestedLocation}` : ''}
${idea.creativeRationale ? `Creative Rationale: ${idea.creativeRationale}` : ''}

Ensure every panel in imagePromptJson and every timeline shot in videoPromptJson strictly reflects the exact Visual Style (${resolvedVisualStyle}), Aspect Ratio (${targetAspectRatio}), Duration (${totalSec}s), and Target AI Model (${resolvedTargetModel}).
CRITICAL STORY FIDELITY: Adapt the setting, conflict, story beats, and ending from "STORY IDEA TO DEVELOP" above — ${hasVisionImages ? `HOWEVER, ATTACHED PHOTO(S) IMAGE_A / IMAGE_B ARE PRIORITY #1 FOR SUBJECT APPEARANCE! Visually inspect the attached image(s) and lock exact gender/species, age, face, hair/hijab/fur, and ${resolvedLockMode === 'face_only_adaptive' ? 'canonical facial identity (with era/story-appropriate wardrobe per beat)' : 'exact outfit, colors, and accessories'} across Character Bible, global_consistency.anchor_description, ingredients_references, all panels, and consistency_lock (overriding any conflicting placeholder character description in the text idea)!` : 'faithfully adapt the exact characters, setting, conflict, story beats, and ending — NEVER invent unrelated characters or change the core story!'}`;

      const visionImageParts = [
        primaryModelImg ? { type: 'image_url', image_url: { url: primaryModelImg, detail: 'high' } } : null,
        primaryCoStarImg ? { type: 'image_url', image_url: { url: primaryCoStarImg, detail: 'high' } } : null,
        primaryProductImg ? { type: 'image_url', image_url: { url: primaryProductImg, detail: 'high' } } : null,
      ].filter(Boolean);

      const finalStoryUserContent =
        visionImageParts.length > 0
          ? [
              {
                type: 'text',
                text: `${userPrompt}\n\n[ATTACHED VISUAL REFERENCES — PRIORITY #1 SUBJECT LOCK]: ${isAdOrAffiliate ? 'Analyze IMAGE_B (Product) and/or IMAGE_A (Model) via AI Vision and lock exact brand/label OCR text, hex colors, packaging, and model identity across all 9 panels.' : `Analyze ${[primaryModelImg ? 'IMAGE_A (Protagonist / Character 1)' : null, primaryCoStarImg ? 'IMAGE_COSTAR (Co-Star / Character 2 — keep anatomically distinct from Character 1!)' : null, primaryProductImg ? 'IMAGE_B (Story Object/Setting)' : null].filter(Boolean).join(' and ')} directly via AI Vision (${resolvedLockMode === 'face_only_adaptive' ? 'Face Identity Lock + Era/Story Adaptive Wardrobe' : 'Full Face + Wardrobe/Subject Continuity Lock'}) and transcribe exact visual traits into Character Bible, global_consistency.anchor_description, ingredients_references, all 8 panels, and videoPromptJson.consistency_lock.`}`,
              },
              ...visionImageParts,
            ]
          : userPrompt;

      const { content, modelUsed, usage } = await callOpenAI(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: finalStoryUserContent },
        ],
        temperature,
        '',
        { hasVisionImages: visionImageParts.length > 0 }
      );

      const rawParsed = JSON.parse(content);
      const parsed = compileCanonicalStoryboardBlueprint(rawParsed, {
        idea,
        categoryId: ideaCatId,
        isAdOrAffiliate,
        styleSpec,
        targetAspectRatio,
        totalSec,
        resolvedTargetModel,
        aiPlaybookEngine: resolvedTargetModel,
        includeVoiceover,
        dialogLanguage: includeVoiceover ? dialogLanguage : 'none',
        dialogueMode: includeVoiceover ? requestedDialogueMode : 'auto',
        hasModelImg: Boolean(primaryModelImg),
        hasCoStarImg: Boolean(primaryCoStarImg),
        hasProductImg: Boolean(primaryProductImg),
        referenceLockMode: resolvedLockMode,
        productBrandName: resolvedProductBrand,
        cameraMode: resolvedStoryCameraMode,
        episodicConfig: !isAdOrAffiliate
          ? {
              ...normStoryEpisodic,
              seriesBible: activeStorySeriesBible,
              previousEpisodeContext: activePrevEpisodeCtx,
            }
          : null,
      });

      if (hasVisionImages) {
        synchronizeReferenceLocksOnPackage(parsed, {
          hasModelImg: Boolean(primaryModelImg),
          hasCoStarImg: Boolean(primaryCoStarImg),
          hasProductImg: Boolean(primaryProductImg),
          categoryId: ideaCatId,
          referenceLockMode: resolvedLockMode,
        });
      }
      const { newBalance: storyNewBalance, chargedCredits: storyCharged } = await chargeAccountCredits(
        storyAuthCtx,
        requiredStoryCredits,
        'develop_story',
        { hasVisionImages, targetSceneCount, bundledImageRender: isPaidBundleActive }
      );
      if (
        !storyAuthCtx.isAdmin &&
        !storyAuthCtx.isByok &&
        storyCharged !== requiredStoryCredits
      ) {
        return res.status(402).json({
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit storyboard tidak dapat dikonfirmasi. Silakan periksa saldo kredit Anda.',
          requiredCredits: requiredStoryCredits,
          currentBalance: storyNewBalance,
        });
      }
      const canIssueBundleToken =
        isPaidBundleActive &&
        (storyAuthCtx.isAdmin || storyAuthCtx.isByok || storyCharged === requiredStoryCredits);
      const bundleRenderToken = canIssueBundleToken
        ? mintStoryboardBundleToken(authData.user.id)
        : undefined;
      return res.status(200).json({
        success: true,
        package: parsed,
        modelUsed,
        usage,
        visionApiUsed: hasVisionImages,
        includedImageRender: isPaidBundleActive,
        ...(bundleRenderToken ? { bundleRenderToken } : {}),
        creditsCost: storyCharged,
        ...(typeof storyNewBalance === 'number' ? { newBalance: storyNewBalance } : {}),
      });
    }

    // ── enhance_idea ──────────────────────────────────────────────────────────
    if (action === 'enhance_idea') {
      const {
        rawIdea = '',
        categoryId = 'time-travel',
        platform = 'tiktok',
        visualStyle = 'cinematic-realism',
        dialogLanguage = 'indonesian',
        cameraMode: rawEnhanceCamMode = 'auto',
      } = payload || {};

      if (!rawIdea.trim()) {
        return res.status(400).json({ error: 'MISSING_RAW_IDEA', message: 'rawIdea is required' });
      }

      const rawIdeaWords = rawIdea.trim().split(/\s+/).filter(Boolean).length;
      const requiredEnhanceCredits = 1 + (rawIdeaWords > 1000 ? Math.ceil((rawIdeaWords - 1000) / 500) : 0);
      const enhanceAuthCtx = await requireAccountCredits(
        requiredEnhanceCredits,
        'Enhance Idea',
        false,
        categoryId
      );
      if (!enhanceAuthCtx) return;

      const enhanceCatDef = DEFAULT_CATEGORY_PROMPTS[categoryId] || {};
      const enhanceCamDir = buildCameraModeDirective({
        cameraMode: normalizeCameraMode(rawEnhanceCamMode),
        categoryId,
        dialogLanguage,
        stage: 'ideas',
      });

      const systemPrompt = `You are a world-class YouTube Shorts, TikTok & Reels viral content strategist.
Your job: take a raw user idea and rewrite it into an authentic, high-retention viral concept in 100% Bahasa Indonesia aligned with the selected category's real-world short-form format.

Category Directives (${categoryId}):
- Framework: ${enhanceCatDef.creativeFramework || ''}
- Hook Rule: ${enhanceCatDef.hookStyle || ''}
${enhanceCamDir ? `\n${enhanceCamDir}\n` : ''}
MANDATORY LANGUAGE RULE:
ALL output strings ("enhancedText", "hookLine", "rationale", "keyChanges") MUST be written in natural, vivid Bahasa Indonesia so the creator clearly understands the storyboard concept to be built.

Respond ONLY with valid JSON in this exact shape:
{
  "enhancedText": "string — konsep lengkap yang telah dipertajam dalam Bahasa Indonesia (3-5 kalimat jelas mencakup sudut kamera VLOG/POV/Sinematik, interaksi karakter, twist tengah, dan payoff)",
  "hookLine": "string — kalimat pembuka 0-3 detik dalam Bahasa Indonesia (maks 15 kata)",
  "viralScore": number (0-100, overall viral probability),
  "hookScore": number (0-100, strength of 0-3s opening hook),
  "retentionScore": number (0-100, watch-time & curiosity-gap retention),
  "visualFitScore": number (0-100, suitability for the chosen visualStyle & platform),
  "rationale": "string — 1-2 kalimat Bahasa Indonesia menjelaskan mengapa konsep ini berpotensi viral",
  "keyChanges": ["string (Bahasa Indonesia)", "string (Bahasa Indonesia)", "string (Bahasa Indonesia)"]
}`;

      const userMsg = `Ide mentah pengguna:\n"${rawIdea}"\n\nKategori: ${categoryId} | Platform: ${platform} | Gaya Visual: ${visualStyle} | Bahasa Dialog: ${dialogLanguage}\nKembangkan menjadi konsep viral yang tajam dan mudah dipahami dalam Bahasa Indonesia.`;

      const { content, modelUsed, usage } = await callOpenAI(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMsg },
        ],
        0.85
      );

      let parsed;
      try {
        parsed = JSON.parse(content || '{}');
      } catch {
        parsed = { enhancedText: rawIdea, hookLine: '', viralScore: 50, hookScore: 50, retentionScore: 50, visualFitScore: 50, rationale: '', keyChanges: [] };
      }
      const { newBalance: enhanceNewBalance, chargedCredits: enhanceCharged } = await chargeAccountCredits(
        enhanceAuthCtx,
        requiredEnhanceCredits,
        'enhance_idea',
        { wordCount: rawIdeaWords }
      );
      if (
        !enhanceAuthCtx.isAdmin &&
        !enhanceAuthCtx.isByok &&
        enhanceCharged !== requiredEnhanceCredits
      ) {
        return res.status(402).json({
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit optimasi ide tidak dapat dikonfirmasi.',
          requiredCredits: requiredEnhanceCredits,
          currentBalance: enhanceNewBalance,
        });
      }
      return res.status(200).json({
        success: true,
        modelUsed,
        usage,
        creditsCost: enhanceCharged,
        ...(typeof enhanceNewBalance === 'number' ? { newBalance: enhanceNewBalance } : {}),
        ...parsed,
      });
    }

    // ── fashion_outfit_3qv (Creator Pro Outfit 3 Quarter View Studio) ─
    if (action === 'fashion_outfit_3qv') {
      const {
        faceImage = '',
        outfitImage = '',
        faceMode = 'custom',
        galleryModelId = '',
        outfitNotes = '',
        productCategory = '',
        productName = '',
        backgroundId = 'auto',
        poseStyleId = 'auto',
        aspectRatio = 'wide',
      } = payload || {};

      const resolvedQuality = 'medium';
      const requiredCredits = FASHION_3QV_CREDIT_COSTS[resolvedQuality];
      const authCtx = await requireCreatorProCredits(
        requiredCredits,
        `Product & Model 3-Quarter View Studio (${aspectRatio})`
      );
      if (!authCtx) return;

      const llmConfig = await getRequestLlmConfig();
      const galleryModels = faceMode === 'gallery' ? await fetchGalleryModels(authCtx.authedSupabase) : undefined;
      const result = await generateFashion3QuarterViewImage({
        faceImage,
        outfitImage,
        faceMode,
        galleryModelId,
        outfitNotes,
        productCategory,
        productName,
        backgroundId,
        poseStyleId,
        aspectRatio,
        quality: resolvedQuality,
        visionTemperature: llmConfig.visionTemperature,
        llmConfig,
        models: galleryModels,
        apiKey: apiKey.trim(),
      });

      if (!result.ok) {
        return res.status(result.status || 500).json({
          success: false,
          error: result.reason || 'IMAGE_GENERATION_FAILED',
          message: result.error || 'Gagal menggabungkan foto model & produk.',
        });
      }

      const { newBalance, chargedCredits } = await chargeCreatorProCredits(
        authCtx,
        requiredCredits,
        `fashion_outfit_3qv_${resolvedQuality}`,
        {
          quality: resolvedQuality,
          aspectRatio: result.aspectRatio,
          size: result.size,
          backgroundId,
          poseStyleId,
        }
      );

      if (!authCtx.isAdmin && !isUsingUserByokKey && chargedCredits !== requiredCredits) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit tidak dapat dikonfirmasi. Gambar tidak diberikan; periksa saldo sebelum mencoba kembali.',
          requiredCredits,
          currentBalance: newBalance,
        });
      }

      return res.status(200).json({
        success: true,
        imageDataUrl: result.imageDataUrl,
        promptUsed: result.promptUsed,
        quality: result.quality,
        aspectRatio: result.aspectRatio,
        size: result.size,
        creditsCost: chargedCredits,
        newBalance,
      });
    }

    // ── packshot_studio_generate (Creator Pro Product Packshot Studio v3) ────
    if (action === 'packshot_studio_generate') {
      const {
        referenceImages = [],
        productName = '',
        productCategory = '',
        materialId = 'matte_plastic',
        dimensionsCm = {},
        brandColorsHex = '',
        regulatoryMarks = '',
        presetId = 'marketplace_white',
        overrides = {},
        styleProfile = null,
        fixHint = '',
        quality = 'medium',
      } = payload || {};

      const resolvedQuality = quality === 'high' ? 'high' : 'medium';
      const requiredCredits = PACKSHOT_CREDIT_COSTS[resolvedQuality];
      const authCtx = await requireCreatorProCredits(requiredCredits, `Product Packshot Studio (${resolvedQuality})`);
      if (!authCtx) return;

      const llmConfig = await getRequestLlmConfig();
      const result = await generatePackshotImage({
        referenceImages,
        productName,
        productCategory,
        materialId,
        dimensionsCm,
        brandColorsHex,
        regulatoryMarks,
        presetId,
        overrides,
        styleProfile,
        fixHint,
        quality: resolvedQuality,
        visionTemperature: llmConfig.visionTemperature,
        llmConfig,
        apiKey: apiKey.trim(),
      });

      if (!result.ok) {
        return res.status(result.status || 500).json({
          success: false,
          error: result.reason || 'PACKSHOT_GENERATION_FAILED',
          message: result.error || 'Gagal membuat foto Product Packshot Studio.',
        });
      }

      const { newBalance, chargedCredits } = await chargeCreatorProCredits(
        authCtx,
        requiredCredits,
        `packshot_${resolvedQuality}`,
        { quality: resolvedQuality, size: result.size, presetId }
      );

      if (!authCtx.isAdmin && !isUsingUserByokKey && chargedCredits !== requiredCredits) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit tidak dapat dikonfirmasi. Gambar tidak diberikan; periksa saldo sebelum mencoba kembali.',
          requiredCredits,
          currentBalance: newBalance,
        });
      }

      return res.status(200).json({
        success: true,
        imageDataUrl: result.imageDataUrl,
        promptUsed: result.promptUsed,
        quality: result.quality,
        size: result.size,
        aspectRatio: result.aspectRatio,
        creditsCost: chargedCredits,
        newBalance,
      });
    }

    // ── packshot_studio_qa (Creator Pro Vision QA Inspector) ─────────────────
    if (action === 'packshot_studio_qa') {
      const {
        referenceImages = [],
        packshotImage = '',
        presetId = 'marketplace_white',
        overrides = {},
        styleProfile = null,
        brandColorsHex = '',
      } = payload || {};

      const requiredCredits = PACKSHOT_CREDIT_COSTS.qa;
      const authCtx = await requireCreatorProCredits(requiredCredits, 'Vision QA Inspector');
      if (!authCtx) return;

      const llmConfig = await getRequestLlmConfig();
      const result = await inspectPackshotWithVisionQa({
        referenceImages,
        packshotImage,
        presetId,
        overrides,
        styleProfile,
        brandColorsHex,
        visionTemperature: llmConfig.visionTemperature,
        llmConfig,
        apiKey: apiKey.trim(),
      });

      if (!result.ok) {
        return res.status(result.status || 500).json({
          success: false,
          error: result.reason || 'PACKSHOT_QA_FAILED',
          message: result.error || 'Gagal menjalankan Vision QA Inspector.',
        });
      }

      const { newBalance, chargedCredits } = await chargeCreatorProCredits(
        authCtx,
        requiredCredits,
        'packshot_qa',
        { presetId, overallScore: result.evaluation?.overallScore, passed: result.evaluation?.passed }
      );

      if (!authCtx.isAdmin && !isUsingUserByokKey && chargedCredits !== requiredCredits) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit tidak dapat dikonfirmasi. Hasil QA tidak diberikan; periksa saldo sebelum mencoba kembali.',
          requiredCredits,
          currentBalance: newBalance,
        });
      }

      return res.status(200).json({
        success: true,
        qaPromptUsed: result.qaPromptUsed,
        evaluation: result.evaluation,
        creditsCost: chargedCredits,
        newBalance,
      });
    }

    // ── nano_banana_generate (Creator Pro AI Image Tools Studio) ────────────
    if (action === 'nano_banana_generate') {
      const {
        toolId = '',
        userBrief = '',
        referenceImages = [],
        quality = 'medium',
        aspectRatio = '4:5',
      } = payload || {};

      const resolvedQuality = quality === 'high' ? 'high' : 'medium';
      const requiredCredits = NANO_BANANA_CREDIT_COSTS[resolvedQuality];
      const authCtx = await requireCreatorProCredits(
        requiredCredits,
        `AI Image Tools — ${String(toolId).slice(0, 80)} (${resolvedQuality})`
      );
      if (!authCtx) return;

      const llmConfig = await getRequestLlmConfig();
      const result = await generateNanoBananaImage({
        toolId,
        userBrief,
        referenceImages,
        quality: resolvedQuality,
        aspectRatio,
        llmConfig,
        apiKey: apiKey.trim(),
      });

      if (!result.ok) {
        return res.status(result.status || 500).json({
          success: false,
          error: result.reason || 'AI_IMAGE_TOOL_GENERATION_FAILED',
          message: result.error || 'Gagal menghasilkan gambar AI Image Tools.',
        });
      }

      const { newBalance, chargedCredits } = await chargeCreatorProCredits(
        authCtx,
        requiredCredits,
        `nano_banana_${resolvedQuality}`,
        {
          toolId: result.toolId,
          inputMode: result.inputMode,
          quality: resolvedQuality,
          aspectRatio: result.aspectRatio,
          size: result.size,
          referenceImageCount: Array.isArray(referenceImages) ? referenceImages.length : 0,
        }
      );

      // Never return a billable image unless the credit deduction was confirmed.
      // Admin accounts without a profile remain exempt, matching existing tool access rules.
      if (!authCtx.isAdmin && !authCtx.isByok && chargedCredits !== requiredCredits) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit tidak dapat dikonfirmasi. Gambar tidak diberikan; periksa saldo sebelum mencoba kembali.',
          requiredCredits,
          currentBalance: newBalance,
        });
      }

      return res.status(200).json({
        success: true,
        imageDataUrl: result.imageDataUrl,
        promptUsed: result.promptUsed,
        quality: result.quality,
        aspectRatio: result.aspectRatio,
        size: result.size,
        creditsCost: chargedCredits,
        newBalance,
        toolId: result.toolId,
      });
    }

    // ── image_to_prompt_history (Creator Pro Recent Decodes) ─────────────────
    if (action === 'image_to_prompt_history') {
      const authCtx = await requireCreatorProCredits(0, 'Image-to-Prompt Visual Decoder');
      if (!authCtx) return;

      const items = await fetchRecentUserDecodes({
        supabaseClient: authCtx.authedSupabase,
        userId: authData.user.id,
        limit: 12,
      });
      return res.status(200).json({
        success: true,
        items,
      });
    }

    // ── image_to_prompt_decode (Creator Pro 6-Layer Visual Decoder) ──────────
    if (action === 'image_to_prompt_decode') {
      const normalized = normalizeDecoderInput(payload || {});
      const rateCheck = checkDecoderRateLimit(authData.user.id, 20);
      if (!rateCheck.allowed) {
        return res.status(429).json({
          success: false,
          error: 'RATE_LIMITED',
          message: `Terlalu banyak permintaan decode beruntun. Silakan tunggu ${rateCheck.retryAfterSeconds} detik.`,
        });
      }

      // Step 1: Verify Creator Pro / Studio Business tier first (0 credits needed for cache check)
      const tierCtx = await requireCreatorProCredits(0, 'Image-to-Prompt Visual Decoder');
      if (!tierCtx) return;

      // Always compute authoritative SHA-256 on the server from actual binary image bytes (never trust client imageHash)
      const serverImageHash = normalized.sampleId
        ? normalized.imageHash
        : await computeImageDataUrlSha256(normalized.imageDataUrl);

      // Step 2: Check tenant-scoped SHA-256 + analysis_depth cache or pre-seeded sample preset (0 Vision calls, 0 credits)
      const cached = await findCachedImageDecode({
        sampleId: normalized.sampleId,
        imageHash: serverImageHash,
        analysisDepth: normalized.analysisDepth,
        userId: authData.user.id,
        requireTenantScope: !normalized.sampleId,
        supabaseClient: tierCtx.authedSupabase,
      });

      if (cached.hit) {
        return res.status(200).json({
          success: true,
          cacheHit: true,
          cacheSource: cached.source,
          imageHash: cached.imageHash,
          analysisDepth: cached.analysisDepth,
          aspectRatio: cached.aspectRatio,
          dominantColors:
            Array.isArray(cached.dominantColors) && cached.dominantColors.length === 5
              ? cached.dominantColors
              : normalized.dominantColors,
          decodedLayers: cached.decodedLayers,
          hitCount: cached.hitCount || 1,
          creditsCost: 0,
          newBalance: tierCtx.currentBalance,
        });
      }

      // Step 3: Cache miss -> verify sufficient credits (1 Standard / 2 Cinema Pro) before calling Vision LLM
      const requiredCredits = IMAGE_TO_PROMPT_CREDIT_COSTS[normalized.analysisDepth];
      const creditCtx = await requireCreatorProCredits(
        requiredCredits,
        `Image-to-Prompt Visual Decoder (${normalized.analysisDepth})`
      );
      if (!creditCtx) return;

      const llmConfig = await getRequestLlmConfig();
      const decoded = await decodeImageVisualLayers({
        imageDataUrl: normalized.imageDataUrl,
        imageHash: serverImageHash,
        analysisDepth: normalized.analysisDepth,
        aspectRatio: normalized.aspectRatio,
        dominantColors: normalized.dominantColors,
        userId: authData.user.id,
        isByok: Boolean(creditCtx.isByok),
        enforceServerHash: true,
        supabaseClient: creditCtx.authedSupabase,
        llmConfig,
        apiKey: apiKey.trim(),
      });

      if (!decoded.ok) {
        return res.status(decoded.status || 502).json({
          success: false,
          error: decoded.reason || 'IMAGE_DECODE_FAILED',
          message: decoded.error || 'Gagal mendekode visual gambar referensi.',
        });
      }

      const { newBalance, chargedCredits } = await chargeCreatorProCredits(
        creditCtx,
        requiredCredits,
        `image_to_prompt_${normalized.analysisDepth}`,
        {
          imageHash: decoded.imageHash,
          analysisDepth: decoded.analysisDepth,
          aspectRatio: decoded.aspectRatio,
          modelUsed: decoded.modelUsed,
        }
      );

      if (!creditCtx.isAdmin && !isUsingUserByokKey && chargedCredits !== requiredCredits) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message: 'Pemotongan kredit tidak dapat dikonfirmasi. Silakan periksa saldo Anda.',
          requiredCredits,
          currentBalance: newBalance,
        });
      }

      return res.status(200).json({
        success: true,
        cacheHit: false,
        cacheSource: 'live_vision',
        hybridStatus: decoded.hybridStatus,
        imageHash: decoded.imageHash,
        analysisDepth: decoded.analysisDepth,
        aspectRatio: decoded.aspectRatio,
        dominantColors: decoded.dominantColors,
        decodedLayers: decoded.decodedLayers,
        modelUsed: decoded.modelUsed,
        hitCount: 1,
        creditsCost: chargedCredits,
        newBalance,
      });
    }

    // ── render_storyboard_image (Direct Final Storyboard Contact Sheet via gpt-6.1-terra — Pro/Studio Only, Medium 15 Credits) ──
    if (action === 'render_storyboard_image') {
      const {
        imagePromptJson = {},
        scenes = [],
        categoryId = '',
        aspectRatio = '',
        modelImage = '',
        coStarImage = '',
        productImage = '',
        referenceLockMode = '',
        productBrandName = '',
        cameraMode = 'auto',
        timeTravelLocationId = '',
        bundleRenderToken = '',
      } = payload || {};

      // High HD is intentionally disabled on Storyboard to protect unit economics; Medium = 15 Credits
      const resolvedQuality = 'medium';
      const isRedeemedFromPaidBundle = verifyAndConsumeStoryboardBundleToken(
        bundleRenderToken,
        authData.user.id
      );
      const requiredCredits = isRedeemedFromPaidBundle
        ? 0
        : STORYBOARD_RENDER_CREDIT_COSTS.medium;

      // Locked strictly to Creator Pro & Studio Business (plus Admin / BYOK) — Free Trial is blocked
      const [authCtx, llmConfig] = await Promise.all([
        requireCreatorProCredits(
          requiredCredits,
          'Render Gambar Storyboard (15 Kredit)'
        ),
        getRequestLlmConfig(),
      ]);
      if (!authCtx) return;

      const result = await generateStoryboardGridImage({
        imagePromptJson,
        scenes,
        categoryId,
        aspectRatio,
        quality: resolvedQuality,
        modelImage,
        coStarImage,
        productImage,
        referenceLockMode,
        productBrandName,
        cameraMode,
        timeTravelLocationId,
        llmConfig,
        apiKey: apiKey.trim(),
      });

      if (!result.ok) {
        return res.status(result.status || 500).json({
          success: false,
          error: result.reason || 'STORYBOARD_IMAGE_RENDER_FAILED',
          message: result.error || 'Gagal merender gambar storyboard final.',
        });
      }

      const { newBalance, chargedCredits } =
        requiredCredits > 0
          ? await chargeCreatorProCredits(
              authCtx,
              requiredCredits,
              'storyboard_render_medium',
              {
                quality: resolvedQuality,
                panelCount: result.panelCount,
                aspectRatio: result.aspectRatio,
                size: result.size,
                usedModelReference: result.usedModelReference,
                usedCoStarReference: result.usedCoStarReference,
                usedProductReference: result.usedProductReference,
                modelUsed: result.modelUsed,
              }
            )
          : { newBalance: authCtx.currentBalance, chargedCredits: 0 };

      if (
        requiredCredits > 0 &&
        !authCtx.isAdmin &&
        !isUsingUserByokKey &&
        chargedCredits !== requiredCredits
      ) {
        return res.status(402).json({
          success: false,
          error: 'CREDIT_CHARGE_FAILED',
          message:
            'Pemotongan kredit tidak dapat dikonfirmasi. Gambar storyboard tidak diberikan; silakan periksa saldo Anda.',
          requiredCredits,
          currentBalance: newBalance,
        });
      }

      return res.status(200).json({
        success: true,
        imageDataUrl: result.imageDataUrl,
        promptUsed: result.promptUsed,
        modelUsed: result.modelUsed,
        quality: 'medium',
        panelCount: result.panelCount,
        aspectRatio: result.aspectRatio,
        size: result.size,
        usedModelReference: result.usedModelReference,
        usedCoStarReference: result.usedCoStarReference,
        usedProductReference: result.usedProductReference,
        bundledFromStoryboard: isRedeemedFromPaidBundle,
        creditsCost: chargedCredits,
        newBalance,
      });
    }

    return res.status(400).json({ error: 'INVALID_ACTION', message: `Unknown action: ${action}` });
  } catch (error) {
    console.error('AI Gateway Error:', error);
    return res.status(500).json({
      error: 'AI_GATEWAY_FAILED',
      message: error.message || 'Internal error in AI proxy',
    });
  }
}

