-- SECURITY DEFINER changes current_user to the function owner. Never use it
-- to decide whether the caller is an administrator.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := auth.uid();
  caller_role text := pg_catalog.current_setting('role', true);
BEGIN
  -- PostgREST sets the caller's role before entering the definer function.
  -- Keep direct database administration and service-role operations working.
  IF caller_role = 'service_role'
     OR (caller_role = 'none' AND session_user IN ('postgres', 'supabase_admin', 'service_role')) THEN
    RETURN true;
  END IF;

  IF caller_id IS NULL THEN
    RETURN false;
  END IF;

  IF EXISTS (SELECT 1 FROM public.admin_users WHERE id = caller_id) THEN
    RETURN true;
  END IF;

  -- Preserve the existing owner fallback, but only for a confirmed identity.
  RETURN EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = caller_id
      AND email_confirmed_at IS NOT NULL
      AND pg_catalog.lower(pg_catalog.btrim(email)) = 'afrizalfirdaus277@gmail.com'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
