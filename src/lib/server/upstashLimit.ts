import { Ratelimit } from '@upstash/ratelimit';
import type { Redis } from '@upstash/redis';

import { retryAfterFromReset, type LimitResult } from '@/lib/rateLimitMessage';

const limiters = new Map<string, Ratelimit>();

function windowDuration(seconds: number): `${number} s` {
  return `${seconds} s`;
}

export function resetLimitersForTests() {
  limiters.clear();
}

/** Sliding window via @upstash/ratelimit. One limiter instance per limit and window. */
export async function limitWithUpstash(
  redis: Redis,
  key: string,
  limit: number,
  windowMs: number,
): Promise<LimitResult> {
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const cacheKey = `${limit}:${windowSeconds}`;
  let limiter = limiters.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, windowDuration(windowSeconds)),
      prefix: 'mindtune:rl',
      analytics: false,
    });
    limiters.set(cacheKey, limiter);
  }

  const result = await limiter.limit(key);
  if (result.success) return { ok: true };
  return { ok: false, retryAfter: retryAfterFromReset(result.reset) };
}
