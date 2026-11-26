-- Add IP address binding, last observed IP/User-Agent tracking, and IP access audit log
-- to enforce strict single-device/IP accountability on Fixprom API keys.

ALTER TABLE public.api_keys
  ADD COLUMN IF NOT EXISTS bound_ip TEXT,
  ADD COLUMN IF NOT EXISTS last_ip TEXT,
  ADD COLUMN IF NOT EXISTS last_user_agent TEXT,
  ADD COLUMN IF NOT EXISTS ip_lock_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ip_reset_count INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.api_key_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key_id UUID REFERENCES public.api_keys(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  client_ip TEXT NOT NULL,
  user_agent TEXT,
  client_type TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  status TEXT NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_key_access_logs_key_created
  ON public.api_key_access_logs(api_key_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_api_key_access_logs_user_created
  ON public.api_key_access_logs(user_id, created_at DESC);

ALTER TABLE public.api_key_access_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own API key access logs" ON public.api_key_access_logs;
CREATE POLICY "Users can view their own API key access logs"
  ON public.api_key_access_logs
  FOR SELECT
  USING (auth.uid() = user_id);
