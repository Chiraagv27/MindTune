import { generateText } from 'ai';

import { splitOptimizedOutput } from '@/lib/delimiter';
import { getModeSystemPrompt } from '@/lib/prompts';
import { getLanguageModel, hasServerKey } from '@/lib/providers';
import { aiTelemetry, usageTokens } from '@/lib/server/aiTelemetry';
import { recordAiUsage } from '@/lib/server/aiSpend';
import { logEvent } from '@/lib/server/log';
import { rememberOptimization } from '@/lib/server/optimizeCache';
import { getRedis, warnRedisMissing } from '@/lib/server/redis';
import { publishOptimizeJob, QUEUE_MAX_ATTEMPTS } from '@/lib/server/queues';
import { getSupabaseAdminClient } from '@/lib/server/adminClient';
import { reportServerError } from '@/lib/sentry/report';
import type { Mode, OptimizeVersion, ProviderId } from '@/lib/types';

const PAYLOAD_TTL_SECONDS = 60 * 30;
const STATUS_TTL_SECONDS = 60 * 60 * 24;

export interface OptimizeJobPayload {
  jobId: string;
  userId: string;
  prompt: string;
  mode: Mode;
  provider: ProviderId;
  model: string;
  apiKey?: string;
  sessionId: string;
  version: OptimizeVersion;
}

export interface OptimizeJobResult {
  optimizedText: string;
  explanation: string;
  changes: string;
  rawText: string;
  provider: ProviderId;
  model: string;
}

export interface OptimizeJobState {
  userId: string;
  status: 'queued' | 'running' | 'succeeded' | 'failed';
  result: OptimizeJobResult | null;
  error: string | null;
}

function payloadKey(jobId: string) {
  return `mindtune:job-payload:${jobId}`;
}

