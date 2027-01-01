-- Claims, impressions and clicks are distinct. Existing claims stay deduplicated.
alter table public.promo_vouchers add column popup_priority integer not null default 0
  check (popup_priority between 0 and 999);
alter table public.promo_popup_seen
  add column voucher_id uuid,
  add column voucher_code text,
  add column campaign_title text,
  add column displayed_at timestamptz,
  add column clicked_at timestamptz;
grant update (displayed_at, clicked_at) on public.promo_popup_seen to service_role;
create unique index popup_one_per_voucher on public.promo_popup_seen(user_id, voucher_id)
  where voucher_id is not null;
create index popup_recent_clicks on public.promo_popup_seen(user_id, clicked_at desc)
  where clicked_at is not null;

-- The API derives both arguments from an authenticated session.
create function public.popup_candidates(p_account uuid, p_email text)
returns setof public.promo_vouchers
language sql stable security invoker set search_path = '' as $$
  select v.* from public.promo_vouchers v
  where p_account is not null and v.is_active and v.show_banner
    and (v.starts_at is null or v.starts_at <= now())
    and (v.expires_at is null or v.expires_at > now())
    and (v.quota_total is null or v.quota_used < v.quota_total)
    and v.applicable_products && array['all','pro_monthly','pro_yearly','studio_monthly','studio_yearly']
    and not exists (select 1 from public.promo_popup_seen s
                    where s.user_id = p_account and s.voucher_id = v.id)
    and (not v.once_per_user or not exists (
      select 1 from public.promo_voucher_redemptions r where r.voucher_id = v.id and
        (r.user_id = p_account or lower(trim(r.user_email)) = nullif(lower(trim(p_email)), ''))
    ))
  order by v.popup_priority desc, v.expires_at nulls last, v.id
$$;
revoke all on function public.popup_candidates(uuid,text) from public, anon, authenticated;
grant execute on function public.popup_candidates(uuid,text) to service_role;

-- Last matching click before the order. Each paid invoice belongs to at most one click.
create view public.popup_performance with (security_invoker = true) as
with sales as (
  select match.user_id, match.campaign_id, count(*) as orders,
    sum(o.discount_amount) as discounts, sum(o.total_amount) as revenue
  from public.subscription_orders o
  cross join lateral (
    select s.user_id, s.campaign_id from public.promo_popup_seen s
    where s.user_id = o.user_id and s.clicked_at <= o.created_at
      and s.clicked_at > o.created_at - interval '24 hours'
      and (s.voucher_code is null or s.voucher_code = o.voucher_code)
    order by s.clicked_at desc, s.campaign_id limit 1
  ) match
  where o.status in ('paid','verified')
    and o.product_key in ('pro_monthly','pro_yearly','studio_monthly','studio_yearly')
  group by match.user_id, match.campaign_id
)
select s.campaign_id, s.voucher_code, max(s.campaign_title) as title,
  count(*) as views, count(s.clicked_at) as clicks,
  count(sales.user_id) as buyers, coalesce(sum(sales.orders),0) as orders,
  coalesce(sum(sales.discounts),0) as discounts, coalesce(sum(sales.revenue),0) as revenue,
  max(s.displayed_at) as last_view
from public.promo_popup_seen s left join sales using(user_id,campaign_id)
where s.displayed_at is not null
group by s.campaign_id, s.voucher_code;
revoke all on public.popup_performance from public, anon, authenticated;
grant select on public.popup_performance to service_role;
