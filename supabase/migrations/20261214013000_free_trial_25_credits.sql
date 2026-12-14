-- ============================================================================
-- Fixprom — Free Trial 25 Credits (24-Hour Window) & Full Studio/Image Access
-- ============================================================================
-- 1. Set default credits_balance on new profiles to 25 credits (instead of 20)
ALTER TABLE public.profiles
  ALTER COLUMN credits_balance SET DEFAULT 25;

-- 2. Adjust existing active Free Trial users still within their 24h window to 25 credits
--    (or +5 credits if they have already used part of their initial 20 credits, capped at 25)
WITH updated_trial_users AS (
  UPDATE public.profiles
  SET
    credits_balance = CASE
      WHEN COALESCE(credits_balance, 0) >= 25 THEN credits_balance
      WHEN COALESCE(credits_balance, 0) >= 20 THEN 25
      ELSE LEAST(25, COALESCE(credits_balance, 0) + 5)
    END,
    updated_at = now()
  WHERE plan_tier = 'free'
    AND COALESCE(subscription_status, 'trial') <> 'expired'
    AND COALESCE(trial_started_at, created_at, now()) > now() - interval '24 hours'
    AND COALESCE(credits_balance, 20) < 25
  RETURNING id, credits_balance
)
INSERT INTO public.credit_transactions (
  user_id,
  amount,
  balance_after,
  action_type,
  description
)
SELECT
  id,
  5,
  credits_balance,
  'free_trial_quota_adjustment',
  'Penyesuaian kuota Free Trial 24 jam menjadi 25 Kredit AI'
FROM updated_trial_users;

-- 3. Update admin_list_user_profiles fallback balance from 20 -> 25
--    (preserving security_audit_rls_rpc_hardening privileges: service_role only)
CREATE OR REPLACE FUNCTION public.admin_list_user_profiles(
  search_query text DEFAULT '',
  limit_count integer DEFAULT 200
)
RETURNS TABLE (
  id uuid,
  email text,
  plan_tier text,
  subscription_status text,
  credits_balance integer,
  subscription_expires_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT (public.is_admin() OR current_user = 'service_role') THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya administrator yang berhak mengakses data profil user.';
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    u.email::text,
    COALESCE(p.plan_tier, 'free')::text as plan_tier,
    COALESCE(p.subscription_status, 'trial')::text as subscription_status,
    COALESCE(p.credits_balance, 25)::integer as credits_balance,
    p.subscription_expires_at,
    u.created_at
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  WHERE
    search_query = ''
    OR u.email ILIKE '%' || search_query || '%'
  ORDER BY u.created_at DESC
  LIMIT limit_count;
END;
$$;

REVOKE ALL PRIVILEGES ON FUNCTION public.admin_list_user_profiles(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_user_profiles(text, integer) TO service_role;

-- 4. Update admin_activate_subscription_by_email fallback (studio=1000, pro=350, free=25)
--    (preserving security_audit_rls_rpc_hardening privileges: service_role only)
CREATE OR REPLACE FUNCTION public.admin_activate_subscription_by_email(
  target_email text,
  new_tier text DEFAULT 'pro'::text,
  expires_at timestamptz DEFAULT (now() + '30 days'::interval)
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  matched_user_id uuid;
  assigned_credits integer := 350;
BEGIN
  IF NOT (public.is_admin() OR current_user = 'service_role') THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya administrator yang berhak mengubah paket langganan.';
  END IF;

  SET LOCAL row_security = off;

  SELECT id INTO matched_user_id
  FROM auth.users
  WHERE lower(email) = lower(trim(target_email))
  LIMIT 1;

  IF matched_user_id IS NULL AND target_email ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    matched_user_id := target_email::uuid;
  END IF;

  IF matched_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'USER_NOT_FOUND',
      'message', format('User dengan email "%s" belum terdaftar di sistem Fixprom.', target_email)
    );
  END IF;

  IF new_tier = 'studio' THEN
    assigned_credits := 1000;
  ELSIF new_tier = 'pro' THEN
    assigned_credits := 350;
  ELSE
    assigned_credits := 25;
  END IF;

  INSERT INTO public.profiles (
    id,
    plan_tier,
    subscription_status,
    subscription_expires_at,
    credits_balance,
    monthly_credits_allowance,
    credits_reset_at,
    updated_at
  )
  VALUES (
    matched_user_id,
    new_tier,
    CASE WHEN expires_at <= now() AND new_tier = 'free' THEN 'expired' ELSE 'active' END,
    expires_at,
    assigned_credits,
    assigned_credits,
    expires_at,
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    plan_tier                 = EXCLUDED.plan_tier,
    subscription_status       = CASE WHEN EXCLUDED.subscription_expires_at <= now() AND EXCLUDED.plan_tier = 'free' THEN 'expired' ELSE 'active' END,
    subscription_expires_at   = EXCLUDED.subscription_expires_at,
    credits_balance           = CASE WHEN EXCLUDED.plan_tier = 'free' AND EXCLUDED.subscription_expires_at <= now() THEN public.profiles.credits_balance ELSE GREATEST(public.profiles.credits_balance, assigned_credits) END,
    monthly_credits_allowance = assigned_credits,
    credits_reset_at          = EXCLUDED.subscription_expires_at,
    updated_at                = now();

  INSERT INTO public.credit_transactions (
    user_id, amount, balance_after, action_type, description
  ) VALUES (
    matched_user_id, assigned_credits, assigned_credits, 'subscription_grant',
    format('Alokasi kuota paket %s: %s kredit', upper(new_tier), assigned_credits)
  );

  UPDATE public.subscription_orders
  SET
    status = 'verified',
    updated_at = now()
  WHERE user_id = matched_user_id AND status = 'pending';

  RETURN jsonb_build_object(
    'success',                  true,
    'user_id',                  matched_user_id,
    'email',                    target_email,
    'plan_tier',                new_tier,
    'subscription_status',      CASE WHEN expires_at <= now() AND new_tier = 'free' THEN 'expired' ELSE 'active' END,
    'subscription_expires_at',  expires_at,
    'credits_balance',          assigned_credits
  );
END;
$$;

REVOKE ALL PRIVILEGES ON FUNCTION public.admin_activate_subscription_by_email(text, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_activate_subscription_by_email(text, text, timestamptz) TO service_role;
