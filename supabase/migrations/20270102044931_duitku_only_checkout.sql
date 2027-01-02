-- Keep the RPC argument for older deployments, but reject discontinued requests
-- before touching customer accounts, voucher availability or payment records.
create or replace function public.reserve_voucher_order(
  p_id uuid,p_version timestamptz,p_invoice text,p_account uuid,p_email text,
  p_product text,p_original integer,p_sale integer,p_final integer,p_minutes integer,p_manual boolean default false
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  v public.promo_vouchers%rowtype;
  prior public.subscription_orders%rowtype;
  email_key text := lower(trim(p_email));
  at_time timestamptz;
  deadline timestamptz;
  discount integer;
begin
  if p_manual is distinct from false then
    return jsonb_build_object('ok',false,'error','PAYMENT_METHOD_RETIRED');
  end if;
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
    if prior.user_id=p_account and prior.voucher_channel='duitku' and prior.product_key=p_product
       and prior.amount=p_final and prior.voucher_deadline>at_time and
       prior.payment_url is not null then
      return jsonb_build_object('ok',true,'resume',true,'invoice',prior.invoice_number,
        'deadline',prior.voucher_deadline,'url',prior.payment_url);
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
    case when p_product like '%yearly' then 'yearly' else 'monthly' end,p_final,0,p_final,
    'duitku','pending',v.code,p_original,p_original-p_final,p_product,v.id,'duitku',deadline,
    deadline + interval '5 minutes','held');
  return jsonb_build_object('ok',true,'invoice',p_invoice,'deadline',deadline);
end $$;
revoke all on function public.reserve_voucher_order(uuid,timestamptz,text,uuid,text,text,integer,integer,integer,integer,boolean) from public,anon,authenticated;
grant execute on function public.reserve_voucher_order(uuid,timestamptz,text,uuid,text,text,integer,integer,integer,integer,boolean) to service_role;

create or replace function public.settle_voucher_order(p_invoice text,p_amount integer,p_manual boolean default false,
  p_reference text default null,p_method text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  o public.subscription_orders%rowtype;
  v public.promo_vouchers%rowtype;
  result jsonb;
  bonus integer := 0;
  needs_review boolean;
begin
  if p_manual is distinct from false then
    return jsonb_build_object('ok',false,'error','PAYMENT_METHOD_RETIRED');
  end if;
  select * into o from public.subscription_orders where invoice_number=p_invoice for update;
  if not found or o.reserved_voucher_id is null or p_amount is distinct from o.total_amount
    or o.voucher_channel is distinct from 'duitku'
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
  insert into public.promo_voucher_redemptions(voucher_id,voucher_code,invoice_number,user_id,user_email,
    product_key,original_amount,discount_amount,final_amount)
  values(v.id,o.voucher_code,p_invoice,o.user_id,o.user_email,o.product_key,o.original_amount,o.discount_amount,o.amount);
  if not needs_review then
    update public.promo_vouchers set quota_used=quota_used+1,updated_at=now() where id=v.id;
  end if;
  update public.subscription_orders set status='paid',
    voucher_state=case when needs_review then 'review' else 'redeemed' end,
    duitku_reference=coalesce(p_reference,duitku_reference),updated_at=now()
    where invoice_number=p_invoice;
  return jsonb_build_object('ok',true,'state',case when needs_review then 'review' else 'redeemed' end);
end $$;
revoke all on function public.settle_voucher_order(text,integer,boolean,text,text) from public,anon,authenticated;
grant execute on function public.settle_voucher_order(text,integer,boolean,text,text) to service_role;

-- Preserve prior transaction records. A live reservation must be reconciled first.
alter table public.subscription_orders
  drop constraint if exists subscription_orders_voucher_channel_check,
  add constraint subscription_orders_voucher_channel_check
    check (voucher_channel = 'duitku') not valid;
do $$
begin
  if exists (select 1 from public.subscription_orders
    where voucher_channel <> 'duitku' and status='pending' and voucher_hold_until>now())
  then raise exception 'Outstanding reservation requires review'; end if;
  if not exists (select 1 from public.subscription_orders where voucher_channel <> 'duitku') then
    alter table public.subscription_orders validate constraint subscription_orders_voucher_channel_check;
  end if;
end $$;

delete from public.system_settings where key='payment_accounts';
update public.system_settings set value=value-'adminWhatsApp', updated_at=now()
  where key='pricing_config' and value ? 'adminWhatsApp';

-- Update the legacy payment FAQ in place without overwriting other support settings.
update public.system_settings as s
set value=jsonb_set(s.value,'{faqs}',(
  select jsonb_agg(case when item->>'id'='faq-5' and item->>'answer' ~* 'transfer|whatsapp|qris'
    then item || jsonb_build_object(
      'question','Bagaimana cara membayar paket dan isi ulang kredit?',
      'answer','Pembayaran diproses melalui Duitku. Pilih metode yang tersedia di halaman Duitku. Paket atau kredit aktif setelah pembayaran terverifikasi.')
    else item end order by ord)
  from jsonb_array_elements(s.value->'faqs') with ordinality as f(item,ord)
)), updated_at=now()
where key='support_config' and jsonb_typeof(value->'faqs')='array'
  and value->'faqs' @> '[{"id":"faq-5"}]'::jsonb;
notify pgrst, 'reload schema';
