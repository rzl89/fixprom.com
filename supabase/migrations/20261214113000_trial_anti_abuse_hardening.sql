-- ============================================================================
-- Fixprom — Trial Anti-Abuse Hardening (Device + Hardware + IP Window + Canonical Email)
-- ============================================================================

-- 1. Ensure device_trial_fingerprints has canonical_email, hardware_hash, first_ip & indexes
ALTER TABLE IF EXISTS public.device_trial_fingerprints
  ADD COLUMN IF NOT EXISTS hardware_hash text,
  ADD COLUMN IF NOT EXISTS canonical_email text,
  ADD COLUMN IF NOT EXISTS first_ip text;

CREATE INDEX IF NOT EXISTS idx_device_trial_fp_hw
  ON public.device_trial_fingerprints (hardware_hash)
  WHERE hardware_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_device_trial_fp_canonical_email
  ON public.device_trial_fingerprints (canonical_email)
  WHERE canonical_email IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_device_trial_fp_ip_claimed
  ON public.device_trial_fingerprints (first_ip, trial_claimed_at DESC)
  WHERE first_ip IS NOT NULL;

-- 2. Canonical email normalization helper (`+alias` & Gmail dot-trick resistant)
CREATE OR REPLACE FUNCTION public.normalize_canonical_email(raw_email text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog
AS $$
DECLARE
  v_clean text;
  v_local text;
  v_domain text;
  v_at integer;
  v_plus integer;
BEGIN
  v_clean := lower(trim(coalesce(raw_email, '')));
  v_at := position('@' in v_clean);
  IF v_at <= 1 OR v_at = length(v_clean) THEN
    RETURN NULL;
  END IF;

  v_local := substr(v_clean, 1, v_at - 1);
  v_domain := substr(v_clean, v_at + 1);

  IF v_domain = 'googlemail.com' THEN
    v_domain := 'gmail.com';
  END IF;

  v_plus := position('+' in v_local);
  IF v_plus > 1 THEN
    v_local := substr(v_local, 1, v_plus - 1);
  END IF;

  IF v_domain = 'gmail.com' THEN
    v_local := replace(v_local, '.', '');
  END IF;

  IF v_local = '' OR v_domain = '' THEN
    RETURN NULL;
  END IF;

  RETURN v_local || '@' || v_domain;
END;
$$;

-- Backfill canonical_email on existing fingerprint rows
UPDATE public.device_trial_fingerprints
SET canonical_email = public.normalize_canonical_email(first_email)
WHERE canonical_email IS NULL AND first_email IS NOT NULL;

-- 3. Unified server-side RPC: Device + Hardware + Canonical Email + Sliding IP Window (max 2 / 24h, max 4 / 7d)
DROP FUNCTION IF EXISTS public.check_or_register_trial_device(text, text, uuid);
DROP FUNCTION IF EXISTS public.check_or_register_trial_device(text, text, text, text);
DROP FUNCTION IF EXISTS public.check_or_register_trial_device(text, text, text, text, uuid, text, boolean);

CREATE OR REPLACE FUNCTION public.check_or_register_trial_device(
  p_device_hash text,
  p_email text DEFAULT NULL,
  p_ip text DEFAULT NULL,
  p_hardware_hash text DEFAULT NULL,
  p_user_id uuid DEFAULT NULL,
  p_canonical_email text DEFAULT NULL,
  p_register boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_device text := trim(coalesce(p_device_hash, ''));
  v_hw text := NULLIF(trim(coalesce(p_hardware_hash, '')), '');
  v_email text := NULLIF(lower(trim(coalesce(p_email, ''))), '');
  v_canonical text := NULLIF(lower(trim(coalesce(p_canonical_email, ''))), '');
  v_ip text := NULLIF(trim(coalesce(p_ip, '')), '');
  v_existing RECORD;
  v_ip_count_24h integer := 0;
  v_ip_count_7d integer := 0;
BEGIN
  SET LOCAL row_security = off;

  IF length(v_device) < 16 OR length(v_device) > 128 THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'INVALID_DEVICE_FINGERPRINT');
  END IF;

  IF v_canonical IS NULL AND v_email IS NOT NULL THEN
    v_canonical := public.normalize_canonical_email(v_email);
  END IF;

  -- Check 1: Physical device or cross-browser hardware match
  SELECT *
  INTO v_existing
  FROM public.device_trial_fingerprints d
  WHERE d.device_hash = v_device
     OR (v_hw IS NOT NULL AND length(v_hw) >= 16 AND d.hardware_hash = v_hw)
  ORDER BY d.trial_claimed_at ASC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'claimed_at', v_existing.trial_claimed_at,
      'reason', 'DEVICE_ALREADY_USED_TRIAL'
    );
  END IF;

  -- Check 2: Canonical email match (blocks +alias & Gmail dot-variants)
  IF v_canonical IS NOT NULL THEN
    SELECT *
    INTO v_existing
    FROM public.device_trial_fingerprints d
    WHERE d.canonical_email = v_canonical
       OR public.normalize_canonical_email(d.first_email) = v_canonical
    ORDER BY d.trial_claimed_at ASC
    LIMIT 1;

    IF FOUND AND (p_user_id IS NULL OR v_existing.first_user_id IS DISTINCT FROM p_user_id) THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'claimed_at', v_existing.trial_claimed_at,
        'reason', 'EMAIL_ALREADY_USED_TRIAL'
      );
    END IF;
  END IF;

  -- Check 3: Sliding IP network window (balances CGNAT shared mobile IPs vs VPN/script multi-accounting)
  IF v_ip IS NOT NULL AND v_ip NOT IN ('127.0.0.1', '::1') THEN
    SELECT
      count(*) FILTER (WHERE trial_claimed_at >= now() - interval '24 hours'),
      count(*) FILTER (WHERE trial_claimed_at >= now() - interval '7 days')
    INTO v_ip_count_24h, v_ip_count_7d
    FROM public.device_trial_fingerprints
    WHERE first_ip = v_ip
      AND trial_claimed_at >= now() - interval '7 days';

    IF v_ip_count_24h >= 2 OR v_ip_count_7d >= 4 THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'reason', 'IP_NETWORK_ALREADY_USED_TRIAL',
        'ip_claims_24h', v_ip_count_24h,
        'ip_claims_7d', v_ip_count_7d
      );
    END IF;
  END IF;

  IF NOT coalesce(p_register, true) THEN
    RETURN jsonb_build_object(
      'allowed', true,
      'reason', 'ELIGIBLE_CHECK_ONLY'
    );
  END IF;

  INSERT INTO public.device_trial_fingerprints (
    device_hash,
    hardware_hash,
    first_email,
    canonical_email,
    first_ip,
    first_user_id,
    trial_claimed_at
  )
  VALUES (
    v_device,
    v_hw,
    v_email,
    v_canonical,
    v_ip,
    p_user_id,
    now()
  )
  ON CONFLICT (device_hash) DO NOTHING;

  RETURN jsonb_build_object(
    'allowed', true,
    'reason', 'NEW_DEVICE_REGISTERED'
  );
