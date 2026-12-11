-- Same row checks as the policies already on these tables. Wrapping auth.uid()
-- in a scalar subquery makes Postgres evaluate it once per statement (an initplan)
-- instead of once per row.
--
-- personal_info's update policy keeps the email lock from
-- 20261204000000_comprehensive_security_fixes.sql. Recreating the older permissive
-- policy here would OR with that lock and undo it.

drop policy if exists "Users read their saved prompts" on public.pp_saved_prompts;
create policy "Users read their saved prompts"
  on public.pp_saved_prompts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users save their prompts" on public.pp_saved_prompts;
create policy "Users save their prompts"
  on public.pp_saved_prompts
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their saved prompts" on public.pp_saved_prompts;
create policy "Users delete their saved prompts"
  on public.pp_saved_prompts
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists optimization_logs_select_own on public.optimization_logs;
create policy optimization_logs_select_own
  on public.optimization_logs
  for select
  to authenticated
  using (
    user_id is not null
    and user_id::text = ((select auth.uid()))::text
  );

drop policy if exists optimization_logs_delete_own on public.optimization_logs;
create policy optimization_logs_delete_own
  on public.optimization_logs
  for delete
  to authenticated
  using (
    user_id is not null
    and user_id::text = ((select auth.uid()))::text
  );

drop policy if exists "own profile read" on public.pp_user_profiles;
create policy "own profile read"
  on public.pp_user_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "own profile insert" on public.pp_user_profiles;
create policy "own profile insert"
  on public.pp_user_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "own profile update" on public.pp_user_profiles;
create policy "own profile update"
  on public.pp_user_profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "own profile delete" on public.pp_user_profiles;
create policy "own profile delete"
  on public.pp_user_profiles
  for delete
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can view their own personal info" on public.personal_info;
create policy "Users can view their own personal info"
  on public.personal_info
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "users_can_update_own_personal_info" on public.personal_info;
drop policy if exists "Users can update their own personal info" on public.personal_info;
create policy "Users can update their own personal info"
  on public.personal_info
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and email is not distinct from (
      select personal_info.email
      from public.personal_info
      where personal_info.id = (select auth.uid())
    )
  );

drop policy if exists "Users can delete their own personal info" on public.personal_info;
create policy "Users can delete their own personal info"
  on public.personal_info
  for delete
  to authenticated
  using ((select auth.uid()) = id);
