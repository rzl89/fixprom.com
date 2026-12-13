/**
 * Admin-managed AI Image Tools catalogue.
 * The source definitions remain in code; lifecycle state and audit events live in Supabase.
 */
import { createClient } from '@supabase/supabase-js';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
import { verifyAdminRequest } from './admin-users.js';
import { NANO_BANANA_TOOLS } from '../src/data/nano-banana-tools.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const db = SERVICE_ROLE_KEY ? createClient(SUPABASE_URL, SERVICE_ROLE_KEY) : null;
const REGISTRY_TABLE = 'ai_image_tool_registry';
const AUDIT_TABLE = 'ai_image_tool_audit_log';

const SYSTEM_STUDIOS = [
  { tool_id: 'outfit-3-quarter-view', tool_name: 'Outfit 3 Quarter View Studio', category: 'Photography' },
  { tool_id: 'product-packshot-studio-v3', tool_name: 'Product Packshot Studio v3', category: 'Product & Brand' },
  { tool_id: 'character-turnaround-studio-v3', tool_name: 'Character Turnaround Studio v3', category: 'Illustration & 3D' },
];

function buildCatalog() {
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
  const studios = SYSTEM_STUDIOS.map((tool) => ({
    ...tool,
    tool_type: 'studio',
    is_protected: true,
    metadata: { systemStudio: true },
  }));
  return [...nano, ...studios];
}

async function requireDatabase(res) {
  if (!db) {
    res.status(503).json({
      ok: false,
      error: 'ADMIN_DATABASE_UNAVAILABLE',
      message: 'Koneksi database admin belum tersedia di server.',
    });
    return false;
  }
  return true;
}

