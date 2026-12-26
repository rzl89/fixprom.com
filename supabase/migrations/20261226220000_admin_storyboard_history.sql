-- Keep the list lightweight. The full storyboard is read only when opening one project.
alter table public.projects add column if not exists data jsonb;
alter table public.projects add column if not exists storyboard_snapshot jsonb;

create or replace function public.can_archive_storyboards()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u join public.admin_users a
      on a.id = u.id or (u.email_confirmed_at is not null and lower(a.email) = lower(u.email))
    where u.id = auth.uid()
  );
$$;
revoke all on function public.can_archive_storyboards() from public, anon;
grant execute on function public.can_archive_storyboards() to authenticated;

-- Existing owner RLS still applies. Reject a new full snapshot from non-admin clients.
create or replace function public.check_storyboard_snapshot()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.storyboard_snapshot is not null and
     (tg_op = 'INSERT' or new.storyboard_snapshot is distinct from old.storyboard_snapshot) then
    if new.user_id is distinct from auth.uid() or not public.can_archive_storyboards() then
      raise exception 'Storyboard archive unavailable' using errcode = '42501';
    end if;
    if new.storyboard_snapshot->>'id' is distinct from new.id::text
       or new.storyboard_snapshot->>'userId' is distinct from new.user_id::text then
      raise exception 'Invalid storyboard owner or project';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.check_storyboard_snapshot() from public, anon, authenticated;
create trigger check_storyboard_snapshot before insert or update of storyboard_snapshot
on public.projects for each row execute function public.check_storyboard_snapshot();
