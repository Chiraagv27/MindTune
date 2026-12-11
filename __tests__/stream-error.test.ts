import { describe, expect, it } from 'vitest';

import { extractStreamError, STREAM_ERROR_PREFIX, STREAM_ERROR_SUFFIX, stripStreamErrorEnvelope } from '@/lib/server/streamError';

describe('stream error envelope', () => {
  it('reads the error and removes it from the visible text', () => {
    const prompt = 'Rewrite this carefully.';
    const raw = `${prompt}\n${STREAM_ERROR_PREFIX}${JSON.stringify({ error: 'Quota exceeded' })}${STREAM_ERROR_SUFFIX}\n`;

    expect(extractStreamError(raw)).toBe('Quota exceeded');
    expect(stripStreamErrorEnvelope(raw)).toBe(prompt);
    expect(stripStreamErrorEnvelope(prompt)).toBe(prompt);
  });
});
