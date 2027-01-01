import { createMeter } from '../src/lib/flowstoryboard/openai-meter.mjs';
import { usageAdmin } from '../src/lib/flowstoryboard/usage-admin.mjs';
/**
 * Serverless Admin Management API — Fixprom
 * Protected serverless endpoint for Admin Panel:
 * 1. GET: Lists users OR read public settings (e.g. deleted_categories)
 * 2. POST: Manually activate Pro subscription, grant credits, delete user, OR save system settings
 */

import { createClient } from '@supabase/supabase-js';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
import {
  LLM_CONFIG_SETTINGS_KEY,
  normalizeLlmConfig,
  buildLlmSamplingParams,
  clearLlmConfigCache,
  resolveLlmProviderFromModel,
} from '../src/lib/flowstoryboard/llm-config.mjs';
import { callGeminiGenerateContent } from '../src/lib/flowstoryboard/gemini-api-client.mjs';
import {
  CATEGORY_PROMPT_SETTINGS_KEY,
  buildLiveTrendDirectiveForCategory,
} from '../src/lib/flowstoryboard/category-prompt-registry.mjs';
import { DEFAULT_CATEGORY_PROMPTS } from '../src/lib/flowstoryboard/category-defaults.mjs';
import { NANO_BANANA_TOOLS } from '../src/data/nano-banana-tools.mjs';
import {
  promptOverrideFromRow,
  validateNanoBananaPromptOverride,
} from '../src/lib/nano-banana/prompt-overrides.mjs';
import {
  AI_MODEL_GALLERY_SETTINGS_KEY,
  normalizeGalleryOverrides,
  clearGalleryModelsCache,
} from '../src/lib/flowstoryboard/product-ad-models.mjs';
import {
  TREND_RADAR_SETTINGS_KEY,
  SEED_EVERGREEN_TRENDS,
  normalizeTrendRadarConfig,
} from '../src/lib/flowstoryboard/trend-radar-curator.mjs';
import {
  PLATFORM_LLM_SLOTS,
  resolvePlatformOpenAIKey,
  resolvePlatformGeminiKey,
  resolvePlatformResendKey,
} from '../src/lib/flowstoryboard/platform-llm-vault.mjs';
import { adminKeyStatus, manageKey } from '../src/lib/flowstoryboard/platform-key-admin.mjs';
import { listAvailableImageModels } from '../src/lib/flowstoryboard/platform-key-sync.mjs';
import { isGeminiApiKey } from '../src/lib/flowstoryboard/llm-config.mjs';
import {
  PROMO_PRODUCT_KEYS,
  normalizePromoCode,
  normalizePromoPricingMap,
  normalizeVoucherRow,
  isWithinScheduleWindow,
} from '../src/lib/promo-engine.mjs';

import {
  PROMO_POPUP_KEY, normalizePromoPopup, validatePromoPopup, isPromoPopupActive, isPromoUuid,
} from '../src/lib/promo-popup.mjs';

import { publicSubscriptionOffers, selectPopup } from '../src/lib/voucher-popup.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const MANUAL_INVITE_TABLE = 'manual_subscription_invitations';

// ── AI Image Tools lifecycle management (integrated into the existing Admin API) ──
const AI_IMAGE_REGISTRY_TABLE = 'ai_image_tool_registry';
const AI_IMAGE_AUDIT_TABLE = 'ai_image_tool_audit_log';
const AI_IMAGE_PROMPT_COPIES_TABLE = 'ai_image_tool_prompt_copies';
const AI_IMAGE_PROMPT_OVERRIDES_TABLE = 'ai_image_tool_prompt_overrides';
const AI_IMAGE_PROMPT_OVERRIDE_COLUMNS = 'tool_id,system_prompt,template_prompt,reference_prompt,final_prompt';
const AI_IMAGE_SYSTEM_STUDIOS = [
  { tool_id: 'outfit-3-quarter-view', tool_name: 'Outfit 3 Quarter View Studio', category: 'Photography' },
  { tool_id: 'product-packshot-studio-v3', tool_name: 'Product Packshot Studio v3', category: 'Product & Brand' },
  { tool_id: 'character-turnaround-studio-v3', tool_name: 'Character Turnaround Studio v3', category: 'Illustration & 3D' },
  { tool_id: 'product-ad-storyboard', tool_name: 'Product Advertising Storyboard', category: 'Product & Brand' },
];

function aiImageAdminError(message, status = 500, code = 'AI_IMAGE_TOOLS_ADMIN_ERROR') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function aiImageBuildCatalog() {
  const nano = NANO_BANANA_TOOLS.map((tool) => ({
    tool_id: String(tool.id),
    tool_name: String(tool.title || tool.id),
    tool_type: 'nano_banana',
    category: String(tool.primaryContentCategory || tool.category || 'Uncategorized'),
    is_protected: false,
    metadata: {
      relatedContentCategories: Array.isArray(tool.relatedContentCategories) ? tool.relatedContentCategories : [],
      sourceCategory: String(tool.category || ''),
    },
  }));
  const studios = AI_IMAGE_SYSTEM_STUDIOS.map((tool) => ({
    ...tool, tool_type: 'studio', is_protected: true, metadata: { systemStudio: true },
  }));
  return [...nano, ...studios];
}

async function aiImageEnsureServiceRole() {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    throw aiImageAdminError('Akses database katalog memerlukan konfigurasi service role di server.', 503, 'AI_IMAGE_ADMIN_DATABASE_UNAVAILABLE');
  }
}

async function aiImageSyncCatalog() {
  await aiImageEnsureServiceRole();
  const { error } = await supabase.from(AI_IMAGE_REGISTRY_TABLE)
    .upsert(aiImageBuildCatalog(), { onConflict: 'tool_id', ignoreDuplicates: true });
  if (error) throw aiImageAdminError(error.message, 500, 'AI_IMAGE_CATALOG_SYNC_FAILED');
}

async function aiImageResolveActor(adminAuth) {
  // PIN-only sessions are limited to regular Admin; Super Admin requires a verified Supabase JWT.
  if (adminAuth.method !== 'jwt_admin' || !adminAuth.userId || !SUPABASE_SERVICE_ROLE_KEY) {
    return { userId: adminAuth.userId || null, email: null, role: 'admin', isSuperAdmin: false };
  }
  const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(adminAuth.userId);
  if (authError || !authUser?.user) {
    throw aiImageAdminError('Identitas sesi Administrator tidak dapat diverifikasi.', 403, 'AI_IMAGE_ADMIN_IDENTITY_UNVERIFIED');
  }
  const email = String(authUser.user.email || '').trim().toLowerCase();
  let { data: row, error } = await supabase.from('admin_users').select('id,email,role')
    .eq('id', adminAuth.userId).maybeSingle();
  if (error) throw aiImageAdminError('Gagal memverifikasi role admin dari database.', 500, 'AI_IMAGE_ADMIN_ROLE_LOOKUP_FAILED');
  if (!row && email) {
    const fallback = await supabase.from('admin_users').select('id,email,role').eq('email', email).maybeSingle();
    row = fallback.data;
    error = fallback.error;
  }
  if (error || !row) throw aiImageAdminError('Akun ini belum terdaftar sebagai Administrator Fixprom.', 403, 'AI_IMAGE_ADMIN_ROLE_REQUIRED');
  const role = String(row.role || '').trim().toLowerCase();
  if (!['admin', 'superadmin'].includes(role)) {
    throw aiImageAdminError('Role akun tidak memiliki izin mengelola AI Image Tools.', 403, 'AI_IMAGE_ADMIN_ROLE_FORBIDDEN');
  }
  return { userId: adminAuth.userId, email: email || String(row.email || ''), role, isSuperAdmin: role === 'superadmin' };
}

async function aiImageGetTool(toolId) {
  const { data, error } = await supabase.from(AI_IMAGE_REGISTRY_TABLE)
    .select('tool_id,tool_name,tool_type,category,status,is_protected,deleted_at')
    .eq('tool_id', toolId).maybeSingle();
  if (error) throw aiImageAdminError(error.message, 500, 'AI_IMAGE_TOOL_LOOKUP_FAILED');
  return data || null;
}

function aiImagePromptTableMissing(error) {
  const code = String(error?.code || '');
  return code === '42P01' || code === 'PGRST205';
}

function aiImagePromptStoreError(error, code, message) {
  if (aiImagePromptTableMissing(error)) {
    return aiImageAdminError(
      'Penyimpanan prompt default belum tersedia. Jalankan migrasi database terbaru lalu coba kembali.',
      503,
      'AI_IMAGE_PROMPT_STORE_UNAVAILABLE'
    );
  }
  console.error('[admin-users API] AI Image prompt store error:', error?.code || 'unknown_error');
  return aiImageAdminError(message, 500, code);
}

function aiImageMapPromptOverrideRows(rows) {
  const result = {};
  for (const row of Array.isArray(rows) ? rows : []) {
    const toolId = String(row?.tool_id || '');
    if (!toolId) continue;
    const blocks = promptOverrideFromRow(row);
    if (blocks) result[toolId] = blocks;
  }
  return result;
}

async function aiImageReadAllPromptOverrides() {
  const { data, error } = await supabase.from(AI_IMAGE_PROMPT_OVERRIDES_TABLE)
    .select(AI_IMAGE_PROMPT_OVERRIDE_COLUMNS);
  if (error) {
    if (aiImagePromptTableMissing(error)) return {};
    throw aiImagePromptStoreError(error, 'AI_IMAGE_PROMPT_READ_FAILED', 'Prompt default gagal dimuat.');
  }
  return aiImageMapPromptOverrideRows(data);
}

