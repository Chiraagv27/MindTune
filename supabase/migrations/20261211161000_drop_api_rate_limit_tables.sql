-- Request and token limits now live in the app process.
-- These tables and the functions that wrote them are unused.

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
  if upper(trim(p_confirmation_phrase)) != 'DELETE' then
    raise exception 'INVALID_CONFIRMATION';
  end if;

  if p_auth_time is null or p_auth_time < now() - interval '5 minutes' then
    raise exception 'REAUTH_REQUIRED';
  end if;

  select array_agg(session_id)
  into v_session_ids
  from public.optimization_logs
  where user_id = p_user_id;

  if v_session_ids is not null and array_length(v_session_ids, 1) > 0 then
    delete from public.optimization_qa where session_id = any(v_session_ids);
  end if;

  delete from public.pp_saved_prompts where user_id = p_user_id;
  delete from public.optimization_logs where user_id = p_user_id;
  delete from public.signup_intents where user_id = p_user_id;
  delete from public.personal_info where id = p_user_id;
  delete from public.pp_user_profiles where id = p_user_id;
  delete from public.pp_users where id = p_user_id;

  delete from auth.users where id = p_user_id;

  return true;
end;
$$;

revoke all on function public.delete_account_atomic(uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.delete_account_atomic(uuid, text, timestamptz) to service_role;

drop function if exists public.consume_rate_limit(text, integer, integer);
drop function if exists public.consume_token_budget(uuid, text, bigint, bigint, integer);
drop function if exists public.cleanup_old_rate_buckets(integer);

drop table if exists public.api_token_budgets;
drop table if exists public.api_rate_buckets;
