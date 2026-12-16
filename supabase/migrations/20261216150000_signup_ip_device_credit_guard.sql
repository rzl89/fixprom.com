-- Fixprom: IP + device based signup credit protection.
-- Email address variants are deliberately NOT part of trial eligibility.
-- Disposable-email rejection remains an independent account-quality check in the API.

ALTER TABLE public.device_trial_fingerprints
  ADD COLUMN IF NOT EXISTS first_ip_hash text;

CREATE INDEX IF NOT EXISTS idx_device_trial_fp_ip_hash_claimed
  ON public.device_trial_fingerprints (first_ip_hash, trial_claimed_at DESC)
  WHERE first_ip_hash IS NOT NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS welcome_credits_granted_at timestamptz;

-- Existing accounts must not become eligible for a second welcome grant after rollout.
UPDATE public.profiles
SET welcome_credits_granted_at = COALESCE(created_at, now())
WHERE welcome_credits_granted_at IS NULL;

-- Default new profiles to no credits. Credits are granted only by the atomic server RPC below.
ALTER TABLE public.profiles
  ALTER COLUMN credits_balance SET DEFAULT 0,
  ALTER COLUMN monthly_credits_allowance SET DEFAULT 0;

-- Supabase Auth trigger creates the profile with zero welcome credits.
-- The authenticated server claim endpoint grants credits after the session exists.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display text;
BEGIN
  v_display := left(
    nullif(coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)), ''),
    80
  );

  INSERT INTO public.profiles (
    id,
    display_name,
    email,
    plan_tier,
    subscription_status,
    credits_balance,
    monthly_credits_allowance,
    welcome_credits_granted_at
  )
  VALUES (
    new.id,
    v_display,
    new.email,
    'free',
    'expired',
    0,
    0,
    NULL
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    display_name = COALESCE(public.profiles.display_name, EXCLUDED.display_name);

  RETURN new;
END;
$$;

-- Never trust browser-supplied is_trial_exhausted or profile credit values.
CREATE OR REPLACE FUNCTION public.enforce_trial_shield_on_profile_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    NEW.plan_tier := 'free';
    NEW.subscription_status := 'expired';
    NEW.credits_balance := 0;
    NEW.monthly_credits_allowance := 0;
    NEW.subscription_expires_at := NULL;
    NEW.credits_reset_at := NULL;
    NEW.welcome_credits_granted_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_trial_on_profile_insert ON public.profiles;
CREATE TRIGGER trg_enforce_trial_on_profile_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_trial_shield_on_profile_insert();

-- RLS protects rows, but users can otherwise update columns on their own row.
-- Keep all entitlement/credit fields server-managed.
CREATE OR REPLACE FUNCTION public.protect_profile_entitlements_from_client()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request_role text := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF v_request_role = 'service_role'
     OR current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  NEW.plan_tier := OLD.plan_tier;
  NEW.subscription_status := OLD.subscription_status;
  NEW.subscription_expires_at := OLD.subscription_expires_at;
  NEW.trial_started_at := OLD.trial_started_at;
  NEW.credits_balance := OLD.credits_balance;
  NEW.monthly_credits_allowance := OLD.monthly_credits_allowance;
  NEW.credits_reset_at := OLD.credits_reset_at;
  NEW.welcome_credits_granted_at := OLD.welcome_credits_granted_at;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_entitlements ON public.profiles;
CREATE TRIGGER trg_protect_profile_entitlements
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_entitlements_from_client();

-- A read-only preflight. The authoritative decision is made by claim_welcome_credits().
CREATE OR REPLACE FUNCTION public.check_trial_device_eligibility(
  p_device_hash text,
  p_hardware_hash text,
  p_ip_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ip_count_24h integer := 0;
  v_ip_count_7d integer := 0;
BEGIN
  IF p_device_hash IS NULL OR length(trim(p_device_hash)) < 16 OR length(p_device_hash) > 128
     OR p_ip_hash IS NULL OR p_ip_hash !~ '^[a-f0-9]{64}$' THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'VERIFICATION_UNAVAILABLE');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.device_trial_fingerprints d
    WHERE d.device_hash = trim(p_device_hash)
       OR (p_hardware_hash IS NOT NULL
           AND length(trim(p_hardware_hash)) BETWEEN 16 AND 128
           AND d.hardware_hash = trim(p_hardware_hash))
  ) THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'DEVICE_ALREADY_USED_TRIAL');
  END IF;

  SELECT
    count(*) FILTER (WHERE d.trial_claimed_at >= now() - interval '24 hours'),
    count(*) FILTER (WHERE d.trial_claimed_at >= now() - interval '7 days')
  INTO v_ip_count_24h, v_ip_count_7d
  FROM public.device_trial_fingerprints d
  WHERE d.first_ip_hash = p_ip_hash
    AND d.trial_claimed_at >= now() - interval '7 days';

  IF v_ip_count_24h >= 2 OR v_ip_count_7d >= 4 THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'IP_NETWORK_ALREADY_USED_TRIAL',
      'ip_claims_24h', v_ip_count_24h,
      'ip_claims_7d', v_ip_count_7d
    );
  END IF;

  RETURN jsonb_build_object('allowed', true, 'reason', 'ELIGIBLE_CHECK_ONLY');
END;
$$;