async function aiImageReadActivePublicPromptOverrides() {
  const { data: activeRows, error: activeError } = await supabase.from(AI_IMAGE_REGISTRY_TABLE)
    .select('tool_id').eq('status', 'active');
  if (activeError) throw aiImageAdminError(activeError.message, 500, 'AI_IMAGE_PROMPT_ACTIVE_LOOKUP_FAILED');
  const nanoIds = new Set(NANO_BANANA_TOOLS.map((tool) => tool.id));
  const activeIds = (activeRows || []).map((row) => String(row.tool_id || '')).filter((id) => nanoIds.has(id));
  if (!activeIds.length) return {};
  const { data, error } = await supabase.from(AI_IMAGE_PROMPT_OVERRIDES_TABLE)
    .select(AI_IMAGE_PROMPT_OVERRIDE_COLUMNS).in('tool_id', activeIds);
  if (error) {
    if (aiImagePromptTableMissing(error)) return {};
    throw aiImagePromptStoreError(error, 'AI_IMAGE_PROMPT_READ_FAILED', 'Prompt default gagal dimuat.');
  }
  const activeSet = new Set(activeIds);
  const mapped = aiImageMapPromptOverrideRows(data);
  return Object.fromEntries(Object.entries(mapped).filter(([toolId]) => activeSet.has(toolId)));
}

function aiImageRequirePromptSuperAdmin(actor) {
  if (!actor?.isSuperAdmin || !actor?.userId) {
    throw aiImageAdminError(
      'Hanya Super Admin terverifikasi yang dapat mengubah prompt default.',
      403,
      'AI_IMAGE_PROMPT_SUPERADMIN_REQUIRED'
    );
  }
}

async function aiImageGetActiveNanoToolForPrompt(toolId) {
  const id = String(toolId || '').trim();
  const tool = id ? await aiImageGetTool(id) : null;
  if (!tool || tool.status === 'permanently_deleted') {
    throw aiImageAdminError('Tool tidak ditemukan.', 404, 'AI_IMAGE_TOOL_NOT_FOUND');
  }
  if (tool.tool_type !== 'nano_banana' || !NANO_BANANA_TOOLS.some((item) => item.id === id)) {
    throw aiImageAdminError('Prompt default hanya tersedia untuk tool Nano Banana.', 400, 'AI_IMAGE_PROMPT_TOOL_UNSUPPORTED');
  }
  if (tool.status !== 'active') {
    throw aiImageAdminError('Hanya tool berstatus Aktif yang prompt defaultnya dapat diubah.', 409, 'AI_IMAGE_PROMPT_TOOL_INACTIVE');
  }
  return tool;
}

async function aiImageSavePromptOverride(tool, actor, input) {
  const validation = validateNanoBananaPromptOverride(input);
  if (!validation.ok) {
    const first = validation.errors[0];
    const error = aiImageAdminError(first?.message || 'Prompt default tidak valid.', 400, 'AI_IMAGE_PROMPT_INVALID');
    error.field = first?.field || '';
    throw error;
  }
  const blocks = validation.blocks;
  const now = new Date().toISOString();
  const { data, error } = await supabase.from(AI_IMAGE_PROMPT_OVERRIDES_TABLE)
    .upsert({
      tool_id: tool.tool_id,
      system_prompt: blocks.system,
      template_prompt: blocks.template,
      reference_prompt: blocks.reference,
      final_prompt: blocks.final,
      updated_at: now,
      updated_by: actor.userId,
    }, { onConflict: 'tool_id' })
    .select(AI_IMAGE_PROMPT_OVERRIDE_COLUMNS)
    .maybeSingle();
  if (error) throw aiImagePromptStoreError(error, 'AI_IMAGE_PROMPT_SAVE_FAILED', 'Prompt default gagal disimpan.');
  const saved = promptOverrideFromRow(data);
  if (!saved) throw aiImageAdminError('Prompt default gagal diverifikasi setelah disimpan. Muat ulang daftar tool.', 500, 'AI_IMAGE_PROMPT_SAVE_UNVERIFIED');
  return saved;
}

async function aiImageResetPromptOverride(tool) {
  const { error } = await supabase.from(AI_IMAGE_PROMPT_OVERRIDES_TABLE)
    .delete().eq('tool_id', tool.tool_id);
  if (error) throw aiImagePromptStoreError(error, 'AI_IMAGE_PROMPT_RESET_FAILED', 'Prompt default gagal dikembalikan ke bawaan.');
}

async function aiImageWriteAudit(tool, action, actor, details = {}) {
  const { error } = await supabase.from(AI_IMAGE_AUDIT_TABLE).insert({
    tool_id: tool.tool_id, tool_name: tool.tool_name, action,
    actor_user_id: actor.userId, actor_email: actor.email, actor_role: actor.role, details,
  });
  if (error) throw aiImageAdminError('Gagal menyimpan riwayat aktivitas: ' + error.message, 500, 'AI_IMAGE_AUDIT_WRITE_FAILED');
}

async function aiImageUpdateStatus(tool, status, actor, actionOverride = '') {
  if (!tool || tool.status === 'permanently_deleted') {
    throw aiImageAdminError('Tool tidak ditemukan atau sudah dihapus permanen.', 404, 'AI_IMAGE_TOOL_NOT_FOUND');
  }
  if (!['active', 'inactive', 'trash'].includes(status)) {
    throw aiImageAdminError('Status tujuan tidak valid.', 400, 'AI_IMAGE_INVALID_STATUS');
  }
  const now = new Date().toISOString();
  const { data, error } = await supabase.from(AI_IMAGE_REGISTRY_TABLE).update({
    status, deleted_at: status === 'trash' ? now : null,
    deleted_by: status === 'trash' ? actor.userId : null,
    updated_at: now, updated_by: actor.userId,
  }).eq('tool_id', tool.tool_id).neq('status', 'permanently_deleted')
    .select('tool_id,tool_name,tool_type,category,status,is_protected,deleted_at').maybeSingle();
  if (error) throw aiImageAdminError(error.message, 500, 'AI_IMAGE_STATUS_UPDATE_FAILED');
  if (!data) throw aiImageAdminError('Status tool berubah di sesi lain. Muat ulang dan coba kembali.', 409, 'AI_IMAGE_STATUS_CONFLICT');
  const action = actionOverride || (status === 'trash' ? 'move_to_trash' : status === 'inactive' ? 'deactivate' : 'activate');
  await aiImageWriteAudit(tool, action, actor, { previousStatus: tool.status, newStatus: status });
  return data;
}

async function aiImageRestoreTool(tool, actor) {
  if (!tool || tool.status !== 'trash') throw aiImageAdminError('Hanya tool di Trash yang dapat dipulihkan.', 409, 'AI_IMAGE_TOOL_NOT_IN_TRASH');
  return aiImageUpdateStatus(tool, 'active', actor, 'restore');
}

async function aiImagePermanentlyDeleteTool(tool, actor) {
  if (!actor.isSuperAdmin || !actor.userId) {
    throw aiImageAdminError('Hanya Super Admin terverifikasi yang dapat menghapus permanen.', 403, 'AI_IMAGE_SUPERADMIN_REQUIRED');
  }
  if (!tool || tool.status === 'permanently_deleted') {
    throw aiImageAdminError('Tool tidak ditemukan atau sudah dihapus permanen.', 404, 'AI_IMAGE_TOOL_NOT_FOUND');
  }
  if (tool.is_protected) {
    throw aiImageAdminError('Studio sistem utama dilindungi dari penghapusan permanen.', 403, 'AI_IMAGE_PROTECTED_STUDIO');
  }
  if (!['active', 'inactive', 'trash'].includes(tool.status)) {
    throw aiImageAdminError('Status tool tidak dapat dihapus permanen.', 409, 'AI_IMAGE_PERMANENT_DELETE_INVALID_STATUS');
  }

  // Use the existing public tables through the service-role client. This does not depend on
  // a custom RPC being present in PostgREST's schema cache, so permanent deletion works on the
  // already-deployed database schema as well as fresh environments.
  const deleteFailure = (error, stage) => {
    console.error('[admin-users API] Permanent delete failed at ' + stage + ':', error?.code || 'unknown_error');
    const code = String(error?.code || '');
    const status = code === '42501' ? 403
      : code === 'PGRST116' || code === 'P0002' ? 404
        : code === '23505' || code === '40001' ? 409
          : 500;
    const message = status === 500
      ? 'Penghapusan permanen gagal karena layanan database sementara tidak tersedia. Silakan coba lagi.'
      : String(error?.message || 'Penghapusan permanen gagal.');
    return aiImageAdminError(message, status, 'AI_IMAGE_PERMANENT_DELETE_FAILED');
  };

  const now = new Date().toISOString();
  let deletedPromptCopyRows = 0;
  const { data: deletedCopies, error: copiesError } = await supabase
    .from(AI_IMAGE_PROMPT_COPIES_TABLE)
    .delete()
    .eq('tool_id', tool.tool_id)
    .select('tool_id');
  if (copiesError) throw deleteFailure(copiesError, 'prompt_copy_cleanup');
  deletedPromptCopyRows = Array.isArray(deletedCopies) ? deletedCopies.length : 0;

  const { error: promptOverrideError } = await supabase.from(AI_IMAGE_PROMPT_OVERRIDES_TABLE)
    .delete().eq('tool_id', tool.tool_id);
  if (promptOverrideError && !aiImagePromptTableMissing(promptOverrideError)) {
    throw deleteFailure(promptOverrideError, 'prompt_override_cleanup');
  }

  const { data: updated, error: updateError } = await supabase
    .from(AI_IMAGE_REGISTRY_TABLE)
    .update({
      status: 'permanently_deleted',
      metadata: {},
      deleted_at: now,
      deleted_by: actor.userId,
      updated_at: now,
      updated_by: actor.userId,
    })
    .eq('tool_id', tool.tool_id)
    .neq('status', 'permanently_deleted')
    .eq('is_protected', false)
    .select('tool_id,tool_name,status')
    .maybeSingle();
  if (updateError) throw deleteFailure(updateError, 'registry_update');
  if (!updated || updated.status !== 'permanently_deleted') {
    throw aiImageAdminError('Status tool berubah di sesi lain. Muat ulang daftar lalu coba kembali.', 409, 'AI_IMAGE_PERMANENT_DELETE_CONFLICT');
  }

  let auditRecorded = true;
  try {
    const { error: auditError } = await supabase.from(AI_IMAGE_AUDIT_TABLE).insert({
      tool_id: tool.tool_id,
      tool_name: tool.tool_name,
      action: 'permanent_delete',
      actor_user_id: actor.userId,
      actor_email: actor.email,
      actor_role: actor.role,
      details: {
        previousStatus: tool.status,
        newStatus: 'permanently_deleted',
        deletedPromptCopyRows,
        registryTombstoneKept: true,
        auditAndCreditLedgerPreserved: true,
        staticSourceAndPreviewAssetsRetained: true,
      },
    });
    if (auditError) throw auditError;
  } catch (auditError) {
    auditRecorded = false;
    console.error('[admin-users API] Permanent delete audit write failed:', auditError?.code || 'unknown_error');
  }

  return {
    tool_id: updated.tool_id || tool.tool_id,
    tool_name: updated.tool_name || tool.tool_name,
    status: 'permanently_deleted',
    deletedPromptCopyRows,
    registryTombstoneKept: true,
    auditRecorded,
  };
}

function aiImageGetIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => String(item || '').trim()).filter(Boolean))].slice(0, 100);
}

function aiImageRespondError(res, error) {
  const status = Number(error?.status) || 500;
  if (status >= 500) console.error('[admin-users API] AI Image Tools error:', error);
  return res.status(status).json({ ok: false, success: false, error: error?.code || 'AI_IMAGE_TOOLS_ADMIN_ERROR', message: error?.message || 'Terjadi kesalahan saat mengelola AI Image Tools.' });
}



function hashInviteToken(rawToken) {
  return createHash('sha256').update(String(rawToken || '').trim(), 'utf8').digest('hex');
}

function computeManualSubscriptionPlan({ planTier = 'pro', durationMonths = 1, customDays }) {
  const resolvedTier = planTier === 'studio' ? 'studio' : 'pro';
  const planLabel = resolvedTier === 'studio' ? 'Studio Business' : 'Creator Pro';
  const baseMonthlyCredits = resolvedTier === 'studio' ? 1000 : 350;
  let daysToAdd = 30;
  let creditsToAssign = baseMonthlyCredits;

  if (customDays && Number(customDays) > 0) {
    daysToAdd = Math.max(1, Math.min(36500, Math.round(Number(customDays))));
    creditsToAssign = Math.max(baseMonthlyCredits, Math.round(daysToAdd * (baseMonthlyCredits / 30)));
  } else if (durationMonths === 12 || durationMonths === '12' || durationMonths === 'yearly') {
    daysToAdd = 365;
    creditsToAssign = baseMonthlyCredits * 12;
  } else {
    const months = Math.max(1, Number(durationMonths || 1));
    daysToAdd = 30 * months;
    creditsToAssign = baseMonthlyCredits * months;
  }

  const expiresAt = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();
  return {
    resolvedTier,
    planLabel,
    baseMonthlyCredits,
    daysToAdd,
    creditsToAssign,
    expiresAt,
  };
}

function resolveAppPublicOrigin(req) {
  const originHeader = String(req?.headers?.origin || '').trim();
  if (/^https:\/\/([a-z0-9-]+\.)?fixprom\.com$/i.test(originHeader)) {
    return originHeader.replace(/\/+$/, '');
  }
  if (/^http:\/\/localhost:\d+$/i.test(originHeader)) {
    return originHeader.replace(/\/+$/, '');
  }
  const forwardedHost = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '').trim();
  if (/^([a-z0-9-]+\.)?fixprom\.com$/i.test(forwardedHost)) {
    return `https://${forwardedHost}`;
  }
  if (/^localhost:\d+$/i.test(forwardedHost)) {
    return `http://${forwardedHost}`;
  }
  return 'https://www.fixprom.com';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendManualActivationApprovalEmail({
  resendApiKey,
  toEmail,
  planLabel,
  daysToAdd,
  creditsToAssign,
  expiresAt,
  approvalUrl,
  notes,
}) {
  const fromEmail = String(process.env.RESEND_FROM_EMAIL || 'Fixprom <noreply@fixprom.com>').trim();
  const formattedExpiry = new Date(expiresAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const safePlan = escapeHtml(planLabel);
  const safeEmail = escapeHtml(toEmail);
  const safeUrl = escapeHtml(approvalUrl);
  const safeNotes = notes ? escapeHtml(notes) : '';

  const html = `<!doctype html>
<html lang="id">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:24px;background:#0a0a0d;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#131318;border:1px solid #27272f;border-radius:16px;overflow:hidden;">
    <div style="padding:24px 28px;border-bottom:1px solid #27272f;background:linear-gradient(135deg,#0f172a,#052e2b);">
      <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#34d399;font-weight:700;">FIXPROM · AKTIVASI PAKET RESMI</div>
      <h1 style="margin:8px 0 0;font-size:20px;line-height:1.35;color:#ffffff;">Konfirmasi Persetujuan Aktivasi Paket ${safePlan}</h1>
    </div>
    <div style="padding:24px 28px;font-size:14px;line-height:1.65;color:#d4d4d8;">
      <p style="margin:0 0 14px;">Halo <strong style="color:#ffffff;">${safeEmail}</strong>,</p>
      <p style="margin:0 0 16px;">Administrator Fixprom telah menyiapkan akses paket langganan untuk akun Anda. Untuk menjaga keamanan akun, silakan konfirmasi persetujuan Anda agar paket langsung aktif otomatis:</p>
      <div style="background:#0c0c10;border:1px solid #27272f;border-radius:12px;padding:14px 16px;margin:0 0 20px;">
        <div style="margin-bottom:6px;"><span style="color:#a1a1aa;">Paket Layanan:</span> <strong style="color:#34d399;">${safePlan}</strong></div>
        <div style="margin-bottom:6px;"><span style="color:#a1a1aa;">Durasi Aktif:</span> <strong style="color:#ffffff;">${daysToAdd} hari</strong> (s.d. ${escapeHtml(formattedExpiry)})</div>
        <div><span style="color:#a1a1aa;">Kuota Kredit:</span> <strong style="color:#ffffff;">${Number(creditsToAssign).toLocaleString('id-ID')} Kredit</strong></div>
        ${safeNotes ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #27272f;color:#a1a1aa;">Catatan Admin: <span style="color:#e4e4e7;">${safeNotes}</span></div>` : ''}
      </div>
      <div style="text-align:center;margin:24px 0;">
        <a href="${safeUrl}" style="display:inline-block;padding:13px 26px;background:#10b981;color:#04120c;text-decoration:none;font-weight:700;border-radius:10px;font-size:14px;">Setujui &amp; Aktifkan Paket Sekarang</a>
      </div>
      <p style="margin:0 0 8px;font-size:12px;color:#a1a1aa;">Atau salin tautan berikut ke browser Anda:</p>
      <p style="margin:0 0 16px;font-size:11px;word-break:break-all;color:#67e8f9;">${safeUrl}</p>
      <p style="margin:0;font-size:12px;color:#71717a;">Tautan ini berlaku 14 hari dan hanya dapat digunakan satu kali. Jika Anda belum mendaftar dengan email ini, halaman konfirmasi akan membimbing Anda membuat kata sandi dalam 1 langkah lalu langsung mengaktifkan paket.</p>
    </div>
  </div>
</body>
</html>`;

  const text = [
    `Fixprom - Konfirmasi Persetujuan Aktivasi Paket ${planLabel}`,
    '',
    `Halo ${toEmail},`,
    `Admin Fixprom telah menyiapkan aktivasi paket ${planLabel} (${daysToAdd} hari, ${creditsToAssign} kredit, berlaku s.d. ${formattedExpiry}).`,
    notes ? `Catatan Admin: ${notes}` : '',
    '',
    `Klik tautan berikut untuk menyetujui dan mengaktifkan paket secara otomatis:`,
    approvalUrl,
    '',
    'Tautan ini berlaku satu kali selama 14 hari.',
  ]
    .filter(Boolean)
    .join('\n');

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${resendApiKey.trim()}`,
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: `[Fixprom] Setujui Aktivasi Paket ${planLabel} Anda`,
      html,
      text,
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const detail = data?.message || data?.error || `HTTP ${resp.status}`;
    const err = new Error(`Gagal mengirim email via Resend: ${detail}`);
    err.status = resp.status;
    throw err;
  }

  return {
    messageId: data?.id || null,
    provider: 'resend',
  };
}

