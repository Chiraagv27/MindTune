-- Comprehensive security fixes.
-- This version has not been applied to the hosted database, so this file can
-- still be edited.
--
-- 1. username_is_taken is only called with the service role
--    (check-username and resolve-login). anon and authenticated must not execute it.
-- 2. A signed-in user cannot change personal_info.email. The previous permissive
--    update policy is replaced, not added beside a second policy: Postgres ORs
--    permissive policies, so an extra WITH CHECK would never be reached.
--    The trigger is what actually rejects the change. The policy is the same rule
--    for ordinary updates.

-- ============================================================================
-- 1. username_is_taken: service role only
-- ============================================================================

revoke all on function public.username_is_taken(text, uuid) from public, anon, authenticated;
grant execute on function public.username_is_taken(text, uuid) to service_role;

-- ============================================================================
-- 2. personal_info.email is not user-writable
-- ============================================================================

drop policy if exists "users_can_update_own_personal_info" on public.personal_info;
drop policy if exists "Users can update their own personal info" on public.personal_info;

create policy "Users can update their own personal info"
on public.personal_info
for update
to authenticated
using ((select auth.uid()) = id)
with check (
  (select auth.uid()) = id
  -- IS NOT DISTINCT FROM so a null email still allows username and other updates.
  and email is not distinct from (
    select personal_info.email
    from public.personal_info
    where personal_info.id = (select auth.uid())
  )
);

-- auth.uid() is null for the security-definer sync from auth.users, and is the
-- row owner for a direct user update. Only the user path is rejected.
create or replace function public.prevent_personal_info_email_update()
returns trigger
language plpgsql
set search_path = public, auth
as $$
begin
  if old.email is distinct from new.email then
    if auth.uid() is not null and auth.uid() = new.id then
      raise exception 'Email cannot be updated directly. Email is synced from your account settings.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_email_update on public.personal_info;
create trigger prevent_email_update
  before update on public.personal_info
  for each row
  execute function public.prevent_personal_info_email_update();

-- authenticated must keep EXECUTE: the trigger runs as the role that issues the UPDATE.
revoke all on function public.prevent_personal_info_email_update() from public, anon;
grant execute on function public.prevent_personal_info_email_update() to authenticated, service_role;

-- ============================================================================
-- 3. Email enumeration prevention
-- ============================================================================

-- Email enumeration is handled in Supabase Auth settings and in the app
-- (uniform signup and login responses, plus request rate limits).
-- The rate-limit table may already be gone on a database that dropped it
-- before this migration ran. A missing table must not block the revoke and
-- email lock above.

do $$
begin
  if to_regclass('public.api_rate_buckets') is not null then
    comment on table public.api_rate_buckets is
      'Rate limiting helps prevent email enumeration by limiting signup/login attempts';
  end if;
end;
$$;
