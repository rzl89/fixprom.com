-- ============================================================================
-- FIXPROM SECURITY AUDIT REMEDIATION (RUN-1)
-- Comprehensive RLS, Table Grant, Constraint & SECURITY DEFINER RPC Hardening
-- Idempotent migration for production & staging Supabase environments.
-- ============================================================================

-- 1. Ensure previously untracked operational tables exist in schema catalog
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
  balance_after integer,
  action_type text,
  reason text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.device_trial_fingerprints (
  device_hash text PRIMARY KEY,
  hardware_hash text,
  first_email text,
  ip_address text,
  claim_count integer NOT NULL DEFAULT 1,
  trial_claimed_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 2. Align subscription_orders constraints with Duitku webhook ('paid' & 'topup' / 'one_time')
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

-- 4. Revoke broad table privileges from browser roles first, then grant minimal privileges
REVOKE ALL PRIVILEGES ON TABLE
  public.system_settings,
  public.contact_messages,
  public.api_keys,
  public.credit_transactions,
  public.device_trial_fingerprints,
  public.image_prompt_decodes
FROM PUBLIC, anon, authenticated;

-- 4a. system_settings: Public read ONLY for non-secret keys (blocks duitku_config, notification_config, admin_auth_config, prompt overrides)
GRANT SELECT ON TABLE public.system_settings TO anon, authenticated;

DROP POLICY IF EXISTS "Allow public read of system_settings" ON public.system_settings;
DROP POLICY IF EXISTS "Public read system_settings" ON public.system_settings;
DROP POLICY IF EXISTS "Public read non-secret system_settings" ON public.system_settings;
DROP POLICY IF EXISTS "Allow write of system_settings" ON public.system_settings;
DROP POLICY IF EXISTS "Public write system_settings" ON public.system_settings;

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

-- 4b. contact_messages: Public INSERT only; SELECT/UPDATE/DELETE restricted to Supabase is_admin() (or service_role via /api/admin-users)
GRANT INSERT ON TABLE public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.contact_messages TO authenticated;

DROP POLICY IF EXISTS "Anyone can submit contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Public read contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Public update contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Public delete contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can update contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can delete contact messages" ON public.contact_messages;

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

DROP POLICY IF EXISTS "Users can view own api_keys" ON public.api_keys;
CREATE POLICY "Users can view own api_keys" ON public.api_keys
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can view own credit_transactions" ON public.credit_transactions;
CREATE POLICY "Users can view own credit_transactions" ON public.credit_transactions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Public read image_prompt_decodes" ON public.image_prompt_decodes;
DROP POLICY IF EXISTS "Users can view own image_prompt_decodes" ON public.image_prompt_decodes;
CREATE POLICY "Users can view own image_prompt_decodes" ON public.image_prompt_decodes
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- 4d. device_trial_fingerprints: 100% server-only via /api/auth-shield
DROP POLICY IF EXISTS "No direct client access to device_trial_fingerprints" ON public.device_trial_fingerprints;
CREATE POLICY "No direct client access to device_trial_fingerprints" ON public.device_trial_fingerprints
  FOR ALL TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- 5. Lock down SECURITY DEFINER RPC EXECUTE privileges from anon & authenticated browser clients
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
    'check_or_register_trial_device'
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

  -- is_admin() may only be called by authenticated users (never anon)
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'is_admin'
  LOOP
    EXECUTE format('REVOKE ALL PRIVILEGES ON FUNCTION %s FROM PUBLIC, anon', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', fn.sig);
  END LOOP;

  -- deduct_user_credits: never callable by anon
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
