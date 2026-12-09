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
import {
  PLATFORM_LLM_SLOTS,
  PLATFORM_LLM_TABLE,
  PLATFORM_LLM_AUDIT_TABLE,
  resolvePlatformMasterKey,
  validateOpenAiKeyFormat,
  encryptPlatformApiKey,
  clearPlatformLlmKeyCache,
  resolvePlatformOpenAIKey,
  getPlatformLlmKeyStatus,
} from '../src/lib/flowstoryboard/platform-llm-vault.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── PIN verification, server-stored rotation & brute-force rate limiting ─────
const PIN_SALT = 'temporaforge_salt_v1';
const ADMIN_AUTH_CONFIG_KEY = 'admin_auth_config';
// Known historical weak PIN hash ("112233" + PIN_SALT) — permanently rejected
const FORBIDDEN_WEAK_PIN_HASH =
  '7af3c32180c6309402473ca09c997b9327646b5e8c20b13e312ca04b6a943f7b';

const PIN_MAX_ATTEMPTS = 5;
const PIN_WINDOW_MS = 15 * 60 * 1000;
const PIN_LOCKOUT_MS = 10 * 60 * 1000;
const pinAttemptTracker = new Map();

let cachedDbPinHash = { value: null, fetchedAt: 0 };
let cronRefreshInFlight = false;

export function hashAdminPin(pin) {
  return createHash('sha256')
    .update(String(pin || '') + PIN_SALT)
    .digest('hex');
}

export function resetAdminAuthRateLimitForTests() {
  pinAttemptTracker.clear();
  cachedDbPinHash = { value: null, fetchedAt: 0 };
  cronRefreshInFlight = false;
}

