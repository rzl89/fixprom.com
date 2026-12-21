-- Short-lived authorizations. No ledger entry until a successful render.
create table public.storyboard_reservations (
  action_id text primary key check (action_id ~ '^[0-9a-f]{24}$'),
  user_id uuid not null references public.profiles(id) on delete cascade,
  state text not null check (state in ('held','rendering','paid','released')),
  expires_at timestamptz not null,
  category_id text
);
create index storyboard_reservations_user on public.storyboard_reservations(user_id, expires_at);
alter table public.storyboard_reservations enable row level security;
revoke all on public.storyboard_reservations from public, anon, authenticated;
grant select,insert,update,delete on public.storyboard_reservations to service_role;

create function public.storyboard_reservation(p_user uuid,p_action text,p_step text,p_category text default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  bal integer;
  held integer;
  ticket public.storyboard_reservations%rowtype;
begin
  select credits_balance into bal from public.profiles where id=p_user for update;
  if not found then return jsonb_build_object('ok',false); end if;
  if p_step='hold' then
    delete from public.storyboard_reservations where user_id=p_user and expires_at < now()-interval '1 day';
    select count(*) into held from public.storyboard_reservations
      where user_id=p_user and state in ('held','rendering') and expires_at>now();
    if bal < 15*(held+1) then return jsonb_build_object('ok',false,'balance',bal); end if;
    insert into public.storyboard_reservations(action_id,user_id,state,expires_at,category_id)
    values (p_action,p_user,'held',now()+interval '4 minutes',p_category);
  else
    select * into ticket from public.storyboard_reservations
      where user_id=p_user and action_id=p_action for update;
    if not found or ticket.expires_at<=now() then return jsonb_build_object('ok',false,'balance',bal); end if;
    if p_step='start' and ticket.state='held' and bal>=15 then
      update public.storyboard_reservations set state='rendering',expires_at=now()+interval '6 minutes' where action_id=p_action;
    elsif p_step='release' and ticket.state in ('held','rendering') then
      update public.storyboard_reservations set state='released' where action_id=p_action;
    elsif p_step='finish' and ticket.state='rendering' then
      if bal<15 then
        update public.storyboard_reservations set state='released' where action_id=p_action;
        return jsonb_build_object('ok',false,'balance',bal);
      end if;
      update public.profiles set credits_balance=credits_balance-15,updated_at=now()
        where id=p_user returning credits_balance into bal;
      insert into public.credit_transactions(user_id,amount,balance_after,action_type,description,metadata)
      values (p_user,-15,bal,'develop_story','Storyboard dan gambar',
        jsonb_build_object('usage_action_id',p_action,'usage_category',ticket.category_id,'bundledImageRender',true));
      update public.storyboard_reservations set state='paid' where action_id=p_action;
    else
      return jsonb_build_object('ok',false,'balance',bal);
    end if;
  end if;
  return jsonb_build_object('ok',true,'balance',bal);
end;
$$;
revoke all on function public.storyboard_reservation(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.storyboard_reservation(uuid,text,text,text) to service_role;
