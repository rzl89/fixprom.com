-- One claim per authenticated account and campaign. Only the server writes claims.
create table public.promo_popup_seen (
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, campaign_id)
);
alter table public.promo_popup_seen enable row level security;
revoke all on public.promo_popup_seen from public, anon, authenticated;
grant select, insert on public.promo_popup_seen to service_role;

