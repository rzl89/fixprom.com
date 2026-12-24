-- Migration draft: create a versioned migration with `supabase migration new mcp_lifetime_entitlement`
-- on the current checkout and copy this SQL into it. Apply before deploying the API.
CREATE TABLE IF NOT EXISTS public.mcp_lifetime_entitlements (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
ALTER TABLE public.mcp_lifetime_entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mcp_lifetime_entitlements FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mcp_lifetime_entitlements TO service_role;

-- The profile's subscription fields are protected by existing before-insert/update
-- triggers. Grant on a trusted paid-plan activation, not from the browser.
CREATE OR REPLACE FUNCTION public.record_mcp_paid_entitlement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF NEW.plan_tier IN ('pro', 'studio') AND NEW.subscription_status = 'active' THEN
    INSERT INTO public.mcp_lifetime_entitlements (user_id) VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.record_mcp_paid_entitlement() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_record_mcp_paid_entitlement ON public.profiles;
CREATE TRIGGER trg_record_mcp_paid_entitlement
AFTER INSERT OR UPDATE OF plan_tier, subscription_status ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.record_mcp_paid_entitlement();

-- Backfill from server-managed current/previous paid plan records, paid or verified
-- orders (not pending or rejected), and invitations that were actually approved.
INSERT INTO public.mcp_lifetime_entitlements (user_id)
SELECT p.id FROM public.profiles p WHERE p.plan_tier IN ('pro', 'studio')
UNION
SELECT p.id FROM public.profiles p JOIN public.subscription_orders o ON o.user_id=p.id
WHERE o.plan_tier IN ('pro', 'studio') AND o.status IN ('paid', 'verified')
UNION
SELECT p.id FROM public.profiles p JOIN public.manual_subscription_invitations i ON i.approved_user_id=p.id
WHERE i.plan_tier IN ('pro', 'studio') AND i.status='approved' AND i.approved_at IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;
