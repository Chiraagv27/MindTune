-- Objects that exist on the hosted database and were never created by an earlier
-- migration. Every statement is a no-op when the hosted object is already in place,
-- and a from-scratch replay ends with the same shape.
--
-- Left unchanged on purpose:
-- pp_user_profiles.display_name defaults to 'User' in 20261004210000 and to ''
-- on the hosted database. Changing that default would alter new rows that omit
-- the column. The signup trigger sets display_name itself.

alter table public.optimization_logs
  add column if not exists share_id text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.optimization_logs'::regclass
      and conname = 'optimization_logs_share_id_key'
  ) then
    alter table public.optimization_logs
      add constraint optimization_logs_share_id_key unique (share_id);
  end if;
end;
$$;

alter table public.pp_users
  add column if not exists created_at timestamptz default now();

alter table public.pp_users
  alter column id set default gen_random_uuid();

alter table public.pp_users
  alter column password_hash drop default;

alter table public.pp_users
  alter column provider drop not null;

alter table public.pp_users
  alter column model drop not null;

alter table public.pp_users
  alter column api_key drop not null;

do $$
begin
  if exists (select 1 from public.pp_users where email is null) then
    raise notice 'pp_users.email has nulls; leaving the column nullable';
  else
    alter table public.pp_users alter column email set not null;
  end if;
end;
$$;

-- The replay's CREATE TABLE adds pp_users.id -> auth.users. The hosted table
-- has no such foreign key. Dropping it is a no-op there.
alter table public.pp_users
  drop constraint if exists pp_users_id_fkey;

-- Hosted pp_user_profiles.id references pp_users. The replay's CREATE TABLE
-- names the same constraint but points it at auth.users. Swap only that case.
do $$
declare
  current_def text;
begin
  select pg_get_constraintdef(oid)
    into current_def
  from pg_constraint
  where conrelid = 'public.pp_user_profiles'::regclass
    and conname = 'pp_user_profiles_id_fkey';

  if current_def is null then
    alter table public.pp_user_profiles
      add constraint pp_user_profiles_id_fkey
      foreign key (id) references public.pp_users (id) on delete cascade;
  elsif current_def ~* 'references\s+(public\.)?pp_users\s*\(' then
    null;
  elsif current_def ~* 'references\s+auth\.users\s*\(' then
    alter table public.pp_user_profiles drop constraint pp_user_profiles_id_fkey;
    alter table public.pp_user_profiles
      add constraint pp_user_profiles_id_fkey
      foreign key (id) references public.pp_users (id) on delete cascade;
  else
    raise notice 'leaving pp_user_profiles_id_fkey unchanged: %', current_def;
  end if;
end;
$$;

create or replace function public.pp_handle_new_pp_user_profile()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.pp_user_profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.name), ''), split_part(coalesce(new.email, ''), '@', 1), 'User'),
    null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.pp_handle_new_pp_user_profile() from public, anon, authenticated;
grant execute on function public.pp_handle_new_pp_user_profile() to supabase_auth_admin, service_role;

do $$
begin
  if not exists (
    select 1
    from pg_trigger
    where tgname = 'pp_on_pp_users_profile'
      and tgrelid = 'public.pp_users'::regclass
      and not tgisinternal
  ) then
    create trigger pp_on_pp_users_profile
      after insert on public.pp_users
      for each row
      execute function public.pp_handle_new_pp_user_profile();
  end if;
end;
$$;
