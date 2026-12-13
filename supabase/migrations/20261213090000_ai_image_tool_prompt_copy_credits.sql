-- One-time copy credits for external AI Image Tool prompts.
-- A user pays once per tool; every subsequent copy of that same tool is free.
-- The privileged debit function lives in a non-API schema; the public RPC is invoker-only.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists public.ai_image_tool_prompt_copies (
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_id text not null check (char_length(tool_id) between 1 and 160),
  tool_name text not null,
  copied_at timestamptz not null default now(),
  primary key (user_id, tool_id)
);

alter table public.ai_image_tool_prompt_copies enable row level security;
revoke all on table public.ai_image_tool_prompt_copies from public, anon, authenticated;
grant select, insert, update, delete on table public.ai_image_tool_prompt_copies to service_role;

create or replace function private.claim_ai_image_tool_prompt_copy_internal(
  p_tool_id text,
  p_tool_name text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, auth
as $$
declare
  caller_uid uuid;
  current_balance integer;
  new_balance integer;
  existing_copy boolean;
begin
  set local row_security = off;
  caller_uid := auth.uid();

  if caller_uid is null then
    return jsonb_build_object('success', false, 'error', 'UNAUTHENTICATED');
  end if;

  if p_tool_id is null
     or char_length(trim(p_tool_id)) < 1
     or char_length(trim(p_tool_id)) > 160
     or p_tool_name is null
     or char_length(trim(p_tool_name)) < 1 then
    return jsonb_build_object('success', false, 'error', 'INVALID_TOOL');
  end if;

  -- Serialize first-copy attempts for this user through the profile row lock.
  select credits_balance
    into current_balance
    from public.profiles
   where id = caller_uid
   for update;

  if current_balance is null then
    return jsonb_build_object('success', false, 'error', 'USER_NOT_FOUND');
  end if;

  select exists (
    select 1
      from public.ai_image_tool_prompt_copies
     where user_id = caller_uid
       and tool_id = trim(p_tool_id)
  ) into existing_copy;

  if existing_copy then
    return jsonb_build_object(
      'success', true,
      'already_copied', true,
      'charged', 0,
      'balance', current_balance
    );
  end if;

  if current_balance < 1 then
    return jsonb_build_object(
      'success', false,
      'error', 'INSUFFICIENT_CREDITS',
      'current_balance', current_balance,
      'required', 1
    );
  end if;

  new_balance := current_balance - 1;

  update public.profiles
     set credits_balance = new_balance,
         updated_at = now()
   where id = caller_uid;

  insert into public.ai_image_tool_prompt_copies (user_id, tool_id, tool_name)
  values (caller_uid, trim(p_tool_id), trim(p_tool_name));

  insert into public.credit_transactions (
    user_id, amount, balance_after, action_type, description, metadata
  ) values (
    caller_uid,
    -1,
    new_balance,
    'copy_ai_image_tool_prompt',
    format('Penggunaan 1 kredit untuk copy prompt tool %s', trim(p_tool_name)),
    jsonb_build_object('tool_id', trim(p_tool_id), 'tool_name', trim(p_tool_name))
  );

  return jsonb_build_object(
    'success', true,
    'already_copied', false,
    'charged', 1,
    'balance', new_balance
  );
end;
$$;

revoke all on function private.claim_ai_image_tool_prompt_copy_internal(text, text) from public, anon;
grant execute on function private.claim_ai_image_tool_prompt_copy_internal(text, text) to authenticated;

create or replace function public.claim_ai_image_tool_prompt_copy(
  p_tool_id text,
  p_tool_name text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.claim_ai_image_tool_prompt_copy_internal(p_tool_id, p_tool_name);
$$;

revoke all on function public.claim_ai_image_tool_prompt_copy(text, text) from public, anon;
grant execute on function public.claim_ai_image_tool_prompt_copy(text, text) to authenticated;
