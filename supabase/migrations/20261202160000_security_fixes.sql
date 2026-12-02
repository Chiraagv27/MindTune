-- Security fixes migration
-- 1. Rate limiting: add token budget tracking and cleanup
-- 2. Signup race: add signup_intent tracking
-- 3. Delete-account: add atomic delete function

-- ============================================================================
-- 1. Rate limiting enhancements
-- ============================================================================

-- Add token/cost budget tracking for AI routes (on top of request counts)
create table if not exists public.api_token_budgets (
  user_id uuid not null,
  budget_key text not null,
  tokens_used bigint not null default 0,
  window_start timestamptz not null default now(),
  primary key (user_id, budget_key)
);

alter table public.api_token_budgets enable row level security;
revoke all on table public.api_token_budgets from public, anon, authenticated;

-- Consume token budget (used for AI routes to track spending)
create or replace function public.consume_token_budget(
  p_user_id uuid,
  p_key text,
  p_tokens bigint,
  p_limit bigint,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tokens bigint;
  v_start timestamptz;
  v_retry integer;
begin
  if p_user_id is null or p_key is null or length(p_key) = 0 or p_tokens < 0 or p_limit < 1 or p_window_seconds < 1 then
    return jsonb_build_object('allowed', false, 'retry_after', greatest(p_window_seconds, 1));
  end if;

  perform pg_advisory_xact_lock(hashtext(p_user_id::text || ':' || p_key));

  select tokens_used, window_start into v_tokens, v_start
  from public.api_token_budgets
  where user_id = p_user_id and budget_key = p_key;

  -- Reset window if expired
  if v_start is null or v_start + make_interval(secs => p_window_seconds) <= now() then
    insert into public.api_token_budgets (user_id, budget_key, tokens_used, window_start)
    values (p_user_id, p_key, p_tokens, now())
    on conflict (user_id, budget_key) do update
      set tokens_used = p_tokens, window_start = now();
    return jsonb_build_object('allowed', true, 'retry_after', 0);
  end if;

  -- Check if over budget
  if v_tokens + p_tokens > p_limit then
    v_retry := greatest(
      1,
      ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - now())))::int
    );
    return jsonb_build_object('allowed', false, 'retry_after', v_retry);
  end if;

  -- Increment usage
  update public.api_token_budgets
  set tokens_used = tokens_used + p_tokens
  where user_id = p_user_id and budget_key = p_key;

  return jsonb_build_object('allowed', true, 'retry_after', 0);
end;
$$;

revoke all on function public.consume_token_budget(uuid, text, bigint, bigint, integer) from public, anon, authenticated;
grant execute on function public.consume_token_budget(uuid, text, bigint, bigint, integer) to service_role;

-- Cleanup old rate limit buckets (called periodically via pg_cron or in consume_rate_limit)
create or replace function public.cleanup_old_rate_buckets(p_max_age_seconds integer default 86400)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  -- Delete buckets older than max_age (default 24h)
  delete from public.api_rate_buckets
  where window_start + make_interval(secs => p_max_age_seconds) < now();
  
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.cleanup_old_rate_buckets(integer) from public, anon, authenticated;
grant execute on function public.cleanup_old_rate_buckets(integer) to service_role;

-- ============================================================================
-- 2. Signup race fix: explicit signup intent tracking
-- ============================================================================

-- Track explicit signup intent to prevent legitimate accounts from being deleted
create table if not exists public.signup_intents (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.signup_intents enable row level security;
revoke all on table public.signup_intents from public, anon, authenticated;

-- Mark a user as having completed signup flow (prevents deletion in login flow)
create or replace function public.mark_signup_completed(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null then
    raise exception 'user_id is required';
  end if;

  insert into public.signup_intents (user_id, created_at)
  values (p_user_id, now())
  on conflict (user_id) do nothing;
end;
$$;

revoke all on function public.mark_signup_completed(uuid) from public, anon, authenticated;
grant execute on function public.mark_signup_completed(uuid) to service_role;

-- ============================================================================
-- 3. Delete-account: atomic deletion function
-- ============================================================================

-- Atomic account deletion that removes all user data in one transaction
-- Returns true if deletion succeeded, throws exception on error
create or replace function public.delete_account_atomic(
  p_user_id uuid,
  p_confirmation_phrase text,
  p_auth_time timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_session_ids text[];
begin
  -- Validate confirmation phrase
  if upper(trim(p_confirmation_phrase)) != 'DELETE' then
    raise exception 'INVALID_CONFIRMATION';
  end if;

  -- Require recent authentication (within last 5 minutes)
  if p_auth_time is null or p_auth_time < now() - interval '5 minutes' then
    raise exception 'REAUTH_REQUIRED';
  end if;

  -- Collect session IDs for QA cleanup
  select array_agg(session_id)
  into v_session_ids
  from public.optimization_logs
  where user_id = p_user_id;

  -- Delete in correct order (child tables first)
  if v_session_ids is not null and array_length(v_session_ids, 1) > 0 then
    delete from public.optimization_qa where session_id = any(v_session_ids);
  end if;

  delete from public.pp_saved_prompts where user_id = p_user_id;
  delete from public.optimization_logs where user_id = p_user_id;
  delete from public.signup_intents where user_id = p_user_id;
  delete from public.api_token_budgets where user_id = p_user_id;
  delete from public.personal_info where id = p_user_id;
  delete from public.pp_user_profiles where id = p_user_id;
  delete from public.pp_users where id = p_user_id;

  -- Finally delete the auth user (cascades remaining rows)
  delete from auth.users where id = p_user_id;

  return true;
end;
$$;

revoke all on function public.delete_account_atomic(uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.delete_account_atomic(uuid, text, timestamptz) to service_role;
