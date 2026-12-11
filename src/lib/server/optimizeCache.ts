import { logEvent } from '@/lib/server/log';
import { getRedis, warnRedisMissing } from '@/lib/server/redis';
import {
  OPTIMIZE_CACHE_TTL_SECONDS,
  optimizationCacheKey,
  promptLooksPersonal,
  sharedCacheKey,
  userCacheKey,
  type CacheIdentity,
} from '@/lib/server/optimizeCacheKey';

export interface CachedOptimization {
  optimizedText: string;
  explanation: string;
  changes: string;
  rawText: string;
  provider: string;
  model: string;
}

const MAX_CACHED_CHARS = 100_000;

function isCachedOptimization(value: unknown): value is CachedOptimization {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<CachedOptimization>;
  return (
    typeof row.rawText === 'string' &&
    typeof row.optimizedText === 'string' &&
    typeof row.explanation === 'string' &&
    typeof row.changes === 'string' &&
    typeof row.provider === 'string' &&
    typeof row.model === 'string'
  );
}

async function readKey(key: string): Promise<CachedOptimization | null> {
  const redis = getRedis();
  if (!redis) return null;
  const value = await redis.get<CachedOptimization>(key);
  return isCachedOptimization(value) ? value : null;
}

export async function lookupOptimizationCache(input: CacheIdentity): Promise<CachedOptimization | null> {
  const redis = getRedis();
  if (!redis) {
    warnRedisMissing('Repeat optimizations are not cached.');
    return null;
  }
  try {
    const plan = optimizationCacheKey(input);
    const own = await readKey(userCacheKey(input.userId, plan.keyHash, plan.hash));
    if (own) return own;
    if (plan.scope === 'shared') return readKey(sharedCacheKey(plan.hash));
    return null;
  } catch {
    logEvent('error', 'optimize.cache', { ok: false, error: 'Error' });
    return null;
  }
}

export async function rememberOptimization(input: CacheIdentity, value: CachedOptimization) {
  if (!value.rawText.trim() || value.rawText.length > MAX_CACHED_CHARS) return;
  const redis = getRedis();
  if (!redis) {
    warnRedisMissing('Repeat optimizations are not cached.');
    return;
  }
  try {
    const plan = optimizationCacheKey(input);
    const outputPersonal = promptLooksPersonal(
      `${value.rawText}\n${value.optimizedText}\n${value.explanation}\n${value.changes}`,
    );
    const key =
      plan.scope === 'shared' && !outputPersonal
        ? sharedCacheKey(plan.hash)
        : userCacheKey(input.userId, plan.keyHash, plan.hash);
    await redis.set(key, value, { ex: OPTIMIZE_CACHE_TTL_SECONDS });
  } catch {
    logEvent('error', 'optimize.cache', { ok: false, error: 'Error' });
  }
}

export function cachedTextStream(cached: CachedOptimization): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(cached.rawText));
      controller.close();
    },
  });
  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'x-promptperfect-provider': cached.provider,
      'x-promptperfect-model': cached.model,
      'x-mindtune-cache': 'hit',
    },
  });
}