function statusKey(jobId: string) {
  return `mindtune:job:${jobId}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value) return null;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
  return typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function readState(value: unknown): OptimizeJobState | null {
  const data = asRecord(value);
  if (!data || typeof data.userId !== 'string') return null;
  const status = data.status;
  if (status !== 'queued' && status !== 'running' && status !== 'succeeded' && status !== 'failed') {
    return null;
  }
  const result = readResult(data.result);
  return {
    userId: data.userId,
    status,
    result,
    error: typeof data.error === 'string' ? data.error : null,
  };
}

function readResult(value: unknown): OptimizeJobResult | null {
  const data = asRecord(value);
  if (!data) return null;
  if (typeof data.optimizedText !== 'string' || typeof data.rawText !== 'string') return null;
  const provider = data.provider;
  if (provider !== 'google' && provider !== 'openai' && provider !== 'anthropic' && provider !== 'groq') {
    return null;
  }
  return {
    optimizedText: data.optimizedText,
    explanation: typeof data.explanation === 'string' ? data.explanation : '',
    changes: typeof data.changes === 'string' ? data.changes : '',
    rawText: data.rawText,
    provider,
    model: typeof data.model === 'string' ? data.model : '',
  };
}

function readPayload(value: unknown): OptimizeJobPayload | null {
  const data = asRecord(value);
  if (!data) return null;
  if (typeof data.jobId !== 'string' || typeof data.userId !== 'string' || typeof data.prompt !== 'string') {
    return null;
  }
  if (data.mode !== 'developer' && data.mode !== 'beginner' && data.mode !== 'step-by-step') return null;
  if (
    data.provider !== 'google' &&
    data.provider !== 'openai' &&
    data.provider !== 'anthropic' &&
    data.provider !== 'groq'
  ) {
    return null;
  }
  if (typeof data.model !== 'string' || typeof data.sessionId !== 'string') return null;
  const version = data.version === 'v1' || data.version === 'v2' ? data.version : null;
  if (!version) return null;
  return {
    jobId: data.jobId,
    userId: data.userId,
    prompt: data.prompt,
    mode: data.mode,
    provider: data.provider,
    model: data.model,
    apiKey: typeof data.apiKey === 'string' && data.apiKey ? data.apiKey : undefined,
    sessionId: data.sessionId,
    version,
  };
}

async function writeState(jobId: string, state: OptimizeJobState) {
  const redis = getRedis();
  if (!redis) return;
  await redis.set(statusKey(jobId), state, { ex: STATUS_TTL_SECONDS });
}

async function deletePayload(jobId: string) {
  const redis = getRedis();
  if (!redis) return;
  await redis.del(payloadKey(jobId));
}

/**
 * Store the prompt (and optional bring-your-own key) in Redis, then publish
 * `{ jobId }` only. Returns false when Redis or the queue is unavailable so
 * the caller can keep the inline path.
 */
export async function tryEnqueueOptimize(payload: OptimizeJobPayload): Promise<boolean> {
  const redis = getRedis();
  if (!redis) {
    warnRedisMissing('Long optimizations stay on the request path.');
    return false;
  }

  const state: OptimizeJobState = {
    userId: payload.userId,
    status: 'queued',
    result: null,
    error: null,
  };

  try {
    await redis.set(payloadKey(payload.jobId), payload, { ex: PAYLOAD_TTL_SECONDS });
    await redis.set(statusKey(payload.jobId), state, { ex: STATUS_TTL_SECONDS });
  } catch (err) {
    logEvent('error', 'queue.enqueue', { error: err instanceof Error ? err.name : 'Error' });
    return false;
  }

  try {
    await publishOptimizeJob(payload.jobId);
    return true;
  } catch {
    await redis.del(payloadKey(payload.jobId)).catch(() => undefined);
    await redis.del(statusKey(payload.jobId)).catch(() => undefined);
    return false;
  }
}

export async function readOptimizeJob(jobId: string): Promise<OptimizeJobState | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    return readState(await redis.get(statusKey(jobId)));
  } catch (err) {
    logEvent('error', 'queue.status', { error: err instanceof Error ? err.name : 'Error' });
    return null;
  }
}

export async function failOptimizeJob(jobId: string) {
  const current = await readOptimizeJob(jobId);
  if (!current || current.status === 'succeeded') return;
  await writeState(jobId, {
    ...current,
    status: 'failed',
    error: 'Optimization failed. Try again.',
  });
  await deletePayload(jobId).catch(() => undefined);
}

export async function processOptimizeJob(jobId: string) {
  const current = await readOptimizeJob(jobId);
  if (!current || current.status === 'succeeded' || current.status === 'failed') return;

  const redis = getRedis();
  if (!redis) {
    warnRedisMissing('Long optimizations stay on the request path.');
    throw new Error('Redis unavailable');
  }

  const payload = readPayload(await redis.get(payloadKey(jobId)));
  if (!payload) {
    await writeState(jobId, {
      ...current,
      status: 'failed',
      error: 'This optimization expired. Try again.',
    });
    return;
  }

  if (!payload.apiKey && !hasServerKey(payload.provider)) {
    await writeState(jobId, {
      ...current,
      status: 'failed',
      error: 'Missing API key for this provider.',
    });
    await deletePayload(jobId);
    return;
  }

  await writeState(jobId, { ...current, status: 'running', error: null });

  const started = Date.now();
  const model = getLanguageModel(
    { provider: payload.provider, apiKey: payload.apiKey, model: payload.model },
    payload.model,
  );
  const { text, usage } = await generateText({
    model,
    system: getModeSystemPrompt(payload.mode),
    prompt: payload.prompt,
    maxOutputTokens: 8192,
    experimental_telemetry: aiTelemetry('optimize-job', {
      provider: payload.provider,
      model: payload.model,
      mode: payload.mode,
    }),
  });
  const tokens = usageTokens(usage);
  logEvent('info', 'ai.call', {
    operation: 'optimize-job',
    provider: payload.provider,
    model: payload.model,
    ok: true,
    durationMs: Date.now() - started,
    inputTokens: tokens.input,
    outputTokens: tokens.output,
  });
  await recordAiUsage(tokens.total, {
    operation: 'optimize-job',
    provider: payload.provider,
    model: payload.model,
  });

  const { optimizedText, explanation, changes } = splitOptimizedOutput(text);
  const result: OptimizeJobResult = {
    optimizedText,
    explanation,
    changes,
    rawText: text,
    provider: payload.provider,
    model: payload.model,
  };
  await rememberOptimization(
    {
      userId: payload.userId,
      prompt: payload.prompt,
      mode: payload.mode,
      provider: payload.provider,
      model: payload.model,
      version: payload.version,
      apiKey: payload.apiKey,
    },
    result,
  );

  if (payload.sessionId) {
    const admin = getSupabaseAdminClient();
    if (admin) {
      const { error } = await admin
        .from('optimization_logs')
        .update({
          optimized_length: optimizedText.length,
          explanation_length: explanation.length + changes.length,
          optimized_prompt: optimizedText,
          explanation,
          changes,
        })
        .eq('session_id', payload.sessionId)
        .eq('user_id', payload.userId);
      if (error) logEvent('error', 'optimize.job.log', { error: 'update' });
    }
  }

  await writeState(jobId, { userId: payload.userId, status: 'succeeded', result, error: null });
  await deletePayload(jobId);
}

export function shouldFailQueueAttempt(deliveryCount: number) {
  return deliveryCount >= QUEUE_MAX_ATTEMPTS;
}

export function reportQueueFailure(err: unknown) {
  logEvent('error', 'queue.optimize', { error: err instanceof Error ? err.name : 'Error' });
  reportServerError(err, { operation: 'optimize-job' });
}
