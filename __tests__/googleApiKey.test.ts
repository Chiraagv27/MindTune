import { afterEach, describe, expect, it } from 'vitest';

import { getGoogleServerApiKey } from '@/lib/server/googleApiKey';

describe('getGoogleServerApiKey', () => {
  afterEach(() => {
    delete process.env.GOOGLE_API_KEY;
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  });

  it('prefers GOOGLE_API_KEY', () => {
    process.env.GOOGLE_API_KEY = 'primary-key';
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'alias-key';
    expect(getGoogleServerApiKey()).toBe('primary-key');
  });

  it('falls back to GOOGLE_GENERATIVE_AI_API_KEY', () => {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'alias-only';
    expect(getGoogleServerApiKey()).toBe('alias-only');
  });
});