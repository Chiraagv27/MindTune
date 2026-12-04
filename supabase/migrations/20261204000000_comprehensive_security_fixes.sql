-- Comprehensive security and bug fixes migration
-- Date: 2026-12-04
-- 
-- This migration addresses:
-- 1. Restrict username_is_taken to authenticated users only
-- 2. Prevent users from updating email field in personal_info
-- 3. Email enumeration prevention (placeholder - needs auth provider config)

-- ============================================================================
-- 1. Restrict username_is_taken RPC to authenticated users only
-- ============================================================================

-- Remove anon access from username_is_taken
revoke execute on function public.username_is_taken(text, uuid) from anon;

-- Keep authenticated and service_role access
grant execute on function public.username_is_taken(text, uuid) to authenticated, service_role;

-- ============================================================================
-- 2. Prevent users from updating email field in personal_info
-- ============================================================================

-- Drop existing update policy
drop policy if exists "users_can_update_own_personal_info" on public.personal_info;

-- Recreate with email exclusion
create policy "users_can_update_own_personal_info"
on public.personal_info
for update
to authenticated
using (auth.uid() = id)
with check (
  auth.uid() = id
  -- Prevent email updates (email is synced from auth.users)
  and email = (select email from public.personal_info where id = auth.uid())
);

-- Alternative: use a trigger to prevent email changes
-- Note: We use auth.uid() to verify the update is from a system function (returns NULL for service_role context)
-- Direct user updates via RLS have auth.uid() = user's ID, so we can distinguish them
create or replace function public.prevent_personal_info_email_update()
returns trigger
language plpgsql
set search_path = public, auth
as $$
begin
  -- Email can only be updated by system sync functions (which don't go through RLS)
  -- When called via RLS (user update), auth.uid() equals the row's id
  -- When called by service_role via sync functions, we allow it
  if OLD.email is distinct from NEW.email then
    -- This trigger runs even for service_role, but we allow service_role updates
    -- by checking if the current context is a user trying to update their own row
    if auth.uid() is not null and auth.uid() = NEW.id then
      raise exception 'Email cannot be updated directly. Email is synced from your account settings.';
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists prevent_email_update on public.personal_info;
create trigger prevent_email_update
  before update on public.personal_info
  for each row
  execute function public.prevent_personal_info_email_update();

-- ============================================================================
-- 3. Email enumeration prevention
-- ============================================================================

-- Email enumeration is primarily handled at the Supabase Auth level.
-- To fully prevent enumeration:
-- 1. Set "Enable email confirmations" in Supabase Auth settings
-- 2. Use uniform responses for signup/login (already done in app code)
-- 3. Rate limit signup and login attempts (already done via rate_limit tables)

-- Additional: Ensure check_email endpoint returns uniform responses
-- (This is enforced in application code, not database)

comment on table public.api_rate_buckets is 
  'Rate limiting helps prevent email enumeration by limiting signup/login attempts';
