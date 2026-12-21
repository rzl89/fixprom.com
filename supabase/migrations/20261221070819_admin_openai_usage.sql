-- Only the server can record calls or read the Master Admin report.
create table public.openai_usage_calls (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null,
  user_id uuid not null,
  action_id text not null check (action_id ~ '^[0-9a-f]{24}$'),
  feature text not null,
  category_id text,
  phase text not null,
  source text not null check (source in ('admin_primary','admin_image','server_env','server_env_failover')),
  fingerprint text,
  requested_model text,
  actual_model text,
  image_model text,
  input_tokens bigint,
  cached_tokens bigint,
  output_tokens bigint,
  total_tokens bigint,
  images integer,
  status text not null,
  http_status integer,
  duration_ms integer not null,
  request_id text
);
create index openai_usage_calls_time_idx on public.openai_usage_calls (created_at desc, id);
create index openai_usage_calls_action_idx on public.openai_usage_calls (user_id, action_id);

create table public.openai_usage_rates (
  model text not null,
  effective date not null,
  input_usd numeric not null check (input_usd >= 0),
  cached_usd numeric not null check (cached_usd >= 0),
  output_usd numeric not null check (output_usd >= 0),
  image_usd numeric check (image_usd >= 0),
  idr numeric not null check (idr > 0),
  primary key (model,effective)
);
alter table public.openai_usage_calls enable row level security;
alter table public.openai_usage_rates enable row level security;
revoke all on public.openai_usage_calls, public.openai_usage_rates from public, anon, authenticated, service_role;
grant select, insert on public.openai_usage_calls to service_role;
grant select, insert, update on public.openai_usage_rates to service_role;
