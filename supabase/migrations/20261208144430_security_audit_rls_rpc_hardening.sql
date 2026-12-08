-- ============================================================================
-- FIXPROM SECURITY AUDIT REMEDIATION (RUN-1)
-- Comprehensive RLS, Table Grant, Constraint & SECURITY DEFINER RPC Hardening
-- Target Project: uoxoljiucezwdpqfnuga (Idempotent Production & Staging DDL)
-- ============================================================================

-- 1. Ensure previously untracked / pending operational tables exist in schema catalog
CREATE TABLE IF NOT EXISTS public.system_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  whatsapp text,
  category text NOT NULL DEFAULT 'general',
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'unread',
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  admin_notes text,
  replied_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT contact_messages_status_check CHECK (status = ANY (ARRAY['unread'::text, 'read'::text, 'replied'::text]))
);

CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Fixprom Developer Key',
  key_prefix text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  usage_count integer NOT NULL DEFAULT 0,
  last_used_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount integer NOT NULL,
  balance_after integer NOT NULL,
  action_type text NOT NULL,
  description text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.device_trial_fingerprints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_hash text NOT NULL UNIQUE,
  first_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  first_email text,
  first_ip text,
  hardware_hash text,
  trial_claimed_at timestamp with time zone DEFAULT now(),
  is_blocked boolean DEFAULT false,
  metadata jsonb DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.image_prompt_decodes (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  image_hash text NOT NULL,
  analysis_depth text NOT NULL,
  aspect_ratio text DEFAULT '16:9'::text NOT NULL,
  dominant_colors jsonb DEFAULT '[]'::jsonb NOT NULL,
  decoded_layers jsonb NOT NULL,
  user_id uuid,
  hit_count integer DEFAULT 1 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT image_prompt_decodes_pkey PRIMARY KEY (id),
  CONSTRAINT image_prompt_decodes_depth_check CHECK (analysis_depth = ANY (ARRAY['standard'::text, 'cinema_pro'::text])),
  CONSTRAINT image_prompt_decodes_hash_depth_key UNIQUE (image_hash, analysis_depth),
  CONSTRAINT image_prompt_decodes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_image_prompt_decodes_hash
  ON public.image_prompt_decodes USING btree (image_hash);

CREATE INDEX IF NOT EXISTS idx_image_prompt_decodes_user_created
  ON public.image_prompt_decodes USING btree (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

-- 2. Align subscription_orders status constraint with Duitku webhook ('paid')
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'subscription_orders_status_check'
      AND conrelid = 'public.subscription_orders'::regclass
  ) THEN
    ALTER TABLE public.subscription_orders DROP CONSTRAINT subscription_orders_status_check;
  END IF;

  ALTER TABLE public.subscription_orders
    ADD CONSTRAINT subscription_orders_status_check
    CHECK (status = ANY (ARRAY['pending'::text, 'paid'::text, 'verified'::text, 'rejected'::text]));
EXCEPTION
  WHEN undefined_table THEN NULL;
END $$;

-- 3. Enable RLS across all operational & user tables
ALTER TABLE IF EXISTS public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.device_trial_fingerprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.image_prompt_decodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.provider_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subscription_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.admin_users ENABLE ROW LEVEL SECURITY;

-- 4. Revoke broad table privileges from browser roles first, then grant minimal privileges
REVOKE ALL PRIVILEGES ON TABLE
  public.system_settings,
  public.contact_messages,
  public.api_keys,
  public.credit_transactions,
  public.device_trial_fingerprints,
  public.image_prompt_decodes
FROM PUBLIC, anon, authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.system_settings,
  public.contact_messages,
  public.api_keys,
  public.credit_transactions,
  public.device_trial_fingerprints,
  public.image_prompt_decodes
TO service_role;

-- 4a. system_settings: Drop ALL legacy permissive policies (including "Public read system settings")
--     and allow public SELECT ONLY for non-secret keys (blocks duitku_config, notification_config, admin_auth_config, prompt overrides)
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'system_settings'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.system_settings', pol.policyname);
  END LOOP;
END $$;

GRANT SELECT ON TABLE public.system_settings TO anon, authenticated;

CREATE POLICY "Public read non-secret system_settings" ON public.system_settings
  FOR SELECT TO anon, authenticated
  USING (
    key NOT IN (
      'duitku_config',
      'notification_config',
      'admin_auth_config',
      'system_prompt_override',
      'prompt_engine_overrides'
    )
  );

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = 'is_admin') THEN
    EXECUTE 'CREATE POLICY "Admins manage all system_settings" ON public.system_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())';
  END IF;
END $$;

-- 4b. contact_messages: Drop ALL legacy policies; allow public INSERT only; SELECT/UPDATE/DELETE restricted to is_admin()
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'contact_messages'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.contact_messages', pol.policyname);
  END LOOP;
END $$;

GRANT INSERT ON TABLE public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.contact_messages TO authenticated;

