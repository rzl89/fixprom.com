-- ============================================================================
-- Fixprom Database Security Hardening & Admin Authorization Migration
-- Generated on: 2026-11-22
-- Target: Supabase PostgreSQL (project ref: uoxoljiucezwdpqfnuga)
-- ============================================================================

-- 1. Create admin_users table
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY,
  email text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'superadmin',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Insert designated superadmin
INSERT INTO public.admin_users (id, email, role)
SELECT id, email, 'superadmin'
FROM auth.users
WHERE lower(trim(email)) = 'afrizalfirdaus277@gmail.com'
ON CONFLICT (email) DO NOTHING;

-- 2. Helper function: is_admin()
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_email text;
BEGIN
  -- Service role is always considered administrative
  IF current_user = 'service_role' THEN
    RETURN true;
  END IF;

  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF EXISTS (SELECT 1 FROM public.admin_users WHERE id = auth.uid()) THEN
    RETURN true;
  END IF;

  SELECT lower(trim(email)) INTO v_user_email
  FROM auth.users
  WHERE id = auth.uid();

  IF v_user_email = 'afrizalfirdaus277@gmail.com' THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM public;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- RLS Policy for admin_users
DROP POLICY IF EXISTS "Admin users viewable only by admins" ON public.admin_users;
CREATE POLICY "Admin users viewable only by admins" ON public.admin_users
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- 3. Hardened admin_list_user_profiles (Admin / Service Role only)
CREATE OR REPLACE FUNCTION public.admin_list_user_profiles(
  search_query text DEFAULT ''::text,
  limit_count integer DEFAULT 25
)
RETURNS TABLE(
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
    COALESCE(p.credits_balance, 20)::integer as credits_balance,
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

REVOKE EXECUTE ON FUNCTION public.admin_list_user_profiles(text, integer) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_list_user_profiles(text, integer) TO authenticated, service_role;

-- 4. Hardened admin_activate_subscription_by_email (Admin / Service Role only)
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

  IF new_tier != 'pro' THEN
    assigned_credits := 20;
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
    'active',
    expires_at,
    assigned_credits,
    assigned_credits,
    expires_at,
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    plan_tier                 = EXCLUDED.plan_tier,
    subscription_status       = 'active',
    subscription_expires_at   = EXCLUDED.subscription_expires_at,
    credits_balance           = GREATEST(public.profiles.credits_balance, assigned_credits),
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
    'subscription_status',      'active',
    'subscription_expires_at',  expires_at,
    'credits_balance',          assigned_credits
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_activate_subscription_by_email(text, text, timestamptz) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_activate_subscription_by_email(text, text, timestamptz) TO authenticated, service_role;

-- 5. Hardened grant_user_credits (Admin / Service Role only)
CREATE OR REPLACE FUNCTION public.grant_user_credits(
  target_user_id uuid,
  grant_amount integer,
  reason text,
  meta jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  current_bal integer;
  new_bal integer;
BEGIN
  IF NOT (public.is_admin() OR current_user = 'service_role') THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya administrator yang berhak memberikan kredit bonus.';
  END IF;

  SET LOCAL row_security = off;

  IF grant_amount <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'INVALID_AMOUNT');
  END IF;

  SELECT credits_balance INTO current_bal
  FROM public.profiles
  WHERE id = target_user_id
  FOR UPDATE;

  IF current_bal IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'USER_NOT_FOUND');
  END IF;

  new_bal := current_bal + grant_amount;

  UPDATE public.profiles
  SET credits_balance = new_bal, updated_at = now()
  WHERE id = target_user_id;

  INSERT INTO public.credit_transactions (
    user_id, amount, balance_after, action_type, description, metadata
  ) VALUES (
    target_user_id, grant_amount, new_bal, 'grant_bonus', 
    reason, meta
  );

  RETURN jsonb_build_object(
    'success', true,
    'granted', grant_amount,
    'balance', new_bal
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.grant_user_credits(uuid, integer, text, jsonb) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.grant_user_credits(uuid, integer, text, jsonb) TO authenticated, service_role;

-- 6–7. Harden payment RPCs when they are present in the current schema.
-- Some clean migration baselines intentionally omit optional legacy payment functions.
-- Guarding these ALTER/REVOKE statements keeps a fresh reset reproducible without
-- weakening any function that actually exists in production.
DO $guard$
BEGIN
  IF to_regprocedure('public.activate_subscription_from_payment(text,text,integer,text)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.activate_subscription_from_payment(text, text, integer, text) FROM anon, authenticated, public;
    GRANT EXECUTE ON FUNCTION public.activate_subscription_from_payment(text, text, integer, text) TO service_role;
    ALTER FUNCTION public.activate_subscription_from_payment(text, text, integer, text) SET search_path = public, auth;
  END IF;

  IF to_regprocedure('public.create_duitku_order(text,uuid,text,text,text,integer,text,text)') IS NOT NULL THEN
    ALTER FUNCTION public.create_duitku_order(text, uuid, text, text, text, integer, text, text) SET search_path = public, auth;
  END IF;

  IF to_regprocedure('public.update_duitku_order_reference(text,text,text)') IS NOT NULL THEN
    ALTER FUNCTION public.update_duitku_order_reference(text, text, text) SET search_path = public, auth;
  END IF;

  IF to_regprocedure('public.check_duitku_order_status(text)') IS NOT NULL THEN
    ALTER FUNCTION public.check_duitku_order_status(text) SET search_path = public, auth;
  END IF;
END;
$guard$;

-- 8. Hardening RLS on system_settings
DROP POLICY IF EXISTS "Allow all system settings access" ON public.system_settings;
DROP POLICY IF EXISTS "Public read system settings" ON public.system_settings;
DROP POLICY IF EXISTS "Admin write system settings" ON public.system_settings;

CREATE POLICY "Public read system settings" ON public.system_settings
  FOR SELECT TO public USING (true);

CREATE POLICY "Admin write system settings" ON public.system_settings
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 9. Hardening RLS on contact_messages
DROP POLICY IF EXISTS "Anyone can insert contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Public can manage contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Public insert contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admin manage contact messages" ON public.contact_messages;

CREATE POLICY "Public insert contact messages" ON public.contact_messages
  FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Admin manage contact messages" ON public.contact_messages
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