async function syncCatalog() {
  const records = buildCatalog();
  const { error } = await db
    .from(REGISTRY_TABLE)
    .upsert(records, { onConflict: 'tool_id', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

async function resolveActor(req) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    const error = new Error(auth.message || 'Autentikasi admin diperlukan.');
    error.status = auth.status || 401;
    error.code = auth.error || 'ADMIN_AUTH_REQUIRED';
    throw error;
  }

  // PIN-only access is deliberately a limited Admin session. A Super Admin must
  // have a verified Supabase JWT and a matching row in public.admin_users.
  if (auth.method !== 'jwt_admin' || !auth.userId) {
    return { userId: null, email: null, role: 'admin', isSuperAdmin: false };
  }

  const { data: authUser, error: authUserError } = await db.auth.admin.getUserById(auth.userId);
  if (authUserError || !authUser?.user) {
    const error = new Error('Identitas akun admin tidak dapat diverifikasi.');
    error.status = 403;
    error.code = 'ADMIN_IDENTITY_UNVERIFIED';
    throw error;
  }

  const trustedEmail = String(authUser.user.email || '').trim().toLowerCase();
  let { data: adminRow, error: adminError } = await db
    .from('admin_users')
    .select('id,email,role')
    .eq('id', auth.userId)
    .maybeSingle();

  if (!adminRow && trustedEmail) {
    const fallback = await db
      .from('admin_users')
      .select('id,email,role')
      .eq('email', trustedEmail)
      .maybeSingle();
    adminRow = fallback.data;
    adminError = fallback.error;
  }

  if (adminError || !adminRow) {
    const error = new Error('Akun ini belum terdaftar sebagai Administrator Fixprom.');
    error.status = 403;
    error.code = 'ADMIN_ROLE_REQUIRED';
    throw error;
  }

  const role = String(adminRow.role || '').trim().toLowerCase();
  if (role !== 'admin' && role !== 'superadmin') {
    const error = new Error('Role akun tidak memiliki izin mengelola AI Image Tools.');
    error.status = 403;
    error.code = 'ADMIN_ROLE_FORBIDDEN';
    throw error;
  }

  return {
    userId: auth.userId,
    email: trustedEmail || String(adminRow.email || ''),
    role,
    isSuperAdmin: role === 'superadmin',
  };
}

async function getTool(toolId) {
  const { data, error } = await db
    .from(REGISTRY_TABLE)
    .select('tool_id,tool_name,tool_type,category,status,is_protected,deleted_at')
    .eq('tool_id', toolId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data || null;
}

async function updateToolStatus(tool, status, actor, action) {
  if (!tool || tool.status === 'permanently_deleted') {
    const error = new Error('Tool tidak ditemukan atau sudah dihapus permanen.');
    error.status = 404;
    error.code = 'TOOL_NOT_FOUND';
    throw error;
  }
  if (!['active', 'inactive', 'trash'].includes(status)) {
    const error = new Error('Status tujuan tidak valid.');
    error.status = 400;
    error.code = 'INVALID_TOOL_STATUS';
    throw error;
  }

  const now = new Date().toISOString();
  const patch = {
    status,
    deleted_at: status === 'trash' ? now : null,
    deleted_by: status === 'trash' ? actor.userId : null,
    updated_at: now,
    updated_by: actor.userId,
  };
  const { data, error } = await db
    .from(REGISTRY_TABLE)
    .update(patch)
    .eq('tool_id', tool.tool_id)
    .neq('status', 'permanently_deleted')
    .select('tool_id,tool_name,tool_type,category,status,is_protected,deleted_at')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) {
    const missing = new Error('Status tool tidak berubah. Muat ulang daftar dan coba kembali.');
    missing.status = 409;
    missing.code = 'TOOL_STATUS_CONFLICT';
    throw missing;
  }
  await writeAudit(tool, action, actor, { previousStatus: tool.status, newStatus: status });
  return data;
}

async function writeAudit(tool, action, actor, details = {}) {
  const { error } = await db.from(AUDIT_TABLE).insert({
    tool_id: tool.tool_id,
    tool_name: tool.tool_name,
    action,
    actor_user_id: actor.userId,
    actor_email: actor.email,
    actor_role: actor.role,
    details,
  });
  if (error) throw new Error(`Gagal menyimpan riwayat aktivitas: ${error.message}`);
}

async function restoreTool(tool, actor) {
  if (!tool || tool.status !== 'trash') {
    const error = new Error('Hanya tool di Trash yang dapat dipulihkan.');
    error.status = 409;
    error.code = 'TOOL_NOT_IN_TRASH';
    throw error;
  }
  return updateToolStatus(tool, 'active', actor, 'restore');
}

async function permanentlyDeleteTool(tool, actor) {
  if (!actor.isSuperAdmin) {
    const error = new Error('Hanya Super Admin yang dapat menghapus tool secara permanen.');
    error.status = 403;
    error.code = 'SUPERADMIN_REQUIRED';
    throw error;
  }
  if (!tool || tool.status !== 'trash') {
    const error = new Error('Pindahkan tool ke Trash terlebih dahulu sebelum menghapus permanen.');
    error.status = 409;
    error.code = 'TOOL_MUST_BE_IN_TRASH';
    throw error;
  }
  if (tool.is_protected) {
    const error = new Error('Studio sistem ini dilindungi dan tidak dapat dihapus permanen.');
    error.status = 403;
    error.code = 'PROTECTED_SYSTEM_STUDIO';
    throw error;
  }

  const now = new Date().toISOString();
  const { data, error } = await db
    .from(REGISTRY_TABLE)
    .update({ status: 'permanently_deleted', deleted_at: now, deleted_by: actor.userId, updated_at: now, updated_by: actor.userId })
    .eq('tool_id', tool.tool_id)
    .eq('status', 'trash')
    .eq('is_protected', false)
    .select('tool_id,tool_name,tool_type,category,status,is_protected,deleted_at')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) {
    const conflict = new Error('Penghapusan permanen gagal. Periksa status tool lalu coba kembali.');
    conflict.status = 409;
    conflict.code = 'PERMANENT_DELETE_CONFLICT';
    throw conflict;
  }
  await writeAudit(tool, 'permanent_delete', actor, { previousStatus: tool.status, newStatus: 'permanently_deleted' });
  return data;
}

function getIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => String(item || '').trim()).filter((item) => item.length > 0))].slice(0, 100);
}

function sendError(res, error) {
  const status = Number(error?.status) || 500;
  if (status >= 500) console.error('[ai-image-tools-admin]', error);
  return res.status(status).json({
    ok: false,
    error: error?.code || 'AI_IMAGE_TOOLS_ADMIN_ERROR',
    message: error?.message || 'Terjadi kesalahan saat mengelola AI Image Tools.',
  });
}