function getTrustedClientIp(req) {
  const vercelIp = String(req.headers?.['x-vercel-forwarded-for'] || '').split(',')[0].trim();
  if (vercelIp) return vercelIp;
  const cfIp = String(req.headers?.['cf-connecting-ip'] || '').trim();
  if (cfIp) return cfIp;
  const realIp = String(req.headers?.['x-real-ip'] || '').trim();
  if (realIp) return realIp;
  const xff = String(req.headers?.['x-forwarded-for'] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (xff.length > 0) return xff[xff.length - 1];
  return String(req.socket?.remoteAddress || 'unknown').trim() || 'unknown';
}

function isValidConfiguredPinHash(candidate) {
  if (typeof candidate !== 'string') return false;
  const normalized = candidate.trim().toLowerCase();
  return /^[a-f0-9]{64}$/.test(normalized) && normalized !== FORBIDDEN_WEAK_PIN_HASH;
}

async function resolveExpectedAdminPinHash(dbClient = supabase) {
  const envHash = String(process.env.ADMIN_PIN_HASH || '').trim().toLowerCase();
  const hasValidEnvHash = isValidConfiguredPinHash(envHash);

  if (process.env.ADMIN_PIN_OVERRIDE_DB === 'true' && hasValidEnvHash) {
    return envHash;
  }

  const now = Date.now();
  if (cachedDbPinHash.fetchedAt > 0 && now - cachedDbPinHash.fetchedAt < 15_000) {
    if (cachedDbPinHash.value) return cachedDbPinHash.value;
    return hasValidEnvHash ? envHash : '';
  }

  try {
    const { data, error } = await dbClient
      .from('system_settings')
      .select('value')
      .eq('key', ADMIN_AUTH_CONFIG_KEY)
      .maybeSingle();
    const dbHash = String(data?.value?.pinHash || '').trim().toLowerCase();
    if (!error && isValidConfiguredPinHash(dbHash)) {
      cachedDbPinHash = { value: dbHash, fetchedAt: now };
      return dbHash;
    }
    cachedDbPinHash = { value: '', fetchedAt: now };
  } catch {
    // Fall back exclusively to ADMIN_PIN_HASH env if configured (never to a hardcoded default)
  }

  return hasValidEnvHash ? envHash : '';
}

function comparePinConstantTime(pin, expectedHash) {
  if (!pin || typeof pin !== 'string' || !isValidConfiguredPinHash(expectedHash)) {
    return false;
  }
  const actual = hashAdminPin(pin.trim()).toLowerCase();
  const bufA = Buffer.from(actual, 'utf8');
  const bufB = Buffer.from(expectedHash.toLowerCase(), 'utf8');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export function isAuthorizedVercelCron(req) {
  const cronSecret = String(process.env.CRON_SECRET || '').trim();
  if (!cronSecret) return false;
  const authHeader = String(req.headers?.authorization || '').trim();
  const expected = `Bearer ${cronSecret}`;
  const bufA = Buffer.from(authHeader, 'utf8');
  const bufB = Buffer.from(expected, 'utf8');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

async function checkAdminPinWithRateLimit(req, candidatePin, dbClient = supabase) {
  const clientIp = getTrustedClientIp(req);
  const now = Date.now();
  if (pinAttemptTracker.size > 2000) {
    for (const [ip, rec] of pinAttemptTracker.entries()) {
      if ((rec.lockedUntil && rec.lockedUntil < now) || now - rec.firstAttemptAt > PIN_WINDOW_MS) {
        pinAttemptTracker.delete(ip);
      }
    }
  }

  const existingAttempt = pinAttemptTracker.get(clientIp);
  if (existingAttempt?.lockedUntil && existingAttempt.lockedUntil > now) {
    const retryAfterSec = Math.max(1, Math.ceil((existingAttempt.lockedUntil - now) / 1000));
    return {
      ok: false,
      status: 429,
      error: 'ADMIN_PIN_LOCKED',
      retryAfterSec,
      message: `Terlalu banyak percobaan PIN gagal. Coba lagi dalam ${retryAfterSec} detik.`,
    };
  }

  const expectedHash = await resolveExpectedAdminPinHash(dbClient);
  if (!expectedHash) {
    return {
      ok: false,
      status: 503,
      error: 'ADMIN_PIN_NOT_CONFIGURED',
      message:
        'ADMIN_PIN_HASH belum dikonfigurasi di server. Set variabel environment ADMIN_PIN_HASH atau masuk dengan sesi akun Supabase Admin.',
    };
  }

  if (comparePinConstantTime(candidatePin, expectedHash)) {
    pinAttemptTracker.delete(clientIp);
    return { ok: true, method: 'pin' };
  }

  const baseCount =
    existingAttempt && now - existingAttempt.firstAttemptAt <= PIN_WINDOW_MS
      ? existingAttempt.count
      : 0;
  const nextCount = baseCount + 1;
  const lockedUntil = nextCount >= PIN_MAX_ATTEMPTS ? now + PIN_LOCKOUT_MS : 0;
  pinAttemptTracker.set(clientIp, {
    count: nextCount,
    firstAttemptAt: baseCount === 0 ? now : existingAttempt.firstAttemptAt,
    lockedUntil,
  });

  if (lockedUntil) {
    return {
      ok: false,
      status: 429,
      error: 'ADMIN_PIN_LOCKED',
      retryAfterSec: Math.ceil(PIN_LOCKOUT_MS / 1000),
      remainingAttempts: 0,
      message: 'PIN salah 5x. Akses PIN dikunci selama 10 menit.',
    };
  }

  return {
    ok: false,
    status: 401,
    error: 'ADMIN_INVALID_PIN',
    remainingAttempts: Math.max(0, PIN_MAX_ATTEMPTS - nextCount),
    message: `PIN salah. Sisa percobaan: ${Math.max(0, PIN_MAX_ATTEMPTS - nextCount)}x.`,
  };
}

export async function verifyAdminRequest(req, options = {}) {
  const dbClient = options.supabaseClient || supabase;

  // Never accept PIN via URL query parameters (`?pin=...`) to prevent access-log / Referer leakage
  if (req.query?.pin) {
    return {
      ok: false,
      status: 400,
      error: 'QUERY_PIN_FORBIDDEN',
      message: 'Pengiriman PIN melalui URL query tidak diizinkan. Gunakan header x-admin-pin.',
    };
  }

  // 1. Check Supabase JWT admin role first (`public.is_admin()`)
  const bearerToken = String(req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (bearerToken && !isAuthorizedVercelCron(req)) {
    try {
      const userClient =
        options.userClient ||
        createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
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
      // ignore invalid bearer token and proceed to PIN check if provided
    }
  }

  // 2. Check header / POST body PIN with IP-based brute-force lockout
  const candidatePin = String(
    req.headers?.['x-admin-pin'] || (req.method === 'POST' ? req.body?.pin : '') || ''
  ).trim();

  if (!candidatePin) {
    return { ok: false, status: 401, error: 'ADMIN_AUTH_REQUIRED' };
  }

  return checkAdminPinWithRateLimit(req, candidatePin, dbClient);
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
          } else if (row.key === 'support_config') {
            const s = row.value && typeof row.value === 'object' ? row.value : {};
            const showWhatsapp = Boolean(s.showWhatsapp);
            const showEmail = s.showEmail !== false;
            map.support_config = {
              ...s,
              whatsapp: showWhatsapp ? String(s.whatsapp || '') : '',
              phone: showWhatsapp ? String(s.phone || '') : '',
              email: showEmail ? String(s.email || '') : '',
            };
          } else if (row.key === 'pricing_config') {
            const p = row.value && typeof row.value === 'object' ? row.value : {};
            map.pricing_config = {
              proPriceMonthly: Number(p.proPriceMonthly) || 69000,
              proPriceYearly: Number(p.proPriceYearly) || 599000,
              studioPriceMonthly: Number(p.studioPriceMonthly) || 149000,
              studioPriceYearly: Number(p.studioPriceYearly) || 1290000,
              trialDurationHours: Math.max(1, Number(p.trialDurationHours) || 24),
              ...(typeof p.adminWhatsApp === 'string' ? { adminWhatsApp: p.adminWhatsApp } : {}),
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
      const isCron = isAuthorizedVercelCron(req);
      const adminAuth = isCron ? { ok: false } : await verifyAdminRequest(req);
      const isAdmin = adminAuth.ok;

      if (!isCron && !isAdmin) {
        return res.status(401).json({
          ok: false,
          skipped: true,
          error: 'UNAUTHORIZED_CRON',
          reason: 'unauthorized',
          message: 'Akses cron refresh hanya diizinkan untuk Vercel Cron resmi atau Admin.',
        });
      }

      if (cronRefreshInFlight) {
        return res.status(200).json({
          ok: true,
          skipped: true,
          reason: 'refresh_already_in_flight',
        });
      }

      cronRefreshInFlight = true;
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

        if (currentConfig.autoRefreshEnabled === false && !isAdmin) {
          return res.status(200).json({
            ok: true,
            skipped: true,
            reason: 'auto_refresh_disabled',
            config: currentConfig,
          });
        }

        const isDue = isTrendRadarDueForWeeklyRefresh(currentConfig);
        if (!isAdmin && !isDue) {
          return res.status(200).json({
            ok: true,
            skipped: true,
            reason: 'not_due_yet',
            config: currentConfig,
          });
        }

        const lastAttemptMs = currentConfig.lastRefreshAttemptAt
          ? Date.parse(currentConfig.lastRefreshAttemptAt)
          : 0;
        if (!isAdmin && lastAttemptMs > 0 && Date.now() - lastAttemptMs < 5 * 60 * 1000) {
          return res.status(200).json({
            ok: true,
            skipped: true,
            reason: 'recent_attempt_cooldown',
            config: currentConfig,
          });
        }

        const { apiKey } = await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'text' });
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
      } finally {
        cronRefreshInFlight = false;
      }
    }

    const adminAuth = await verifyAdminRequest(req);
    if (!adminAuth.ok) {
      if (adminAuth.retryAfterSec) {
        res.setHeader('Retry-After', String(adminAuth.retryAfterSec));
      }
      return res.status(adminAuth.status || 401).json({
        success: false,
        error: adminAuth.error || 'ADMIN_AUTH_REQUIRED',
        message:
          adminAuth.message || 'Akses ditolak. Diperlukan PIN Admin atau sesi akun Administrator.',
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
        if (adminAuth.retryAfterSec) {
          res.setHeader('Retry-After', String(adminAuth.retryAfterSec));
        }
        return res.status(adminAuth.status || 401).json({
          ok: false,
          success: false,
          error: adminAuth.error || 'ADMIN_AUTH_REQUIRED',
          ...(typeof adminAuth.remainingAttempts === 'number'
            ? { remainingAttempts: adminAuth.remainingAttempts }
            : {}),
          ...(adminAuth.retryAfterSec ? { retryAfterSec: adminAuth.retryAfterSec } : {}),
          message:
            adminAuth.message ||
            'PIN Admin tidak valid atau sesi Administrator tidak terautentikasi.',
        });
      }

      if (action === 'verify_admin_session') {
        return res.status(200).json({
          ok: true,
          success: true,
          method: adminAuth.method,
          expiresInMs: 30 * 60 * 1000,
        });
      }

      if (action === 'rotate_admin_pin') {
        const nextPin = String(payload?.newPin || body?.newPin || '').trim();
        if (nextPin.length < 6 || nextPin.length > 64) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'WEAK_ADMIN_PIN',
            message: 'PIN baru harus terdiri dari minimal 6 karakter.',
          });
        }
        const nextPinHash = hashAdminPin(nextPin).toLowerCase();
        if (nextPinHash === FORBIDDEN_WEAK_PIN_HASH || /^(.)\1+$/.test(nextPin)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'WEAK_ADMIN_PIN',
            message: 'PIN terlalu lemah atau menggunakan PIN default lama. Pilih kombinasi PIN yang unik.',
          });
        }
        const nowIso = new Date().toISOString();
        await upsertSetting(ADMIN_AUTH_CONFIG_KEY, {
          pinHash: nextPinHash,
          updatedAt: nowIso,
          rotatedBy: adminAuth.method || 'admin',
        });
        cachedDbPinHash = { value: nextPinHash, fetchedAt: Date.now() };
        return res.status(200).json({
          ok: true,
          success: true,
          updatedAt: nowIso,
          message: 'PIN Admin berhasil diperbarui dan disimpan terenkripsi di server.',
        });
      }

      if (action === 'get_admin_settings') {
        const requestedKeys = Array.isArray(payload?.keys) && payload.keys.length > 0
          ? payload.keys.filter((k) => typeof k === 'string' && k !== ADMIN_AUTH_CONFIG_KEY)
          : [
              'duitku_config',
              'notification_config',
              'system_prompt_override',
              PROMPT_ENGINE_SETTINGS_KEY,
            ];
        const { data: rows, error: settingsErr } = await supabase
          .from('system_settings')
          .select('key, value, updated_at')
          .in('key', requestedKeys);
        if (settingsErr) {
          return res.status(500).json({ ok: false, success: false, error: settingsErr.message });
        }
        const settingsMap = {};
        for (const r of rows || []) {
          if (r?.key && r.key !== ADMIN_AUTH_CONFIG_KEY) {
            settingsMap[r.key] = r.value;
          }
        }
        return res.status(200).json({ ok: true, success: true, settings: settingsMap });
      }

      if (action === 'list_contact_messages') {
        const limitVal = Math.min(Math.max(Number(payload?.limit) || 200, 1), 500);
        const { data: msgs, error: msgErr } = await supabase
          .from('contact_messages')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limitVal);
        if (msgErr) {
          return res.status(500).json({ ok: false, success: false, error: msgErr.message });
        }
        return res.status(200).json({ ok: true, success: true, messages: msgs || [] });
      }

      if (action === 'update_contact_message') {
        const messageId = String(payload?.id || '').trim();
        if (!messageId) {
          return res.status(400).json({ ok: false, success: false, error: 'Message ID wajib diisi.' });
        }
        const patch = {};
        if (payload?.status && ['unread', 'read', 'replied'].includes(String(payload.status))) {
          patch.status = String(payload.status);
          if (patch.status === 'replied') {
            patch.replied_at = new Date().toISOString();
          }
        }
        if (typeof payload?.admin_notes === 'string') {
          patch.admin_notes = payload.admin_notes;
        }
        const { error: updErr } = await supabase
          .from('contact_messages')
          .update(patch)
          .eq('id', messageId);
        if (updErr) {
          return res.status(500).json({ ok: false, success: false, error: updErr.message });
        }
        return res.status(200).json({ ok: true, success: true });
      }

      if (action === 'delete_contact_message') {
        const messageId = String(payload?.id || '').trim();
        if (!messageId) {
          return res.status(400).json({ ok: false, success: false, error: 'Message ID wajib diisi.' });
        }
        const { error: delErr } = await supabase
          .from('contact_messages')
          .delete()
          .eq('id', messageId);
        if (delErr) {
          return res.status(500).json({ ok: false, success: false, error: delErr.message });
        }
        return res.status(200).json({ ok: true, success: true });
      }

      // ── Platform LLM API Key Vault (write-only AES-256-GCM + re-auth PIN) ──
      if (action === 'get_platform_llm_keys') {
        res.setHeader('Cache-Control', 'no-store');
        const status = await getPlatformLlmKeyStatus({ supabaseClient: supabase });
        return res.status(200).json({ ok: true, success: true, ...status });
      }

      if (action === 'save_platform_llm_key') {
        res.setHeader('Cache-Control', 'no-store');
        const slot = String(payload?.slot || '').trim();
        if (!PLATFORM_LLM_SLOTS.includes(slot)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_SLOT',
            message: 'Slot kunci harus "primary" atau "image".',
          });
        }

        const reauthPin = String(payload?.reauthPin || '').trim();
        if (!reauthPin) {
          return res.status(401).json({
            ok: false,
            success: false,
            error: 'REAUTH_REQUIRED',
            message: 'Wajib memasukkan ulang PIN Admin untuk menyimpan kunci API.',
          });
        }
        const reauth = await checkAdminPinWithRateLimit(req, reauthPin, supabase);
        if (!reauth.ok) {
          if (reauth.retryAfterSec) {
            res.setHeader('Retry-After', String(reauth.retryAfterSec));
          }
          return res.status(reauth.status || 401).json({
            ok: false,
            success: false,
            error: reauth.error || 'REAUTH_FAILED',
            ...(typeof reauth.remainingAttempts === 'number'
              ? { remainingAttempts: reauth.remainingAttempts }
              : {}),
            ...(reauth.retryAfterSec ? { retryAfterSec: reauth.retryAfterSec } : {}),
            message: 'Verifikasi ulang PIN Admin gagal.',
          });
        }

        const keyValidation = validateOpenAiKeyFormat(payload?.apiKey);
        if (!keyValidation.ok) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_API_KEY_FORMAT',
            message: keyValidation.message,
          });
        }

        if (!resolvePlatformMasterKey().configured) {
          return res.status(503).json({
            ok: false,
            success: false,
            error: 'PLATFORM_LLM_MASTER_KEY_MISSING',
            message:
              'Env PLATFORM_LLM_MASTER_KEY (min. 32 karakter) belum diatur di Vercel. Tambahkan lalu redeploy sebelum menyimpan kunci.',
          });
        }

        let plainKey = keyValidation.value;
        try {
          const encryptedRow = encryptPlatformApiKey(plainKey, slot);
          const nowIso = new Date().toISOString();
          const { error: upsertErr } = await supabase
            .from(PLATFORM_LLM_TABLE)
            .upsert(
              {
                ...encryptedRow,
                updated_at: nowIso,
                updated_by: adminAuth.method || 'admin',
              },
              { onConflict: 'slot' }
            );
          if (upsertErr) {
            return res.status(500).json({ ok: false, success: false, error: upsertErr.message });
          }

          await supabase.from(PLATFORM_LLM_AUDIT_TABLE).insert({
            slot,
            action: 'save',
            actor_method: adminAuth.method || null,
            actor_user_id: adminAuth.userId || null,
            client_ip: getTrustedClientIp(req),
            user_agent: String(req.headers['user-agent'] || '').slice(0, 200),
            key_fingerprint: encryptedRow.key_fingerprint,
            masked_suffix: encryptedRow.masked_suffix,
          });

          clearPlatformLlmKeyCache();
          return res.status(200).json({
            ok: true,
            success: true,
            slot,
            maskedSuffix: encryptedRow.masked_suffix,
            fingerprint: encryptedRow.key_fingerprint,
            updatedAt: nowIso,
          });
        } finally {
          plainKey = '';
        }
      }

      if (action === 'delete_platform_llm_key') {
        res.setHeader('Cache-Control', 'no-store');
        const slot = String(payload?.slot || '').trim();
        if (!PLATFORM_LLM_SLOTS.includes(slot)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_SLOT',
            message: 'Slot kunci harus "primary" atau "image".',
          });
        }

        const reauthPin = String(payload?.reauthPin || '').trim();
        if (!reauthPin) {
          return res.status(401).json({
            ok: false,
            success: false,
            error: 'REAUTH_REQUIRED',
            message: 'Wajib memasukkan ulang PIN Admin untuk menghapus kunci API.',
          });
        }
        const reauth = await checkAdminPinWithRateLimit(req, reauthPin, supabase);
        if (!reauth.ok) {
          if (reauth.retryAfterSec) {
            res.setHeader('Retry-After', String(reauth.retryAfterSec));
          }
          return res.status(reauth.status || 401).json({
            ok: false,
            success: false,
            error: reauth.error || 'REAUTH_FAILED',
            ...(typeof reauth.remainingAttempts === 'number'
              ? { remainingAttempts: reauth.remainingAttempts }
              : {}),
            ...(reauth.retryAfterSec ? { retryAfterSec: reauth.retryAfterSec } : {}),
            message: 'Verifikasi ulang PIN Admin gagal.',
          });
        }

        const { data: existingRow } = await supabase
          .from(PLATFORM_LLM_TABLE)
          .select('masked_suffix, key_fingerprint')
          .eq('slot', slot)
          .maybeSingle();

        const { error: delErr } = await supabase
          .from(PLATFORM_LLM_TABLE)
          .delete()
          .eq('slot', slot);
        if (delErr) {
          return res.status(500).json({ ok: false, success: false, error: delErr.message });
        }

        await supabase.from(PLATFORM_LLM_AUDIT_TABLE).insert({
          slot,
          action: 'delete',
          actor_method: adminAuth.method || null,
          actor_user_id: adminAuth.userId || null,
          client_ip: getTrustedClientIp(req),
          user_agent: String(req.headers['user-agent'] || '').slice(0, 200),
          key_fingerprint: existingRow?.key_fingerprint || null,
          masked_suffix: existingRow?.masked_suffix || null,
        });

        clearPlatformLlmKeyCache();
        return res.status(200).json({ ok: true, success: true, slot });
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
            const { apiKey } = await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'text' });
            if (!apiKey) {
              return res.status(400).json({
                ok: false,
                success: false,
                error: 'Kunci OpenAI belum dikonfigurasi (Panel Admin › Kunci API LLM atau env OPENAI_API_KEY).',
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
            const { apiKey } = await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'text' });
            if (!apiKey) {
              return res.status(400).json({
                ok: false,
                success: false,
                error: 'Kunci OpenAI belum dikonfigurasi (Panel Admin › Kunci API LLM atau env OPENAI_API_KEY).',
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
