import { describe, expect, it } from 'vitest';

import { aiTelemetry } from '@/lib/server/aiTelemetry';

describe('AI SDK telemetry settings', () => {
  it('keeps prompts off spans and labels the call', () => {
    const settings = aiTelemetry('optimize', {
      provider: 'google',
      model: 'gemini-2.5-flash',
      mode: 'developer',
    });

    expect(settings.telemetry).toEqual({
      isEnabled: true,
      recordInputs: false,
      recordOutputs: false,
      functionId: 'optimize',
      includeRuntimeContext: {
        operation: true,
        provider: true,
        model: true,
        mode: true,
      },
    });
    expect(settings.runtimeContext).toEqual({
      operation: 'optimize',
      provider: 'google',
      model: 'gemini-2.5-flash',
      mode: 'developer',
    });
    expect(JSON.stringify(settings)).not.toMatch(/prompt|apiKey/i);
  });

  it('omits mode when the caller has none', () => {
    const settings = aiTelemetry('qa', { provider: 'groq', model: 'llama-3.3-70b-versatile' });
    expect(settings.runtimeContext.mode).toBeUndefined();
    expect(settings.telemetry.includeRuntimeContext).not.toHaveProperty('mode');
  });
});
