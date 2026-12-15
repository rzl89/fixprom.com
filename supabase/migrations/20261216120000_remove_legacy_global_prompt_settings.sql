-- Preserve a guarded rollback snapshot, then remove the obsolete global prompt settings.
-- The 31 category defaults live in code; category overrides remain in category_prompt_overrides.
BEGIN;

CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.fixprom_prompt_migration_backup (
  backup_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  repo_branch text NOT NULL,
  source_commit text NOT NULL,
  payload jsonb NOT NULL
);

REVOKE ALL ON TABLE private.fixprom_prompt_migration_backup FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  old_engine_settings jsonb;
  old_global_system_prompt jsonb;
  new_category_settings jsonb;
  verified_backup jsonb;
BEGIN
  SELECT value INTO old_engine_settings
  FROM public.system_settings
  WHERE key = 'prompt_engine_overrides';

  SELECT value INTO old_global_system_prompt
  FROM public.system_settings
  WHERE key = 'system_prompt_override';

  SELECT value INTO new_category_settings
  FROM public.system_settings
  WHERE key = 'category_prompt_overrides';

  -- No global settings on a clean installation means there is nothing to preserve or delete.
  IF old_engine_settings IS NULL AND old_global_system_prompt IS NULL THEN
    RETURN;
  END IF;

  -- Preserve the exact production values if a prior backup has not already been created.
  INSERT INTO private.fixprom_prompt_migration_backup (
    backup_id, repo_branch, source_commit, payload
  )
  VALUES (
    'remove-global-engines-20261215',
    'refactor/remove-global-engines',
    '4f11e85fefcb557bf2eb84cdb15933ef8ae4fe86',
    jsonb_strip_nulls(jsonb_build_object(
      'prompt_engine_overrides', old_engine_settings,
      'system_prompt_override', old_global_system_prompt,
      'category_prompt_overrides', new_category_settings
    ))
  )
  ON CONFLICT (backup_id) DO NOTHING;

  SELECT payload INTO verified_backup
  FROM private.fixprom_prompt_migration_backup
  WHERE backup_id = 'remove-global-engines-20261215';

  IF verified_backup IS NULL THEN
    RAISE EXCEPTION 'Legacy prompt settings backup is missing; refusing to delete settings.';
  END IF;

  IF old_engine_settings IS NOT NULL
     AND verified_backup->'prompt_engine_overrides' IS DISTINCT FROM old_engine_settings THEN
    RAISE EXCEPTION 'Global engine settings do not match the verified backup; refusing to delete settings.';
  END IF;

  IF old_global_system_prompt IS NOT NULL
     AND verified_backup->'system_prompt_override' IS DISTINCT FROM old_global_system_prompt THEN
    RAISE EXCEPTION 'Global System Prompt does not match the verified backup; refusing to delete settings.';
  END IF;

  -- Category overrides must already be copied exactly before the old container can be removed.
  IF old_engine_settings IS NOT NULL
     AND COALESCE(old_engine_settings->'categories', '{}'::jsonb)
         IS DISTINCT FROM COALESCE(new_category_settings->'categories', '{}'::jsonb) THEN
    RAISE EXCEPTION 'Category overrides are not identical in category_prompt_overrides; refusing to delete settings.';
  END IF;

  DELETE FROM public.system_settings
  WHERE key IN ('prompt_engine_overrides', 'system_prompt_override');
END
$$;

COMMIT;
