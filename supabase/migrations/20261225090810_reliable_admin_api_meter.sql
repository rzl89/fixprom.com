-- Fix rejected Gemini rows, and support authenticated admin/cron calls without a user actor.
-- Existing usage and credit ledger rows are preserved. Only the server may write telemetry.
alter table public.openai_usage_calls
  drop constraint openai_usage_calls_source_check,
  add constraint openai_usage_calls_source_check check (
    source in ('admin_primary', 'admin_image', 'admin_gemini', 'server_env', 'server_env_failover')
  ),
  alter column user_id drop not null;

-- An attempt is inserted before dispatch; finish only the result columns of the same row.
-- RLS stays enabled; no privilege is granted to anon or authenticated.
grant update (
  actual_model, image_model, input_tokens, cached_tokens, output_tokens,
  total_tokens, images, status, http_status, duration_ms, request_id
) on public.openai_usage_calls to service_role;
