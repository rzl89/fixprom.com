-- Fixprom: Promo Pricing (Harga Coret) & Voucher System with atomic redemption.
-- Promo pricing overrides live in public.system_settings (key = 'promo_pricing').
-- Voucher definitions and redemptions live in dedicated RLS-protected tables.

CREATE TABLE IF NOT EXISTS public.promo_vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value integer NOT NULL CHECK (discount_value > 0),
  max_discount_amount integer CHECK (max_discount_amount IS NULL OR max_discount_amount > 0),
  min_order_amount integer NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  applicable_products text[] NOT NULL DEFAULT ARRAY['all']::text[],
  allow_stacking_with_promo boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  expires_at timestamptz,
  quota_total integer CHECK (quota_total IS NULL OR quota_total > 0),
  quota_used integer NOT NULL DEFAULT 0 CHECK (quota_used >= 0),
  once_per_user boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  show_banner boolean NOT NULL DEFAULT false,
  banner_text text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT promo_vouchers_percent_max CHECK (discount_type <> 'percent' OR discount_value <= 100),
  CONSTRAINT promo_vouchers_quota_valid CHECK (quota_total IS NULL OR quota_used <= quota_total),
  CONSTRAINT promo_vouchers_date_valid CHECK (starts_at IS NULL OR expires_at IS NULL OR expires_at > starts_at)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_promo_vouchers_code_upper
  ON public.promo_vouchers (upper(trim(code)));

CREATE INDEX IF NOT EXISTS idx_promo_vouchers_active_banner
  ON public.promo_vouchers (is_active, show_banner, created_at DESC)
  WHERE is_active = true AND show_banner = true;

ALTER TABLE public.promo_vouchers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS promo_vouchers_public_banner_read ON public.promo_vouchers;
CREATE POLICY promo_vouchers_public_banner_read
  ON public.promo_vouchers
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND show_banner = true
    AND (starts_at IS NULL OR starts_at <= now())
    AND (expires_at IS NULL OR expires_at > now())
    AND (quota_total IS NULL OR quota_used < quota_total)
  );

CREATE TABLE IF NOT EXISTS public.promo_voucher_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid NOT NULL REFERENCES public.promo_vouchers(id) ON DELETE CASCADE,
  voucher_code text NOT NULL,
  invoice_number text NOT NULL UNIQUE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_email text NOT NULL,
  product_key text NOT NULL,
  original_amount integer NOT NULL CHECK (original_amount >= 0),
  discount_amount integer NOT NULL CHECK (discount_amount >= 0),
  final_amount integer NOT NULL CHECK (final_amount >= 0),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_voucher_redemptions_voucher_user
  ON public.promo_voucher_redemptions (voucher_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_voucher_redemptions_voucher_email
  ON public.promo_voucher_redemptions (voucher_id, lower(trim(user_email)));

ALTER TABLE public.promo_voucher_redemptions ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: managed strictly by service_role.

ALTER TABLE public.subscription_orders
  ADD COLUMN IF NOT EXISTS voucher_code text,
  ADD COLUMN IF NOT EXISTS original_amount integer,
  ADD COLUMN IF NOT EXISTS discount_amount integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS product_key text;

-- Atomic server-only redemption when payment succeeds (callback resultCode = '00').
CREATE OR REPLACE FUNCTION public.redeem_promo_voucher(
  p_voucher_code text,
  p_invoice_number text,
  p_user_id uuid,
  p_user_email text,
  p_product_key text,
  p_original_amount integer,
  p_discount_amount integer,
  p_final_amount integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_voucher public.promo_vouchers%ROWTYPE;
  v_clean_code text := upper(trim(COALESCE(p_voucher_code, '')));
  v_clean_email text := lower(trim(COALESCE(p_user_email, '')));
  v_clean_inv text := trim(COALESCE(p_invoice_number, ''));
  v_now timestamptz := now();
BEGIN
  IF v_clean_code = '' OR v_clean_inv = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'INVALID_PARAMS');
  END IF;

  -- Idempotency: duplicate callbacks must never increment quota twice.
  IF EXISTS (
    SELECT 1 FROM public.promo_voucher_redemptions r
    WHERE r.invoice_number = v_clean_inv
  ) THEN
    RETURN jsonb_build_object('ok', true, 'idempotent', true, 'reason', 'ALREADY_REDEEMED');
  END IF;

  SELECT *
  INTO v_voucher
  FROM public.promo_vouchers
  WHERE upper(trim(code)) = v_clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'VOUCHER_NOT_FOUND');
  END IF;

  IF v_voucher.quota_total IS NOT NULL AND v_voucher.quota_used >= v_voucher.quota_total THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'VOUCHER_QUOTA_EXHAUSTED');
  END IF;

  INSERT INTO public.promo_voucher_redemptions (
    voucher_id,
    voucher_code,
    invoice_number,
    user_id,
    user_email,
    product_key,
    original_amount,
    discount_amount,
    final_amount,
    redeemed_at
  )
  VALUES (
    v_voucher.id,
    v_clean_code,
    v_clean_inv,
    p_user_id,
    v_clean_email,
    COALESCE(NULLIF(trim(p_product_key), ''), 'pro_monthly'),
    GREATEST(0, COALESCE(p_original_amount, 0)),
    GREATEST(0, COALESCE(p_discount_amount, 0)),
    GREATEST(0, COALESCE(p_final_amount, 0)),
    v_now
  );

  UPDATE public.promo_vouchers
  SET quota_used = quota_used + 1,
      updated_at = v_now
  WHERE id = v_voucher.id;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'voucher_id', v_voucher.id,
    'code', v_clean_code,
    'quota_used', v_voucher.quota_used + 1,
    'quota_total', v_voucher.quota_total
  );
END;
$$;

REVOKE ALL PRIVILEGES ON FUNCTION public.redeem_promo_voucher(text, text, uuid, text, text, integer, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_promo_voucher(text, text, uuid, text, text, integer, integer, integer)
  TO service_role;

-- Seed Realtime publication safely for instant Pricing & Landing updates.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.promo_vouchers;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.system_settings;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END;
$$;
