-- Read-only export of legacy prompt overrides for the category system-prompt migration.
-- Run in the Supabase SQL Editor for project uoxoljiucezwdpqfnuga.
-- Copy the single JSON result into ./overrides.json at the repository root.
-- This query does not modify or delete any database data.

select jsonb_pretty(value) as overrides_json
from public.system_settings
where key = 'prompt_engine_overrides';
