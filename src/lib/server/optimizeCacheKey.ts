import { createHash } from 'node:crypto';

/** Repeat optimizations stay cached for a day. */
export const OPTIMIZE_CACHE_TTL_SECONDS = 24 * 60 * 60;

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE = /(?:\+?\d[\d\s().-]{7,}\d)/;
const LONG_DIGITS = /\d{9,}/;
const SSN = /\b\d{3}-\d{2}-\d{4}\b/;
const SECRET = /\b(password|passcode|api[_ -]?key|secret|ssn|social security)\b/i;
const URL_QUERY = /https?:\/\/\S+\?\S+/i;

export interface CacheIdentity {
  userId: string;
  prompt: string;
  mode: string;
  provider: string;
  model: string;
  version: string;
  apiKey?: string;
}

export interface CachePlan {
  hash: string;
  keyHash: string;
  scope: 'user' | 'shared';
}

/** Trim and collapse whitespace. Case stays, because prompts and code are case-sensitive. */
export function normalizePrompt(input: string): string {
  return input.normalize('NFC').replace(/\s+/g, ' ').trim();
}

export function promptLooksPersonal(normalized: string): boolean {
  return (
    EMAIL.test(normalized) ||
    PHONE.test(normalized) ||
    LONG_DIGITS.test(normalized) ||
    SSN.test(normalized) ||
    SECRET.test(normalized) ||
    URL_QUERY.test(normalized)
  );
}

/**
 * Shared cache only when the prompt has no personal markers and the caller is
 * not using their own API key. Otherwise the entry is scoped to that user.
 * The raw prompt and the API key are never part of the Redis key.
 */
export function optimizationCacheKey(input: CacheIdentity): CachePlan {
  const normalized = normalizePrompt(input.prompt);
  const hash = createHash('sha256')
    .update(['v1', normalized, input.mode, input.provider, input.model, input.version].join('\n'))
    .digest('hex');
  const byok = Boolean(input.apiKey?.trim());
  const keyHash = byok
    ? createHash('sha256').update(input.apiKey!.trim()).digest('hex').slice(0, 16)
    : 'server';
  const scope = promptLooksPersonal(normalized) || byok ? 'user' : 'shared';
  return { hash, keyHash, scope };
}

export function userCacheKey(userId: string, keyHash: string, hash: string): string {
  return `mindtune:opt:u:${userId}:${keyHash}:${hash}`;
}

export function sharedCacheKey(hash: string): string {
  return `mindtune:opt:s:${hash}`;
}
