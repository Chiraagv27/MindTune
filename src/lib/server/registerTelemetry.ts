import { OpenTelemetry } from '@ai-sdk/otel';
import { registerTelemetry as registerAiSdkTelemetry } from 'ai';
import { registerOTel } from '@vercel/otel';
import type { SpanProcessor } from '@opentelemetry/sdk-trace-base';

import { scrubSpanAttributes } from '@/lib/sentry/scrub';
import { warnOnce } from '@/lib/warnOnce';

let started = false;
let aiSdkTelemetryRegistered = false;

function registerAiSdkOpenTelemetry() {
  if (aiSdkTelemetryRegistered) return;
  // runtimeContext writes operation, provider, model, and mode onto spans.
  // Prompt and output recording stay off at each call site.
  registerAiSdkTelemetry(new OpenTelemetry({ runtimeContext: true }));
  aiSdkTelemetryRegistered = true;
}

function scrubbingSpanProcessor(): SpanProcessor {
  return {
    onStart() {},
    onEnd(span) {
      scrubSpanAttributes(span.attributes as Record<string, unknown>);
    },
    forceFlush() {
      return Promise.resolve();
    },
    shutdown() {
      return Promise.resolve();
    },
  };
}

/** Start Vercel OpenTelemetry. Safe to call more than once. */
export function registerTelemetry() {
  if (started) return;
  const exporterConfigured = Boolean(
    process.env.VERCEL || process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim(),
  );
  if (!exporterConfigured) {
    warnOnce(
      'otel',
      'No OpenTelemetry exporter is configured. AI traces are recorded in-process and are not exported.',
    );
  }
  try {
    registerOTel({
      serviceName: process.env.OTEL_SERVICE_NAME?.trim() || 'mindtune',
      spanProcessors: [scrubbingSpanProcessor(), 'auto'],
    });
    registerAiSdkOpenTelemetry();
    started = true;
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (/already|registered/i.test(message)) {
      registerAiSdkOpenTelemetry();
      started = true;
      return;
    }
    warnOnce('otel', 'OpenTelemetry did not start. AI call traces are disabled.');
  }
}