async function activateProfileSubscriptionAndCredits({
  cleanEmail,
  resolvedTier,
  daysToAdd,
  creditsToAssign,
  baseMonthlyCredits,
  expiresAt,
}) {
  const { data: rpcData, error: rpcError } = await supabase.rpc('admin_activate_subscription_by_email', {
    target_email: cleanEmail,
    new_tier: resolvedTier,
    expires_at: expiresAt,
  });

  if (rpcError) {
    return { ok: false, status: 500, error: rpcError.message, message: rpcError.message };
  }

  if (rpcData && !rpcData.success) {
    return {
      ok: false,
      status: 400,
      error: rpcData.error || 'USER_NOT_FOUND',
      message: rpcData.message || `User dengan email ${cleanEmail} tidak ditemukan.`,
    };
  }

  if (rpcData?.user_id) {
    await supabase
      .from('profiles')
      .update({
        plan_tier: resolvedTier,
        credits_balance: creditsToAssign,
        monthly_credits_allowance: baseMonthlyCredits,
        pro_expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', rpcData.user_id);
  }

  return {
    ok: true,
    rpcData,
    planTier: resolvedTier,
    daysToAdd,
    creditsToAssign,
    expiresAt,
  };
}

async function resolveAdminTextLlmClient({ preferredModel }) {
  const provider = resolveLlmProviderFromModel(preferredModel);
  if (provider === 'gemini') {
    const resolved = await resolvePlatformGeminiKey({ supabaseClient: supabase });
    return { provider: 'gemini', apiKey: resolved.apiKey, source: resolved.source };
  }
  const resolved = await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'text' });
  return { provider: 'openai', apiKey: resolved.apiKey, source: resolved.source };
}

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

export function hashAdminPin(pin) {
  return createHash('sha256')
    .update(String(pin || '') + PIN_SALT)
    .digest('hex');
}

