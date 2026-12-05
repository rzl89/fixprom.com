/**
 * Serverless Admin Management API — Fixprom
 * Protected serverless endpoint for Admin Panel:
 * 1. GET: Lists users OR read public settings (e.g. deleted_categories)
 * 2. POST: Manually activate Pro subscription, grant credits, delete user, OR save system settings
 */

import { createClient } from '@supabase/supabase-js';
import { createHash, timingSafeEqual } from 'node:crypto';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
import {
  LLM_CONFIG_SETTINGS_KEY,
  normalizeLlmConfig,
  buildLlmSamplingParams,
  clearLlmConfigCache,
} from '../src/lib/flowstoryboard/llm-config.mjs';
import {
  PROMPT_ENGINE_SETTINGS_KEY,
  getArchetypeForCategory,
  buildLiveTrendDirectiveForCategory,
  clearPromptEngineCache,
} from '../src/lib/flowstoryboard/prompt-engine-registry.mjs';
import { DEFAULT_CATEGORY_PROMPTS } from '../src/lib/flowstoryboard/category-defaults.mjs';
import {
  AI_MODEL_GALLERY_SETTINGS_KEY,
  normalizeGalleryOverrides,
  clearGalleryModelsCache,
} from '../src/lib/flowstoryboard/product-ad-models.mjs';
import {
  TREND_RADAR_SETTINGS_KEY,
  SEED_EVERGREEN_TRENDS,
  normalizeTrendRadarConfig,
  isTrendRadarDueForWeeklyRefresh,
  curateWeeklyTrendsWithAi,
} from '../src/lib/flowstoryboard/trend-radar-curator.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── PIN verification for settings updates ────────────────────────────────────
const PIN_SALT = 'temporaforge_salt_v1';
const DEFAULT_PIN_HASH = '7af3c32180c6309402473ca09c997b9327646b5e8c20b13e312ca04b6a943f7b';

function hashPin(pin) {
  return createHash('sha256')
    .update(pin + PIN_SALT)
    .digest('hex');
}