REVOKE ALL PRIVILEGES ON FUNCTION public.check_trial_device_eligibility(text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_trial_device_eligibility(text, text, text)
  TO service_role;

-- One transaction performs: concurrency locks -> IP/device decision -> claim record -> profile credit -> ledger.
CREATE OR REPLACE FUNCTION public.claim_welcome_credits(
  p_user_id uuid,
  p_device_hash text,
  p_hardware_hash text,
  p_ip_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_existing_id uuid;
  v_ip_count_24h integer := 0;
  v_ip_count_7d integer := 0;
  v_inserted integer := 0;
  v_now timestamptz := now();
BEGIN
  IF p_user_id IS NULL
     OR p_device_hash IS NULL
     OR length(trim(p_device_hash)) < 16
     OR length(p_device_hash) > 128
     OR p_ip_hash IS NULL
     OR p_ip_hash !~ '^[a-f0-9]{64}$'
     OR (p_hardware_hash IS NOT NULL AND length(trim(p_hardware_hash)) NOT BETWEEN 16 AND 128) THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'INVALID_SIGNUP_SECURITY_DATA');
  END IF;

  -- Use a stable lock order. Same-IP signups serialize before their rolling-window counts.
  PERFORM pg_advisory_xact_lock(hashtextextended('fixprom:welcome:user:' || p_user_id::text, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('fixprom:welcome:ip:' || p_ip_hash, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('fixprom:welcome:device:' || trim(p_device_hash), 0));
  IF p_hardware_hash IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('fixprom:welcome:hardware:' || trim(p_hardware_hash), 0));
  END IF;

  SELECT *
  INTO v_profile
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'PROFILE_NOT_FOUND');
  END IF;

  IF v_profile.welcome_credits_granted_at IS NOT NULL
     OR EXISTS (
       SELECT 1
       FROM public.credit_transactions ct
       WHERE ct.user_id = p_user_id
         AND ct.action_type = 'welcome_signup_grant'
     ) THEN
    RETURN jsonb_build_object('allowed', true, 'granted', false, 'reason', 'ALREADY_GRANTED');
  END IF;

  IF COALESCE(v_profile.credits_balance, 0) > 0 THEN
    UPDATE public.profiles
    SET welcome_credits_granted_at = v_now,
        updated_at = v_now
    WHERE id = p_user_id;

    RETURN jsonb_build_object('allowed', true, 'granted', false, 'reason', 'EXISTING_CREDIT_BALANCE');
  END IF;

  SELECT d.id
  INTO v_existing_id
  FROM public.device_trial_fingerprints d
  WHERE d.device_hash = trim(p_device_hash)
     OR (p_hardware_hash IS NOT NULL
         AND length(trim(p_hardware_hash)) BETWEEN 16 AND 128
         AND d.hardware_hash = trim(p_hardware_hash))
  ORDER BY d.trial_claimed_at ASC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('allowed', false, 'granted', false, 'reason', 'DEVICE_ALREADY_USED_TRIAL');
  END IF;

  SELECT
    count(*) FILTER (WHERE d.trial_claimed_at >= v_now - interval '24 hours'),
    count(*) FILTER (WHERE d.trial_claimed_at >= v_now - interval '7 days')
  INTO v_ip_count_24h, v_ip_count_7d
  FROM public.device_trial_fingerprints d
  WHERE d.first_ip_hash = p_ip_hash
    AND d.trial_claimed_at >= v_now - interval '7 days';

  IF v_ip_count_24h >= 2 OR v_ip_count_7d >= 4 THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'granted', false,
      'reason', 'IP_NETWORK_ALREADY_USED_TRIAL',
      'ip_claims_24h', v_ip_count_24h,
      'ip_claims_7d', v_ip_count_7d
    );
  END IF;

  INSERT INTO public.device_trial_fingerprints (
    device_hash,
    hardware_hash,
    first_email,
    canonical_email,
    first_ip,
    first_ip_hash,
    first_user_id,
    trial_claimed_at
  )
  VALUES (
    trim(p_device_hash),
    NULLIF(trim(COALESCE(p_hardware_hash, '')), ''),
    NULL,
    NULL,
    NULL,
    p_ip_hash,
    p_user_id,
    v_now
  )
  ON CONFLICT (device_hash) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted <> 1 THEN
    RETURN jsonb_build_object('allowed', false, 'granted', false, 'reason', 'DEVICE_ALREADY_USED_TRIAL');
  END IF;

  UPDATE public.profiles
  SET
    plan_tier = 'free',
    subscription_status = 'trial',
    trial_started_at = v_now,
    subscription_expires_at = NULL,
    credits_balance = 25,
    monthly_credits_allowance = 0,
    credits_reset_at = NULL,
    welcome_credits_granted_at = v_now,
    updated_at = v_now
  WHERE id = p_user_id;

  INSERT INTO public.credit_transactions (
    user_id,
    amount,
    balance_after,
    action_type,
    description,
    metadata
  )
  VALUES (
    p_user_id,
    25,
    25,
    'welcome_signup_grant',
    '25 kredit sambutan untuk pendaftaran baru',
    jsonb_build_object('source', 'server_verified_ip_device_claim')
  );

  RETURN jsonb_build_object('allowed', true, 'granted', true, 'reason', 'CREDIT_GRANTED', 'credits', 25);
END;
$$;

REVOKE ALL PRIVILEGES ON FUNCTION public.claim_welcome_credits(uuid, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_welcome_credits(uuid, text, text, text)
  TO service_role;

-- Retire old RPC overloads so clients cannot bypass the new IP + device-only decision path.
DROP FUNCTION IF EXISTS public.check_or_register_trial_device(text, text, text, text, uuid, text, boolean);
DROP FUNCTION IF EXISTS public.check_or_register_trial_device(text, text);
