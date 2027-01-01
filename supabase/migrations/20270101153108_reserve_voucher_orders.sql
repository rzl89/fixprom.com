-- The baseline used for new databases predates the Duitku order metadata.
alter table public.subscription_orders
  add column if not exists user_email text,
  add column if not exists payment_url text,
  add column if not exists duitku_reference text,
  add column reserved_voucher_id uuid references public.promo_vouchers(id) on delete restrict,
  add column voucher_deadline timestamptz,
  add column voucher_hold_until timestamptz,
  add column voucher_channel text check (voucher_channel in ('manual','duitku')),
  add column voucher_state text check (voucher_state in ('held','released','redeemed','review'));
create index voucher_pending_by_deadline on public.subscription_orders(reserved_voucher_id, voucher_hold_until)
  where voucher_state='held';
create index voucher_reservation_history on public.subscription_orders(created_at desc)
  where reserved_voucher_id is not null;

-- Generic manual account activation bulk-verifies pending invoices. Only the
-- explicit confirmation of a specific transfer may verify a reserved order.
create function public.protect_voucher_order() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if old.voucher_state='held' and new.voucher_state='held' and new.status='verified' then
    return null;
  end if;
  return new;
end $$;
revoke execute on function public.protect_voucher_order() from public,anon,authenticated;
create trigger protect_voucher_order before update of status on public.subscription_orders
  for each row when (old.reserved_voucher_id is not null)
  execute function public.protect_voucher_order();

create view public.voucher_availability with (security_invoker=true) as
select v.*, (select count(*) from public.subscription_orders o
  where o.reserved_voucher_id=v.id and o.voucher_state='held'
  and o.voucher_hold_until>now()) as reserved_count
from public.promo_vouchers v;
revoke all on public.voucher_availability from public,anon,authenticated;
grant select on public.voucher_availability to service_role;

create or replace function public.popup_candidates(p_account uuid,p_email text)
returns setof public.promo_vouchers language sql stable security invoker set search_path='' as $$
  select v.* from public.promo_vouchers v
  where p_account is not null and v.is_active and v.show_banner
    and (v.starts_at is null or v.starts_at <= now())
    and (v.expires_at is null or v.expires_at > now())
    and v.applicable_products && array['all','pro_monthly','pro_yearly','studio_monthly','studio_yearly']
    and not exists (select 1 from public.promo_popup_seen s
                    where s.user_id=p_account and s.voucher_id=v.id)
    and not exists (select 1 from public.subscription_orders o
      where o.reserved_voucher_id=v.id and o.voucher_state='held' and o.voucher_hold_until>now()
      group by o.reserved_voucher_id having bool_or(o.user_id=p_account or lower(o.user_email)=lower(p_email))
        or count(*)+v.quota_used>=v.quota_total)
    and (v.quota_total is null or v.quota_used < v.quota_total)
    and (not v.once_per_user or not exists (
      select 1 from public.promo_voucher_redemptions r where r.voucher_id=v.id and
        (r.user_id=p_account or lower(trim(r.user_email))=nullif(lower(trim(p_email)), ''))
    ))
  order by v.popup_priority desc,v.expires_at nulls last,v.id
$$;

