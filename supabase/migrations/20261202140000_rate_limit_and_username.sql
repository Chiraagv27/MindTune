-- Shared rate-limit buckets so every server instance counts the same requests.
create table if not exists public.api_rate_buckets (
  bucket_key text primary key,
  count integer not null default 0,
  window_start timestamptz not null default now()
);

alter table public.api_rate_buckets enable row level security;
revoke all on table public.api_rate_buckets from public, anon, authenticated;

create or replace function public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_start timestamptz;
  v_retry integer;
begin
  if p_key is null or length(p_key) = 0 or p_limit < 1 or p_window_seconds < 1 then
    return jsonb_build_object('allowed', false, 'retry_after', greatest(p_window_seconds, 1));
  end if;

  perform pg_advisory_xact_lock(hashtext(p_key));

  select count, window_start into v_count, v_start
  from public.api_rate_buckets
  where bucket_key = p_key;

  if v_start is null or v_start + make_interval(secs => p_window_seconds) <= now() then
    insert into public.api_rate_buckets (bucket_key, count, window_start)
    values (p_key, 1, now())
    on conflict (bucket_key) do update
      set count = 1, window_start = now();
    return jsonb_build_object('allowed', true, 'retry_after', 0);
  end if;

  if v_count >= p_limit then
    v_retry := greatest(
      1,
      ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - now())))::int
    );
    return jsonb_build_object('allowed', false, 'retry_after', v_retry);
  end if;

  update public.api_rate_buckets
  set count = count + 1
  where bucket_key = p_key;

  return jsonb_build_object('allowed', true, 'retry_after', 0);
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- Username checks compare the whole name, so % and _ are not wildcards.
create or replace function public.username_is_taken(p_username text, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.personal_info
    where lower(username) = lower(trim(p_username))
      and (p_user_id is null or id is distinct from p_user_id)
  );
$$;

revoke all on function public.username_is_taken(text, uuid) from public;
grant execute on function public.username_is_taken(text, uuid) to anon, authenticated, service_role;

create unique index if not exists personal_info_username_lower_key
  on public.personal_info (lower(username))
  where username is not null and length(trim(username)) > 0;

create or replace function public.sync_account_login(p_user_id uuid, p_username text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text;
  v_username text;
begin
  select email into v_email from auth.users where id = p_user_id;
  if v_email is null or length(trim(v_email)) = 0 then
    raise exception 'Account not found';
  end if;

  v_username := trim(p_username);
  if char_length(v_username) < 3 then
    raise exception 'Username must be at least 3 characters';
  end if;

  if exists (
    select 1 from public.personal_info
    where lower(username) = lower(v_username) and id <> p_user_id
  ) then
    raise exception 'That username is already taken';
  end if;

  update public.personal_info
    set email = v_email, username = v_username
    where id = p_user_id;

  update public.pp_user_profiles
    set email = v_email, display_name = v_username, updated_at = now()
    where id = p_user_id;

  update public.pp_users
    set email = v_email, name = v_username
    where id = p_user_id;

  update auth.users
    set raw_user_meta_data = jsonb_set(coalesce(raw_user_meta_data, '{}'::jsonb), '{username}', to_jsonb(v_username), true),
        updated_at = now()
    where id = p_user_id;

  update auth.identities
    set identity_data = jsonb_set(coalesce(identity_data, '{}'::jsonb), '{email}', to_jsonb(v_email), true),
        updated_at = now()
    where user_id = p_user_id;
end;
$$;

revoke all on function public.sync_account_login(uuid, text) from public, anon, authenticated;
grant execute on function public.sync_account_login(uuid, text) to service_role;
