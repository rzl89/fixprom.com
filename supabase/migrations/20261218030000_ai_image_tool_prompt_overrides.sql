-- Admin-managed default prompt overrides for active Nano Banana tools.
-- One row per tool replaces all text blocks for every variation of that tool.
-- Reset deletes the row, so the code-owned prompt becomes the default again.
-- No anon/authenticated access: the server API reads and writes this table with the service role.

create table if not exists public.ai_image_tool_prompt_overrides (
  tool_id text primary key check (char_length(tool_id) between 1 and 160),
  system_prompt text not null check (char_length(system_prompt) between 1 and 20000),
  template_prompt text not null check (char_length(template_prompt) between 1 and 20000),
  reference_prompt text not null check (char_length(reference_prompt) between 1 and 20000),
  final_prompt text not null check (char_length(final_prompt) between 1 and 20000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.ai_image_tool_prompt_overrides enable row level security;
revoke all on table public.ai_image_tool_prompt_overrides from public, anon, authenticated;
grant select, insert, update, delete on table public.ai_image_tool_prompt_overrides to service_role;

comment on table public.ai_image_tool_prompt_overrides is 'Super Admin overrides for Nano Banana tool prompt blocks. Delete a row to reset that tool to its code-owned default.';
