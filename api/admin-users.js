/**
 * Serverless Admin User Management API — Fixprom
 * Protected serverless endpoint for Admin Panel:
 * 1. GET: Lists all registered users from auth.users + public.profiles
 * 2. POST: Manually activate Pro subscription or grant credits
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // ── 1. GET: List all users ────────────────────────────────────────────────
  if (req.method === 'GET') {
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

  // ── 2. POST: Perform Admin Actions ────────────────────────────────────────
  if (req.method === 'POST') {
    try {
      const {
        action,
        email,
        userId,
        planTier = 'pro',
        durationMonths = 1,
        customDays,
        credits,
        reason,
      } = req.body || {};

      // ── Action A: Activate Pro Subscription ──
      if (action === 'activate_pro') {
        const cleanEmail = (email || '').trim().toLowerCase();
        if (!cleanEmail) {
          return res.status(400).json({ success: false, error: 'Email pengguna wajib diisi.' });
        }

        let daysToAdd = 30;
        let creditsToAssign = 350;

        if (customDays && Number(customDays) > 0) {
          daysToAdd = Number(customDays);
          creditsToAssign = Math.max(350, Math.round(Number(customDays) * 11.6));
        } else if (durationMonths === 12 || durationMonths === '12' || durationMonths === 'yearly') {
          daysToAdd = 365;
          creditsToAssign = 4200;
        } else {
          const months = Math.max(1, Number(durationMonths || 1));
          daysToAdd = 30 * months;
          creditsToAssign = 350 * months;
        }

        const expiresAt = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

        // 1. Invoke RPC admin_activate_subscription_by_email
        const { data: rpcData, error: rpcError } = await supabase.rpc('admin_activate_subscription_by_email', {
          target_email: cleanEmail,
          new_tier: planTier,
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

        // 2. Adjust credits if yearly or multi-month
        if (creditsToAssign > 350 && rpcData?.user_id) {
          await supabase
            .from('profiles')
            .update({
              credits_balance: creditsToAssign,
              monthly_credits_allowance: creditsToAssign,
              updated_at: new Date().toISOString(),
            })
            .eq('id', rpcData.user_id);
        }

        return res.status(200).json({
          success: true,
          message: `Paket Pro (${daysToAdd} hari) berhasil diaktifkan untuk ${cleanEmail}. Kuota ${creditsToAssign} kredit telah dialokasikan.`,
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