create function public.reserve_voucher_order(
  p_id uuid,p_version timestamptz,p_invoice text,p_account uuid,p_email text,
  p_product text,p_original integer,p_sale integer,p_final integer,p_minutes integer,p_manual boolean
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  v public.promo_vouchers%rowtype;
  prior public.subscription_orders%rowtype;
  channel text := case when p_manual then 'manual' else 'duitku' end;
  email_key text := lower(trim(p_email));
  at_time timestamptz;
  deadline timestamptz;
  discount integer;
  extra integer := case when p_manual then floor(random()*900)::int+100 else 0 end;
begin
  if p_account is null or nullif(email_key,'') is null or p_final<10000 or p_original<p_sale
    or p_minutes not between 1 and 1440 or p_product not in
    ('pro_monthly','pro_yearly','studio_monthly','studio_yearly','topup_100','topup_300')
  then return jsonb_build_object('error','INVALID_ORDER'); end if;

  -- Serialize availability and the insert for the same voucher, never the HTTP request.
  select * into v from public.promo_vouchers where id=p_id for update;
  if not found then return jsonb_build_object('error','UNAVAILABLE'); end if;
  at_time := clock_timestamp();
  select * into prior from public.subscription_orders
    where reserved_voucher_id=p_id and voucher_state='held' and voucher_hold_until>at_time
      and (user_id=p_account or lower(user_email)=email_key) limit 1;
  if found then
    if prior.user_id=p_account and prior.voucher_channel=channel and prior.product_key=p_product
       and prior.amount=p_final and prior.voucher_deadline>at_time and
       (p_manual or prior.payment_url is not null) then
      return jsonb_build_object('ok',true,'resume',true,'invoice',prior.invoice_number,
        'deadline',prior.voucher_deadline,'extra',prior.unique_code,'url',prior.payment_url);
    end if;
    return jsonb_build_object('error','PENDING','deadline',prior.voucher_hold_until);
  end if;
  if v.updated_at is distinct from p_version or not v.is_active or v.starts_at>at_time
     or v.expires_at<=at_time or p_sale<v.min_order_amount
     or not (v.applicable_products && array['all',p_product])
     or (not v.allow_stacking_with_promo and p_sale<p_original)
  then return jsonb_build_object('error','UNAVAILABLE'); end if;
  discount := case when v.discount_type='fixed' then v.discount_value
    else least(floor(p_sale::numeric*v.discount_value/100)::integer,v.max_discount_amount) end;
  if p_final<>greatest(10000,p_sale-discount) or p_final>=p_sale then
    return jsonb_build_object('error','PRICE_CHANGED');
  end if;
  if v.once_per_user and exists (select 1 from public.promo_voucher_redemptions
      where voucher_id=p_id and (user_id=p_account or lower(trim(user_email))=email_key))
    then return jsonb_build_object('error','ALREADY_USED'); end if;
  if v.quota_total is not null and v.quota_used + (select count(*) from public.subscription_orders
      where reserved_voucher_id=p_id and voucher_state='held' and voucher_hold_until>at_time)>=v.quota_total
    then return jsonb_build_object('error','FULL'); end if;
  deadline := at_time + make_interval(mins=>p_minutes);
  insert into public.subscription_orders(invoice_number,user_id,user_email,plan_tier,billing_cycle,
    amount,unique_code,total_amount,payment_method,status,voucher_code,original_amount,discount_amount,
    product_key,reserved_voucher_id,voucher_channel,voucher_deadline,voucher_hold_until,voucher_state)
  values(p_invoice,p_account,email_key,case when p_product like 'studio_%' then 'studio' else 'pro' end,
    case when p_product like '%yearly' then 'yearly' else 'monthly' end,p_final,extra,p_final+extra,
    channel,'pending',v.code,p_original,p_original-p_final,p_product,v.id,channel,deadline,
    deadline + case when p_manual then interval '1 hour' else interval '5 minutes' end,'held');
  return jsonb_build_object('ok',true,'invoice',p_invoice,'deadline',deadline,'extra',extra);
end $$;
revoke all on function public.reserve_voucher_order(uuid,timestamptz,text,uuid,text,text,integer,integer,integer,integer,boolean) from public,anon,authenticated;
grant execute on function public.reserve_voucher_order(uuid,timestamptz,text,uuid,text,text,integer,integer,integer,integer,boolean) to service_role;

-- Preserve all existing reservations if an administrator lowers the cap.
create function public.protect_reserved_quota() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.quota_total is not null and new.quota_total < old.quota_used + (
    select count(*) from public.subscription_orders where reserved_voucher_id=old.id
    and voucher_state='held' and voucher_hold_until>clock_timestamp()
  ) then raise exception 'Kuota lebih kecil dari jumlah terpakai dan reservasi aktif.'; end if;
  return new;
end $$;
revoke execute on function public.protect_reserved_quota() from public,anon,authenticated;
create trigger protect_reserved_quota before update of quota_total on public.promo_vouchers
  for each row execute function public.protect_reserved_quota();

-- Only verified callbacks or an explicit admin confirmation call this RPC.
-- A successful manual confirmation records the transfer; the usual manual
-- activation process still grants the plan/credits.
create function public.settle_voucher_order(p_invoice text,p_amount integer,p_manual boolean,
  p_reference text default null,p_method text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  o public.subscription_orders%rowtype;
  v public.promo_vouchers%rowtype;
  result jsonb;
  bonus integer := 0;
  needs_review boolean;
begin
  select * into o from public.subscription_orders where invoice_number=p_invoice for update;
  if not found or o.reserved_voucher_id is null or p_amount is distinct from o.total_amount
    or o.voucher_channel is distinct from (case when p_manual then 'manual' else 'duitku' end)
    then return jsonb_build_object('ok',false,'error','ORDER_MISMATCH'); end if;
  if o.voucher_state in ('redeemed','review') then
    return jsonb_build_object('ok',true,'duplicate',true,'state',o.voucher_state);
  end if;
  if o.voucher_state<>'held' or o.status<>'pending' then
    return jsonb_build_object('ok',false,'error','ORDER_CLOSED'); end if;
  select * into strict v from public.promo_vouchers where id=o.reserved_voucher_id for update;
  -- Honor delayed, confirmed payments without taking another buyer's live slot.
  needs_review := (v.quota_total is not null and v.quota_used + (
    select count(*) from public.subscription_orders h where h.reserved_voucher_id=v.id
      and h.invoice_number<>p_invoice and h.voucher_state='held' and h.voucher_hold_until>clock_timestamp()
    )>=v.quota_total) or (v.once_per_user and exists (
    select 1 from public.promo_voucher_redemptions r where r.voucher_id=v.id
      and (r.user_id=o.user_id or lower(trim(r.user_email))=o.user_email)));
  if not p_manual then
    perform 1 from public.profiles where id=o.user_id for update;
    if not found then raise exception 'Account missing'; end if;
    if o.product_key in ('topup_100','topup_300') then
      bonus := case when o.product_key='topup_100' then 100 else 300 end;
    else
      result := public.activate_subscription_from_payment(p_invoice,p_reference,p_amount,p_method);
      if (result->>'success')::boolean is not true then raise exception 'Subscription activation failed'; end if;
      if o.plan_tier='studio' then
        update public.profiles set plan_tier='studio',monthly_credits_allowance=1000 where id=o.user_id;
        bonus := case when o.billing_cycle='yearly' then 7800 else 650 end;
      end if;
    end if;
    if bonus>0 then
      result := public.grant_user_credits(o.user_id,bonus,'Duitku '||o.product_key||' '||p_invoice);
      if (result->>'success')::boolean is not true then raise exception 'Credit allocation failed'; end if;
    end if;
  end if;
  insert into public.promo_voucher_redemptions(voucher_id,voucher_code,invoice_number,user_id,user_email,
    product_key,original_amount,discount_amount,final_amount)
  values(v.id,o.voucher_code,p_invoice,o.user_id,o.user_email,o.product_key,o.original_amount,o.discount_amount,o.amount);
  if not needs_review then
    update public.promo_vouchers set quota_used=quota_used+1,updated_at=now() where id=v.id;
  end if;
  update public.subscription_orders set status=case when p_manual then 'verified' else 'paid' end,
    voucher_state=case when needs_review then 'review' else 'redeemed' end,
    duitku_reference=coalesce(p_reference,duitku_reference),updated_at=now()
    where invoice_number=p_invoice;
  return jsonb_build_object('ok',true,'state',case when needs_review then 'review' else 'redeemed' end);
end $$;
revoke all on function public.settle_voucher_order(text,integer,boolean,text,text) from public,anon,authenticated;
grant execute on function public.settle_voucher_order(text,integer,boolean,text,text) to service_role;
