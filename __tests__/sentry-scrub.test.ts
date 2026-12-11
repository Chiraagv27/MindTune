import { describe, expect, it } from 'vitest';

import { scrubSentryEvent, scrubSpanAttributes, scrubString } from '@/lib/sentry/scrub';

describe('sentry scrubbing', () => {
  it('removes prompts, keys, and emails from events', () => {
    const event = {
      message: 'optimize failed for ada@example.com',
      extra: {
        prompt: 'Rewrite this private note',
        apiKey: 'sk-live-secret-value',
        model: 'gemini-2.5-flash',
      },
      request: {
        url: 'https://mindtune.app/api/optimize',
        data: { prompt: 'Rewrite this private note' },
        headers: {
          authorization: 'Bearer super-secret-token',
          'content-type': 'application/json',
        },
      },
    };

    const scrubbed = scrubSentryEvent(event);
    const serialized = JSON.stringify(scrubbed);

    expect(scrubbed.extra.prompt).toBe('[redacted]');
    expect(scrubbed.extra.apiKey).toBe('[redacted]');
    expect(scrubbed.extra.model).toBe('gemini-2.5-flash');
    expect(scrubbed.request.data).toBe('[redacted]');
    expect(scrubbed.request.headers.authorization).toBe('[redacted]');
    expect(scrubbed.request.headers['content-type']).toBe('application/json');
    expect(serialized).not.toContain('Rewrite this private note');
    expect(serialized).not.toContain('sk-live-secret-value');
    expect(serialized).not.toContain('super-secret-token');
    expect(serialized).not.toContain('ada@example.com');
    expect(scrubbed.message).toContain('[email]');
  });

  it('redacts bearer tokens and provider keys inside strings', () => {
    expect(scrubString('denied Bearer abc.def-123 for sk-proj-abcdefghij')).toBe(
      'denied Bearer [redacted] for [redacted]',
    );
  });

  it('drops prompt span attributes and keeps token counts', () => {
    const attributes: Record<string, unknown> = {
      'ai.model.id': 'gemini-2.5-flash',
      'ai.usage.inputTokens': 120,
      'ai.usage.outputTokens': 80,
      'ai.prompt': 'call me at ada@example.com',
      'gen_ai.completion': 'the rewritten prompt',
    };

    scrubSpanAttributes(attributes);

    expect(attributes['ai.model.id']).toBe('gemini-2.5-flash');
    expect(attributes['ai.usage.inputTokens']).toBe(120);
    expect(attributes['ai.usage.outputTokens']).toBe(80);
    expect(attributes['ai.prompt']).toBe('[redacted]');
    expect(attributes['gen_ai.completion']).toBe('[redacted]');
  });
});