export default async function handler(req, res) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (!(await requireDatabase(res))) return;

    if (req.method === 'GET' && String(req.query?.action || '') === 'public_status') {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      await syncCatalog();
      const { data, error } = await db
        .from(REGISTRY_TABLE)
        .select('tool_id,status')
        .neq('status', 'active');
      if (error) throw new Error(error.message);
      return res.status(200).json({
        ok: true,
        hiddenToolIds: (data || []).map((item) => item.tool_id),
      });
    }

    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      const actor = await resolveActor(req);
      const action = String(req.query?.action || 'list');

      if (action === 'list') {
        await syncCatalog();
        const { data, error } = await db
          .from(REGISTRY_TABLE)
          .select('tool_id,tool_name,tool_type,category,status,is_protected,created_at,updated_at,deleted_at')
          .order('category', { ascending: true })
          .order('tool_name', { ascending: true });
        if (error) throw new Error(error.message);
        return res.status(200).json({ ok: true, tools: data || [], role: actor.role, isSuperAdmin: actor.isSuperAdmin });
      }

      if (action === 'activity') {
        const { data, error } = await db
          .from(AUDIT_TABLE)
          .select('id,tool_id,tool_name,action,actor_email,actor_role,details,created_at')
          .order('created_at', { ascending: false })
          .limit(150);
        if (error) throw new Error(error.message);
        return res.status(200).json({ ok: true, activity: data || [], role: actor.role, isSuperAdmin: actor.isSuperAdmin });
      }

      return res.status(400).json({ ok: false, error: 'UNKNOWN_ADMIN_ACTION', message: 'Aksi admin tidak dikenal.' });
    }

    if (req.method === 'POST') {
      const actor = await resolveActor(req);
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const action = String(body.action || '');

      if (action === 'change_status') {
        const tool = await getTool(String(body.toolId || '').trim());
        if (!tool) return res.status(404).json({ ok: false, error: 'TOOL_NOT_FOUND', message: 'Tool tidak ditemukan.' });
        const data = await updateToolStatus(tool, String(body.status || ''), actor, String(body.status) === 'trash' ? 'move_to_trash' : String(body.status) === 'inactive' ? 'deactivate' : 'activate');
        return res.status(200).json({ ok: true, tool: data });
      }

      if (action === 'bulk_change_status' || action === 'bulk_restore' || action === 'bulk_permanent_delete') {
        const ids = getIds(body.toolIds);
        if (ids.length === 0) return res.status(400).json({ ok: false, error: 'EMPTY_SELECTION', message: 'Pilih minimal satu tool.' });
        const updated = [];
        const failed = [];
        for (const id of ids) {
          try {
            const tool = await getTool(id);
            if (!tool) throw new Error('Tool tidak ditemukan.');
            if (action === 'bulk_restore') {
              updated.push(await restoreTool(tool, actor));
            } else if (action === 'bulk_permanent_delete') {
              updated.push(await permanentlyDeleteTool(tool, actor));
            } else {
              const status = String(body.status || '');
              const auditAction = status === 'trash' ? 'move_to_trash' : status === 'inactive' ? 'deactivate' : 'activate';
              updated.push(await updateToolStatus(tool, status, actor, auditAction));
            }
          } catch (error) {
            failed.push({ toolId: id, message: error?.message || 'Gagal memproses tool.' });
          }
        }
        return res.status(200).json({ ok: true, updated, failed, role: actor.role });
      }

      if (action === 'restore') {
        const tool = await getTool(String(body.toolId || '').trim());
        if (!tool) return res.status(404).json({ ok: false, error: 'TOOL_NOT_FOUND', message: 'Tool tidak ditemukan.' });
        return res.status(200).json({ ok: true, tool: await restoreTool(tool, actor) });
      }

      if (action === 'permanent_delete') {
        const tool = await getTool(String(body.toolId || '').trim());
        if (!tool) return res.status(404).json({ ok: false, error: 'TOOL_NOT_FOUND', message: 'Tool tidak ditemukan.' });
        return res.status(200).json({ ok: true, tool: await permanentlyDeleteTool(tool, actor) });
      }

      return res.status(400).json({ ok: false, error: 'UNKNOWN_ADMIN_ACTION', message: 'Aksi admin tidak dikenal.' });
    }

    return res.status(405).json({ ok: false, error: 'METHOD_NOT_ALLOWED', message: 'Metode tidak diizinkan.' });
  } catch (error) {
    return sendError(res, error);
  }
}
