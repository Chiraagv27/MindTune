import { NextResponse, type NextRequest } from 'next/server';

import { rateLimitMessage, type LimitResult } from '@/lib/rateLimitMessage';
import { getSupabaseAdminClient } from '@/lib/server/adminClient';
import { logEvent } from '@/lib/server/log';
import { getRedis, isRedisConfigured, warnRedisMissing } from '@/lib/server/redis';
import { limitWithUpstash } from '@/lib/server/upstashLimit';

/** Each signed-in account may tune this many prompts per window. */
export const OPTIMIZE_USER_LIMIT = 20;
export const OPTIMIZE_WINDOW_MS = 10 * 60 * 1000;
export const OPTIMIZE_DAILY_LIMIT = 40;
export const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
export const QA_USER_LIMIT = 30;
export const QA_WINDOW_MS = 10 * 60 * 1000;
export const QA_DAILY_LIMIT = 80;
export const MAX_PROMPT_CHARS = 12_000;
export const MAX_QA_QUESTION_CHARS = 2_000;

/** Daily token budget per user (rough estimate: ~10k tokens per request * 40 requests) */
export const OPTIMIZE_DAILY_TOKEN_BUDGET = 400_000;
export const QA_DAILY_TOKEN_BUDGET = 200_000;

/** Rough token estimate for prompt optimization (input + output) */
export function estimateOptimizeTokens(promptLength: number): number {
  return Math.ceil(promptLength / 3) + 3000;
}

/** Rough token estimate for QA (input + output) */
export function estimateQaTokens(promptLength: number, questionLength: number): number {
  return Math.ceil((promptLength + questionLength) / 3) + 1000;
}

/**
 * Postgres account quotas. Daily request caps and token budgets stay here.
 * The short burst window uses Upstash when Redis is configured (`consumeBurst`);
 * otherwise it still uses this counter so limits survive extra server instances.
 */
export async function consumeSharedLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<LimitResult> {
  const admin = getSupabaseAdminClient();
  if (!admin) return rateLimit(key, limit, windowMs);

  const { data, error } = await admin.rpc('consume_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: Math.ceil(windowMs / 1000),
  });

  if (error || !data || typeof data !== 'object') {
    console.error('[rate-limit]', error);
    return { ok: false, retryAfter: 60 };
  }

  const row = data as { allowed?: boolean; retry_after?: number };
  
  if (Math.random() < 0.01) {
    void Promise.resolve(admin.rpc('cleanup_old_rate_buckets', { p_max_age_seconds: 86400 })).catch(() => {});
  }

  if (row.allowed) return { ok: true };
  return { ok: false, retryAfter: Math.max(1, Number(row.retry_after) || 1) };
}

/**
 * Token/cost budget for AI routes (on top of request counts).
 */
export async function consumeTokenBudget(
  userId: string,
  key: string,
  tokens: number,
  limit: number,
  windowMs: number,
): Promise<LimitResult> {
  const admin = getSupabaseAdminClient();
  if (!admin) return { ok: true };

  const { data, error } = await admin.rpc('consume_token_budget', {
    p_user_id: userId,
    p_key: key,
    p_tokens: tokens,
    p_limit: limit,
    p_window_seconds: Math.ceil(windowMs / 1000),
  });

  if (error || !data || typeof data !== 'object') {
    console.error('[token-budget]', error);
    return { ok: true };
  }

  const row = data as { allowed?: boolean; retry_after?: number };
  if (row.allowed) return { ok: true };
  return { ok: false, retryAfter: Math.max(1, Number(row.retry_after) || 1) };
}

type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();

export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

/** Which store enforces a short burst window. Daily quotas are not part of this choice. */
export function burstBackend(fallback: 'shared' | 'memory'): 'upstash' | 'shared' | 'memory' {
  return isRedisConfigured() ? 'upstash' : fallback;
}

/**
 * Short sliding window. Upstash when configured, otherwise the existing
 * Postgres counter (`shared`) or the single-instance map (`memory`).
 */
export async function consumeBurst(
  key: string,
  limit: number,
  windowMs: number,
  fallback: 'shared' | 'memory',
): Promise<LimitResult> {
  if (burstBackend(fallback) === 'upstash') {
    const redis = getRedis();
    if (redis) {
      try {
        return await limitWithUpstash(redis, key, limit, windowMs);
      } catch {
        logEvent('error', 'rate-limit', { error: 'Error' });
        return { ok: false, retryAfter: 60 };
      }
    }
  }
  warnRedisMissing('Burst rate limits use the existing database or in-memory limiter.');
  return fallback === 'memory' ? rateLimit(key, limit, windowMs) : consumeSharedLimit(key, limit, windowMs);
}

/** Fixed window. Best-effort on a single server instance. */
export function rateLimit(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  const row = buckets.get(key);
  if (!row || now >= row.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true };
  }
  if (row.count >= limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((row.reset - now) / 1000)) };
  }
  row.count += 1;
  return { ok: true };
}

export function tooManyRequests(retryAfter: number, subject?: string) {
  return NextResponse.json(
    { error: rateLimitMessage(retryAfter, subject) },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } },
  );
}
