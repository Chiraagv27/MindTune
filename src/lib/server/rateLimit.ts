import { NextResponse, type NextRequest } from 'next/server';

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

type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();
let nextSweepAt = 0;

function dropExpired(now: number) {
  if (now < nextSweepAt) return;
  nextSweepAt = now + 60_000;
  for (const [bucketKey, bucket] of buckets) {
    if (now >= bucket.reset) buckets.delete(bucketKey);
  }
}

function firstIp(value: string | null): string {
  return value?.split(',')[0]?.trim() || '';
}

/**
 * Address of the caller. Prefer platform headers that the edge sets itself.
 * The first X-Forwarded-For hop is client-supplied and is not used.
 */
export function clientIpFromHeaders(headers: { get(name: string): string | null }): string {
  const real = headers.get('x-real-ip')?.trim() || '';
  if (real) return real;
  const vercel = firstIp(headers.get('x-vercel-forwarded-for'));
  if (vercel) return vercel;
  return 'unknown';
}

export function clientIp(req: NextRequest): string {
  return clientIpFromHeaders(req.headers);
}

/** Fixed window. Counts requests in this server process. */
export function rateLimit(key: string, limit: number, windowMs: number): { ok: true } | { ok: false; retryAfter: number } {
  const now = Date.now();
  dropExpired(now);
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

/** Same window as rateLimit. Kept async so route handlers can await it. */
export async function consumeSharedLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  return rateLimit(key, limit, windowMs);
}

export function tooManyRequests(retryAfter: number) {
  return NextResponse.json(
    { error: 'Too many requests. Try again shortly.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } },
  );
}
