import { streamText } from 'ai';
import type { NextRequest } from 'next/server';

import { getModeSystemPrompt } from '@/lib/prompts';
import { splitOptimizedOutput } from '@/lib/delimiter';
import { getLanguageModel, resolveModelList, hasServerKey } from '@/lib/providers';
import {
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
import { wrapStreamWithError } from '@/lib/server/streamError';
import type { Mode, OptimizeRequest, OptimizeVersion, ProviderId } from '@/lib/types';

function isMode(value: unknown): value is Mode {
  return (
    value === 'developer' ||
    value === 'beginner' ||
    value === 'step-by-step'
  );
}

function isProvider(value: unknown): value is ProviderId {
  return (
    value === 'google' ||
    value === 'openai' ||
    value === 'anthropic' ||
    value === 'groq'
  );
}

function resolveModelId(modelIds: string[], modelOverride?: string): string {
  const override = modelOverride?.trim();
  if (override && modelIds.includes(override)) return override;
  const id = modelIds[0];
  if (!id) throw new Error('No model configured for this provider');
  return id;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const burst = await consumeSharedLimit(`optimize:${auth.user.id}`, OPTIMIZE_USER_LIMIT, OPTIMIZE_WINDOW_MS);
    if (!burst.ok) return tooManyRequests(burst.retryAfter);
    const daily = await consumeSharedLimit(`optimize-day:${auth.user.id}`, OPTIMIZE_DAILY_LIMIT, DAILY_WINDOW_MS);
    if (!daily.ok) return tooManyRequests(daily.retryAfter);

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

    const mode: Mode = isMode(body.mode) ? body.mode : 'developer';
    const provider: ProviderId = isProvider(body.provider) ? body.provider : 'google';
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : undefined;
    const modelOverride = typeof body.model === 'string' ? body.model.trim() : undefined;

    // Check if we have a key (either BYOK or server-side)
    const hasKey = apiKey || hasServerKey(provider);
    if (!hasKey) {
      return Response.json(
        {
          error: 'Open Advanced, paste your API key, and verify it to continue.',
        },
        { status: 400 },
      );
    }

    const system = getModeSystemPrompt(mode);
    const modelIds = resolveModelList({ provider, model: modelOverride ?? '', apiKey });
    const modelId = resolveModelId(modelIds, modelOverride);
    const model = getLanguageModel({ provider, model: modelId, apiKey }, modelId);

    const sessionId = typeof body.session_id === 'string' ? body.session_id.trim() : '';
    const version = (body.version === 'v1' || body.version === 'v2' ? body.version : 'v2') as OptimizeVersion;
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
        if (error) {
          console.error('Failed to insert optimization log:', error);
        }
    }

    const result = streamText({
      model,
      system,
      prompt,
      maxOutputTokens: 8192,
      onFinish: async ({ text }) => {
        if (!sessionId) return;

        const { optimizedText, explanation, changes } = splitOptimizedOutput(text);
        const { error } = await auth.admin
          .from('optimization_logs')
          .update({
            optimized_length: optimizedText.length,
            explanation_length: explanation.length + changes.length,
            optimized_prompt: optimizedText,
            explanation: explanation,
            changes: changes,
          })
          .eq('session_id', sessionId)
          .eq('user_id', auth.user.id);
        
        if (error) {
          console.error('Failed to update optimization log onFinish:', error);
        }
      },
    });

    // We stream plain text; the client splits `---EXPLANATION---` live.
    //
    // streamText can fail *after* response headers are sent (e.g. a 402
    // RESOURCE_EXHAUSTED from the provider). Without wrapping, the client
    // receives a 200 with an empty body and shows nothing. wrapStreamWithError
    // turns a mid-stream failure into a detectable error envelope.
    const upstream = result.toTextStreamResponse({
      headers: {
        'x-promptperfect-provider': provider,
        'x-promptperfect-model': modelId,
      },
    });
    // Response.body is read-only, so build a new response that wraps the stream.
    return new Response(wrapStreamWithError(upstream.body as ReadableStream<Uint8Array>), {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: upstream.headers,
    });
  } catch (err) {
    console.error('[api/optimize]', err);
    return Response.json({ error: 'Failed to optimize prompt' }, { status: 500 });
  }
}
