BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;

INSERT INTO public.admin_users (id, email, role)
VALUES ('00000000-0000-0000-0000-000000000011', 'admin-fixture@example.invalid', 'admin');

CREATE TABLE public._admin_authorization_test (id integer PRIMARY KEY);
INSERT INTO public._admin_authorization_test VALUES (1);
ALTER TABLE public._admin_authorization_test ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public._admin_authorization_test TO authenticated, anon;
CREATE POLICY admin_only ON public._admin_authorization_test
  FOR SELECT TO authenticated, anon USING (public.is_admin());

-- Capture results as each actual caller and assert them as the test owner.
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM pg_catalog.set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000012', true);
  PERFORM pg_catalog.set_config('request.jwt.claims', '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000012"}', true);
  PERFORM pg_catalog.set_config('test_auth.user_admin', public.is_admin()::text, true);
  PERFORM pg_catalog.set_config('test_auth.user_rows', (SELECT count(*)::text FROM public._admin_authorization_test), true);
  PERFORM pg_catalog.set_config('test_auth.caller_role', pg_catalog.current_setting('role'), true);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000011', true);
  PERFORM pg_catalog.set_config('request.jwt.claims', '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000011"}', true);
  PERFORM pg_catalog.set_config('test_auth.admin', public.is_admin()::text, true);
  PERFORM pg_catalog.set_config('test_auth.admin_rows', (SELECT count(*)::text FROM public._admin_authorization_test), true);
END $$;

SET LOCAL ROLE anon;
DO $$ BEGIN
  PERFORM pg_catalog.set_config('request.jwt.claim.sub', '', true);
  PERFORM pg_catalog.set_config('request.jwt.claims', '{"role":"anon"}', true);
  PERFORM pg_catalog.set_config('test_auth.anon', public.is_admin()::text, true);
  PERFORM pg_catalog.set_config('test_auth.anon_rows', (SELECT count(*)::text FROM public._admin_authorization_test), true);
END $$;

SET LOCAL ROLE service_role;
DO $$ BEGIN
  PERFORM pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  PERFORM pg_catalog.set_config('test_auth.service', public.is_admin()::text, true);
END $$;

RESET ROLE;
DO $$
BEGIN
  IF pg_catalog.current_setting('test_auth.user_admin') IS DISTINCT FROM 'false'
     OR pg_catalog.current_setting('test_auth.user_rows') IS DISTINCT FROM '0'
     OR pg_catalog.current_setting('test_auth.caller_role') IS DISTINCT FROM 'authenticated'
     OR pg_catalog.current_setting('test_auth.admin') IS DISTINCT FROM 'true'
     OR pg_catalog.current_setting('test_auth.admin_rows') IS DISTINCT FROM '1'
     OR pg_catalog.current_setting('test_auth.anon') IS DISTINCT FROM 'false'
     OR pg_catalog.current_setting('test_auth.anon_rows') IS DISTINCT FROM '0'
     OR pg_catalog.current_setting('test_auth.service') IS DISTINCT FROM 'true'
     OR public.is_admin() IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Admin authorization or RLS assertion failed';
  END IF;
END $$;
ROLLBACK;
