import { NextResponse, type NextRequest } from 'next/server';

/** Each signed-in account may tune this many prompts per window. */
export const OPTIMIZE_USER_LIMIT = 20;
export const OPTIMIZE_WINDOW_MS = 10 * 60 * 1000;
export const MAX_PROMPT_CHARS = 12_000;

type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();

export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

/** Fixed window. Best-effort on a single server instance. */
export function rateLimit(key: string, limit: number, windowMs: number): { ok: true } | { ok: false; retryAfter: number } {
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

export function tooManyRequests(retryAfter: number) {
  return NextResponse.json(
    { error: 'Too many requests. Try again shortly.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } },
  );
}
