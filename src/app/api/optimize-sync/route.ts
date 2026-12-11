import { generateText } from 'ai';
import type { NextRequest } from 'next/server';

import { getModeSystemPrompt } from '@/lib/prompts';
import { splitOptimizedOutput } from '@/lib/delimiter';
import { getLanguageModel, resolveModelList, hasServerKey } from '@/lib/providers';
import { aiTelemetry, usageTokens } from '@/lib/server/aiTelemetry';
import { recordAiUsage } from '@/lib/server/aiSpend';
import { logEvent } from '@/lib/server/log';
import { tryEnqueueOptimize } from '@/lib/server/optimizeJobs';
import { lookupOptimizationCache, rememberOptimization } from '@/lib/server/optimizeCache';
import { shouldQueueOptimization } from '@/lib/server/queues';
import { reportServerError } from '@/lib/sentry/report';
import { requestIdFrom, withLoggedRoute } from '@/lib/server/withLoggedRoute';
import {
  consumeBurst,
  consumeSharedLimit,
  consumeTokenBudget,
  DAILY_WINDOW_MS,
  estimateOptimizeTokens,
  MAX_PROMPT_CHARS,
  OPTIMIZE_DAILY_LIMIT,
  OPTIMIZE_DAILY_TOKEN_BUDGET,
  OPTIMIZE_USER_LIMIT,
  OPTIMIZE_WINDOW_MS,
  tooManyRequests,
} from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import type { Mode, OptimizeRequest, OptimizeVersion, ProviderId } from '@/lib/types';

function isMode(value: unknown): value is Mode {
  return value === 'developer' || value === 'beginner' || value === 'step-by-step';
}

function isProvider(value: unknown): value is ProviderId {
  return value === 'google' || value === 'openai' || value === 'anthropic' || value === 'groq';
}

function resolveModelId(modelIds: string[], modelOverride?: string): string {
  const override = modelOverride?.trim();
  if (override && modelIds.includes(override)) return override;
  const id = modelIds[0];
  if (!id) throw new Error('No model configured for this provider');
  return id;
}

/**
 * POST /api/optimize-sync
 * Non-streaming variant of /api/optimize. Used by the v1 (non-streaming)
 * code path in useOptimizePrompt. Returns the full result in one response.
 */
