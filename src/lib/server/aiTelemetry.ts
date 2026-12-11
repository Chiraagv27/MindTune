type UsageLike = {
  inputTokens?: number | undefined;
  outputTokens?: number | undefined;
};

export function usageTokens(usage: UsageLike | undefined) {
  const input = usage?.inputTokens ?? 0;
  const output = usage?.outputTokens ?? 0;
  return { input, output, total: input + output };
}

type AiCallFields = { provider: string; model: string; mode?: string };

/**
 * AI SDK v7 telemetry for one model call.
 *
 * Prompt text and model output stay off the spans (`recordInputs` /
 * `recordOutputs`). Operation, provider, model, and mode are attached as
 * runtime context (`ai.settings.context.*`) because v7 removed the
 * `metadata` field. Model id, latency, and token usage still come from the
 * registered OpenTelemetry integration.
 */
export function aiTelemetry(operation: string, fields: AiCallFields) {
  const runtimeContext: {
    operation: string;
    provider: string;
    model: string;
    mode?: string;
  } = {
    operation,
    provider: fields.provider,
    model: fields.model,
  };
  const includeRuntimeContext: {
    operation: true;
    provider: true;
    model: true;
    mode?: true;
  } = {
    operation: true,
    provider: true,
    model: true,
  };
  if (fields.mode) {
    runtimeContext.mode = fields.mode;
    includeRuntimeContext.mode = true;
  }

  return {
    runtimeContext,
    telemetry: {
      isEnabled: true,
      recordInputs: false,
      recordOutputs: false,
      functionId: operation,
      includeRuntimeContext,
    },
  };
}
