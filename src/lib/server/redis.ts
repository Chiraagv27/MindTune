import { Redis } from '@upstash/redis';

import { warnOnce } from '@/lib/warnOnce';

let client: Redis | null | undefined;

export function isRedisConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim());
}

export function getRedis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    client = null;
    return null;
  }
  client = new Redis({ url, token });
  return client;
}

export function resetRedisForTests() {
  client = undefined;
}

export function warnRedisMissing(purpose: string) {
  warnOnce('upstash', `Upstash Redis is not configured. ${purpose}`);
}
