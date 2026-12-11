import type { AttributeValue } from '@opentelemetry/api';

type UsageLike = {
  inputTokens?: number | undefined;
  outputTokens?: number | undefined;
};

export function usageTokens(usage: UsageLike | undefined) {
  const input = usage?.inputTokens ?? 0;
  const output = usage?.outputTokens ?? 0;
  return { input, output, total: input + output };
}

/**
 * AI SDK telemetry that records model, latency, and token usage.
 * Prompt text and model output are not attached to spans.
 */
export function aiTelemetry(
  operation: string,
  fields: { provider: string; model: string; mode?: string },
) {
  const metadata: Record<string, AttributeValue> = {
    operation,
    provider: fields.provider,
    model: fields.model,
  };
  if (fields.mode) metadata.mode = fields.mode;
  return {
    isEnabled: true,
    recordInputs: false,
    recordOutputs: false,
    functionId: operation,
    metadata,
  };
}
