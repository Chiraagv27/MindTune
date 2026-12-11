import { afterEach, describe, expect, it, vi } from 'vitest';

import { rateLimitMessage, retryAfterFromReset } from '@/lib/rateLimitMessage';
import { burstBackend, consumeBurst, rateLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { resetRedisForTests } from '@/lib/server/redis';
import { resetLimitersForTests } from '@/lib/server/upstashLimit';

const limitMock = vi.hoisted(() => vi.fn());

vi.mock('@upstash/ratelimit', () => {
  class Ratelimit {
    static slidingWindow(tokens: number, window: string) {
      return { tokens, window };
    }
    limit(key: string) {
      return limitMock(key);
    }
  }
  return { Ratelimit };
});

vi.mock('@upstash/redis', () => ({
  Redis: class Redis {
    constructor() {}
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  resetRedisForTests();
  resetLimitersForTests();
  limitMock.mockReset();
});

describe('rate limiter', () => {
  it('keeps a fixed window in memory', () => {
    const key = `memory-${Math.random()}`;
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    const denied = rateLimit(key, 2, 60_000);
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.retryAfter).toBeGreaterThan(0);
  });

  it('uses the in-memory limiter when Upstash is not configured', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
    expect(burstBackend('memory')).toBe('memory');
    expect(burstBackend('shared')).toBe('shared');

    const key = `fallback-${Math.random()}`;
    expect((await consumeBurst(key, 1, 60_000, 'memory')).ok).toBe(true);
    const denied = await consumeBurst(key, 1, 60_000, 'memory');
    expect(denied.ok).toBe(false);
    expect(limitMock).not.toHaveBeenCalled();
  });

  it('uses the Upstash sliding window when Redis is configured', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.upstash.io');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'token');
    expect(burstBackend('shared')).toBe('upstash');
    limitMock.mockResolvedValueOnce({ success: false, reset: Date.now() + 5_000 });

    const denied = await consumeBurst('optimize:user-1', 20, 600_000, 'shared');
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.retryAfter).toBeGreaterThanOrEqual(4);
    expect(limitMock).toHaveBeenCalledWith('optimize:user-1');
  });

  it('returns 429 with Retry-After and a wait the UI can show', async () => {
    const res = tooManyRequests(45);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('45');
    await expect(res.json()).resolves.toEqual({
      error: 'Too many requests. Try again in 45 seconds.',
    });
    expect(rateLimitMessage(120, 'Too many questions')).toBe(
      'Too many questions. Try again in 2 minutes.',
    );
    expect(retryAfterFromReset(Date.now() + 1500)).toBe(2);
  });
});