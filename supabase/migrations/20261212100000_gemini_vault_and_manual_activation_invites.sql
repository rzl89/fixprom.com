-- Fixprom — Multi-provider Platform Vault (OpenAI, Gemini, Resend) + Manual Subscription Email Approval Invites

-- 1. Expand platform_llm_credentials & audit slots/providers for Gemini Free & Resend Email
ALTER TABLE public.platform_llm_credentials
  DROP CONSTRAINT IF EXISTS platform_llm_credentials_slot_check,
  DROP CONSTRAINT IF EXISTS platform_llm_credentials_provider_check;

ALTER TABLE public.platform_llm_credentials
  ADD CONSTRAINT platform_llm_credentials_slot_check
    CHECK (slot IN ('primary', 'image', 'gemini', 'resend')),
  ADD CONSTRAINT platform_llm_credentials_provider_check
    CHECK (provider IN ('openai', 'gemini', 'resend'));

ALTER TABLE public.platform_llm_credential_audit
  DROP CONSTRAINT IF EXISTS platform_llm_credential_audit_slot_check;

ALTER TABLE public.platform_llm_credential_audit
  ADD CONSTRAINT platform_llm_credential_audit_slot_check
    CHECK (slot IN ('primary', 'image', 'gemini', 'resend'));

-- 2. Manual Subscription Approval Invitations (email consent before activating package)
CREATE TABLE IF NOT EXISTS public.manual_subscription_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  target_email text NOT NULL,
  plan_tier text NOT NULL CHECK (plan_tier IN ('pro', 'studio')),
  duration_days integer NOT NULL DEFAULT 30 CHECK (duration_days >= 1 AND duration_days <= 36500),
  credits_to_assign integer NOT NULL DEFAULT 350 CHECK (credits_to_assign >= 0),
  expires_at timestamptz NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'expired', 'revoked')),
  created_by text,
  approved_user_id uuid,
  approved_at timestamptz,
  email_sent_at timestamptz,
  email_provider text,
  email_message_id text,
  invite_expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS manual_subscription_invitations_email_idx
  ON public.manual_subscription_invitations (lower(target_email), created_at DESC);

CREATE INDEX IF NOT EXISTS manual_subscription_invitations_status_idx
  ON public.manual_subscription_invitations (status, created_at DESC);

ALTER TABLE public.manual_subscription_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manual_subscription_invitations FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.manual_subscription_invitations FROM anon, authenticated;
