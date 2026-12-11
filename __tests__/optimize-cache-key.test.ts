import { describe, expect, it } from 'vitest';

import {
  normalizePrompt,
  optimizationCacheKey,
  promptLooksPersonal,
  sharedCacheKey,
  userCacheKey,
} from '@/lib/server/optimizeCacheKey';

const base = {
  userId: 'user-a',
  prompt: 'Explain quicksort with a short example.',
  mode: 'developer',
  provider: 'google',
  model: 'gemini-2.5-flash',
  version: 'v2',
};

describe('optimization cache keys', () => {
  it('normalizes whitespace without changing case', () => {
    expect(normalizePrompt('  Keep  CASE \n please  ')).toBe('Keep CASE please');
  });

  it('shares a key for the same non-personal prompt across users', () => {
    const left = optimizationCacheKey(base);
    const right = optimizationCacheKey({ ...base, userId: 'user-b' });
    expect(left.scope).toBe('shared');
    expect(right.scope).toBe('shared');
    expect(left.hash).toBe(right.hash);
    expect(sharedCacheKey(left.hash)).toBe(sharedCacheKey(right.hash));
    expect(left.hash).not.toContain('quicksort');
  });

  it('scopes personal prompts to the user', () => {
    const prompt = 'Email the summary to ada@example.com';
    expect(promptLooksPersonal(prompt)).toBe(true);
    const left = optimizationCacheKey({ ...base, prompt });
    const right = optimizationCacheKey({ ...base, userId: 'user-b', prompt });
    expect(left.scope).toBe('user');
    expect(userCacheKey('user-a', left.keyHash, left.hash)).not.toBe(
      userCacheKey('user-b', right.keyHash, right.hash),
    );
  });

  it('does not share bring-your-own-key results', () => {
    const plan = optimizationCacheKey({ ...base, apiKey: 'sk-user-secret' });
    expect(plan.scope).toBe('user');
    expect(plan.keyHash).not.toContain('sk-user-secret');
    expect(userCacheKey(base.userId, plan.keyHash, plan.hash)).not.toContain('sk-user-secret');
    const otherKey = optimizationCacheKey({ ...base, apiKey: 'sk-other-secret' });
    expect(otherKey.keyHash).not.toBe(plan.keyHash);
  });

  it('changes the hash when the model or mode changes', () => {
    const original = optimizationCacheKey(base);
    const otherModel = optimizationCacheKey({ ...base, model: 'gemini-2.5-pro' });
    const otherMode = optimizationCacheKey({ ...base, mode: 'beginner' });
    expect(otherModel.hash).not.toBe(original.hash);
    expect(otherMode.hash).not.toBe(original.hash);
  });

  it('treats phone numbers, secrets, and long digit strings as personal', () => {
    expect(promptLooksPersonal('Call me at 555-123-4567')).toBe(true);
    expect(promptLooksPersonal('my password is hunter2')).toBe(true);
    expect(promptLooksPersonal('account 123456789012')).toBe(true);
    expect(promptLooksPersonal('Write three unit tests')).toBe(false);
  });
});
