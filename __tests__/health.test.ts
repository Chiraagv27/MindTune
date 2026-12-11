import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET } from '@/app/api/health/route';
import { checkRedis, checkSupabase, healthReport } from '@/lib/server/health';
import { resetRedisForTests } from '@/lib/server/redis';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetRedisForTests();
});

describe('health endpoint', () => {
  it('reports liveness without calling dependencies', () => {
    expect(healthReport(false)).toEqual({ status: 200, body: { status: 'ok' } });
  });

  it('returns 503 when a configured dependency fails and hides the reason', () => {
    const report = healthReport(true, { supabase: 'fail', redis: 'ok' });
    const serialized = JSON.stringify(report);
    expect(report.status).toBe(503);
    expect(report.body).toEqual({
      status: 'degraded',
      checks: { supabase: 'fail', redis: 'ok' },
    });
    expect(serialized).not.toMatch(/password|apikey|supabase\.co|error|ECONN/i);
  });

  it('treats unconfigured dependencies as skipped', () => {
    const report = healthReport(true, { supabase: 'skipped', redis: 'skipped' });
    expect(report.status).toBe(200);
    expect(report.body.status).toBe('ok');
  });

  it('skips Supabase when it is not configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    await expect(checkSupabase()).resolves.toBe('skipped');
  });

  it('does not return the upstream health body', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    const fetchImpl = vi.fn(async () => new Response('database password leaked', { status: 500 }));
    await expect(checkSupabase(fetchImpl)).resolves.toBe('fail');
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it('skips Redis when Upstash is not configured', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
    await expect(checkRedis()).resolves.toBe('skipped');
  });

  it('accepts a Redis PONG and fails on anything else', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.upstash.io');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'token');
    await expect(checkRedis(async () => 'PONG')).resolves.toBe('ok');
    await expect(checkRedis(async () => 'nope')).resolves.toBe('fail');
    await expect(checkRedis(async () => { throw new Error('connection refused'); })).resolves.toBe('fail');
  });

  it('serves GET /api/health as a cheap liveness check', async () => {
    const res = await GET(new NextRequest('http://localhost/api/health'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ status: 'ok' });
  });
});
