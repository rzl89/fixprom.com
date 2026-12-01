-- Separate FlowStoryboard Pro API keys from Fixprom Creator API keys.
-- Entitlement is evaluated against the user's active Creator Pro subscription.
CREATE TABLE IF NOT EXISTS public.flowstoryboard_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  key_hash TEXT NOT NULL UNIQUE,
  key_prefix TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_flowstoryboard_api_keys_user_active
  ON public.flowstoryboard_api_keys(user_id, is_active);

ALTER TABLE public.flowstoryboard_api_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.flowstoryboard_api_keys FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.flowstoryboard_api_keys TO service_role;
