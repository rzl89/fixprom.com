-- Minimal isolated PostgreSQL fixture for the authorization migration.
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT COALESCE(
    NULLIF(current_setting('request.jwt.claim.sub', true), ''),
    NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
  )::uuid
$$;
CREATE TABLE public.admin_users (id uuid PRIMARY KEY, email text UNIQUE NOT NULL, role text NOT NULL);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
