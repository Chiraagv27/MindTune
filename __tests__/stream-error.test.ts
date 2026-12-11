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

  it('leaves prompt text alone when the marker is not a complete envelope', () => {
    const prompt = 'Explain __PP_ERROR__ handling.';
    expect(extractStreamError(prompt)).toBeNull();
    expect(stripStreamErrorEnvelope(prompt)).toBe(prompt);
  });

  it('does not treat underscores inside the error message as the frame end', () => {
    const prompt = 'Draft';
    const message = 'upstream __quota__ exceeded';
    const raw = `${prompt}\n${STREAM_ERROR_PREFIX}${JSON.stringify({ error: message })}${STREAM_ERROR_SUFFIX}\n`;
    expect(extractStreamError(raw)).toBe(message);
    expect(stripStreamErrorEnvelope(raw)).toBe(prompt);
  });
});
