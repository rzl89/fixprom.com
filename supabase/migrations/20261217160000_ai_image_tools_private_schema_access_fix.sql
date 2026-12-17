-- Restore the private schema usage required by the existing Copy Prompt claim flow.
-- The new permanent-delete routine remains executable only by the server service_role.
grant usage on schema private to authenticated, service_role;
revoke all on function private.admin_permanently_delete_ai_image_tool(text, uuid, text, text) from public, anon, authenticated;
grant execute on function private.admin_permanently_delete_ai_image_tool(text, uuid, text, text) to service_role;