async function postOptimizeSync(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const burst = await consumeBurst(`optimize:${auth.user.id}`, OPTIMIZE_USER_LIMIT, OPTIMIZE_WINDOW_MS, 'shared');
    if (!burst.ok) return tooManyRequests(burst.retryAfter);

    let body: Partial<OptimizeRequest>;
    try {
      body = (await req.json()) as Partial<OptimizeRequest>;
    } catch {
      return Response.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      return Response.json({ error: 'prompt is required' }, { status: 400 });
    }
    if (prompt.length > MAX_PROMPT_CHARS) {
      return Response.json({ error: 'Prompt is too long.' }, { status: 400 });
    }

    const mode: Mode = isMode(body.mode) ? body.mode : 'developer';
    const provider: ProviderId = isProvider(body.provider) ? body.provider : 'google';
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : undefined;
    const modelOverride = typeof body.model === 'string' ? body.model.trim() : undefined;

    const hasKey = apiKey || hasServerKey(provider);
    if (!hasKey) {
      return Response.json(
        { error: 'Open Advanced, paste your API key, and verify it to continue.' },
        { status: 400 },
      );
    }

    const system = getModeSystemPrompt(mode);
    const modelIds = resolveModelList({ provider, model: modelOverride ?? '', apiKey });
    const modelId = resolveModelId(modelIds, modelOverride);
    const model = getLanguageModel({ provider, model: modelId, apiKey }, modelId);

    const sessionId = typeof body.session_id === 'string' ? body.session_id.trim() : '';
    const version = (body.version === 'v1' || body.version === 'v2' ? body.version : 'v2') as OptimizeVersion;
    const cacheIdentity = {
      userId: auth.user.id,
      prompt,
      mode,
      provider,
      model: modelId,
      version,
      apiKey,
    };
    const cached = await lookupOptimizationCache(cacheIdentity);
    if (cached) {
      if (sessionId) {
        const { error } = await auth.admin.from('optimization_logs').insert({
          session_id: sessionId,
          user_id: auth.user.id,
          mode,
          version,
          provider,
          model: modelId,
          prompt_length: prompt.length,
          original_prompt: prompt,
          optimized_length: cached.optimizedText.length,
          explanation_length: cached.explanation.length + cached.changes.length,
          optimized_prompt: cached.optimizedText,
          explanation: cached.explanation,
          changes: cached.changes,
        });
        if (error) console.error('Failed to insert cached optimization log:', error);
      }
      logEvent('info', 'optimize.cache', { hit: true, provider, model: modelId });
      return Response.json({
        optimizedText: cached.optimizedText,
        explanation: cached.explanation,
        changes: cached.changes,
        rawText: cached.rawText,
        provider,
        model: modelId,
      });
    }

    const daily = await consumeSharedLimit(`optimize-day:${auth.user.id}`, OPTIMIZE_DAILY_LIMIT, DAILY_WINDOW_MS);
    if (!daily.ok) return tooManyRequests(daily.retryAfter);

    const estimatedTokens = estimateOptimizeTokens(prompt.length);
    const tokenBudget = await consumeTokenBudget(
      auth.user.id,
      'optimize-tokens',
      estimatedTokens,
      OPTIMIZE_DAILY_TOKEN_BUDGET,
      DAILY_WINDOW_MS,
    );
    if (!tokenBudget.ok) {
      return Response.json(
        { error: 'Daily token budget exceeded. Try again tomorrow.' },
        { status: 429, headers: { 'Retry-After': String(tokenBudget.retryAfter) } },
      );
    }

    if (sessionId) {
      const { error } = await auth.admin.from('optimization_logs').insert({
          session_id: sessionId,
          user_id: auth.user.id,
          mode,
          version,
          provider,
          model: modelId,
          prompt_length: prompt.length,
          original_prompt: prompt,
          optimized_length: 0,
          explanation_length: 0,
        });
        if (error) console.error('Failed to insert optimization log:', error);
    }

    if (shouldQueueOptimization(prompt.length)) {
      const jobId = crypto.randomUUID();
      const queued = await tryEnqueueOptimize({
        jobId,
        userId: auth.user.id,
        prompt,
        mode,
        provider,
        model: modelId,
        apiKey,
        sessionId,
        version,
      });
      if (queued) {
        logEvent('info', 'optimize.queued', { provider, model: modelId, promptLength: prompt.length });
        return Response.json(
          { jobId, status: 'queued' },
          { status: 202, headers: { 'Retry-After': '2' } },
        );
      }
    }

    const requestId = requestIdFrom(req);
    const started = Date.now();
    const { text, usage } = await generateText({
      model,
      system,
      prompt,
      maxOutputTokens: 8192,
      experimental_telemetry: aiTelemetry('optimize-sync', { provider, model: modelId, mode }),
    });
    const tokens = usageTokens(usage);
    logEvent('info', 'ai.call', {
      requestId,
      operation: 'optimize-sync',
      provider,
      model: modelId,
      ok: true,
      durationMs: Date.now() - started,
      inputTokens: tokens.input,
      outputTokens: tokens.output,
    });
    await recordAiUsage(tokens.total, { operation: 'optimize-sync', provider, model: modelId });

    const { optimizedText, explanation, changes } = splitOptimizedOutput(text);
    await rememberOptimization(cacheIdentity, {
      optimizedText,
      explanation,
      changes,
      rawText: text,
      provider,
      model: modelId,
    });

    if (sessionId) {
      const { error } = await auth.admin
        .from('optimization_logs')
        .update({
          optimized_length: optimizedText.length,
          explanation_length: explanation.length + changes.length,
          optimized_prompt: optimizedText,
          explanation,
          changes,
        })
        .eq('session_id', sessionId)
        .eq('user_id', auth.user.id);
      if (error) console.error('Failed to update optimization log:', error);
    }

    return Response.json({
      optimizedText,
      explanation,
      changes,
      rawText: text,
      provider,
      model: modelId,
    });
  } catch (err) {
    logEvent('error', 'ai.call', {
      requestId: requestIdFrom(req),
      operation: 'optimize-sync',
      ok: false,
      error: err instanceof Error ? err.name : 'Error',
    });
    reportServerError(err, { operation: 'optimize-sync' });
    return Response.json({ error: 'Failed to optimize prompt' }, { status: 500 });
  }
}

export const POST = withLoggedRoute('POST /api/optimize-sync', postOptimizeSync);