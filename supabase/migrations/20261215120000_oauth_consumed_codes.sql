-- Single-use guard for OAuth authorization codes (jti), shared across serverless instances.
-- Written/read only by the server with the service-role key (api/oauth.js -> claimAuthCodeJti).
-- RLS is enabled with NO policies, so anon/authenticated clients cannot read or write it.

create table if not exists public.oauth_consumed_codes (
  jti text primary key check (char_length(jti) <= 200),
  expires_at timestamptz not null,
  consumed_at timestamptz not null default now()
);

create index if not exists oauth_consumed_codes_expires_at_idx
  on public.oauth_consumed_codes (expires_at);

alter table public.oauth_consumed_codes enable row level security;

revoke all on table public.oauth_consumed_codes from anon, authenticated;

comment on table public.oauth_consumed_codes is
  'Consumed OAuth authorization code jtis (replay protection). Rows are disposable once expires_at has passed.';
