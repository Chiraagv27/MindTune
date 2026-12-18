import { describe, expect, it } from 'vitest';

import { getDefaultModels } from '@/lib/providers';
import type { ProviderId } from '@/lib/types';

const RETIRED_MODEL_IDS = [
  'claude-3-5-sonnet-20241022',
  'claude-3-5-haiku-20241022',
  'claude-3-opus-20240229',
  'mixtral-8x7b-32768',
  'gemini-2.0-flash',
  'gpt-4-turbo',
] as const;

const EXPECTED_DEFAULTS: Record<ProviderId, string[]> = {
  google: ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'],
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1'],
  anthropic: ['claude-sonnet-4-5', 'claude-haiku-4-5', 'claude-opus-4-1'],
  groq: [
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'meta-llama/llama-4-scout-17b-16e-instruct',
  ],
};

describe('getDefaultModels', () => {
  for (const provider of Object.keys(EXPECTED_DEFAULTS) as ProviderId[]) {
    it(`returns current active models for ${provider}`, () => {
      expect(getDefaultModels(provider)).toEqual(EXPECTED_DEFAULTS[provider]);
    });
  }

  it('does not include known retired model IDs', () => {
    const allModels = (['google', 'openai', 'anthropic', 'groq'] as const).flatMap((p) =>
      getDefaultModels(p),
    );
    for (const retired of RETIRED_MODEL_IDS) {
      expect(allModels).not.toContain(retired);
    }
  });

  it('lists a primary model first for API key verification', () => {
    expect(getDefaultModels('anthropic')[0]).toBe('claude-sonnet-4-5');
    expect(getDefaultModels('groq')[0]).toBe('llama-3.3-70b-versatile');
    expect(getDefaultModels('google')[0]).toBe('gemini-2.5-flash');
    expect(getDefaultModels('openai')[0]).toBe('gpt-4o');
  });
});