export function resetAdminAuthRateLimitForTests() {
  pinAttemptTracker.clear();
  cachedDbPinHash = { value: null, fetchedAt: 0 };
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


    if (action === 'ai_image_tools_public_status' || action === 'public_status') {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      try {
        const { data: rows, error } = await supabase.from(AI_IMAGE_REGISTRY_TABLE)
          .select('tool_id,status,deleted_at');
        if (error) throw error;
        return res.status(200).json({
          ok: true,
          activeToolIds: rows.filter(item => item.status === 'active' && !item.deleted_at).map(item => item.tool_id),
          hiddenToolIds: rows.filter(item => item.status !== 'active' || item.deleted_at).map(item => item.tool_id),
          checkedAt: new Date().toISOString(),
        });
      } catch (error) {
        return aiImageRespondError(res, error);
      }
    }

    if (action === 'ai_image_tools_public_prompts') {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      try {
        return res.status(200).json({ ok: true, prompts: await aiImageReadActivePublicPromptOverrides() });
      } catch (error) {
        return aiImageRespondError(res, error);
      }
    }

    if (action === 'get_manual_activation_status') {
      res.setHeader('Cache-Control', 'no-store');
      const rawToken = String(req.query?.token || '').trim();
      if (!rawToken || rawToken.length < 16) {
        return res.status(400).json({
          ok: false,
          error: 'INVALID_TOKEN',
          message: 'Token aktivasi tidak valid atau tidak lengkap.',
        });
      }
      const tokenHash = hashInviteToken(rawToken);
      const { data: invite, error: invErr } = await supabase
        .from(MANUAL_INVITE_TABLE)
        .select(
          'id, target_email, plan_tier, duration_days, credits_to_assign, expires_at, notes, status, invite_expires_at, created_at, approved_at'
        )
        .eq('token_hash', tokenHash)
        .maybeSingle();

      if (invErr) {
        return res.status(500).json({ ok: false, error: invErr.message });
      }
      if (!invite) {
        return res.status(404).json({
          ok: false,
          error: 'INVITE_NOT_FOUND',
          message: 'Tautan persetujuan aktivasi tidak ditemukan atau sudah tidak berlaku.',
        });
      }

      let effectiveStatus = invite.status;
      if (effectiveStatus === 'pending' && invite.invite_expires_at && Date.parse(invite.invite_expires_at) < Date.now()) {
        effectiveStatus = 'expired';
        await supabase
          .from(MANUAL_INVITE_TABLE)
          .update({ status: 'expired', updated_at: new Date().toISOString() })
          .eq('id', invite.id);
      }

      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id, email')
        .ilike('email', invite.target_email)
        .maybeSingle();

      return res.status(200).json({
        ok: true,
        invitation: {
          ...invite,
          status: effectiveStatus,
          emailExists: Boolean(existingProfile?.id),
        },
      });
    }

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

    if (action === 'get_promo_popup_status') {
      try {
        const { data, error } = await supabase.from('system_settings')
          .select('value').eq('key', PROMO_POPUP_KEY).maybeSingle();
        if (error) throw error;
        const config = normalizePromoPopup(data?.value);
        const { data: banners, error: bannerError } = await supabase.from('promo_vouchers')
          .select('id').eq('is_active', true).eq('show_banner', true)
          .overlaps('applicable_products', ['all','pro_monthly','pro_yearly','studio_monthly','studio_yearly'])
          .limit(1);
        if (bannerError) throw bannerError;
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, must-revalidate');
        return res.status(200).json({ ok: true, available: Boolean(banners?.length || isPromoPopupActive(config)) });
      } catch {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(503).json({ ok: false, error: 'PROMO_UNAVAILABLE' });
      }
    }

    if (action === 'get_public_settings') {
      try {
        const publicKeys = [
          'pricing_config',
          'promo_pricing',
          'byok_config',
          'payment_accounts',
          'duitku_config',
          'support_config',
          'hidden_categories',
          'deleted_categories',
          'category_highlights',
          'category_order',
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
          } else if (row.key === 'promo_pricing') {
            map.promo_pricing = normalizePromoPricingMap(row.value);
          } else {
            map[row.key] = row.value;
          }
        }
        // Only expose public active banner vouchers (never leak private voucher codes).
        try {
          const nowMs = Date.now();
          const now = new Date(nowMs).toISOString();
          const { data: bannerRows } = await supabase
            .from('voucher_availability')
            .select('id, popup_priority, min_order_amount, allow_stacking_with_promo, once_per_user, reserved_count, code, name, discount_type, discount_value, max_discount_amount, banner_text, applicable_products, starts_at, expires_at, quota_total, quota_used, is_active, show_banner')
            .eq('is_active', true)
            .eq('show_banner', true)
            .or('starts_at.is.null,starts_at.lte.' + now)
            .or('expires_at.is.null,expires_at.gt.' + now)
            .order('popup_priority', { ascending: false })
            .order('expires_at', { ascending: true, nullsFirst: false })
            .order('id')
            .limit(100);
          const available = (bannerRows || [])
            .map(normalizeVoucherRow)
            .filter(
              (v) =>
                v &&
                v.isActive &&
                v.showBanner &&
                isWithinScheduleWindow(v, nowMs) &&
                (v.quotaTotal === null || v.quotaUsed + v.reservedCount < v.quotaTotal)
            );
          map.subscription_offers = publicSubscriptionOffers(available, map, nowMs);
          map.promo_banners = available.slice(0, 5).map((v) => ({
              code: v.code,
              name: v.name,
              discountType: v.discountType,
              discountValue: v.discountValue,
              maxDiscountAmount: v.maxDiscountAmount,
              bannerText: v.bannerText,
              applicableProducts: v.applicableProducts,
              expiresAt: v.expiresAt,
            }));
        } catch {
          map.promo_banners = [];
        }
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        return res.status(200).json({ ok: true, settings: map });
      } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
      }
    }

    if (action === 'cron_refresh_trends') {
      return res.status(410).json({ ok: false, error: 'FEATURE_RETIRED' });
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


    if (action === 'usage_access' || action === 'usage_report') {
      return usageAdmin(supabase, adminAuth, req, res, action);
    }

      if (action === 'ai_image_tools_list' || action === 'ai_image_tools_activity') {
        try {
          const actor = await aiImageResolveActor(adminAuth);
          if (action === 'ai_image_tools_list') {
            await aiImageSyncCatalog();
            const { data, error } = await supabase.from(AI_IMAGE_REGISTRY_TABLE)
              .select('tool_id,tool_name,tool_type,category,status,is_protected,created_at,updated_at,deleted_at')
              .order('category', { ascending: true }).order('tool_name', { ascending: true });
            if (error) throw error;
            const promptOverrides = actor.isSuperAdmin ? await aiImageReadAllPromptOverrides() : {};
            return res.status(200).json({
              ok: true,
              tools: data || [],
              role: actor.role,
              isSuperAdmin: actor.isSuperAdmin,
              ...(actor.isSuperAdmin ? { promptOverrides } : {}),
            });
          }
          const { data, error } = await supabase.from(AI_IMAGE_AUDIT_TABLE)
            .select('id,tool_id,tool_name,action,actor_email,actor_role,details,created_at')
            .order('created_at', { ascending: false }).limit(150);
          if (error) throw error;
          return res.status(200).json({ ok: true, activity: data || [], role: actor.role, isSuperAdmin: actor.isSuperAdmin });
        } catch (error) {
          return aiImageRespondError(res, error);
        }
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

      if (action === 'claim_promo_popup' || action === 'promo_popup_event') {
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        const match = /^Bearer\s+(\S+)$/i.exec(String(req.headers?.authorization || ''));
        if (!match || !SUPABASE_SERVICE_ROLE_KEY) return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED' });
        const { data: auth, error: authError } = await supabase.auth.getUser(match[1]);
        if (authError || !auth?.user || auth.user.is_anonymous) {
          return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED' });
        }
        const account = auth.user.id;
        const unavailable = () => res.status(503).json({ ok: false, error: 'PROMO_UNAVAILABLE' });
        if (action === 'promo_popup_event') {
          const { campaignId, event } = body;
          if (!isPromoUuid(campaignId) || !['view', 'click'].includes(event))
            return res.status(400).json({ ok: false });
          const now = new Date().toISOString();
          const column = event === 'click' ? 'clicked_at' : 'displayed_at';
          const { error } = await supabase.from('promo_popup_seen').update({ [column]: now })
            .eq('user_id', account).eq('campaign_id', campaignId).is(column, null)
            .gte('seen_at', new Date(Date.now() - 3600000).toISOString());
          return error ? unavailable() : res.status(200).json({ ok: true });
        }
        const [configRows, candidates] = await Promise.all([
          supabase.from('system_settings').select('key,value').in('key', [PROMO_POPUP_KEY, 'pricing_config', 'promo_pricing']),
          supabase.rpc('popup_candidates', { p_account: account, p_email: auth.user.email || '' }),
        ]);
        if (configRows.error || candidates.error) return unavailable();
        const settings = Object.fromEntries(configRows.data.map(r => [r.key, r.value]));
        const config = normalizePromoPopup(settings[PROMO_POPUP_KEY]);
        let manualSeen = false;
        if (isPromoPopupActive(config)) {
          const seen = await supabase.from('promo_popup_seen').select('campaign_id')
            .eq('user_id', account).eq('campaign_id', config.campaignId).maybeSingle();
          if (seen.error) return unavailable();
          manualSeen = Boolean(seen.data);
        }
        const selected = selectPopup({ rows: candidates.data, settings, manualSeen });
        if (!selected) return res.status(200).json({ ok: true, popup: null });
        const { popup, voucherId } = selected;
        const { error: claimError } = await supabase.from('promo_popup_seen').insert({
          user_id: account, campaign_id: popup.campaignId, voucher_id: voucherId || null,
          voucher_code: popup.voucherCode || null, campaign_title: popup.title,
        });
        if (claimError?.code === '23505') return res.status(200).json({ ok: true, popup: null, alreadySeen: true });
        if (claimError) return res.status(503).json({ ok: false, error: 'PROMO_UNAVAILABLE' });
        return res.status(200).json({ ok: true, popup });
      }

      // ── Public single-use email approval endpoint (verified by secret SHA-256 token) ──
      if (action === 'confirm_manual_activation') {
        res.setHeader('Cache-Control', 'no-store');
        const rawToken = String(payload?.token || body?.token || '').trim();
        const rawPassword = String(payload?.password || '').trim();
        const fullName = String(payload?.fullName || '').trim();

        if (!rawToken || rawToken.length < 16) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_TOKEN',
            message: 'Token aktivasi tidak valid.',
          });
        }

        const tokenHash = hashInviteToken(rawToken);
        const { data: invite, error: invErr } = await supabase
          .from(MANUAL_INVITE_TABLE)
          .select('*')
          .eq('token_hash', tokenHash)
          .maybeSingle();

        if (invErr) {
          return res.status(500).json({ ok: false, success: false, error: invErr.message });
        }
        if (!invite) {
          return res.status(404).json({
            ok: false,
            success: false,
            error: 'INVITE_NOT_FOUND',
            message: 'Tautan aktivasi tidak ditemukan.',
          });
        }
        if (invite.status === 'approved') {
          return res.status(200).json({
            ok: true,
            success: true,
            mode: 'already_approved',
            targetEmail: invite.target_email,
            planTier: invite.plan_tier,
            creditsToAssign: invite.credits_to_assign,
            message: `Paket untuk ${invite.target_email} sebelumnya sudah disetujui dan diaktifkan.`,
          });
        }
        if (invite.status === 'revoked') {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVITE_REVOKED',
            message: 'Undangan aktivasi ini telah dibatalkan oleh Administrator.',
          });
        }
        if (
          invite.status === 'expired' ||
          (invite.invite_expires_at && Date.parse(invite.invite_expires_at) < Date.now())
        ) {
          await supabase
            .from(MANUAL_INVITE_TABLE)
            .update({ status: 'expired', updated_at: new Date().toISOString() })
            .eq('id', invite.id);
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVITE_EXPIRED',
            message: 'Tautan persetujuan telah kedaluwarsa. Minta Administrator mengirim ulang undangan.',
          });
        }

        const cleanEmail = String(invite.target_email || '').trim().toLowerCase();
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id, email')
          .ilike('email', cleanEmail)
          .maybeSingle();

        let createdAccount = false;
        let resolvedUserId = existingProfile?.id || null;

        if (!resolvedUserId) {
          if (!rawPassword) {
            return res.status(200).json({
              ok: false,
              success: false,
              requiresAccountSetup: true,
              targetEmail: cleanEmail,
              error: 'ACCOUNT_SETUP_REQUIRED',
              message:
                'Email ini belum terdaftar di Fixprom. Silakan buat kata sandi akun terlebih dahulu (atau daftar/masuk lewat Google dengan email yang sama) untuk mengaktifkan paket otomatis.',
            });
          }
          if (rawPassword.length < 6) {
            return res.status(400).json({
              ok: false,
              success: false,
              error: 'WEAK_PASSWORD',
              message: 'Kata sandi baru minimal harus 6 karakter.',
            });
          }
          const { data: createdData, error: createErr } = await supabase.auth.admin.createUser({
            email: cleanEmail,
            password: rawPassword,
            email_confirm: true,
            user_metadata: {
              full_name: fullName || cleanEmail.split('@')[0],
            },
          });
          if (createErr || !createdData?.user?.id) {
            return res.status(400).json({
              ok: false,
              success: false,
              error: 'CREATE_USER_FAILED',
              message:
                createErr?.message ||
                'Gagal membuat akun baru. Jika email sudah terdaftar, coba muat ulang halaman dan klik setujui.',
            });
          }
          resolvedUserId = createdData.user.id;
          createdAccount = true;
        }

        const daysToAdd = Math.max(1, Number(invite.duration_days) || 30);
        const expiresAt = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();
        const resolvedTier = invite.plan_tier === 'studio' ? 'studio' : 'pro';
        const baseMonthlyCredits = resolvedTier === 'studio' ? 1000 : 350;
        const creditsToAssign = Math.max(baseMonthlyCredits, Number(invite.credits_to_assign) || baseMonthlyCredits);

        let activationResult = await activateProfileSubscriptionAndCredits({
          cleanEmail,
          resolvedTier,
          daysToAdd,
          creditsToAssign,
          baseMonthlyCredits,
          expiresAt,
        });

        if (!activationResult.ok && resolvedUserId) {
          await supabase.from('profiles').upsert(
            {
              id: resolvedUserId,
              email: cleanEmail,
              full_name: fullName || cleanEmail.split('@')[0],
              plan_tier: resolvedTier,
              credits_balance: creditsToAssign,
              monthly_credits_allowance: baseMonthlyCredits,
              pro_expires_at: expiresAt,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          );
          activationResult = {
            ok: true,
            rpcData: { user_id: resolvedUserId },
            planTier: resolvedTier,
            daysToAdd,
            creditsToAssign,
            expiresAt,
          };
        }

        if (!activationResult.ok) {
          return res.status(activationResult.status || 500).json({
            ok: false,
            success: false,
            error: activationResult.error,
            message: activationResult.message,
          });
        }

        const approvedAt = new Date().toISOString();
        await supabase
          .from(MANUAL_INVITE_TABLE)
          .update({
            status: 'approved',
            approved_user_id: activationResult.rpcData?.user_id || resolvedUserId,
            approved_at: approvedAt,
            updated_at: approvedAt,
          })
          .eq('id', invite.id);

        return res.status(200).json({
          ok: true,
          success: true,
          mode: createdAccount ? 'created_and_activated' : 'activated_existing',
          requiresSignInWithPassword: createdAccount,
          targetEmail: cleanEmail,
          planTier: resolvedTier,
          durationDays: daysToAdd,
          creditsToAssign,
          expiresAt,
          message: createdAccount
            ? `Akun ${cleanEmail} berhasil dibuat & paket ${resolvedTier === 'studio' ? 'Studio Business' : 'Creator Pro'} (${creditsToAssign} kredit) langsung aktif!`
            : `Persetujuan diterima! Paket ${resolvedTier === 'studio' ? 'Studio Business' : 'Creator Pro'} (${creditsToAssign} kredit) resmi aktif untuk ${cleanEmail}.`,
        });
      }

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

      if (action === 'usage_rate') {
        return usageAdmin(supabase, adminAuth, req, res, action);
      }

      if (action === 'verify_admin_session') {
        return res.status(200).json({
          ok: true,
          success: true,
          method: adminAuth.method,
          expiresInMs: 30 * 60 * 1000,
        });
      }


      if (String(action || '').startsWith('ai_image_tools_')) {
        try {
          const actor = await aiImageResolveActor(adminAuth);
          if (!SUPABASE_SERVICE_ROLE_KEY) throw aiImageAdminError('Akses pengelolaan katalog memerlukan service role server.', 503, 'AI_IMAGE_ADMIN_DATABASE_UNAVAILABLE');

          if (action === 'ai_image_tools_change_status') {
            const tool = await aiImageGetTool(String(body.toolId || '').trim());
            if (!tool) return res.status(404).json({ ok: false, success: false, error: 'AI_IMAGE_TOOL_NOT_FOUND', message: 'Tool tidak ditemukan.' });
            return res.status(200).json({ ok: true, success: true, tool: await aiImageUpdateStatus(tool, String(body.status || ''), actor) });
          }

          if (action === 'ai_image_tools_save_prompt') {
            aiImageRequirePromptSuperAdmin(actor);
            const tool = await aiImageGetActiveNanoToolForPrompt(body.toolId);
            const promptOverride = await aiImageSavePromptOverride(tool, actor, body.prompt);
            return res.status(200).json({ ok: true, success: true, toolId: tool.tool_id, promptOverride });
          }

          if (action === 'ai_image_tools_reset_prompt') {
            aiImageRequirePromptSuperAdmin(actor);
            const tool = await aiImageGetActiveNanoToolForPrompt(body.toolId);
            await aiImageResetPromptOverride(tool);
            return res.status(200).json({ ok: true, success: true, toolId: tool.tool_id, promptOverride: null, reset: true });
          }

          if (action === 'ai_image_tools_restore' || action === 'ai_image_tools_permanent_delete') {
            const tool = await aiImageGetTool(String(body.toolId || '').trim());
            if (!tool) return res.status(404).json({ ok: false, success: false, error: 'AI_IMAGE_TOOL_NOT_FOUND', message: 'Tool tidak ditemukan.' });
            const result = action === 'ai_image_tools_restore'
              ? await aiImageRestoreTool(tool, actor)
              : await aiImagePermanentlyDeleteTool(tool, actor);
            return res.status(200).json({ ok: true, success: true, tool: result });
          }

          if (action === 'ai_image_tools_bulk_change_status' || action === 'ai_image_tools_bulk_restore' || action === 'ai_image_tools_bulk_permanent_delete') {
            const ids = aiImageGetIds(body.toolIds);
            if (!ids.length) return res.status(400).json({ ok: false, success: false, error: 'EMPTY_SELECTION', message: 'Pilih minimal satu tool.' });
            const updated = [];
            const failed = [];
            for (const id of ids) {
              try {
                const tool = await aiImageGetTool(id);
                if (!tool) throw aiImageAdminError('Tool tidak ditemukan.', 404, 'AI_IMAGE_TOOL_NOT_FOUND');
                if (action === 'ai_image_tools_bulk_restore') updated.push(await aiImageRestoreTool(tool, actor));
                else if (action === 'ai_image_tools_bulk_permanent_delete') updated.push(await aiImagePermanentlyDeleteTool(tool, actor));
                else updated.push(await aiImageUpdateStatus(tool, String(body.status || ''), actor));
              } catch (error) {
                failed.push({ toolId: id, message: error?.message || 'Gagal memproses tool.' });
              }
            }
            return res.status(200).json({ ok: true, success: true, updated, failed, role: actor.role });
          }
          return res.status(400).json({ ok: false, success: false, error: 'UNKNOWN_AI_IMAGE_TOOLS_ACTION', message: 'Aksi AI Image Tools tidak dikenal.' });
        } catch (error) {
          return aiImageRespondError(res, error);
        }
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
              CATEGORY_PROMPT_SETTINGS_KEY,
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
      if (action === 'voucher_reservations') {
        res.setHeader('Cache-Control', 'no-store');
        const invoice = String(payload?.invoice || '').trim();
        let query = supabase.from('subscription_orders')
          .select('invoice_number,user_email,product_key,voucher_code,total_amount,voucher_channel,voucher_state,voucher_deadline')
          .in('voucher_state', ['held', 'review']).order('created_at', { ascending: false }).limit(100);
        if (invoice) query = query.eq('invoice_number', invoice);
        const { data, error } = await query;
        if (error) return res.status(503).json({ ok: false });
        return res.status(200).json({ ok: true, orders: data });
      }
      if (action === 'verify_voucher_transfer') {
        res.setHeader('Cache-Control', 'no-store');
        const invoice = String(payload?.invoice || '');
        if (!/^TF-V-[a-f0-9]{20}$/.test(invoice) || !Number.isSafeInteger(payload?.amount))
          return res.status(400).json({ ok: false });
        const { data, error } = await supabase.rpc('settle_voucher_order', {
          p_invoice: invoice, p_amount: payload.amount, p_manual: true,
        });
        if (error || !data?.ok) return res.status(409).json({ ok: false, message: 'Periksa nomor tagihan dan nominal transfer.' });
        return res.status(200).json(data);
      }
      if (action === 'popup_performance') {
        res.setHeader('Cache-Control', 'no-store');
        const { data, error } = await supabase.from('popup_performance')
          .select('*').order('last_view', { ascending: false });
        if (error) return res.status(503).json({ ok: false, error: 'Laporan belum tersedia.' });
        return res.status(200).json({ ok: true, stats: data });
      }

      if (action === 'list_promos') {
        const [{ data: promoRow }, { data: voucherRows, error: voucherErr }, { data: redemptionRows }] =
          await Promise.all([
            supabase.from('system_settings').select('value').eq('key', 'promo_pricing').maybeSingle(),
            supabase.from('voucher_availability').select('*').order('created_at', { ascending: false }),
            supabase
              .from('promo_voucher_redemptions')
              .select('id, voucher_code, invoice_number, user_email, product_key, original_amount, discount_amount, final_amount, redeemed_at')
              .order('redeemed_at', { ascending: false })
              .limit(100),
          ]);
        if (voucherErr) {
          return res.status(500).json({
            ok: false,
            success: false,
            error: voucherErr.message,
            message: 'Tabel promo_vouchers belum tersedia. Pastikan migrasi SQL sudah dijalankan.',
          });
        }
        return res.status(200).json({
          ok: true,
          success: true,
          promoPricing: normalizePromoPricingMap(promoRow?.value),
          vouchers: (voucherRows || []).map(normalizeVoucherRow).filter(Boolean),
          redemptions: redemptionRows || [],
        });
      }

      if (action === 'create_voucher' || action === 'update_voucher') {
        const raw = payload || {};
        const code = normalizePromoCode(raw.code);
        if (!code || !/^[A-Z0-9_-]{3,40}$/.test(code)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_CODE',
            message: 'Kode voucher wajib 3–40 karakter (huruf, angka, - atau _).',
          });
        }
        const discountType = raw.discountType === 'fixed' ? 'fixed' : 'percent';
        const discountValue = Math.round(Number(raw.discountValue) || 0);
        if (discountValue <= 0 || (discountType === 'percent' && discountValue > 100)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_DISCOUNT_VALUE',
            message: discountType === 'percent'
              ? 'Diskon persen harus antara 1 sampai 100.'
              : 'Diskon nominal harus lebih dari 0.',
          });
        }
        const maxDiscountAmount = raw.maxDiscountAmount ? Math.round(Number(raw.maxDiscountAmount)) : null;
        const minOrderAmount = Math.max(0, Math.round(Number(raw.minOrderAmount) || 0));
        const quotaTotal = raw.quotaTotal ? Math.round(Number(raw.quotaTotal)) : null;
        const applicableProducts = Array.isArray(raw.applicableProducts) && raw.applicableProducts.length > 0
          ? raw.applicableProducts.filter((k) => k === 'all' || PROMO_PRODUCT_KEYS.includes(k))
          : ['all'];
        const startsAt = raw.startsAt ? String(raw.startsAt).trim() : null;
        const expiresAt = raw.expiresAt ? String(raw.expiresAt).trim() : null;
        if (startsAt && expiresAt && Date.parse(expiresAt) <= Date.parse(startsAt)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_DATE_RANGE',
            message: 'Tanggal berakhir harus lebih besar dari tanggal mulai.',
          });
        }

        const record = {
          code,
          name: String(raw.name || code).trim().slice(0, 120),
          description: raw.description ? String(raw.description).trim().slice(0, 300) : null,
          discount_type: discountType,
          discount_value: discountValue,
          max_discount_amount: maxDiscountAmount && maxDiscountAmount > 0 ? maxDiscountAmount : null,
          min_order_amount: minOrderAmount,
          applicable_products: applicableProducts.length > 0 ? applicableProducts : ['all'],
          allow_stacking_with_promo: raw.allowStackingWithPromo !== false,
          starts_at: startsAt || null,
          expires_at: expiresAt || null,
          quota_total: quotaTotal && quotaTotal > 0 ? quotaTotal : null,
          once_per_user: raw.oncePerUser !== false,
          is_active: raw.isActive !== false,
          show_banner: Boolean(raw.showBanner),
          popup_priority: Math.min(999, Math.max(0, Math.trunc(Number(raw.popupPriority) || 0))),
          banner_text: raw.bannerText ? String(raw.bannerText).trim().slice(0, 180) : null,
          updated_at: new Date().toISOString(),
        };

        if (action === 'create_voucher') {
          const { data: inserted, error: insertErr } = await supabase
            .from('promo_vouchers')
            .insert(record)
            .select('*')
            .single();
          if (insertErr) {
            const isDup = String(insertErr.code || '') === '23505';
            return res.status(isDup ? 409 : 500).json({
              ok: false,
              success: false,
              error: isDup ? 'DUPLICATE_CODE' : insertErr.message,
              message: isDup ? `Kode voucher "${code}" sudah digunakan.` : insertErr.message,
            });
          }
          return res.status(200).json({ ok: true, success: true, voucher: normalizeVoucherRow(inserted) });
        }

        const id = String(raw.id || '').trim();
        if (!id) {
          return res.status(400).json({ ok: false, success: false, error: 'MISSING_ID', message: 'ID voucher wajib diisi.' });
        }
        const { data: updated, error: updateErr } = await supabase
          .from('promo_vouchers')
          .update(record)
          .eq('id', id)
          .select('*')
          .single();
        if (updateErr) {
          const isDup = String(updateErr.code || '') === '23505';
          return res.status(isDup ? 409 : 500).json({
            ok: false,
            success: false,
            error: isDup ? 'DUPLICATE_CODE' : updateErr.message,
            message: isDup ? `Kode voucher "${code}" sudah digunakan.` : updateErr.message,
          });
        }
        return res.status(200).json({ ok: true, success: true, voucher: normalizeVoucherRow(updated) });
      }

      if (action === 'toggle_voucher') {
        const id = String(payload?.id || '').trim();
        const isActive = Boolean(payload?.isActive);
        if (!id) return res.status(400).json({ ok: false, success: false, error: 'MISSING_ID' });
        const { data: updated, error: toggleErr } = await supabase
          .from('promo_vouchers')
          .update({ is_active: isActive, updated_at: new Date().toISOString() })
          .eq('id', id)
          .select('*')
          .single();
        if (toggleErr) return res.status(500).json({ ok: false, success: false, error: toggleErr.message });
        return res.status(200).json({ ok: true, success: true, voucher: normalizeVoucherRow(updated) });
      }

      if (action === 'delete_voucher') {
        const id = String(payload?.id || '').trim();
        if (!id) return res.status(400).json({ ok: false, success: false, error: 'MISSING_ID' });
        const { error: delErr } = await supabase.from('promo_vouchers').delete().eq('id', id);
        if (delErr) return res.status(409).json({ ok: false, success: false, error: delErr.code === '23503'
          ? 'Voucher sudah terkait tagihan. Nonaktifkan agar riwayat pembayaran tetap tersimpan.' : delErr.message });
        return res.status(200).json({ ok: true, success: true, deletedId: id });
      }

      if (action === 'get_platform_llm_keys') {
        res.setHeader('Cache-Control', 'no-store');
        const status = await adminKeyStatus(supabase);
        return res.status(200).json({ ok: true, success: true, ...status });
      }

      if (action === 'list_image_models') {
        res.setHeader('Cache-Control', 'no-store');
        const { data: llmRow } = await supabase
          .from('system_settings')
          .select('value')
          .eq('key', 'llm_config')
          .maybeSingle();
        const defaultModel = llmRow?.value?.defaultModel || 'gpt-6.1-terra';
        const imgCtx = await resolvePlatformOpenAIKey({ supabaseClient: supabase, purpose: 'image' });
        let activeKey = '';
        let activeProvider = resolveLlmProviderFromModel(defaultModel);
        let activeSource = 'none';
        if (imgCtx.source === 'admin_image' && imgCtx.apiKey) {
          activeKey = imgCtx.apiKey;
          activeProvider = isGeminiApiKey(activeKey) ? 'gemini' : 'openai';
          activeSource = 'admin_image';
        } else if (activeProvider === 'gemini') {
          const gemCtx = await resolvePlatformGeminiKey({ supabaseClient: supabase });
          activeKey = gemCtx.apiKey;
          activeSource = gemCtx.source;
        } else {
          activeKey = imgCtx.apiKey;
          activeSource = imgCtx.source;
        }
        const listed = await listAvailableImageModels(activeProvider, activeKey);
        return res.status(200).json({
          ok: true,
          success: true,
          source: activeSource,
          ...listed,
        });
      }

      if (['save_platform_llm_key', 'delete_platform_llm_key', 'test_platform_llm_key', 'sync_platform_llm_key'].includes(action)) {
        res.setHeader('Cache-Control', 'no-store');
        const slot = String(payload?.slot || '').trim();
        if (!PLATFORM_LLM_SLOTS.includes(slot)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_SLOT',
            message: 'Slot kunci harus salah satu dari: "primary", "image", "gemini", atau "resend".',
          });
        }

        const reauthPin = String(payload?.reauthPin || '').trim();
        if (!reauthPin) {
          return res.status(401).json({
            ok: false,
            success: false,
            error: 'REAUTH_REQUIRED',
            message: 'Wajib memasukkan ulang PIN Admin untuk mengelola kunci API.',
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

        const result = await manageKey({
          db: supabase, slot, payload, operation: action.split('_')[0],
          actor: {
            actor_method: adminAuth.method || 'admin',
            actor_user_id: adminAuth.userId || null,
            client_ip: getTrustedClientIp(req),
          },
        });
        return res.status(result.ok ? 200 : 400).json({ ...result, success: result.ok });
      }

      if (action === 'save_promo_popup') {
        const { config, error } = validatePromoPopup(payload);
        if (error) return res.status(400).json({ ok: false, error, message: error });
        if (config.voucherId) {
          const { data: voucher, error: voucherError } = await supabase.from('promo_vouchers')
            .select('id,show_banner').eq('id', config.voucherId).maybeSingle();
          if (voucherError || !voucher?.show_banner) {
            return res.status(400).json({ ok: false, error: 'Voucher harus ada dan ditandai untuk ditampilkan.' });
          }
        }
        const { data: existing, error: existingError } = await supabase.from('system_settings')
          .select('value').eq('key', PROMO_POPUP_KEY).maybeSingle();
        if (existingError) throw new Error(existingError.message);
        const old = normalizePromoPopup(existing?.value);
        // The server owns campaign IDs; edits keep the same per-user seen state.
        const saved = { ...config, campaignId: payload?.newCampaign === true || !old.campaignId
          ? randomUUID() : old.campaignId };
        await upsertSetting(PROMO_POPUP_KEY, saved);
        return res.status(200).json({ ok: true, success: true, popup: saved });
      }

      // ── Settings actions (RLS bypass with Admin check) ─────────────────────
      const settingsActions = [
        'save_category_visibility',
        'save_deleted_categories',
        'save_category_highlights',
        'save_category_order',
        'save_category_prompt_overrides',
        'save_payment_methods',
        'save_duitku_config',
        'save_pricing_config',
        'save_promo_pricing',
        'save_byok_config',
        'save_support_config',
        'save_llm_config',
        'save_ai_model_gallery_overrides',
        'optimize_category_prompt_ai',
      ];

      if (settingsActions.includes(action)) {

        switch (action) {
          case 'save_category_visibility': {
            const { rules, hiddenIds } = payload || {};
            await upsertSetting('hidden_categories', { rules: rules || {}, hiddenIds: hiddenIds || [] });
            break;
          }
          case 'save_category_highlights': {
            const highlights = payload?.highlights && typeof payload.highlights === 'object' ? payload.highlights : {};
            await upsertSetting('category_highlights', highlights);
            break;
          }
          case 'save_category_order': {
            const rawOrder = Array.isArray(payload?.order) ? payload.order : [];
            const seen = new Set();
            const order = [];
            for (const value of rawOrder) {
              if (typeof value !== 'string') continue;
              const id = value.trim();
              if (!id || id.length > 160 || seen.has(id)) continue;
              seen.add(id);
              order.push(id);
              if (order.length >= 100) break;
            }
            await upsertSetting('category_order', order);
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
          case 'save_category_prompt_overrides': {
            const rawCategories =
              payload?.categories && typeof payload.categories === 'object' && !Array.isArray(payload.categories)
                ? payload.categories
                : {};
            const allowedFields = [
              'creativeFramework',
              'hookStyle',
              'visualGuidance',
              'globalGuidance',
              'customDirective',
            ];
            const categories = {};
            for (const [categoryId, rawOverride] of Object.entries(rawCategories)) {
              if (!Object.prototype.hasOwnProperty.call(DEFAULT_CATEGORY_PROMPTS, categoryId)) continue;
              if (!rawOverride || typeof rawOverride !== 'object' || Array.isArray(rawOverride)) continue;
              const cleaned = {};
              for (const field of allowedFields) {
                if (typeof rawOverride[field] !== 'string') continue;
                const value = rawOverride[field].trim();
                if ((field === 'creativeFramework' || field === 'hookStyle') && value.length < 20) continue;
                cleaned[field] = value;
              }
              if (typeof rawOverride.disableBuiltinDirective === 'boolean') {
                cleaned.disableBuiltinDirective = rawOverride.disableBuiltinDirective;
              }
              if (Object.keys(cleaned).length > 0) categories[categoryId] = cleaned;
            }
            await upsertSetting(CATEGORY_PROMPT_SETTINGS_KEY, { categories });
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
          case 'save_promo_pricing': {
            const normalized = normalizePromoPricingMap(payload?.promoPricing ?? payload);
            await upsertSetting('promo_pricing', normalized);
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
          case 'optimize_category_prompt_ai': {
            const categoryId = String(payload?.categoryId || '').trim();
            const categoryName = String(payload?.categoryName || categoryId).trim();
            const baseCat = DEFAULT_CATEGORY_PROMPTS[categoryId];
            if (!categoryId || !baseCat) {
              return res.status(400).json({
                ok: false,
                success: false,
                error: `Kategori '${categoryId}' tidak ditemukan pada matriks 24 kategori.`,
              });
            }

            const { data: settingsRows } = await supabase
              .from('system_settings')
              .select('key, value')
              .in('key', [CATEGORY_PROMPT_SETTINGS_KEY, TREND_RADAR_SETTINGS_KEY, LLM_CONFIG_SETTINGS_KEY]);

            const promptRow = (settingsRows || []).find((r) => r.key === CATEGORY_PROMPT_SETTINGS_KEY);
            const trendRow = (settingsRows || []).find((r) => r.key === TREND_RADAR_SETTINGS_KEY);
            const llmRow = (settingsRows || []).find((r) => r.key === LLM_CONFIG_SETTINGS_KEY);

            const llmCfg = normalizeLlmConfig(llmRow?.value || {});
            const activeProvider = resolveLlmProviderFromModel(llmCfg.defaultModel);
            const { provider, apiKey, source } = await resolveAdminTextLlmClient({
              preferredModel: llmCfg.defaultModel,
            });
            if (!apiKey) {
              return res.status(400).json({
                ok: false,
                success: false,
                error:
                  provider === 'gemini'
                    ? 'Kunci Google Gemini belum dikonfigurasi (Panel Admin › Kunci API LLM & Email atau env GEMINI_API_KEY).'
                    : 'Kunci OpenAI belum dikonfigurasi (Panel Admin › Kunci API LLM & Email atau env OPENAI_API_KEY).',
              });
            }

            const currentOverrides = {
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

            const candidateModels =
              activeProvider === 'gemini'
                ? [llmCfg.defaultModel || 'gemini-2.5-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite']
                : [llmCfg.defaultModel || 'gpt-6.1-terra', 'gpt-4.1', 'gpt-4o-mini'];

            const optimizerSystem = `Anda adalah Principal Short-Form Viral Prompt Architect untuk Fixprom (YouTube Shorts, TikTok & Instagram Reels Edition).
Tugas Anda: Mempertajam 5 kolom System Prompt khusus kategori "${categoryName}" (ID: "${categoryId}") agar menghasilkan ide (100% Bahasa Indonesia) & prompt eksekusi storyboard (100% Bahasa Inggris murni) yang benar-benar sesuai format kategori tersebut di TikTok & YouTube Shorts.

WAJIB PERTAHANKAN & TINGKATKAN:
1. Pertahankan format, jumlah panel, dan urutan kreatif yang sudah didefinisikan oleh creativeFramework kategori ini. Jangan menerapkan template atau pola panel dari kategori lain.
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
            const meteredFetch = createMeter(supabase,adminAuth.userId,'optimize_category_prompt_ai',categoryId).fetchFor(source,'text');

            for (const m of candidateModels) {
              try {
                let rawJsonText = '';
                if (activeProvider === 'gemini' || resolveLlmProviderFromModel(m) === 'gemini') {
                  const gRes = await callGeminiGenerateContent({
                    apiKey,
                    model: m,
                    messages: [
                      { role: 'system', content: optimizerSystem },
                      { role: 'user', content: optimizerUser },
                    ],
                    temperature: 0.7,
                    responseMimeType: 'application/json',
                    maxOutputTokens: 4096,
                    fetchImpl: meteredFetch,
                  });
                  rawJsonText = gRes?.text || '{}';
                } else {
                  const sampling = buildLlmSamplingParams({
                    model: m,
                    temperature: 0.7,
                    hasVisionImages: false,
                    llmConfig: llmCfg,
                    apiSurface: 'chat',
                  });
                  const r = await meteredFetch('https://api.openai.com/v1/chat/completions', {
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
                  rawJsonText = j?.choices?.[0]?.message?.content || '{}';
                }
                const parsed = JSON.parse(rawJsonText);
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
              categories: {
                ...currentOverrides.categories,
                [categoryId]: {
                  ...(currentOverrides.categories?.[categoryId] || {}),
                  ...optimized,
                },
              },
            };

            await upsertSetting(CATEGORY_PROMPT_SETTINGS_KEY, nextOverrides);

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

      // ── Action A0: Manual Subscription Activation via Email Approval ──
      if (action === 'request_manual_activation_email') {
        const cleanEmail = String(email || payload?.email || '').trim().toLowerCase();
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'INVALID_EMAIL',
            message: 'Masukkan alamat email pengguna yang valid.',
          });
        }

        const { apiKey: resendApiKey } = await resolvePlatformResendKey({ supabaseClient: supabase });
        if (!resendApiKey) {
          return res.status(400).json({
            ok: false,
            success: false,
            error: 'MISSING_RESEND_API_KEY',
            message:
              'Kunci API Resend belum dikonfigurasi. Simpan API key Resend (re_...) di Tab Konfigurasi LLM -> Kunci API LLM & Email (Slot Email Resend) atau env RESEND_API_KEY di Vercel.',
          });
        }

        const plan = computeManualSubscriptionPlan({
          planTier: planTier || payload?.planTier,
          durationMonths: durationMonths ?? payload?.durationMonths,
          customDays: customDays ?? payload?.customDays,
        });
        const cleanNotes = String(reason || payload?.notes || '').trim();
        const rawToken = randomBytes(32).toString('hex');
        const tokenHash = hashInviteToken(rawToken);
        const nowIso = new Date().toISOString();
        const inviteExpiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

        // Mark older pending invites for the exact same email as revoked so the newest link is authoritative
        await supabase
          .from(MANUAL_INVITE_TABLE)
          .update({ status: 'revoked', updated_at: nowIso })
          .ilike('target_email', cleanEmail)
          .eq('status', 'pending');

        const { data: insertedInvite, error: insertErr } = await supabase
          .from(MANUAL_INVITE_TABLE)
          .insert({
            token_hash: tokenHash,
            target_email: cleanEmail,
            plan_tier: plan.resolvedTier,
            duration_days: plan.daysToAdd,
            credits_to_assign: plan.creditsToAssign,
            expires_at: plan.expiresAt,
            notes: cleanNotes || null,
            status: 'pending',
            created_by: adminAuth.method || 'admin',
            invite_expires_at: inviteExpiresAt,
            created_at: nowIso,
            updated_at: nowIso,
          })
          .select(
            'id, target_email, plan_tier, duration_days, credits_to_assign, expires_at, notes, status, invite_expires_at, created_at'
          )
          .single();

        if (insertErr) {
          return res.status(500).json({
            ok: false,
            success: false,
            error: insertErr.message,
            message: `Gagal menyimpan undangan aktivasi: ${insertErr.message}`,
          });
        }

        const origin = resolveAppPublicOrigin(req);
        const approvalUrl = `${origin}/aktivasi-langganan?token=${rawToken}`;

        try {
          const emailRes = await sendManualActivationApprovalEmail({
            resendApiKey,
            toEmail: cleanEmail,
            planLabel: plan.planLabel,
            daysToAdd: plan.daysToAdd,
            creditsToAssign: plan.creditsToAssign,
            expiresAt: plan.expiresAt,
            approvalUrl,
            notes: cleanNotes,
          });

          const sentAt = new Date().toISOString();
          await supabase
            .from(MANUAL_INVITE_TABLE)
            .update({
              email_sent_at: sentAt,
              email_provider: emailRes.provider,
              email_message_id: emailRes.messageId,
              updated_at: sentAt,
            })
            .eq('id', insertedInvite.id);

          return res.status(200).json({
            ok: true,
            success: true,
            message: `Email persetujuan aktivasi paket ${plan.planLabel} (${plan.daysToAdd} hari · ${plan.creditsToAssign} kredit) telah dikirim ke ${cleanEmail}. Paket akan aktif otomatis saat penerima menyetujuinya.`,
            invitation: {
              ...insertedInvite,
              email_sent_at: sentAt,
              email_provider: emailRes.provider,
              email_message_id: emailRes.messageId,
            },
          });
        } catch (mailErr) {
          // Roll back pending invite if email sending failed cleanly
          await supabase
            .from(MANUAL_INVITE_TABLE)
            .update({ status: 'revoked', updated_at: new Date().toISOString() })
            .eq('id', insertedInvite.id);
          return res.status(502).json({
            ok: false,
            success: false,
            error: 'EMAIL_DELIVERY_FAILED',
            message: mailErr?.message || 'Gagal mengirim email persetujuan ke pengguna.',
          });
        }
      }

      if (action === 'list_manual_activation_invites') {
        const { data: invites, error: listErr } = await supabase
          .from(MANUAL_INVITE_TABLE)
          .select(
            'id, target_email, plan_tier, duration_days, credits_to_assign, expires_at, notes, status, created_by, approved_user_id, approved_at, email_sent_at, email_provider, invite_expires_at, created_at'
          )
          .order('created_at', { ascending: false })
          .limit(40);

        if (listErr) {
          return res.status(500).json({ ok: false, success: false, error: listErr.message });
        }
        return res.status(200).json({
          ok: true,
          success: true,
          invitations: invites || [],
        });
      }

      if (action === 'revoke_manual_activation_invite') {
        const inviteId = String(payload?.inviteId || body?.inviteId || '').trim();
        if (!inviteId) {
          return res.status(400).json({ ok: false, success: false, error: 'inviteId wajib diisi.' });
        }
        const { error: revErr } = await supabase
          .from(MANUAL_INVITE_TABLE)
          .update({ status: 'revoked', updated_at: new Date().toISOString() })
          .eq('id', inviteId)
          .eq('status', 'pending');

        if (revErr) {
          return res.status(500).json({ ok: false, success: false, error: revErr.message });
        }
        return res.status(200).json({
          ok: true,
          success: true,
          message: 'Undangan persetujuan aktivasi dibatalkan.',
        });
      }

      // ── Action A: Activate Pro Subscription (Direct Override) ──
      if (action === 'activate_pro') {
        const cleanEmail = (email || '').trim().toLowerCase();
        if (!cleanEmail) {
          return res.status(400).json({ success: false, error: 'Email pengguna wajib diisi.' });
        }

        const plan = computeManualSubscriptionPlan({ planTier, durationMonths, customDays });
        const activationResult = await activateProfileSubscriptionAndCredits({
          cleanEmail,
          resolvedTier: plan.resolvedTier,
          daysToAdd: plan.daysToAdd,
          creditsToAssign: plan.creditsToAssign,
          baseMonthlyCredits: plan.baseMonthlyCredits,
          expiresAt: plan.expiresAt,
        });

        if (!activationResult.ok) {
          return res.status(activationResult.status || 500).json({
            success: false,
            error: activationResult.error,
            message: activationResult.message,
          });
        }

        return res.status(200).json({
          success: true,
          message: `Paket ${plan.planLabel} (${plan.daysToAdd} hari) berhasil diaktifkan untuk ${cleanEmail}. Kuota ${plan.creditsToAssign} kredit telah dialokasikan.`,
          data: {
            ...activationResult.rpcData,
            credits_balance: plan.creditsToAssign,
            expires_at: plan.expiresAt,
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
