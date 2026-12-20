-- Only the service role can read vault metadata or serialize rotations.
alter table public.platform_llm_credentials
  add column if not exists sync_status jsonb,
  add column if not exists retired boolean not null default false;

alter table public.platform_llm_credential_audit
  drop constraint if exists platform_llm_credential_audit_action_check;
alter table public.platform_llm_credential_audit
  add constraint platform_llm_credential_audit_action_check
  check (action in ('save', 'delete', 'test', 'sync', 'rejected', 'pending', 'deployed'));

create table if not exists public.platform_key_sync_lock (
  id boolean primary key default true check (id),
  owner uuid not null,
  expires_at timestamptz not null default (now() + interval '150 seconds')
);
alter table public.platform_key_sync_lock enable row level security;
alter table public.platform_key_sync_lock force row level security;
revoke all on public.platform_key_sync_lock from public, anon, authenticated;
grant select, insert, delete on public.platform_key_sync_lock to service_role;