END;
$$;

REVOKE ALL PRIVILEGES ON FUNCTION public.check_or_register_trial_device(text, text, text, text, uuid, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_or_register_trial_device(text, text, text, text, uuid, text, boolean) TO service_role;

-- 4. Database-level enforcement on profile insert (covers Email + OAuth regardless of client)
CREATE OR REPLACE FUNCTION public.enforce_trial_shield_on_profile_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_user_email text;
  v_user_meta jsonb;
  v_canonical text;
  v_meta_exhausted boolean := false;
  v_fp_exists boolean := false;
BEGIN
  IF coalesce(NEW.plan_tier, 'free') <> 'free' THEN
    RETURN NEW;
  END IF;

  SELECT u.email, coalesce(u.raw_user_meta_data, '{}'::jsonb)
  INTO v_user_email, v_user_meta
  FROM auth.users u
  WHERE u.id = NEW.id;

  v_meta_exhausted := lower(coalesce(v_user_meta->>'is_trial_exhausted', 'false')) = 'true';
  v_canonical := public.normalize_canonical_email(v_user_email);

  IF v_canonical IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.device_trial_fingerprints d
      WHERE (d.canonical_email = v_canonical OR public.normalize_canonical_email(d.first_email) = v_canonical)
        AND d.first_user_id IS DISTINCT FROM NEW.id
    ) INTO v_fp_exists;
  END IF;

  IF v_meta_exhausted OR v_fp_exists THEN
    NEW.subscription_status := 'expired';
    NEW.credits_balance := 0;
    NEW.monthly_credits_allowance := 0;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_trial_on_profile_insert ON public.profiles;
CREATE TRIGGER trg_enforce_trial_on_profile_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_trial_shield_on_profile_insert();
