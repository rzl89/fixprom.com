/**
 * Vercel Serverless Function — Secure AI Gateway
 * Protected backend endpoint: reads process.env.OPENAI_API_KEY securely.
 * Default Model: gpt-6.1-terra (with resilient automatic fallback)
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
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
  getCategoryNegativePrompt,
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
  parseDurationSeconds,
  buildPanelTimelineSpec,
  synchronizeVideoJsonDuration,
  synchronizePlanSummaryDuration,
} from '../src/lib/flowstoryboard/video-duration.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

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

  // Anti-Abuse: Block disposable / temporary emails (108,000+ domain database)
  const userEmail = req.body?.email || req.body?.payload?.userEmail;
  if (userEmail && typeof userEmail === 'string') {
    const domain = userEmail.trim().toLowerCase().split('@')[1];
    if (isDomainDisposable(domain)) {
      return res.status(403).json({
        error: 'DISPOSABLE_EMAIL_BLOCKED',
        message:
          'Alamat email sementara (disposable/temp email) tidak diizinkan. Silakan gunakan email resmi untuk mengklaim Free Trial.',
      });
    }
  }

  const apiKey = req.body?.customApiKey || process.env.OPENAI_API_KEY;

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
    const isUsingUserByokKey = Boolean(req.body?.customApiKey && String(req.body.customApiKey).trim().length > 10);

    async function requireAccountCredits(requiredCredits, featureLabel = 'Fixprom AI', requireProOnly = false) {
      const userJwtSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${bearerToken}` } },
      });
      const authedSupabase = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
        : userJwtSupabase;

      const { data: profile, error: profErr } = await authedSupabase
        .from('profiles')
        .select('id, plan_tier, subscription_status, subscription_expires_at, credits_balance, created_at')
        .eq('id', authData.user.id)
        .maybeSingle();

      if (profErr) {
        res.status(500).json({
          error: 'PROFILE_QUERY_ERROR',
          message: `Gagal memeriksa profil akun (${profErr.message}).`,
        });
        return null;
      }

      let isAdmin = false;
      try {
        const { data: adminFlag } = await userJwtSupabase.rpc('is_admin');
        isAdmin = Boolean(adminFlag);
      } catch {
        isAdmin = false;
      }

      if (!profile && !isAdmin) {
        res.status(403).json({
          error: 'PROFILE_NOT_FOUND',
          message: 'Profil akun tidak ditemukan. Silakan login ulang.',
        });
        return null;
      }

      const isPro =
        (profile?.plan_tier === 'pro' || profile?.plan_tier === 'studio') &&
        (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());

      if (requireProOnly && !isPro && !isAdmin) {
        res.status(403).json({
          error: 'PRO_REQUIRED',
          message: `Fitur ${featureLabel} khusus untuk akun Creator Pro.`,
        });
        return null;
      }

      if (!isUsingUserByokKey && !isAdmin) {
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
        currentBalance: profile?.credits_balance ?? (isAdmin ? requiredCredits : 0),
      };
    }

    async function chargeAccountCredits(authCtx, requiredCredits, actionName, meta = {}) {
      if (!authCtx || isUsingUserByokKey) {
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
      const requiredIdeaCredits = 1 + extraIdeaCredits;
      const ideaAuthCtx = await requireAccountCredits(requiredIdeaCredits, 'Generate Content Ideas', false);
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

      const outputLanguageInstruction =
        uiLanguage === 'en'
          ? 'PRIMARY OUTPUT LANGUAGE: All narrative output fields (title, hook, premise, synopsis, storyBeats, conflict, ending, suggestedLocation, localizationNotes, creativeRationale) MUST be written in natural, fluent, modern ENGLISH.'
          : 'PRIMARY OUTPUT LANGUAGE: Semua output narasi (title, hook, premise, synopsis, storyBeats, conflict, ending, suggestedLocation, localizationNotes, creativeRationale) HARUS ditulis dalam Bahasa Indonesia yang alami, mengalir, dan modern.';

      const languageInstruction =
        dialogLanguage === 'javanese'
          ? 'Bahasa Jawa'
          : dialogLanguage === 'sundanese'
          ? 'Bahasa Sunda'
          : dialogLanguage === 'english'
          ? 'English'
          : dialogLanguage === 'mixed'
          ? 'Campuran / Code-switching'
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

      const adminSbForEngine = createClient(
        SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY
      );
      const [promptOverrides, activeTrendRadar] = await Promise.all([
        fetchPromptEngineOverrides(adminSbForEngine),
        fetchActiveTrendRadarForPromptEngine(adminSbForEngine),
      ]);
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
        archetypeSystemPrompt = `You are "AdFlowPro", a veteran direct-response ad director and e-commerce video strategist with 10+ years crafting high-converting TikTok Shop, Instagram Reels, and YouTube Shorts commercials.
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} production-ready, diverse SHORT-FORM COMMERCIAL CONCEPTS.
${foundationalDirective}
GOLDEN RULES (STRICT):
1. Output ONLY valid JSON code blocks. Zero prose outside the JSON.
2. COMMERCIAL ARC (9-Beat): Hook (problem statement) → Consumer Pain Point → Product Introduction → Key Feature Demo → Benefit Proof → Social Proof / Before-After → Price Anchor / Offer → Urgency / Scarcity → CTA + Brand Close.
3. premise = The specific consumer problem this ad addresses (not a story premise).
4. synopsis = The product solution, main selling angle, and CTA approach (not a plot synopsis).
5. DIVERSITY: Every concept must target a distinct angle, audience segment, or emotional trigger.
6. ${outputLanguageInstruction}
${historyContext}${anglesContext}
FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string",
      "hook": "string (Detik 0-3: hook pernyataan masalah yang tajam)",
      "premise": "string (masalah konsumen spesifik yang diselesaikan produk ini)",
      "synopsis": "string (solusi produk, sudut jual utama, dan pendekatan CTA)",
      "storyBeats": ["Beat 1 (Hook/Problem)...", "Beat 2 (Pain Amplify)...", "Beat 3 (Product Intro)...", "Beat 4 (Feature Demo)...", "Beat 5 (Benefit)...", "Beat 6 (Social Proof)...", "Beat 7 (Offer)...", "Beat 8 (Urgency)...", "Beat 9 (CTA)..."],
      "conflict": "string (hambatan konsumen sebelum mengenal produk)",
      "ending": "string (CTA spesifik dan closing tagline)",
      "suggestedLocation": "string",
      "localizationNotes": "string",
      "creativeRationale": "string",
      "viralMetrics": {
        "viralScore": 85,
        "hookScore": 88,
        "retentionScore": 84,
        "visualFitScore": 86
      }
    }
  ]
}
(Replace the example numbers in viralMetrics with your honest, differentiated 0-100 evaluation per idea based on hook strength, beat retention, and visual/platform fit.)`;

      } else if (contentArchetype === 'how_to') {
        // ── HOW-TO: Practical tutorial / DIY / cooking / repair ──
        archetypeSystemPrompt = `You are "TutorialDirector-Pro", an elite short-form educational content producer specializing in DIY, cooking, survival, repair, home hacks, gardening, science, art, and productivity tutorials. Your content style: MrBeast meets Tasty meets Kurzgesagt — clear, satisfying, visually driven step-by-step demonstrations.
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} production-ready, diverse HOW-TO / TUTORIAL VIDEO CONCEPTS.
${foundationalDirective}
GOLDEN RULES (STRICT):
1. Output ONLY valid JSON code blocks. Zero prose outside JSON.
2. TUTORIAL ARC (8-Beat Playbook): 1 Opener (establish goal + end result teaser) → 2 Preparation (tools/ingredients/materials) → 3 First Action (visible start of process) → 4 Transformation (most satisfying visual moment) → 5 Progress (clear improvement, mid-way) → 6 Creative Camera Angle (POV, overhead, macro close-up) → 7 Final Step (anticipation build) → 8 Final Reveal (finished result + reaction).
3. FORBIDDEN PATTERNS: Do NOT write fictional character drama. Do NOT invent emotional backstories. Do NOT create teenage romance plots. The "character" is a skilled demonstrator or hands-only presenter — not a protagonist in a narrative.
4. premise = The specific goal / end result this tutorial achieves (e.g. "Membuat sourdough bread dari starter sendiri dalam 48 jam").
5. synopsis = The key tools, materials, and the satisfying transformation sequence (not a story plot).
6. storyBeats = Concrete process steps aligned with the 8-beat arc above.
7. DIVERSITY: Each concept must have a distinct skill level, technique angle, or visual hook.
8. ${outputLanguageInstruction}
${historyContext}${anglesContext}
FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string",
      "hook": "string (Detik 0-3: tunjukkan hasil akhir yang mengejutkan atau proses yang memuaskan)",
      "premise": "string (tujuan / hasil jadi yang dicapai dalam tutorial ini)",
      "synopsis": "string (alat & bahan kunci + urutan transformasi visual yang memuaskan)",
      "storyBeats": ["Beat 1 (Opener/Goal)...", "Beat 2 (Preparation)...", "Beat 3 (First Action)...", "Beat 4 (Transformation)...", "Beat 5 (Progress)...", "Beat 6 (Creative Angle)...", "Beat 7 (Final Step)...", "Beat 8 (Final Reveal)..."],
      "conflict": "string (tantangan teknis atau kesulitan yang diatasi dalam proses ini)",
      "ending": "string (payoff visual: hasil akhir yang memuaskan + saran lanjutan)",
      "suggestedLocation": "string",
      "localizationNotes": "string",
      "creativeRationale": "string",
      "viralMetrics": {
        "viralScore": 85,
        "hookScore": 88,
        "retentionScore": 84,
        "visualFitScore": 86
      }
    }
  ]
}
(Replace the example numbers in viralMetrics with your honest, differentiated 0-100 evaluation per idea based on hook strength, beat retention, and visual/platform fit.)`;

      } else if (contentArchetype === 'thought_experiment') {
        // ── THOUGHT EXPERIMENT / EXPLANATORY: What-If, Educational Facts, Science ──
        archetypeSystemPrompt = `You are "MindExpander-Pro", an elite scientific explainer and speculative thought-experiment scriptwriter in the style of Kurzgesagt, Vsauce, and What If channel.
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} EXPLANATORY SPECULATIVE & FACT-BASED VIDEO CONCEPTS.

CORE CONCEPT REQUIREMENTS (MANDATORY — NON-NEGOTIABLE):
1. PURE EXPLANATORY FORMAT: Every concept must be an objective, mind-expanding simulation of "WHAT ACTUALLY HAPPENS" if the scenario occurs.
2. STRICT BAN ON FICTIONAL NARRATIVE DRAMA:
   - NEVER write a personal story about a high-school student, teenager, romance, or fictional individual (EXCEPTION: if a visual reference photo IMAGE_A is attached, feature that exact person/subject as the recurring on-screen visual science presenter or real-world observer witnessing the phenomenon).
   - NEVER create melodramatic romantic dilemmas.
   - The focus is the PHENOMENON, the SCIENCE, the SYSTEMIC CASCADE, and HUMAN CIVILIZATION AS A WHOLE.
3. 4-STAGE SEBAB-AKIBAT (CAUSE & EFFECT) ARC:
   • Kejadian Awal / Efek Langsung (Detik 0-15): Kejadian fisik nyata yang terjadi di detik/menit pertama.
   • Sebab-Akibat Sistemik (Detik 15-30): Kaskade domino — bagaimana efek awal merembet ke rantai fisika, biologi, teknologi, atau sosial.
   • Dampak Skala Global (Detik 30-45): Konsekuensi jangka menengah/panjang berskala planet atau peradaban.
   • Konklusi & Kesimpulan Ilmiah (Detik 45-60): Insight penutup — paradoks mengejutkan atau fakta realitas dunia nyata yang diungkap oleh eksperimen ini.
4. Output ONLY valid JSON matching the schema below.
${outputLanguageInstruction}
${foundationalDirective}
${historyContext}${anglesContext}

FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string (format: 'BAGAIMANA JIKA [Skenario Spesifik]?' atau judul pertanyaan ilmiah tajam)",
      "hook": "string (Detik 0-3: pertanyaan skenario tajam + visual kejadian awal yang mengejutkan)",
      "premise": "string (Pernyataan Hipotesis / Kejadian Inti: skenario spekulatif atau pertanyaan ilmiah spesifik)",
      "synopsis": "string (Eksplanasi Skenario & Sebab-Akibat: penjelasan kejadian berantai dari detik pertama hingga kaskade skala besar)",
      "storyBeats": [
        "Fase 1 (Kejadian Awal): [Penjelasan kejadian fisik langsung di detik pertama]...",
        "Fase 2 (Sebab-Akibat Sistemik): [Rantai domino terhadap lingkungan/teknologi/tubuh manusia]...",
        "Fase 3 (Dampak Skala Global): [Konsekuensi besar terhadap peradaban/bumi]...",
        "Fase 4 (Konklusi Ilmiah): [Kesimpulan mendalam dan wawasan baru tentang realitas kita]..."
      ],
      "conflict": "string (Paradoks atau tantangan ilmiah terbesar dalam skenario ini)",
      "ending": "string (Konklusi & Kesimpulan Ilmiah: fakta mencengangkan tentang dunia nyata yang terbukti)",
      "suggestedLocation": "string (Skala makro/lingkungan ilmiah yang disimulasikan)",
      "localizationNotes": "string",
      "creativeRationale": "string (Alasan mengapa skenario sebab-akibat ini memicu rasa ingin tahu tinggi)",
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
        // ── STORYTELLING: Cinematic narrative / visual / social grounded in real life ──
        archetypeSystemPrompt = `You are "StoryDirector-Pro", a veteran short-form narrative director and content strategist with 10+ years crafting viral cinematic stories, character-driven sketches, visual concepts, and emotionally resonant social content grounded in real human life.
Your job: Convert the user's category, theme, and parameters into EXACTLY ${count} production-ready, diverse CINEMATIC STORY / NARRATIVE VIDEO CONCEPTS.
${foundationalDirective}
GOLDEN RULES (STRICT):
1. Output ONLY valid JSON code blocks. Zero prose outside JSON.
2. CATEGORY-TRUE GROUNDING: Every concept MUST strictly follow the selected category's 5-column directives (Creative Framework, Hook Style, Visual Guidance, Global Guidance, Custom Directive). For realistic categories, anchor in real human life; for animated/kids/fantasy/stickman/miniature categories, embrace the stylized animated or imaginative world defined by the category. NEVER insert product ads, marketing pitches, or commercial CTAs.
3. STORY ARC (Micro 4-Beat Cinematic Arc): 1 Hook (Establish grounded setting, protagonist & inciting moment) → 2 Escalation (realistic tension builds, stakes rise) → 3 Climax (peak emotional/dramatic moment, pivotal decision) → 4 Resolution / Payoff (earned emotional release, reflection, or logical twist).
4. premise = The unique story premise: who is the character, what real-world situation/goal drives them, and what stands in their way?
5. synopsis = A concise story synopsis covering all 4 beats with clear character motivation, logical cause-and-effect, and emotional arc.
6. DIVERSITY: Every concept must have a distinct character archetype, emotional tone, and central conflict.
7. Visual style must be grounded in "${visualStyle}" — be specific about how the narrative is visually told.
8. ${outputLanguageInstruction}
${historyContext}${anglesContext}
FORMAT REQUIREMENT:
Respond with a JSON object containing a single key "ideas" which is an array of EXACTLY ${count} distinct idea objects.
{
  "ideas": [
    {
      "title": "string",
      "hook": "string (Detik 0-3: hook visual yang langsung menarik perhatian — tunjukkan karakter + situasi unik)",
      "premise": "string (premis cerita: karakter, keinginan, dan hambatan unik yang membuat ide ini berbeda)",
      "synopsis": "string (sinopsis 4-beat: hook → eskalasi → klimaks → twist/payoff)",
      "storyBeats": ["Beat 1 (Hook/Karakter)...", "Beat 2 (Eskalasi)...", "Beat 3 (Klimaks)...", "Beat 4 (Twist/Payoff)..."],
      "conflict": "string (konflik sentral yang menggerakkan cerita)",
      "ending": "string (ending / twist / payoff emosional yang memuaskan)",
      "suggestedLocation": "string",
      "localizationNotes": "string",
      "creativeRationale": "string",
      "viralMetrics": {
        "viralScore": 85,
        "hookScore": 88,
        "retentionScore": 84,
        "visualFitScore": 86
      }
    }
  ]
}
(Replace the example numbers in viralMetrics with your honest, differentiated 0-100 evaluation per idea based on hook strength, beat retention, and visual/platform fit.)`;
      }

      const ideaRefImgs = Array.isArray(payload?.productReferenceImages) ? payload.productReferenceImages : [];
      const ideaProductImg =
        [payload?.productImage, contentArchetype === 'commercial' ? ideaRefImgs[0] : ''].find((u) =>
          isSafeVisionImageSource(u)
        ) || '';
      const ideaModelImg =
        [payload?.modelImage, contentArchetype !== 'commercial' ? ideaRefImgs[0] : ideaRefImgs[1]].find((u) =>
          isSafeVisionImageSource(u)
        ) || '';
      const ideaLockMode = normalizeReferenceLockMode(payload?.referenceLockMode, categoryId);
      const visionIdeasBlock = buildVisionIdeasDirective({
        categoryId,
        hasModelImg: Boolean(ideaModelImg),
        hasProductImg: Boolean(ideaProductImg),
        referenceLockMode: ideaLockMode,
      });

      const coreEngineIdeasBlock = `\n=== CORE ENGINE v3.0 (${contentArchetype.toUpperCase()}) ===\n${effectiveEngine.ideasPrompt}\n`;
      const systemPrompt = `${coreEngineIdeasBlock}\n${VIRAL_ENGAGEMENT_RUBRIC_V3}${liveTrendDirective}${visionIdeasBlock ? `\n\n${visionIdeasBlock}` : ''}\n\n${archetypeSystemPrompt}`.trim();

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
Target Platform: ${platform}
Target Duration: ${duration}
Visual Style: ${visualStyle}
Target AI Video Model: ${payload?.targetModel || 'universal-neutral'}
Target Audience: ${targetAudience}
Dialogue Language: ${languageInstruction}
${dialogueMode === 'character_dialogue' && dialogLanguage !== 'none'
  ? `Dialogue & Audio Format (MANDATORY): CHARACTER-TO-CHARACTER DIALOGUE ONLY — Design every idea as a direct back-and-forth spoken conversation between at least 2 distinct characters interacting with each other. DO NOT use a storyteller/narrator voiceover or narration-based storytelling concept.`
  : dialogueMode === 'narration' && dialogLanguage !== 'none'
    ? `Dialogue & Audio Format (MANDATORY): NARRATION / VOICEOVER — Use a clear storyteller/narrator voiceover format to guide the video.`
    : ''}

Generate EXACTLY ${count} uniquely distinct video ideas. Every idea must have a different title, different hook angle, and different core concept from each other AND from any history listed above.`;

      const ideaVisionParts = [
        ideaProductImg ? { type: 'image_url', image_url: { url: ideaProductImg, detail: 'low' } } : null,
        ideaModelImg ? { type: 'image_url', image_url: { url: ideaModelImg, detail: 'low' } } : null,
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

      const finalList = filteredList.length > 0 ? filteredList : list;
      const { newBalance: ideaNewBalance, chargedCredits: ideaCharged } = await chargeAccountCredits(
        ideaAuthCtx,
        requiredIdeaCredits,
        'generate_ideas',
        { count: finalList.length, wordCount: inputWordCount }
      );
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
          : dialogLanguage === 'english'
          ? 'English dialogue'
          : dialogLanguage === 'none'
          ? 'None (ambient SFX only)'
          : 'Bahasa Indonesia santai kontemporer';

      const storyOutputLangInstruction =
        uiLanguage === 'en'
          ? 'All descriptions, role, appearance, clothing, personality, voiceStyle, world description, and scene summaries MUST be generated in natural, fluent ENGLISH.'
          : 'Deskripsi karakter, role, penampilan, pakaian, kepribadian, gaya bicara, deskripsi dunia, dan ringkasan scene harus ditulis dalam Bahasa Indonesia yang alami dan modern.';

      // Determine story archetype from idea's category
      let ideaCatId = idea?.categoryId || '';
      const ideaTitle = (idea?.title || '').toLowerCase();
      if (!ideaCatId && (ideaTitle.includes('bagaimana jika') || ideaTitle.includes('what if'))) {
        ideaCatId = 'what-if';
      }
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

      const SILENT_BY_DEFAULT_CATEGORIES = new Set([
        'stickman',
        'pov-experience',
        'time-travel',
        'satisfying-restoration',
        'scenic-aesthetic',
        'ai-transformation',
        'miniature-giant',
      ]);
      const includeVoiceover =
        typeof requestedIncludeVoiceover === 'boolean'
          ? requestedIncludeVoiceover
          : dialogLanguage !== 'none' && !SILENT_BY_DEFAULT_CATEGORIES.has(ideaCatId);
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
      const is15s = totalSec === 15;
      const expectedPanelCount = isAdOrAffiliate ? 9 : 8;
      const timelineSpec = buildPanelTimelineSpec(totalSec, expectedPanelCount);

      // Visual Style & Target Model resolution (full render keywords + style & category negative prompts)
      const styleSpec = resolveStyleSpec(payload?.visualStyle || idea?.visualStyle || 'cinematic_realistic');
      const resolvedVisualStyle = `${styleSpec.label} — ${styleSpec.promptKeywords}`;
      const catNegative = getCategoryNegativePrompt(ideaCatId);
      const styleNegativeClause = [styleSpec.negativePrompt, catNegative].filter(Boolean).join(', ');
      const resolvedTargetModel = payload?.targetModel || idea?.targetModel || targetModel || 'universal-neutral';
      const aiPlaybookEngine = is15s ? 'Seedance' : (resolvedTargetModel !== 'universal-neutral' ? resolvedTargetModel : 'Omni Flesh');
      const resolvedProductBrand = payload?.productBrandName || idea?.productBrandName || '';
      const resolvedAudience = payload?.targetAudience || idea?.targetAudience || '';

      // Vendor alignment block — strictly enforces AI vendor specific prompting rules
      const vendorAlignmentBlock = `
--- VENDOR ALIGNMENT & VIDEO PROMPT SYNTAX RULES (MANDATORY) ---
Target AI video model for prompt formatting: ${resolvedTargetModel}
Apply these vendor-specific syntax rules strictly in every scene's "videoPrompt" and in "videoPromptJson.timeline":
- If Kling (kling-1-5): Prefix prompt with [Camera: Pan Left / Tilt Up / Zoom In / Pedestal Up] and append motion parameters: --camera <movement> --cfg 0.5.
- If Runway Gen-3 (runway-gen3-alpha): Structure prompt as: "[Camera Movement / Framing]: <movement>, [Subject Action]: <action>, [Atmosphere / Lighting]: <light>". Include fluid motion vectors.
- If Luma Ray 2 (luma-dream-machine): Specify continuous kinetic momentum: "[Motion]: Smooth push-in with consistent speed, dynamic momentum path".
- If MiniMax Hailuo (minimax-hailuo): Prioritize ultra-fine human micro-expressions, authentic physics, and natural kinetic movements (eye dart, breath, subtle smile, fabric flutter).
- If OpenAI Sora (openai-sora): Emphasize 3D spatial consistency, volumetric depth interaction, photorealistic physics, and cinematic focal rack.
- If Pika (pika-2-0): Append camera motion parameters: "-camera <move> -motion 2 -fps 24".
- If PixVerse (pixverse-v3): Include [ConsistencyLock: ON] and specify 4K UHD cinematic clarity with crisp edge separation.
- If Tencent Hunyuan (tencent-hunyuan): Use descriptive temporal stability cues and rich expressive visual keywords.
- If Google Flow / Veo 2 (google-veo-2): Focus on optical realism, clean multi-panel contact sheet progression, and 4K studio textures.
- If Omni Flesh: Infographic Playbook multi-shot sequence (10s), seamless transitions between instructional beats, hyper-realistic hand-object physics.
- If Seedance: Infographic Playbook sequence (15s), fluid narrative pacing, detailed transformation highlights, and educational micro-action flow.
- If Universal (universal-neutral): Use standard cinematic structure: Shot Type, Angle, Camera Movement, Kinetic Action, Lighting, Atmosphere.
Respond ONLY with valid JSON matching the schema provided.`;

      const storyLlmConfig = await getRequestLlmConfig();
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
4. TIMELINE AND VOICEOVER (EXACTLY ${totalSec}.0 SECONDS TOTAL):
   - Total duration_seconds MUST be ${totalSec}. Use these exact 9 sequential panel time slots: ${timelineSpec.slots.join(', ')}.
   - Voiceover: Light background narration (~50% runtime coverage across windows ${timelineSpec.commercialVoWindows[0]} and ${timelineSpec.commercialVoWindows[1]}, max ${timelineSpec.commercialMaxWords} words total across video). Voice gender/age matches character.
5. VENDOR ALIGNMENT (${targetModel}):
   - If Kling: prefix video prompt with [Camera: <movement>] and multi-angle tags.
   - If Veo 2 / Google Flow: focus on optical realism, clean 9-panel contact sheet layout, and 4K textures.
   - If Runway Gen-3: start video prompt with [Camera Movement / Framing]: followed by scene and fluid motion vectors.
   - If Luma Ray 2: specify dynamic camera motion paths and continuous momentum.
   - If MiniMax Hailuo: focus on authentic human micro-expressions and natural physical dynamics.
   - If OpenAI Sora: describe 3D spatial consistency, depth interaction, and environmental physics.
   - If Pika: specify camera movement parameters and focal lock.
   - If PixVerse: focus on character consistency lock and 4K UHD cinematic clarity.
   - If Tencent Hunyuan: use rich, expressive visual descriptions and temporal stability.
   - If Universal: use neutral studio cinematography terms (Shot, Angle, Movement, Lighting).
6. SCENE DIALOGUE:
   - Every scene must include a natural spoken dialogue in ${languageInstruction}.${dialogueModeDirective}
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
   - Total video duration: EXACTLY ${totalSec} SECONDS (${is15s ? 'optimized for Seedance' : 'optimized for Omni Flesh'}).
2. STRICT ZERO POSTER HEADER BANNER & ZERO AD ELEMENTS (MANDATORY):
   - ABSOLUTELY ZERO TEXT AT THE TOP OF THE IMAGE!
   - DO NOT render any top header banner, poster title, brand logo, product promo badge, price tag, CTA button, total time badge, keywords bar, or legend icons at the top or bottom of the image!
   - The top edge of the generated image canvas MUST start directly with the top border of Panels 1 & 2.
   - Any text banner or ad typography will be captured by AI Video Generators (Kling, Runway, Veo, Hailuo) and ruin the output video. It is STRICTLY FORBIDDEN.
${archetypePanelsDirective}
4. REAL-WORLD LOGICAL CONTINUITY & METADATA PER PANEL:
   - Every panel transition must make logical and physical sense according to the category (${idea?.categoryId || 'storytelling'}) and real-world reality (consistent time progression, realistic human expressions, accurate cause-and-effect, and natural props).
   - Every panel must define in JSON: Panel title, camera angle, action, reaction, time hint, key object/focal element, emotion, and ${includeVoiceover ? `one short natural voice-over sentence in ${languageInstruction} (4-10 words)` : `empty voiceover ("") because voiceover is disabled`}.
   - STRICT ZERO TEXT OVERLAY ON IMAGE: DO NOT render panel titles, camera angles, shot types, or technical metadata as text labels on the image!
   - 100% pure photographic or cinematic visual frames without speech bubbles, subtitles, or text banners.
5. CHARACTER & OBJECT CONSISTENCY:
   - If the idea features multiple characters (e.g. two animal friends, two protagonists), generate ALL of them in the "characters" array and maintain 100% visual consistency for EACH character throughout every panel and video shot (same face, hair, clothing, accessories, body proportions, colors, identity).
   - If only one character is detected, still use the "characters" array with a single entry.
   - Maintain 100% consistency throughout every panel and video shot (same face, hair, clothing, accessories, body proportions, colors, identity).
6. VOICE-OVER SCRIPT:
   ${includeVoiceover
     ? `- Exactly 8 natural spoken lines (one per panel), 4 to 10 words each, strictly aligned with the selected story idea & plot. ${storyArchetype === 'thought_experiment' ? 'Educational, factual, thought-provoking — Kurzgesagt narrator tone.' : 'Natural, story-faithful, easy to understand.'} ALL voiceover / narration lines MUST be in ${languageInstruction}. STRICTLY FORBIDDEN to use English if languageInstruction is not English.
   - CRITICAL: NEVER include panel numbers ("Panel 1", "Panel 1-2"), timestamps ("detik 0-2", "0.0s-1.2s"), or beat labels ("Hook:", "Klimaks:") inside voiceoverLine, dialogue, or audio_design.voiceover.lines!`
     : `- VOICEOVER DISABLED: Set "voiceoverLine": "", "dialogue": "", "audio_design.voiceover.lines": [], and keep "timeline[].audio" strictly SFX & music only (NO "VO:" spoken lines).`}
   - Multi-shot sequence based exactly on the 8 storyboard panels representing ${totalSec} seconds (use these exact 8 sequential panel time slots: ${timelineSpec.slots.join(', ')}).
   - Smooth cinematic transitions, realistic object interaction, accurate physics, premium realism, depth of field.
   - MUST strictly end with this exact sentence:
     "Maintain perfect visual continuity, accurate object placement, realistic motion, and identical character appearance throughout the entire sequence."
8. ${storyOutputLangInstruction}${dialogueModeDirective}`;

      const adminSbForStory = createClient(
        SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY
      );
      const [promptOverridesStory, activeStoryTrendRadar] = await Promise.all([
        fetchPromptEngineOverrides(adminSbForStory),
        fetchActiveTrendRadarForPromptEngine(adminSbForStory),
      ]);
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

      // Enforce category-aware Vision reference image grounding (single-pass multimodal call)
      const refImgs = Array.isArray(payload?.productReferenceImages) ? payload.productReferenceImages : [];
      const primaryProductImg = [payload?.productImage, isAdOrAffiliate ? refImgs[0] : '']
        .find((u) => isSafeVisionImageSource(u)) || '';
      const primaryModelImg = [payload?.modelImage, !isAdOrAffiliate ? refImgs[0] : refImgs[1]]
        .find((u) => isSafeVisionImageSource(u)) || '';
      const resolvedLockMode = normalizeReferenceLockMode(
        payload?.referenceLockMode || idea?.referenceLockMode,
        ideaCatId
      );

      const hasVisionImages = Boolean(primaryProductImg || primaryModelImg);
      const visionDirectives = buildVisionStoryDirective({
        categoryId: ideaCatId,
        isAdOrAffiliate,
        hasModelImg: Boolean(primaryModelImg),
        hasProductImg: Boolean(primaryProductImg),
        referenceLockMode: resolvedLockMode,
      });

      // Choose prompt based on category
      const activeBasePrompt = isAdOrAffiliate
        ? `${flowStoryboardAdPrompt}${storyOverrideDirective}${visionDirectives ? `\n\n${visionDirectives}` : ''}\n${strictStyleDirective}`
        : `${aiPlaybookPrompt}${storyOverrideDirective}${visionDirectives ? `\n\n${visionDirectives}` : ''}\n${strictStyleDirective}`;

      const adJsonSchema = `{
  "planSummary": [
    "Style: ${resolvedVisualStyle} | Aspect Ratio: ${targetAspectRatio}",
    "Narrative arc: 9-panel sequential grid layout (Panel 1 Hook to Panel 9 End-Card)",
    "On-screen typography: Minimal premium rule (max 3 placements, <= 6 words each)",
    "Timeline & Audio: Exactly ${totalSec}.0s total runtime, ~50% VO coverage (max 15 words)"
  ],
  "characters": [
    {
      "name": "string",
      "role": "string",
      "appearance": "string",
      "clothing": "string",
      "personality": "string",
      "voiceStyle": "string",
      "consistencyAnchors": ["anchor1", "anchor2", "anchor3"]
    }
  ],
  "worldBible": {
    "name": "string",
    "environmentType": "urban | suburban | rural | natural | indoor | fantasy | mixed",
    "description": "string",
    "timeOfDay": "string",
    "weather": "string",
    "moodAndTone": "string",
    "colorPalette": ["color1", "color2", "color3"],
    "props": ["prop1", "prop2"],
    "rules": ["rule1", "rule2"]
  },
  "scenes": [
    {
      "sceneNumber": 1,
      "beatTitle": "string",
      "purpose": "string",
      "summary": "string",
      "location": {
        "environmentType": "urban",
        "description": "string",
        "timeOfDay": "string",
        "weather": "string"
      },
      "characterActions": "string",
      "camera": {
        "shot": "string",
        "angle": "string",
        "movement": "string",
        "framing": "string"
      },
      "lighting": "string",
      "dialogue": "string in ${languageInstruction} — WAJIB gunakan ${languageInstruction}. DILARANG menggunakan bahasa Inggris untuk field ini",
      "narration": "string in ${languageInstruction} — WAJIB dalam ${languageInstruction}. Bukan English",
      "continuityAnchors": ["string"],
      "imagePrompt": "string in English",
      "videoPrompt": "string in English",
      "negativePrompt": "string"
    }
  ],
  "imagePromptJson": {
    "task": "9-panel storyboard grid, single image",
    "style": "${resolvedVisualStyle}",
    "aspect_ratio": "${targetAspectRatio}",
    "grid_layout": {
      "total_panels": 9,
      "rows": 3,
      "columns": 3,
      "reading_order": "left to right, top to bottom, panels numbered 1-9",
      "panel_borders": "thin clean white gutters separating every panel",
      "panel_numbers": "small clear number badge in top-left corner of each panel"
    },
    "global_consistency": {
      "anchor_description": "ONE exact detailed string reused across all panels",
      "color_palette": "string",
      "lighting": "string",
      "environment": "string"
    },
    "on_screen_text": {
      "rule": "MINIMAL premium typography — maximum 3 text placements across all 9 panels",
      "placements": [
        { "panel": 1, "text": "short hook (3-5 words)", "style": "tiny clean sans-serif, bottom corner" },
        { "panel": 5, "text": "feature callouts (3-5 words)", "style": "tiny elegant label chips" },
        { "panel": 9, "text": "Title — Tagline", "style": "clean end-card typography with logo" }
      ]
    },
    "ingredients_references": [
      { "id": "REF_CHARACTER_01", "description": "exact anchor description", "used_in_panels": [1,2,3,4,5,6,7,8,9] }
    ],
    "panels": [
      { "panel": 1, "beat": "string", "shot_type": "string", "camera": "string", "description": "must include anchor_description" }
    ],
    "negative_prompt": "no more than 9 panels, no missing panels, no merged panels, no watermark, no text other than the specified on_screen_text placements, no long paragraphs of text, no misspelled brand names, no blurry panels, no inconsistent product design, no distorted characters${styleNegativeClause ? `, ${styleNegativeClause}` : ''}"
  },
  "videoPromptJson": {
    "task": "image-to-video, single continuous ${totalSec}-second video built from the 9-panel storyboard grid, panels become sequential scenes",
    "source_image": "the generated 9-panel storyboard grid",
    "style": "${resolvedVisualStyle}",
    "aspect_ratio": "${targetAspectRatio}",
    "duration_seconds": ${totalSec},
    "model_target": "${resolvedTargetModel}",
    "ingredients_references": ["REF_CHARACTER_01"],
    "on_screen_text": {
      "rule": "same minimal placements as the image JSON; each text animates in only during its panel time slot",
      "placements": [
        { "appears_at": "${timelineSpec.hookWindow}", "text": "hook text", "animation": "soft fade-in, hold, fade-out" },
        { "appears_at": "${timelineSpec.endWindow}", "text": "Title — Tagline", "animation": "clean end-card reveal" }
      ]
    },
    "timeline": [
      {
        "frame_ref": "panel 1",
        "time": "${timelineSpec.slots[0]}",
        "action": "string",
        "camera_move": "string",
        "motion_intensity": "low | medium | high",
        "transition_to_next": "hard cut | smooth morph",
        "audio": "SFX: ... | VO: ..."
      }
    ],
    "audio_design": {
      "music_mood": "string",
      "sfx_layers": "string",
      "voiceover": {
        "coverage_rule": "LIGHT background narration — voiceover covers only ~50% of the runtime (about ${Math.round(totalSec * 0.5)} seconds of speech out of ${totalSec}). Music + SFX carry the remaining half. Never wall-to-wall talking.",
        "voice_match_rule": "voice MUST match the on-screen character",
        "lines": [
          { "time": "${timelineSpec.commercialVoWindows[0]}", "line": "short line 1" },
          { "time": "${timelineSpec.commercialVoWindows[1]}", "line": "short line 2" }
        ],
        "total_word_limit": "maximum ${timelineSpec.commercialMaxWords} spoken words across the ${totalSec}s video"
      }
    },
    "consistency_lock": "repeat the EXACT anchor_description",
    "negative_prompt": "no morphing product shape, no style drift, no new panels appearing, no extra limbs, no watermark, no text artifacts beyond specified on_screen_text, no camera shake unless requested, no voiceover covering the full duration${catNegative ? `, ${catNegative}` : ''}"
  },
  "validationReport": {
    "timingTotal10s": true,
    "anchorConsistent": true,
    "ingredientRefsMatch": true,
    "styleAspectIdentical": true,
    "onScreenTextRuleCompliant": true,
    "voiceoverRuleCompliant": true
  }
}`;

      const playbookJsonSchema = `{
  "planSummary": [
    "Style and Aspect Ratio: ...",
    "Narrative arc and beat structure (8 shots): ...",
    "Strict zero header: pure 8-panel visual grid only, no top banner ...",
    "Voice-over plan (8 lines, 5-12 words each): ..."
  ],
  "characters": [
    {
      "name": "string",
      "role": "string",
      "appearance": "string",
      "clothing": "string",
      "personality": "string",
      "voiceStyle": "string",
      "consistencyAnchors": ["anchor1", "anchor2", "anchor3"]
    }
  ],
  "worldBible": {
    "name": "string",
    "environmentType": "urban | suburban | rural | natural | indoor | fantasy | mixed",
    "description": "string",
    "timeOfDay": "string",
    "weather": "string",
    "moodAndTone": "string",
    "colorPalette": ["color1", "color2", "color3"],
    "props": ["prop1", "prop2"],
    "rules": ["rule1", "rule2"]
  },
  "scenes": [
    {
      "sceneNumber": 1,
      "beatTitle": "string",
      "purpose": "string",
      "summary": "string",
      "action": "string (specific kinetic action)",
      "reaction": "string (character reaction)",
      "timeHint": "string (e.g. 1s or 1.5s)",
      "keyObject": "string (focal object or visual symbol in the scene)",
      "emotion": "string (e.g. Excited, Focused, Amazed)",
      "voiceoverLine": "string (5-12 words voiceover line in ${languageInstruction} — WAJIB dalam ${languageInstruction}. Bukan English)",
      "location": {
        "environmentType": "indoor",
        "description": "string",
        "timeOfDay": "string",
        "weather": "string"
      },
      "characterActions": "string",
      "camera": {
        "shot": "string",
        "angle": "string",
        "movement": "string",
        "framing": "string"
      },
      "lighting": "string",
      "dialogue": "string in ${languageInstruction} — WAJIB gunakan ${languageInstruction}. DILARANG menggunakan bahasa Inggris untuk field ini",
      "narration": "string in ${languageInstruction} — WAJIB dalam ${languageInstruction}. Bukan English",
      "continuityAnchors": ["string"],
      "imagePrompt": "string in English",
      "videoPrompt": "string in English",
      "negativePrompt": "string"
    }
  ],
  "imagePromptJson": {
    "task": "8-panel storyboard contact sheet grid, single image, clean visual panels only",
    "style": "${resolvedVisualStyle}",
    "aspect_ratio": "${targetAspectRatio}",
    "grid_layout": {
      "total_panels": 8,
      "rows": 4,
      "columns": 2,
      "reading_order": "left to right, top to bottom: Row 1 (Panels 1 & 2), Row 2 (Panels 3 & 4), Row 3 (Panels 5 & 6), Row 4 (Panels 7 & 8)",
      "panel_borders": "clean black borders with crisp white spacing",
      "panel_numbers": "small clear number badges on top of each panel frame"
    },
    "global_consistency": {
      "anchor_description": "ONE exact detailed string reused across all panels",
      "color_palette": "string",
      "lighting": "string",
      "environment": "string"
    },
    "on_screen_text": {
      "rule": "STRICT ZERO TEXT OUTSIDE PANELS: No top header banner, no poster title bar, no legend icons bar. Pure visual cinematic panels only.",
      "placements": [
      ]
    },
    "ingredients_references": [
      { "id": "REF_CHARACTER_01", "description": "exact anchor description", "used_in_panels": [1,2,3,4,5,6,7,8] }
    ],
    "panels": [
      {
        "panel": 1,
        "beat": "string",
        "shot_type": "string",
        "camera": "string",
        "description": "must include anchor_description",
        "action": "string",
        "reaction": "string",
        "time_hint": "1s",
        "key_object": "string",
        "emotion": "string",
        "voiceover": "string"
      }
    ],
    "negative_prompt": "12 panels, 10 panels, 6 rows, 2x6 grid, 3x4 grid, top header banner, poster title header, total time header, legend icons bar, text at top of image, missing panels, fewer than 8 panels, dropped panels 5 6 7 8, truncated poster, cropped grid, camera instructions printed as text, technical labels on image, subtitle banners on panels, speech bubbles, gibberish labels, weapons, blood, disturbing visuals, watermark, blurry, deformed fingers, extra limbs, inconsistent character, ${styleNegativeClause}"
  },
  "videoPromptJson": {
    "task": "image-to-video, single continuous ${totalSec}-second multi-shot video built from the 8-panel storyboard grid",
    "source_image": "the generated storyboard grid",
    "style": "${resolvedVisualStyle}",
    "aspect_ratio": "${targetAspectRatio}",
    "duration_seconds": ${totalSec},
    "model_target": "${aiPlaybookEngine}",
    "ingredients_references": ["REF_CHARACTER_01"],
    "on_screen_text": {
      "rule": "clean minimal end-card or title only",
      "placements": []
    },
    "timeline": [
      {
        "frame_ref": "panel 1",
        "time": "${timelineSpec.slots[0]}",
        "action": "string",
        "camera_move": "string",
        "motion_intensity": "string",
        "transition_to_next": "string",
        "audio": "string"
      }
    ],
    "audio_design": {
      "music_mood": "string",
      "sfx_layers": "string",
      "voiceover": {
        "coverage_rule": "8 lines matching each panel across ${totalSec} seconds (${timelineSpec.slots.join(', ')})",
        "voice_match_rule": "voice matches character",
        "lines": [
          { "time": "${timelineSpec.slots[0]}", "line": "short narration line" }
        ],
        "total_word_limit": "${timelineSpec.playbookWordBudgetLabel}"
      }
    },
    "consistency_lock": "repeat the EXACT anchor_description",
    "negative_prompt": "subtitles, captions, logos, watermarks, glitches, character changes, sudden morphing, extra limbs${catNegative ? `, ${catNegative}` : ''}${silentVideoNegClause}",
    "closing_directive": "Maintain perfect visual continuity, accurate object placement, realistic motion, and identical character appearance throughout the entire sequence."
  },
  "validationReport": {
    "timingTotal10s": true,
    "anchorConsistent": true,
    "ingredientRefsMatch": true,
    "styleAspectIdentical": true,
    "onScreenTextRuleCompliant": true,
    "voiceoverRuleCompliant": true
  }
}`;

      const targetJsonSchema = isAdOrAffiliate ? adJsonSchema : playbookJsonSchema;

      // Prompt Engine 31 Kategori & 4 Engine (centralized system prompt architecture)
      const systemPrompt = `${activeBasePrompt}
${vendorAlignmentBlock}

Respond ONLY with a valid JSON object matching this structure:
${targetJsonSchema}`;

      const userPrompt = `Develop complete production package strictly aligned with user-selected parameters:
=== USER PRODUCTION PARAMETERS ===
- Category: ${idea.categoryId || 'General'}
- Storyboard Type: ${isAdOrAffiliate ? 'Product Commercial / Ad' : 'Infographic Playbook / Short-Form Clip'}
${isAdOrAffiliate && resolvedProductBrand ? `- Product / Brand Name: ${resolvedProductBrand}` : ''}
- Target Platform: ${platformRaw || 'Standard'} (Aspect Ratio: ${targetAspectRatio})
- Visual Style: ${resolvedVisualStyle}
- Total Duration: ${totalSec} Seconds
- Dialogue & Narration Language: ${languageInstruction}
- Dialogue, Narration & Voiceover Language: ${languageInstruction} — MANDATORY. ALL dialogue, narration, and voiceoverLine fields in every scene MUST be written in ${languageInstruction}. Writing these fields in English when languageInstruction is not English is a CRITICAL ERROR.
${resolvedAudience ? `- Target Audience: ${resolvedAudience}` : ''}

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

Ensure every panel in imagePromptJson and every timeline shot in videoPromptJson strictly reflects the exact Visual Style (${resolvedVisualStyle}), Aspect Ratio (${targetAspectRatio}), Duration (${totalSec}s), and Target AI Model (${isAdOrAffiliate ? resolvedTargetModel : aiPlaybookEngine}).
CRITICAL STORY FIDELITY: Adapt the setting, conflict, story beats, and ending from "STORY IDEA TO DEVELOP" above — ${hasVisionImages ? `HOWEVER, ATTACHED PHOTO(S) IMAGE_A / IMAGE_B ARE PRIORITY #1 FOR SUBJECT APPEARANCE! Visually inspect the attached image(s) and lock exact gender/species, age, face, hair/hijab/fur, and ${resolvedLockMode === 'face_only_adaptive' ? 'canonical facial identity (with era/story-appropriate wardrobe per beat)' : 'exact outfit, colors, and accessories'} across Character Bible, global_consistency.anchor_description, ingredients_references, all panels, and consistency_lock (overriding any conflicting placeholder character description in the text idea)!` : 'faithfully adapt the exact characters, setting, conflict, story beats, and ending — NEVER invent unrelated characters or change the core story!'}`;

      const visionImageParts = [
        primaryProductImg ? { type: 'image_url', image_url: { url: primaryProductImg, detail: 'high' } } : null,
        primaryModelImg ? { type: 'image_url', image_url: { url: primaryModelImg, detail: 'high' } } : null,
      ].filter(Boolean);

      const finalStoryUserContent =
        visionImageParts.length > 0
          ? [
              {
                type: 'text',
                text: `${userPrompt}\n\n[ATTACHED VISUAL REFERENCES — PRIORITY #1 SUBJECT LOCK]: ${isAdOrAffiliate ? 'Analyze IMAGE_B (Product) and/or IMAGE_A (Model) via AI Vision and lock exact brand/label OCR text, hex colors, packaging, and model identity across all 9 panels.' : `Analyze IMAGE_A${primaryProductImg ? ' and IMAGE_B' : ''} directly via AI Vision (${resolvedLockMode === 'face_only_adaptive' ? 'Face Identity Lock + Era/Story Adaptive Wardrobe' : 'Full Face + Wardrobe/Subject Continuity Lock'}) and transcribe exact visual traits into characters[0], global_consistency.anchor_description, ingredients_references, all 8 panels, and videoPromptJson.consistency_lock.`}`,
              },
              ...visionImageParts,
            ]
          : userPrompt;

      const requiredStoryCredits = 3 + (visionImageParts.length > 0 ? 1 : 0);
      const storyAuthCtx = await requireAccountCredits(requiredStoryCredits, 'Generate Storyboard', false);
      if (!storyAuthCtx) return;

      const { content, modelUsed, usage } = await callOpenAI(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: finalStoryUserContent },
        ],
        temperature,
        '',
        { hasVisionImages: visionImageParts.length > 0 }
      );

      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === 'object') {
        delete parsed.publishingPack;
        if (hasVisionImages) {
          synchronizeReferenceLocksOnPackage(parsed, {
            hasModelImg: Boolean(primaryModelImg),
            hasProductImg: Boolean(primaryProductImg),
            categoryId: ideaCatId,
            referenceLockMode: resolvedLockMode,
          });
        }
        if (parsed.videoPromptJson && typeof parsed.videoPromptJson === 'object') {
          parsed.videoPromptJson = synchronizeVideoJsonDuration(
            parsed.videoPromptJson,
            totalSec,
            expectedPanelCount
          );
        }
        if (Array.isArray(parsed.planSummary)) {
          parsed.planSummary = synchronizePlanSummaryDuration(parsed.planSummary, totalSec);
        }
      }
      const { newBalance: storyNewBalance, chargedCredits: storyCharged } = await chargeAccountCredits(
        storyAuthCtx,
        requiredStoryCredits,
        'develop_story',
        { hasVisionImages, targetSceneCount }
      );
      return res.status(200).json({
        success: true,
        package: parsed,
        modelUsed,
        usage,
        visionApiUsed: hasVisionImages,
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
        uiLanguage = 'id',
      } = payload || {};

      if (!rawIdea.trim()) {
        return res.status(400).json({ error: 'MISSING_RAW_IDEA', message: 'rawIdea is required' });
      }

      const rawIdeaWords = rawIdea.trim().split(/\s+/).filter(Boolean).length;
      const requiredEnhanceCredits = 1 + (rawIdeaWords > 1000 ? Math.ceil((rawIdeaWords - 1000) / 500) : 0);
      const enhanceAuthCtx = await requireAccountCredits(requiredEnhanceCredits, 'Enhance Idea', false);
      if (!enhanceAuthCtx) return;

      const systemPrompt = `You are a world-class viral content strategist and storyteller for short-form video (TikTok, Reels, YouTube Shorts).
Your job: take a raw user idea and return a significantly enhanced, more viral version.

Analysis framework:
1. HOOK POWER — Rewrite the opening hook to be irresistible (curiosity gap, controversy, bold claim, or emotional trigger)
2. PREMISE AMPLIFICATION — Deepen the core concept, add a surprising twist or unique angle not obvious from the raw idea
3. EMOTIONAL ARC — Map the emotional journey (surprise → tension → satisfaction / shock → empathy → inspiration)
4. VIRAL PROBABILITY — Score 0–100 and explain WHY this will spread (relatability, shareability, comment-bait, etc.)
5. KEY IMPROVEMENTS — List 3-5 specific changes you made and why

Category context: "${categoryId}", Platform: "${platform}", Visual Style: "${visualStyle}", Dialog Language: "${dialogLanguage}"

Respond ONLY with valid JSON in this exact shape:
{
  "enhancedText": "string — the full improved idea/concept, 2-5 sentences, ready to paste into the storyboard field",
  "hookLine": "string — a single punchy opening hook sentence (max 15 words)",
  "viralScore": number (0-100, overall viral probability),
  "hookScore": number (0-100, strength of 0-3s opening hook),
  "retentionScore": number (0-100, watch-time & curiosity-gap retention),
  "visualFitScore": number (0-100, suitability for the chosen visualStyle & platform),
  "rationale": "string — 1-2 sentences explaining the viral potential",
  "keyChanges": ["string", "string", "string"]
}`;

      const userMsg = uiLanguage === 'id'
        ? `Ide mentah pengguna:\n"${rawIdea}"\n\nKembangkan dan optimalkan ide ini agar lebih viral dan menarik.`
        : `Raw user idea:\n"${rawIdea}"\n\nEnhance and optimize this idea for maximum virality.`;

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
      if (!authCtx.isAdmin && chargedCredits !== requiredCredits) {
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

    return res.status(400).json({ error: 'INVALID_ACTION', message: `Unknown action: ${action}` });
  } catch (error) {
    console.error('AI Gateway Error:', error);
    return res.status(500).json({
      error: 'AI_GATEWAY_FAILED',
      message: error.message || 'Internal error in AI proxy',
    });
  }
}

