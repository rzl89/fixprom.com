/**
 * Serverless Admin Settings API — Fixprom
 * Protected endpoint that bypasses RLS using Service Role Key.
 * PIN must be verified before any write action.
 *
 * POST /api/admin-settings
 * Body: { action: string, pin: string, payload: any }
 *
 * GET /api/admin-settings?action=get_deleted_categories
 * (reads are public via anon key; no PIN needed)
 */

import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

// ── Supabase ─────────────────────────────────────────────────────────────────
const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

// Admin writes use service role key to bypass RLS
const supabaseAdmin = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY
);

// ── PIN verification ──────────────────────────────────────────────────────────
const PIN_SALT = 'temporaforge_salt_v1';
const DEFAULT_PIN_HASH = '7af3c32180c6309402473ca09c997b9327646b5e8c20b13e312ca04b6a943f7b';

function hashPin(pin) {
  return createHash('sha256')
    .update(pin + PIN_SALT)
    .digest('hex');
}

function verifyPin(pin) {
  if (!pin || typeof pin !== 'string') return false;
  const expected = process.env.ADMIN_PIN_HASH || DEFAULT_PIN_HASH;
  return hashPin(pin.trim()) === expected;
}

// ── Upsert helper ─────────────────────────────────────────────────────────────
async function upsertSetting(key, value) {
  const { error } = await supabaseAdmin
    .from('system_settings')
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
}

// ── Handler ───────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  // ── GET: read-only public data (deleted_categories) ──────────────────────
  if (req.method === 'GET') {
    const action = req.query?.action || '';
    if (action === 'get_deleted_categories') {
      try {
        const { data, error } = await supabaseAdmin
          .from('system_settings')
          .select('value')
          .eq('key', 'deleted_categories')
          .maybeSingle();
        if (error) throw new Error(error.message);
        const deletedIds = Array.isArray(data?.value?.deletedIds) ? data.value.deletedIds : [];
        return res.status(200).json({ ok: true, deletedIds });
      } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
      }
    }
    return res.status(400).json({ ok: false, error: 'Unknown GET action' });
  }

  // ── POST: protected writes ────────────────────────────────────────────────
  if (req.method === 'POST') {
    let body = req.body;
    // Vercel parses JSON bodies automatically; fallback for raw
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }

    const { action, pin, payload } = body || {};

    if (!verifyPin(pin)) {
      return res.status(401).json({ ok: false, error: 'PIN tidak valid.' });
    }

    try {
      switch (action) {
        // Category visibility (maintenance/hide per target)
        case 'save_category_visibility': {
          const { rules, hiddenIds } = payload || {};
          await upsertSetting('hidden_categories', { rules: rules || {}, hiddenIds: hiddenIds || [] });
          break;
        }

        // Soft-delete categories
        case 'save_deleted_categories': {
          const deletedIds = Array.isArray(payload?.deletedIds) ? payload.deletedIds : [];
          await upsertSetting('deleted_categories', { deletedIds });
          break;
        }

        // System prompt override
        case 'save_system_prompt': {
          const prompt = typeof payload?.prompt === 'string' ? payload.prompt : '';
          await upsertSetting('system_prompt_override', { prompt });
          break;
        }

        // Prompt engine overrides
        case 'save_prompt_engine_overrides': {
          const overrides = {
            engines: payload?.engines || {},
            categories: payload?.categories || {},
          };
          await upsertSetting('prompt_engine_overrides', overrides);
          break;
        }

        // Payment methods
        case 'save_payment_methods': {
          const methods = Array.isArray(payload) ? payload : [];
          await upsertSetting('payment_accounts', methods);
          break;
        }

        // Duitku gateway config
        case 'save_duitku_config': {
          await upsertSetting('duitku_config', payload || {});
          break;
        }

        // Dynamic pricing
        case 'save_pricing_config': {
          const proPriceMonthly = Number(payload?.proPriceMonthly) || 39900;
          const proPriceYearly = Number(payload?.proPriceYearly) || 359000;
          await upsertSetting('pricing_config', { proPriceMonthly, proPriceYearly });
          break;
        }

        // Support / helpdesk config
        case 'save_support_config': {
          await upsertSetting('support_config', payload || {});
          break;
        }

        default:
          return res.status(400).json({ ok: false, error: `Unknown action: ${action}` });
      }

      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('[admin-settings API] Error:', action, err);
      return res.status(500).json({ ok: false, error: err.message || 'Gagal menyimpan ke Supabase.' });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
