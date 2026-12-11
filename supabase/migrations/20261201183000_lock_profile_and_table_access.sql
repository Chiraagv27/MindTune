-- Applied to the live database as lock_profile_and_table_access.
-- Profiles, saved prompts, and personal info are readable only by their owner.

alter table public.pp_user_profiles enable row level security;

drop policy if exists pp_user_profiles_select_all on public.pp_user_profiles;
drop policy if exists pp_user_profiles_insert_all on public.pp_user_profiles;
drop policy if exists pp_user_profiles_update_all on public.pp_user_profiles;
drop policy if exists "own profile read" on public.pp_user_profiles;
drop policy if exists "own profile insert" on public.pp_user_profiles;
drop policy if exists "own profile update" on public.pp_user_profiles;
drop policy if exists "own profile delete" on public.pp_user_profiles;

create policy "own profile read"
  on public.pp_user_profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "own profile insert"
  on public.pp_user_profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "own profile update"
  on public.pp_user_profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "own profile delete"
  on public.pp_user_profiles
  for delete
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can view their own personal info" on public.personal_info;
drop policy if exists "Users can update their own personal info" on public.personal_info;
drop policy if exists "Users can delete their own personal info" on public.personal_info;

create policy "Users can view their own personal info"
  on public.personal_info
  for select
  to authenticated
  using (auth.uid() = id);

create policy "Users can update their own personal info"
  on public.personal_info
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete their own personal info"
  on public.personal_info
  for delete
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Allow anon update own session" on public.optimization_logs;
drop policy if exists "Allow anon insert" on public.optimization_logs;
drop policy if exists "Allow anon update" on public.optimization_logs;

revoke all on table public.pp_user_profiles from anon, authenticated;
revoke all on table public.pp_saved_prompts from anon, authenticated;
revoke all on table public.personal_info from anon, authenticated;
revoke all on table public.optimization_logs from anon, authenticated;
revoke all on table public.optimization_qa from anon, authenticated;
revoke all on table public.pp_users from anon, authenticated;

grant select, insert, update, delete on table public.pp_user_profiles to authenticated;
grant select, insert, delete on table public.pp_saved_prompts to authenticated;
grant select, update, delete on table public.personal_info to authenticated;
grant select, delete on table public.optimization_logs to authenticated;

revoke all on function public.assign_unique_robot() from public, anon, authenticated;
revoke all on function public.delete_auth_user_on_personal_info_delete() from public, anon, authenticated;
revoke all on function public.handle_new_user_personal_info() from public, anon, authenticated;
revoke all on function public.pp_handle_new_auth_user() from public, anon, authenticated;

grant execute on function public.assign_unique_robot() to supabase_auth_admin, service_role;
grant execute on function public.delete_auth_user_on_personal_info_delete() to supabase_auth_admin, service_role;
grant execute on function public.handle_new_user_personal_info() to supabase_auth_admin, service_role;
grant execute on function public.pp_handle_new_auth_user() to supabase_auth_admin, service_role;

-- The hosted database has this helper. It was never defined in this repo, so a
-- from-scratch replay cannot revoke a function that does not exist.
do $$
begin
  if to_regprocedure('public.pp_handle_new_pp_user_profile()') is not null then
    revoke all on function public.pp_handle_new_pp_user_profile() from public, anon, authenticated;
    grant execute on function public.pp_handle_new_pp_user_profile() to supabase_auth_admin, service_role;
  end if;
end;
$$;

alter function public.handle_new_user_personal_info() set search_path = public;
alter function public.delete_auth_user_on_personal_info_delete() set search_path = public;
