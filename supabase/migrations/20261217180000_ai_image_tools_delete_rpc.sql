-- Permanent AI Image Tools deletion through the PostgREST-exposed public schema.
-- PostgREST cannot call private.* directly ("Invalid schema: private"), so the API calls
-- public.admin_permanently_delete_ai_image_tool. That wrapper is executable only by service_role
-- and delegates to the private implementation. Permanent deletion requires the tool to be in Trash.

create schema if not exists private;
grant usage on schema private to service_role;

create or replace function private.admin_permanently_delete_ai_image_tool(
  p_tool_id text,
  p_actor_user_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_tool public.ai_image_tool_registry%rowtype;
  v_deleted_prompt_copies integer := 0;
  v_now timestamptz := pg_catalog.now();
begin
  if p_tool_id is null or pg_catalog.char_length(pg_catalog.btrim(p_tool_id)) = 0 then
    raise exception using errcode = '22023', message = 'ID AI Image Tool tidak valid.';
  end if;
  if p_actor_user_id is null or pg_catalog.lower(coalesce(p_actor_role, '')) <> 'superadmin' then
    raise exception using errcode = '42501', message = 'Hanya Super Admin terverifikasi yang dapat menghapus permanen.';
  end if;
  select * into v_tool from public.ai_image_tool_registry where tool_id = pg_catalog.btrim(p_tool_id) for update;
  if not found then raise exception using errcode = 'P0002', message = 'AI Image Tool tidak ditemukan.'; end if;
  if v_tool.is_protected then raise exception using errcode = '42501', message = 'Studio sistem yang dilindungi tidak dapat dihapus permanen.'; end if;
  if v_tool.status = 'permanently_deleted' then raise exception using errcode = '55000', message = 'AI Image Tool sudah dihapus permanen.'; end if;
  if v_tool.status <> 'trash' then raise exception using errcode = '55000', message = 'Pindahkan tool ke Trash sebelum menghapus permanen.'; end if;

  delete from public.ai_image_tool_prompt_copies where tool_id = v_tool.tool_id;
  get diagnostics v_deleted_prompt_copies = row_count;

  update public.ai_image_tool_registry
     set status = 'permanently_deleted', metadata = '{}'::jsonb,
         deleted_at = v_now, deleted_by = p_actor_user_id, updated_at = v_now, updated_by = p_actor_user_id
   where tool_id = v_tool.tool_id and status = 'trash' and is_protected = false;
  if not found then raise exception using errcode = '40001', message = 'Status AI Image Tool berubah; penghapusan dibatalkan.'; end if;

  insert into public.ai_image_tool_audit_log (tool_id, tool_name, action, actor_user_id, actor_email, actor_role, details, created_at)
  values (v_tool.tool_id, v_tool.tool_name, 'permanent_delete', p_actor_user_id, p_actor_email, p_actor_role,
    pg_catalog.jsonb_build_object('previousStatus', v_tool.status, 'newStatus', 'permanently_deleted',
      'deletedPromptCopyRows', v_deleted_prompt_copies, 'registryTombstoneKept', true,
      'auditAndCreditLedgerPreserved', true, 'staticSourceAndPreviewAssetsRetained', true), v_now);

  return pg_catalog.jsonb_build_object('success', true, 'toolId', v_tool.tool_id, 'toolName', v_tool.tool_name,
    'status', 'permanently_deleted', 'deletedPromptCopyRows', v_deleted_prompt_copies, 'registryTombstoneKept', true);
end;
$function$;

revoke all on function private.admin_permanently_delete_ai_image_tool(text, uuid, text, text) from public, anon, authenticated;
grant execute on function private.admin_permanently_delete_ai_image_tool(text, uuid, text, text) to service_role;

create or replace function public.admin_permanently_delete_ai_image_tool(
  p_tool_id text,
  p_actor_user_id uuid,
  p_actor_email text,
  p_actor_role text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.admin_permanently_delete_ai_image_tool(p_tool_id, p_actor_user_id, p_actor_email, p_actor_role);
$function$;

revoke all on function public.admin_permanently_delete_ai_image_tool(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_permanently_delete_ai_image_tool(text, uuid, text, text) to service_role;

-- Make the new RPC visible to PostgREST immediately after the migration is applied.
notify pgrst, 'reload schema';
