import { getRedis, isRedisConfigured } from '@/lib/server/redis';

export type CheckStatus = 'ok' | 'skipped' | 'fail';

export interface ReadinessChecks {
  supabase: CheckStatus;
  redis: CheckStatus;
}

const CHECK_TIMEOUT_MS = 2000;

export function healthReport(ready: boolean, checks?: ReadinessChecks) {
  if (!ready || !checks) {
    return { status: 200 as const, body: { status: 'ok' as const } };
  }
  const failed = checks.supabase === 'fail' || checks.redis === 'fail';
  return {
    status: failed ? (503 as const) : (200 as const),
    body: {
      status: failed ? ('degraded' as const) : ('ok' as const),
      checks,
    },
  };
}

export async function checkSupabase(fetchImpl: typeof fetch = fetch): Promise<CheckStatus> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return 'skipped';
  try {
    const res = await fetchImpl(`${url}/auth/v1/health`, {
      method: 'GET',
      headers: { apikey: key, accept: 'application/json' },
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
      cache: 'no-store',
    });
    return res.ok ? 'ok' : 'fail';
  } catch {
    return 'fail';
  }
}

export async function checkRedis(ping?: () => Promise<unknown>): Promise<CheckStatus> {
  if (!isRedisConfigured()) return 'skipped';
  const probe =
    ping ??
    (async () => {
      const redis = getRedis();
      if (!redis) return null;
      return redis.ping();
    });
  try {
    const result = await Promise.race([
      probe(),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('timeout')), CHECK_TIMEOUT_MS);
      }),
    ]);
    return result === 'PONG' || result === 'pong' ? 'ok' : 'fail';
  } catch {
    return 'fail';
  }
}
