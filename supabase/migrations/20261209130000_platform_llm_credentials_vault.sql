create table if not exists public.platform_llm_credentials (
  slot text primary key check (slot in ('primary','image')),
  provider text not null default 'openai' check (provider = 'openai'),
  key_version text not null default 'v1',
  kek_id text not null,
  iv text not null,
  auth_tag text not null,
  encrypted_data text not null,
  encrypted_data_key text not null,
  masked_suffix text not null,
  key_fingerprint text not null,
  last_used_at timestamptz,
  last_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.platform_llm_credentials enable row level security;
alter table public.platform_llm_credentials force row level security;
revoke all on table public.platform_llm_credentials from anon, authenticated;

create table if not exists public.platform_llm_credential_audit (
  id bigint generated always as identity primary key,
  slot text not null check (slot in ('primary','image')),
  action text not null check (action in ('save','delete')),
  actor_method text,
  actor_user_id uuid,
  client_ip text,
  user_agent text,
  key_fingerprint text,
  masked_suffix text,
  created_at timestamptz not null default now()
);
create index if not exists platform_llm_credential_audit_created_idx on public.platform_llm_credential_audit (created_at desc);
alter table public.platform_llm_credential_audit enable row level security;
alter table public.platform_llm_credential_audit force row level security;
revoke all on table public.platform_llm_credential_audit from anon, authenticated;