CREATE POLICY "Anyone can submit contact messages" ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(coalesce(name, '')) BETWEEN 1 AND 120
    AND char_length(coalesce(email, '')) BETWEEN 3 AND 180
    AND char_length(coalesce(subject, '')) BETWEEN 1 AND 200
    AND char_length(coalesce(message, '')) BETWEEN 1 AND 5000
    AND coalesce(status, 'unread') = 'unread'
  );

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = 'is_admin') THEN
    EXECUTE 'CREATE POLICY "Admins can view contact messages" ON public.contact_messages FOR SELECT TO authenticated USING (public.is_admin())';
    EXECUTE 'CREATE POLICY "Admins can update contact messages" ON public.contact_messages FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())';
    EXECUTE 'CREATE POLICY "Admins can delete contact messages" ON public.contact_messages FOR DELETE TO authenticated USING (public.is_admin())';
  ELSE
    EXECUTE 'CREATE POLICY "Admins can view contact messages" ON public.contact_messages FOR SELECT TO authenticated USING (false)';
    EXECUTE 'CREATE POLICY "Admins can update contact messages" ON public.contact_messages FOR UPDATE TO authenticated USING (false) WITH CHECK (false)';
    EXECUTE 'CREATE POLICY "Admins can delete contact messages" ON public.contact_messages FOR DELETE TO authenticated USING (false)';
  END IF;
END $$;

-- 4c. api_keys, credit_transactions, image_prompt_decodes: Owner read-only; mutations strictly server-side (service_role)
GRANT SELECT ON TABLE public.api_keys, public.credit_transactions, public.image_prompt_decodes TO authenticated;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('api_keys', 'credit_transactions', 'image_prompt_decodes', 'device_trial_fingerprints')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

CREATE POLICY "Users can view own api_keys" ON public.api_keys
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can view own credit_transactions" ON public.credit_transactions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can view own image_prompt_decodes" ON public.image_prompt_decodes
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- 4d. device_trial_fingerprints: 100% server-only via /api/auth-shield
CREATE POLICY "No direct client access to device_trial_fingerprints" ON public.device_trial_fingerprints
  FOR ALL TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- 5. Harden deduct_user_credits against cross-user credit draining (target_user_id spoofing)
CREATE OR REPLACE FUNCTION public.deduct_user_credits(
  deduct_amount integer,
  action_name text,
  meta jsonb DEFAULT '{}'::jsonb,
  target_user_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  caller_uid uuid;
  uid uuid;
  current_bal integer;
  new_bal integer;
BEGIN
  SET LOCAL row_security = off;

  caller_uid := auth.uid();

  -- Block cross-user credit draining: non-service_role callers may ONLY deduct from their own auth.uid()
  IF current_user <> 'service_role' THEN
    IF caller_uid IS NULL THEN
      RETURN jsonb_build_object('success', false, 'error', 'UNAUTHENTICATED');
    END IF;
    IF target_user_id IS NOT NULL AND target_user_id IS DISTINCT FROM caller_uid THEN
      RETURN jsonb_build_object('success', false, 'error', 'FORBIDDEN_TARGET_USER');
    END IF;
    uid := caller_uid;
  ELSE
    uid := COALESCE(target_user_id, caller_uid);
  END IF;

  IF uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHENTICATED');
  END IF;

  IF deduct_amount IS NULL OR deduct_amount <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'INVALID_AMOUNT');
  END IF;

  SELECT credits_balance INTO current_bal
  FROM public.profiles
  WHERE id = uid
  FOR UPDATE;

  IF current_bal IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'USER_NOT_FOUND');
  END IF;

  IF current_bal < deduct_amount THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'INSUFFICIENT_CREDITS',
      'current_balance', current_bal,
      'required', deduct_amount
    );
  END IF;

  new_bal := current_bal - deduct_amount;

  UPDATE public.profiles
  SET credits_balance = new_bal, updated_at = now()
  WHERE id = uid;

  INSERT INTO public.credit_transactions (
    user_id, amount, balance_after, action_type, description, metadata
  ) VALUES (
    uid,
    -deduct_amount,
    new_bal,
    action_name,
    format('Penggunaan %s kredit untuk %s', deduct_amount, action_name),
    coalesce(meta, '{}'::jsonb)
  );

  RETURN jsonb_build_object(
    'success', true,
    'deducted', deduct_amount,
    'balance', new_bal
  );
END;
$$;

-- 6. Lock down SECURITY DEFINER RPC EXECUTE privileges from anon & authenticated browser clients
DO $$
DECLARE
  fn record;
  privileged_server_only_fns text[] := ARRAY[
    'rls_auto_enable',
    'grant_user_credits',
    'activate_subscription_from_payment',
    'update_duitku_order_reference',
    'create_duitku_order',
    'admin_list_user_profiles',
    'admin_activate_subscription_by_email',
    'admin_delete_user',
    'check_or_register_trial_device',
    'check_rate_limit',
    'verify_subscription_order',
    'reject_subscription_order'
  ];
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig, p.proname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY (privileged_server_only_fns)
  LOOP
    EXECUTE format('REVOKE ALL PRIVILEGES ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn.sig);
  END LOOP;

  -- is_admin() may only be called by authenticated users & service_role (never anon)
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'is_admin'
  LOOP
    EXECUTE format('REVOKE ALL PRIVILEGES ON FUNCTION %s FROM PUBLIC, anon', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', fn.sig);
  END LOOP;

  -- deduct_user_credits: never callable by anon; authenticated callers are restricted to auth.uid() inside function body
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'deduct_user_credits'
  LOOP
    EXECUTE format('REVOKE ALL PRIVILEGES ON FUNCTION %s FROM PUBLIC, anon', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', fn.sig);
  END LOOP;
END $$;
