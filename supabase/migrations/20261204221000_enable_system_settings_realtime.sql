-- Enable Supabase Realtime replication on public.system_settings and public.contact_messages
-- so any Admin Panel change broadcasts immediately to all active Fixprom web sessions.

ALTER TABLE public.system_settings REPLICA IDENTITY FULL;
ALTER TABLE public.contact_messages REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'system_settings'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.system_settings;
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'contact_messages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.contact_messages;
    END IF;
  END IF;
END
$$;
