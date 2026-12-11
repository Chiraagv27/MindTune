-- Keep public.personal_info.email aligned with auth.users.email when the address changes
-- (for example after the user confirms a new email). INSERT-only triggers miss this case.
--
-- Renamed from 20250404120000. That version was never applied, and it is older than
-- versions already recorded on the hosted database, so db push without --include-all
-- would refuse it.

create or replace function public.sync_personal_info_email_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.personal_info
  set email = new.email
  where id = new.id;
  return new;
end;
$$;

revoke all on function public.sync_personal_info_email_from_auth() from public, anon, authenticated;
grant execute on function public.sync_personal_info_email_from_auth() to supabase_auth_admin, service_role;

drop trigger if exists on_auth_user_email_updated_personal_info on auth.users;

create trigger on_auth_user_email_updated_personal_info
  after update of email on auth.users
  for each row
  when (new.email is distinct from old.email)
  execute function public.sync_personal_info_email_from_auth();
