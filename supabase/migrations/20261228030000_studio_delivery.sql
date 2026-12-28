-- Short-lived delivery buffer. Only authenticated owner-scoped API handlers access it.
create table public.studio_deliveries (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  stage text not null check(stage in ('writing','queued','rendering','ready','pending','error','saved')),
  story jsonb, image jsonb, context jsonb, message text, project_id text,
  episode integer,
  attempts int not null default 0
);
alter table public.studio_deliveries enable row level security;
revoke all on public.studio_deliveries from public, anon, authenticated;
grant select,insert,update,delete on public.studio_deliveries to service_role;
create index studio_deliveries_owner on public.studio_deliveries(user_id,created_at desc);
create unique index studio_deliveries_episode on public.studio_deliveries(user_id,project_id,episode)
  where project_id is not null and stage in ('writing','queued','rendering','pending','ready');
create index studio_deliveries_expiry on public.studio_deliveries(created_at);

-- Persist the image and settle the existing reservation in a single transaction.
create function public.finish_studio_delivery(p_user uuid,p_id uuid,p_action text,p_image jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare ticket public.studio_deliveries%rowtype; receipt jsonb;
begin
  select * into ticket from public.studio_deliveries where id=p_id and user_id=p_user for update;
  if not found or ticket.stage <> 'rendering' or
     split_part(coalesce(ticket.story->>'bundleRenderToken',''),'.',3) <> 'r2-'||p_action or
     coalesce(p_image->>'imageDataUrl','')='' then return jsonb_build_object('ok',false); end if;
  receipt:=public.storyboard_reservation(p_user,p_action,'finish',null);
  if receipt->>'ok'='true' then
    update public.studio_deliveries set image=p_image||jsonb_build_object('newBalance',receipt->'balance','creditsCost',15),
      stage='ready',updated_at=now(),message=null where id=p_id;
  end if;
  return receipt;
end;
$$;
revoke all on function public.finish_studio_delivery(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.finish_studio_delivery(uuid,uuid,text,jsonb) to service_role;
