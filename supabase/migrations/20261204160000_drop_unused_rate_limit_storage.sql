-- The app counts requests in process memory. These objects are unused.
-- delete_account_atomic no longer touches them (20261204150000).
-- Production may already have dropped the tables while the functions remain.
-- A fresh replay still has both, created by 20261202140000 and 20261202160000.
-- Drop functions first: their bodies reference the tables.

drop function if exists public.consume_rate_limit(text, integer, integer);
drop function if exists public.consume_token_budget(uuid, text, bigint, bigint, integer);
drop function if exists public.cleanup_old_rate_buckets(integer);

drop table if exists public.api_token_budgets;
drop table if exists public.api_rate_buckets;
