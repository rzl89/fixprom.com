-- Keep category-level System Prompt overrides private from anon/authenticated direct reads.
-- Admin API continues to read and write this setting with service-role access.
BEGIN;

DROP POLICY IF EXISTS "Public read system settings" ON public.system_settings;
DROP POLICY IF EXISTS "Public read non-secret system_settings" ON public.system_settings;

CREATE POLICY "Public read non-secret system_settings" ON public.system_settings
  FOR SELECT TO anon, authenticated
  USING (
    key NOT IN (
      'duitku_config',
      'notification_config',
      'admin_auth_config',
      'system_prompt_override',
      'prompt_engine_overrides',
      'category_prompt_overrides'
    )
  );

COMMIT;
