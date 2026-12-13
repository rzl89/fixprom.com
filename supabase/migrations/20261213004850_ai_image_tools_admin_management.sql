-- AI Image Tools lifecycle and audit tables.
-- Runtime tool definitions stay in source; this schema stores admin-managed state only.

create table if not exists public.ai_image_tool_registry (
  tool_id text primary key check (char_length(tool_id) between 1 and 160),
  tool_name text not null,
  tool_type text not null check (tool_type in ('nano_banana', 'studio')),
  category text not null default 'Uncategorized',
  status text not null default 'active'
    check (status in ('active', 'inactive', 'trash', 'permanently_deleted')),
  is_protected boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create index if not exists ai_image_tool_registry_status_category_idx
  on public.ai_image_tool_registry (status, category);
create index if not exists ai_image_tool_registry_updated_at_idx
  on public.ai_image_tool_registry (updated_at desc);

create table if not exists public.ai_image_tool_audit_log (
  id bigint generated always as identity primary key,
  tool_id text not null,
  tool_name text not null,
  action text not null,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_email text,
  actor_role text not null default 'admin',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists ai_image_tool_audit_log_created_at_idx
  on public.ai_image_tool_audit_log (created_at desc);
create index if not exists ai_image_tool_audit_log_tool_id_idx
  on public.ai_image_tool_audit_log (tool_id, created_at desc);

alter table public.ai_image_tool_registry enable row level security;
alter table public.ai_image_tool_audit_log enable row level security;

revoke all on table public.ai_image_tool_registry from public, anon, authenticated;
revoke all on table public.ai_image_tool_audit_log from public, anon, authenticated;
grant select, insert, update, delete on table public.ai_image_tool_registry to service_role;
grant select, insert, update, delete on table public.ai_image_tool_audit_log to service_role;
grant usage, select on sequence public.ai_image_tool_audit_log_id_seq to service_role;