function verifyPin(pin) {
  if (!pin || typeof pin !== 'string') return false;
  const expected = String(process.env.ADMIN_PIN_HASH || DEFAULT_PIN_HASH).trim().toLowerCase();
  const actual = hashPin(pin.trim()).toLowerCase();
  const bufA = Buffer.from(actual, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

function isAuthorizedVercelCron(req) {
  const cronSecret = String(process.env.CRON_SECRET || '').trim();
  if (!cronSecret) return false;
  const authHeader = String(req.headers?.authorization || '').trim();
  const expected = `Bearer ${cronSecret}`;
  const bufA = Buffer.from(authHeader, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

async function verifyAdminRequest(req) {
  const candidatePin =
    req.headers?.['x-admin-pin'] ||
    req.body?.pin ||
    req.query?.pin ||
    '';
  if (candidatePin && verifyPin(String(candidatePin))) {
    return { ok: true, method: 'pin' };
  }

  const bearerToken = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (bearerToken) {
    try {
      const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${bearerToken}` } },
      });
      const { data: authData, error: authErr } = await userClient.auth.getUser(bearerToken);
      if (!authErr && authData?.user) {
        const { data: isAdminFlag, error: rpcErr } = await userClient.rpc('is_admin');
        if (!rpcErr && Boolean(isAdminFlag)) {
          return { ok: true, method: 'jwt_admin', userId: authData.user.id };
        }
      }
    } catch {
      // ignore invalid bearer token
    }
  }

  return { ok: false };
}

async function upsertSetting(key, value) {
  const { error } = await supabase
    .from('system_settings')
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
}

export default async function handler(req, res) {
  // Restricted CORS to Fixprom first-party & Vercel previews
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // ── 1. GET: List users OR read public settings ─────────────────────────────
  if (req.method === 'GET') {
    const action = req.query?.action || '';

    if (action === 'get_deleted_categories') {
      try {
        const { data, error } = await supabase
          .from('system_settings')
          .select('value')
          .eq('key', 'deleted_categories')
          .maybeSingle();
        if (error) return res.status(500).json({ ok: false, error: error.message });
        const val = data?.value || {};
        const rules = val.rules && typeof val.rules === 'object' ? val.rules : null;
        const deletedIds = Array.isArray(val.deletedIds) ? val.deletedIds : [];
        return res.status(200).json({ ok: true, rules, deletedIds });
      } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
      }
    }

    if (action === 'get_public_settings') {
      try {
        const publicKeys = [
          'pricing_config',
          'byok_config',
          'payment_accounts',
          'duitku_config',
          'support_config',
          'hidden_categories',
          'deleted_categories',
          'system_prompt_override',
          'prompt_engine_overrides',
          LLM_CONFIG_SETTINGS_KEY,
          AI_MODEL_GALLERY_SETTINGS_KEY,
          TREND_RADAR_SETTINGS_KEY,
        ];
        const { data, error } = await supabase
          .from('system_settings')
          .select('key, value, updated_at')
          .in('key', publicKeys);
        if (error) return res.status(500).json({ ok: false, error: error.message });

        const map = {};
        for (const row of data || []) {
          if (!row?.key) continue;
          if (row.key === 'duitku_config') {
            const d = row.value || {};
            map.duitku_public = {
              isEnabled: typeof d.isEnabled === 'boolean' ? d.isEnabled : true,
              environment: d.environment === 'production' ? 'production' : 'sandbox',
              expiryPeriod: Number(d.expiryPeriod) || 1440,
            };
          } else {
            map[row.key] = row.value;
          }
        }
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        return res.status(200).json({ ok: true, settings: map });
      } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
      }
    }

    if (action === 'cron_refresh_trends') {
      try {
        const { data: settingsRows } = await supabase
          .from('system_settings')
          .select('key, value')
          .in('key', [TREND_RADAR_SETTINGS_KEY, LLM_CONFIG_SETTINGS_KEY]);

        const trendRow = (settingsRows || []).find((r) => r.key === TREND_RADAR_SETTINGS_KEY);
        const llmRow = (settingsRows || []).find((r) => r.key === LLM_CONFIG_SETTINGS_KEY);

        const currentConfig = normalizeTrendRadarConfig(
          trendRow?.value || {},
          SEED_EVERGREEN_TRENDS
        );

        if (currentConfig.autoRefreshEnabled === false) {
          return res.status(200).json({
            ok: true,
            skipped: true,
            reason: 'auto_refresh_disabled',
            config: currentConfig,
          });
        }

        const isCron = isAuthorizedVercelCron(req);
        const isAdmin = (await verifyAdminRequest(req)).ok;
        const isDue = isTrendRadarDueForWeeklyRefresh(currentConfig);

        if (!isCron && !isAdmin && !isDue) {
          return res.status(200).json({
            ok: true,
            skipped: true,
            reason: 'not_due_yet',
            config: currentConfig,
          });
        }

        const apiKey = process.env.OPENAI_API_KEY || '';
        if (!apiKey) {
          return res.status(200).json({
            ok: false,
            skipped: true,
            reason: 'missing_openai_api_key',
            config: currentConfig,
          });
        }

        const nowIso = new Date().toISOString();
        await upsertSetting(TREND_RADAR_SETTINGS_KEY, {
          ...currentConfig,
          lastRefreshAttemptAt: nowIso,
        });

        const preferredModel = normalizeLlmConfig(llmRow?.value || {}).defaultModel;
        const aiResult = await curateWeeklyTrendsWithAi({
          apiKey,
          existingItems: currentConfig.items,
          preferredModel,
        });

        const updatedConfig = normalizeTrendRadarConfig(
          {
            ...currentConfig,
            items: aiResult.items,
            lastAutoRefreshedAt: aiResult.refreshedAt,
            lastRefreshAttemptAt: aiResult.refreshedAt,
            lastRefreshSource: aiResult.source,
            weekLabelId: aiResult.weekLabelId,
            weekLabelEn: aiResult.weekLabelEn,
          },
          SEED_EVERGREEN_TRENDS
        );

        await upsertSetting(TREND_RADAR_SETTINGS_KEY, updatedConfig);

        return res.status(200).json({
          ok: true,
          skipped: false,
          source: aiResult.source,
          addedOrUpdatedCount: aiResult.addedOrUpdatedCount,
          config: updatedConfig,
        });
      } catch (err) {
        console.error('[admin-users API] cron_refresh_trends error:', err);
        return res.status(500).json({ ok: false, error: err.message });
      }
    }

    const adminAuth = await verifyAdminRequest(req);
    if (!adminAuth.ok) {
      return res.status(401).json({
        success: false,
        error: 'ADMIN_AUTH_REQUIRED',
        message: 'Akses ditolak. Diperlukan PIN Admin atau sesi akun Administrator.',
      });
    }

    try {
      const searchQuery = (req.query?.search || req.query?.search_query || '').trim();
      const limitCount = parseInt(req.query?.limit || '100', 10);

      // Call database RPC with service role privilege
      const { data, error } = await supabase.rpc('admin_list_user_profiles', {
        search_query: searchQuery,
        limit_count: limitCount,
      });

      if (error) {
        console.error('[admin-users API] RPC error:', error);
        return res.status(500).json({ success: false, error: error.message });
      }

      return res.status(200).json({
        success: true,
        users: data || [],
        total: data?.length || 0,
      });
    } catch (err) {
      console.error('[admin-users API] Unhandled GET error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // ── 2. POST: Perform Admin Actions ─────────────────────────────────────────
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const {
        action,
        email,
        userId,
        planTier = 'pro',
        durationMonths = 1,
        customDays,
        credits,
        reason,
        pin,
        payload,
      } = body;

      const adminAuth = await verifyAdminRequest(req);
      if (!adminAuth.ok) {
        return res.status(401).json({
          ok: false,
          success: false,
          error: 'ADMIN_AUTH_REQUIRED',
          message: 'PIN Admin tidak valid atau sesi Administrator tidak terautentikasi.',
        });
      }

      // ── Settings actions (RLS bypass with Admin check) ─────────────────────
      const settingsActions = [
        'save_category_visibility',
        'save_deleted_categories',
        'save_system_prompt',
        'save_prompt_engine_overrides',
        'save_payment_methods',
        'save_duitku_config',
        'save_pricing_config',
        'save_byok_config',
        'save_support_config',
        'save_llm_config',
        'save_ai_model_gallery_overrides',
        'save_trend_radar_config',
        'refresh_trend_radar_now',
        'optimize_category_prompt_ai',
      ];

      if (settingsActions.includes(action)) {

        switch (action) {
          case 'save_category_visibility': {
            const { rules, hiddenIds } = payload || {};
            await upsertSetting('hidden_categories', { rules: rules || {}, hiddenIds: hiddenIds || [] });
            break;
          }
          case 'save_deleted_categories': {
            const rawRules = payload?.rules;
            if (rawRules && typeof rawRules === 'object') {
              const cleanedRules = {};
              const bothDeletedIds = [];
              for (const [id, rule] of Object.entries(rawRules)) {
                const web = Boolean(rule?.web);
                const mcp = Boolean(rule?.mcp);
                if (web || mcp) {
                  cleanedRules[id] = { web, mcp };
                  if (web && mcp) bothDeletedIds.push(id);
                }
              }
              await upsertSetting('deleted_categories', { rules: cleanedRules, deletedIds: bothDeletedIds });
            } else {
              const deletedIds = Array.isArray(payload?.deletedIds) ? payload.deletedIds : [];
              const rules = {};
              for (const id of deletedIds) {
                if (typeof id === 'string' && id.trim()) {
                  rules[id] = { web: true, mcp: true };
                }
              }
              await upsertSetting('deleted_categories', { rules, deletedIds });
            }
            break;
          }
          case 'save_system_prompt': {
            const prompt = typeof payload?.prompt === 'string' ? payload.prompt : '';
            await upsertSetting('system_prompt_override', { prompt });
            clearPromptEngineCache();
            break;
          }
          case 'save_prompt_engine_overrides': {
            const overrides = {
              engines: payload?.engines || {},
              categories: payload?.categories || {},
            };
            await upsertSetting('prompt_engine_overrides', overrides);
            clearPromptEngineCache();
            break;
          }
          case 'save_payment_methods': {
            const methods = Array.isArray(payload) ? payload : [];
            await upsertSetting('payment_accounts', methods);
            break;
          }
          case 'save_duitku_config': {
            await upsertSetting('duitku_config', payload || {});
            break;
          }
          case 'save_pricing_config': {
            const proPriceMonthly = Number(payload?.proPriceMonthly) || 69000;
            const proPriceYearly = Number(payload?.proPriceYearly) || 599000;
            const studioPriceMonthly = Number(payload?.studioPriceMonthly) || 149000;
            const studioPriceYearly = Number(payload?.studioPriceYearly) || 1290000;
            const trialDurationHours = Math.max(1, Number(payload?.trialDurationHours) || 24);
            const adminWhatsApp =
              typeof payload?.adminWhatsApp === 'string' ? payload.adminWhatsApp.trim() : '';
            await upsertSetting('pricing_config', {
              proPriceMonthly,
              proPriceYearly,
              studioPriceMonthly,
              studioPriceYearly,
              trialDurationHours,
              adminWhatsApp,
            });
            break;
          }
          case 'save_byok_config': {
            const byokEnabled = payload?.byokEnabled !== false;
            await upsertSetting('byok_config', { byokEnabled });
            break;
          }
          case 'save_support_config': {
            await upsertSetting('support_config', payload || {});
            break;
          }
          case 'save_llm_config': {
            const normalized = normalizeLlmConfig(payload || {});
            await upsertSetting(LLM_CONFIG_SETTINGS_KEY, normalized);
            clearLlmConfigCache();
            break;
          }
          case 'save_ai_model_gallery_overrides': {
            const normalized = normalizeGalleryOverrides(payload || {});
            await upsertSetting(AI_MODEL_GALLERY_SETTINGS_KEY, normalized);
            clearGalleryModelsCache();
            break;
          }
          case 'save_trend_radar_config': {
            const nowIso = new Date().toISOString();
            const isReset = Boolean(payload?.resetToDefault);
            const normalized = normalizeTrendRadarConfig(
              {
                ...(payload || {}),
                lastManualSavedAt: isReset ? null : nowIso,
                lastRefreshSource: isReset ? 'default' : (payload?.lastRefreshSource || 'admin_manual'),
              },
              SEED_EVERGREEN_TRENDS
            );
            await upsertSetting(TREND_RADAR_SETTINGS_KEY, normalized);
            return res.status(200).json({ ok: true, success: true, config: normalized });
          }
          case 'refresh_trend_radar_now': {
            const apiKey = process.env.OPENAI_API_KEY || '';
            if (!apiKey) {
              return res.status(400).json({
                ok: false,
                success: false,
                error: 'OPENAI_API_KEY belum dikonfigurasi pada environment server.',
              });
            }

            const { data: settingsRows } = await supabase
              .from('system_settings')
              .select('key, value')
              .in('key', [TREND_RADAR_SETTINGS_KEY, LLM_CONFIG_SETTINGS_KEY]);

            const trendRow = (settingsRows || []).find((r) => r.key === TREND_RADAR_SETTINGS_KEY);
            const llmRow = (settingsRows || []).find((r) => r.key === LLM_CONFIG_SETTINGS_KEY);

            const baseConfig = normalizeTrendRadarConfig(
              {
                ...(trendRow?.value || {}),
                ...(payload || {}),
              },
              SEED_EVERGREEN_TRENDS
            );

            const preferredModel = normalizeLlmConfig(llmRow?.value || {}).defaultModel;
            const aiResult = await curateWeeklyTrendsWithAi({
              apiKey,
              existingItems: Array.isArray(payload?.items) && payload.items.length > 0
                ? payload.items
                : baseConfig.items,
              preferredModel,
            });

            const updatedConfig = normalizeTrendRadarConfig(
              {
                ...baseConfig,
                items: aiResult.items,
                lastAutoRefreshedAt: aiResult.refreshedAt,
                lastRefreshAttemptAt: aiResult.refreshedAt,
                lastRefreshSource: aiResult.source,
                weekLabelId: aiResult.weekLabelId,
                weekLabelEn: aiResult.weekLabelEn,
              },
              SEED_EVERGREEN_TRENDS
            );

            await upsertSetting(TREND_RADAR_SETTINGS_KEY, updatedConfig);
            return res.status(200).json({
              ok: true,
              success: true,
              source: aiResult.source,
              addedOrUpdatedCount: aiResult.addedOrUpdatedCount,
              config: updatedConfig,
            });
          }
          case 'optimize_category_prompt_ai': {
            const apiKey = process.env.OPENAI_API_KEY || '';
            if (!apiKey) {
              return res.status(400).json({
                ok: false,
                success: false,
                error: 'OPENAI_API_KEY belum dikonfigurasi pada environment server.',
              });
            }

            const categoryId = String(payload?.categoryId || '').trim();
            const categoryName = String(payload?.categoryName || categoryId).trim();
            const baseCat = DEFAULT_CATEGORY_PROMPTS[categoryId];
            if (!categoryId || !baseCat) {
              return res.status(400).json({
                ok: false,
                success: false,
                error: `Kategori '${categoryId}' tidak ditemukan pada matriks 31 kategori.`,
              });
            }

            const { data: settingsRows } = await supabase
              .from('system_settings')
              .select('key, value')
              .in('key', [PROMPT_ENGINE_SETTINGS_KEY, TREND_RADAR_SETTINGS_KEY, LLM_CONFIG_SETTINGS_KEY]);

            const promptRow = (settingsRows || []).find((r) => r.key === PROMPT_ENGINE_SETTINGS_KEY);
            const trendRow = (settingsRows || []).find((r) => r.key === TREND_RADAR_SETTINGS_KEY);
            const llmRow = (settingsRows || []).find((r) => r.key === LLM_CONFIG_SETTINGS_KEY);

            const currentOverrides = {
              engines:
                promptRow?.value?.engines && typeof promptRow.value.engines === 'object'
                  ? promptRow.value.engines
                  : {},
              categories:
                promptRow?.value?.categories && typeof promptRow.value.categories === 'object'
                  ? promptRow.value.categories
                  : {},
            };

            const trendConfig = normalizeTrendRadarConfig(
              trendRow?.value || {},
              SEED_EVERGREEN_TRENDS
            );
            const { directiveBlock: liveTrendContext, matchedTrends } =
              buildLiveTrendDirectiveForCategory(trendConfig, categoryId, 'trend_first');
            const archetype = getArchetypeForCategory(categoryId);
            const currentFields = {
              creativeFramework:
                payload?.currentFields?.creativeFramework ||
                currentOverrides.categories?.[categoryId]?.creativeFramework ||
                baseCat.creativeFramework,
              hookStyle:
                payload?.currentFields?.hookStyle ||
                currentOverrides.categories?.[categoryId]?.hookStyle ||
                baseCat.hookStyle,
              visualGuidance:
                payload?.currentFields?.visualGuidance ||
                currentOverrides.categories?.[categoryId]?.visualGuidance ||
                baseCat.visualGuidance,
              globalGuidance:
                payload?.currentFields?.globalGuidance ||
                currentOverrides.categories?.[categoryId]?.globalGuidance ||
                baseCat.globalGuidance,
              customDirective:
                payload?.currentFields?.customDirective ||
                currentOverrides.categories?.[categoryId]?.customDirective ||
                baseCat.customDirective,
            };

            const llmCfg = normalizeLlmConfig(llmRow?.value || {});
            const candidateModels = [llmCfg.defaultModel || 'gpt-6.1-terra', 'gpt-4.1', 'gpt-4o-mini'];

            const optimizerSystem = `Anda adalah Principal Short-Form Viral Prompt Architect untuk Fixprom (YouTube Shorts, TikTok & Instagram Reels Edition).
Tugas Anda: Mempertajam 5 kolom direktif kategori "${categoryName}" (ID: "${categoryId}", Engine: "${archetype}") agar menghasilkan ide (100% Bahasa Indonesia) & prompt eksekusi storyboard (100% Bahasa Inggris murni) yang benar-benar sesuai format kreator viral di TikTok & YouTube Shorts.

WAJIB PERTAHANKAN & TINGKATKAN:
1. Gunakan struktur "${archetype === 'commercial' ? '9-Panel Grid' : 'adaptif 8/9 panel'}" pada "creativeFramework" (jangan mengunci angka kaku "panel 9" pada kategori non-iklan).
2. Sertakan penanda "0-3 detik" atau "0-2 detik" Scroll-Stop Hook pada "hookStyle".
3. Pastikan formatnya autentik dengan tren nyata YouTube Shorts/TikTok kategori ini (misal untuk Time Travel wajib mendukung VLOG Host On-Camera yang berinteraksi dengan warga lokal & First-Person POV Vlogger ber-VO orang pertama; untuk POV wajib interaksi mata kamera; untuk Animasi Relatable/Stickman mendukung VO storytime ekspresif; untuk What-If/Edu mendukung simulasi visual 3D jarak dekat atau host di lokasi).
4. Tanamkan 8-12s Mid-Video Pattern Interrupt / Re-Hook dan fisika kamera AI Video (Veo 3.1, Sora 2, Kling 3.0, Runway Gen-4.5) pada "visualGuidance".
5. Pertahankan seluruh aturan keamanan, budaya, dan larangan negatif kategori ini, lalu selaraskan dengan sinyal tren minggu berjalan di bawah.
${liveTrendContext}

Kembalikan HANYA JSON valid dengan 5 key string berbahasa Indonesia yang tajam dan padat:
{
  "creativeFramework": "...",
  "hookStyle": "...",
  "visualGuidance": "...",
  "globalGuidance": "...",
  "customDirective": "..."
}`;

            const optimizerUser = `Direktif saat ini untuk kategori "${categoryName}" (${categoryId}):\n${JSON.stringify(
              currentFields,
              null,
              2
            )}\n\nOptimalkan kelima kolom tersebut sekarang berdasarkan sinyal tren terbaru & algoritma engagement 2026.`;

            let optimized = null;
            let lastErr = '';

            for (const m of candidateModels) {
              try {
                const sampling = buildLlmSamplingParams({
                  model: m,
                  temperature: 0.7,
                  hasVisionImages: false,
                  llmConfig: llmCfg,
                  apiSurface: 'chat',
                });
                const r = await fetch('https://api.openai.com/v1/chat/completions', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey.trim()}`,
                  },
                  body: JSON.stringify({
                    model: m,
                    response_format: { type: 'json_object' },
                    messages: [
                      { role: 'system', content: optimizerSystem },
                      { role: 'user', content: optimizerUser },
                    ],
                    ...sampling,
                  }),
                });
                if (!r.ok) {
                  lastErr = `HTTP ${r.status}`;
                  continue;
                }
                const j = await r.json();
                const parsed = JSON.parse(j?.choices?.[0]?.message?.content || '{}');
                if (
                  typeof parsed.creativeFramework === 'string' &&
                  parsed.creativeFramework.trim().length > 30 &&
                  typeof parsed.hookStyle === 'string' &&
                  parsed.hookStyle.trim().length > 20
                ) {
                  optimized = {
                    creativeFramework: parsed.creativeFramework.trim(),
                    hookStyle: parsed.hookStyle.trim(),
                    visualGuidance: String(parsed.visualGuidance || currentFields.visualGuidance).trim(),
                    globalGuidance: String(parsed.globalGuidance || currentFields.globalGuidance).trim(),
                    customDirective: String(parsed.customDirective || currentFields.customDirective).trim(),
                  };
                  break;
                }
              } catch (e) {
                lastErr = e?.message || 'Optimizer error';
              }
            }

            if (!optimized) {
              return res.status(500).json({
                ok: false,
                success: false,
                error: `Gagal mengoptimalkan prompt kategori via AI (${lastErr}).`,
              });
            }

            const nextOverrides = {
              engines: currentOverrides.engines,
              categories: {
                ...currentOverrides.categories,
                [categoryId]: {
                  ...(currentOverrides.categories?.[categoryId] || {}),
                  ...optimized,
                },
              },
            };

            await upsertSetting(PROMPT_ENGINE_SETTINGS_KEY, nextOverrides);
            clearPromptEngineCache();

            return res.status(200).json({
              ok: true,
              success: true,
              categoryId,
              matchedTrendsCount: matchedTrends.length,
              optimizedCategory: optimized,
              overrides: nextOverrides,
            });
          }
        }
        return res.status(200).json({ ok: true, success: true });
      }

      // ── Action A: Activate Pro Subscription ──
      if (action === 'activate_pro') {
        const cleanEmail = (email || '').trim().toLowerCase();
        if (!cleanEmail) {
          return res.status(400).json({ success: false, error: 'Email pengguna wajib diisi.' });
        }

        const resolvedTier = planTier === 'studio' ? 'studio' : 'pro';
        const baseMonthlyCredits = resolvedTier === 'studio' ? 1000 : 350;
        let daysToAdd = 30;
        let creditsToAssign = baseMonthlyCredits;

        if (customDays && Number(customDays) > 0) {
          daysToAdd = Number(customDays);
          creditsToAssign = Math.max(baseMonthlyCredits, Math.round(Number(customDays) * (baseMonthlyCredits / 30)));
        } else if (durationMonths === 12 || durationMonths === '12' || durationMonths === 'yearly') {
          daysToAdd = 365;
          creditsToAssign = baseMonthlyCredits * 12;
        } else {
          const months = Math.max(1, Number(durationMonths || 1));
          daysToAdd = 30 * months;
          creditsToAssign = baseMonthlyCredits * months;
        }

        const expiresAt = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

        // 1. Invoke RPC admin_activate_subscription_by_email
        const { data: rpcData, error: rpcError } = await supabase.rpc('admin_activate_subscription_by_email', {
          target_email: cleanEmail,
          new_tier: resolvedTier,
          expires_at: expiresAt,
        });

        if (rpcError) {
          console.error('[admin-users API] Error in admin_activate_subscription_by_email:', rpcError);
          return res.status(500).json({ success: false, error: rpcError.message });
        }

        if (rpcData && !rpcData.success) {
          return res.status(400).json({
            success: false,
            error: rpcData.error || 'USER_NOT_FOUND',
            message: rpcData.message || `User dengan email ${cleanEmail} tidak ditemukan.`,
          });
        }

        // 2. Ensure exact tier & credits (including Studio Business 1.000 credits/mo)
        if ((resolvedTier === 'studio' || creditsToAssign > 350) && rpcData?.user_id) {
          await supabase
            .from('profiles')
            .update({
              plan_tier: resolvedTier,
              credits_balance: creditsToAssign,
              monthly_credits_allowance: baseMonthlyCredits,
              updated_at: new Date().toISOString(),
            })
            .eq('id', rpcData.user_id);
        }

        return res.status(200).json({
          success: true,
          message: `Paket ${resolvedTier === 'studio' ? 'Studio Business' : 'Creator Pro'} (${daysToAdd} hari) berhasil diaktifkan untuk ${cleanEmail}. Kuota ${creditsToAssign} kredit telah dialokasikan.`,
          data: {
            ...rpcData,
            credits_balance: creditsToAssign,
            expires_at: expiresAt,
          },
        });
      }

      // ── Action B: Deactivate Subscription ──
      if (action === 'deactivate') {
        const cleanEmail = (email || '').trim().toLowerCase();
        if (!cleanEmail) {
          return res.status(400).json({ success: false, error: 'Email pengguna wajib diisi.' });
        }

        const { data: rpcData, error: rpcError } = await supabase.rpc('admin_activate_subscription_by_email', {
          target_email: cleanEmail,
          new_tier: 'free',
          expires_at: new Date(Date.now() - 1000).toISOString(),
        });

        if (rpcError) {
          return res.status(500).json({ success: false, error: rpcError.message });
        }

        return res.status(200).json({
          success: true,
          message: `Langganan untuk ${cleanEmail} berhasil dinonaktifkan (kembali ke Free).`,
          data: rpcData,
        });
      }

      // ── Action C: Grant AI Credits ──
      if (action === 'grant_credits') {
        const targetId = (userId || '').trim();
        const grantAmount = parseInt(credits, 10);

        if (!targetId) {
          return res.status(400).json({ success: false, error: 'Target userId wajib diisi.' });
        }
        if (isNaN(grantAmount) || grantAmount <= 0) {
          return res.status(400).json({ success: false, error: 'Jumlah kredit harus berupa angka positif.' });
        }

        const { data, error } = await supabase.rpc('grant_user_credits', {
          target_user_id: targetId,
          grant_amount: grantAmount,
          reason: reason || `Top-up admin manual (+${grantAmount} kredit)`,
        });

        if (error) {
          return res.status(500).json({ success: false, error: error.message });
        }

        return res.status(200).json({
          success: true,
          message: `Berhasil menambahkan +${grantAmount} kredit ke user.`,
          data,
        });
      }

      // ── Action D: Delete User Account Permanently ──
      if (action === 'delete_user') {
        const targetId = (userId || '').trim();
        const cleanEmail = (email || '').trim().toLowerCase();

        if (!targetId && !cleanEmail) {
          return res.status(400).json({ success: false, error: 'Target userId atau email wajib diisi.' });
        }

        let userToDeleteId = targetId;
        if (!userToDeleteId && cleanEmail) {
          const { data: prof } = await supabase.from('profiles').select('id').eq('email', cleanEmail).maybeSingle();
          if (prof?.id) userToDeleteId = prof.id;
        }

        if (!userToDeleteId) {
          return res.status(404).json({ success: false, error: 'User tidak ditemukan.' });
        }

        // 1. Delete from Supabase Auth admin API
        let authDeleted = false;
        try {
          const { error: adminErr } = await supabase.auth.admin.deleteUser(userToDeleteId);
          if (!adminErr) authDeleted = true;
        } catch (e) {
          console.warn('[admin-users API] auth.admin.deleteUser warning:', e);
        }

        // 2. Invoke RPC admin_delete_user to ensure cascade deletion
        const { data: rpcData, error: rpcErr } = await supabase.rpc('admin_delete_user', {
          target_user_id: userToDeleteId,
        });

        if (rpcErr && !authDeleted) {
          console.error('[admin-users API] RPC admin_delete_user error:', rpcErr);
          return res.status(500).json({ success: false, error: rpcErr.message });
        }

        return res.status(200).json({
          success: true,
          message: rpcData?.message || `Akun ${cleanEmail || userToDeleteId} berhasil dihapus permanen dari Supabase.`,
          data: rpcData || { user_id: userToDeleteId },
        });
      }

      return res.status(400).json({ success: false, error: `Action '${action}' tidak dikenal.` });
    } catch (err) {
      console.error('[admin-users API] Unhandled POST error:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
