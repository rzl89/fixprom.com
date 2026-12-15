-- Remove the four legacy global prompt engines and the legacy global system prompt.
-- Before deletion, archive the exact live values in the private schema and verify that
-- every category override has already been copied byte-for-byte to category_prompt_overrides.
BEGIN;

CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.fixprom_prompt_migration_backup (
  backup_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  repo_branch text NOT NULL,
  source_commit text NOT NULL,
  payload jsonb NOT NULL
);

REVOKE ALL PRIVILEGES ON TABLE private.fixprom_prompt_migration_backup FROM PUBLIC, anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE private.fixprom_prompt_migration_backup TO service_role;

INSERT INTO private.fixprom_prompt_migration_backup (
  backup_id,
  repo_branch,
  source_commit,
  payload
)
VALUES (
  'remove-global-engines-20261215',
  'refactor/remove-global-engines',
  '9dfb7154f512d205658b8dc2aacd268fd8d8e4e1',
  jsonb_build_object(
    'prompt_engine_overrides',
      (SELECT value FROM public.system_settings WHERE key = 'prompt_engine_overrides'),
    'system_prompt_override',
      (SELECT value FROM public.system_settings WHERE key = 'system_prompt_override'),
    'category_prompt_overrides',
      (SELECT value FROM public.system_settings WHERE key = 'category_prompt_overrides')
  )
)
WHERE EXISTS (
  SELECT 1
  FROM public.system_settings
  WHERE key IN ('prompt_engine_overrides', 'system_prompt_override')
)
ON CONFLICT (backup_id) DO NOTHING;

DO $verify$
DECLARE
  legacy_engines jsonb;
  legacy_system_prompt jsonb;
  category_overrides jsonb;
  archived_payload jsonb;
BEGIN
  SELECT value INTO legacy_engines
  FROM public.system_settings
  WHERE key = 'prompt_engine_overrides';

  SELECT value INTO legacy_system_prompt
  FROM public.system_settings
  WHERE key = 'system_prompt_override';

  SELECT value INTO category_overrides
  FROM public.system_settings
  WHERE key = 'category_prompt_overrides';

  SELECT payload INTO archived_payload
  FROM private.fixprom_prompt_migration_backup
  WHERE backup_id = 'remove-global-engines-final-20261215';

  IF legacy_engines IS NOT NULL OR legacy_system_prompt IS NOT NULL THEN
    IF archived_payload IS NULL
       OR archived_payload->'prompt_engine_overrides' IS DISTINCT FROM legacy_engines
       OR archived_payload->'system_prompt_override' IS DISTINCT FROM legacy_system_prompt THEN
      RAISE EXCEPTION 'Legacy global prompt backup verification failed; no prompt settings were deleted.';
    END IF;
  END IF;

  IF legacy_engines IS NOT NULL THEN
    IF category_overrides IS NULL THEN
      RAISE EXCEPTION 'category_prompt_overrides is missing; legacy prompt settings were preserved.';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM jsonb_each(COALESCE(legacy_engines->'categories', '{}'::jsonb)) AS old_override(category_id, override_value)
      WHERE category_overrides->'categories'->old_override.category_id IS DISTINCT FROM old_override.override_value
    ) THEN
      RAISE EXCEPTION 'One or more category overrides were not migrated identically; legacy prompt settings were preserved.';
    END IF;
  END IF;
END;
$verify$;

DELETE FROM public.system_settings
WHERE key IN ('prompt_engine_overrides', 'system_prompt_override');

COMMIT;
