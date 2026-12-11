import { generateText } from 'ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';

import { getModeSystemPrompt } from '@/lib/prompts';
import { splitOptimizedOutput } from '@/lib/delimiter';
import { getLanguageModel, resolveModelList, hasServerKey } from '@/lib/providers';
import {
  consumeSharedLimit,
  DAILY_WINDOW_MS,
  MAX_PROMPT_CHARS,
  OPTIMIZE_DAILY_LIMIT,
  OPTIMIZE_USER_LIMIT,
  OPTIMIZE_WINDOW_MS,
  tooManyRequests,
} from '@/lib/server/rateLimit';
import { discardOptimizationLog } from '@/lib/server/optimizationLog';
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
export async function POST(req: NextRequest) {
  let inserted = false;
  let logId = '';
  let userId = '';
  let admin: SupabaseClient | null = null;

  const dropLog = async () => {
    if (!inserted || !admin || !logId) return;
    inserted = false;
    await discardOptimizationLog(admin, userId, logId);
  };

  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;
    admin = auth.admin;
    userId = auth.user.id;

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

    if (sessionId) {
      const { data, error } = await auth.admin
        .from('optimization_logs')
        .insert({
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
        })
        .select('id')
        .maybeSingle();
      if (error || !data?.id) console.error('Failed to insert optimization log:', error);
      else {
        inserted = true;
        logId = data.id;
      }
    }

    const { text } = await generateText({
      model,
      system,
      prompt,
      maxOutputTokens: 8192,
      abortSignal: req.signal,
    });

    const { optimizedText, explanation, changes } = splitOptimizedOutput(text);

    if (inserted) {
      const { error } = await auth.admin
        .from('optimization_logs')
        .update({
          optimized_length: optimizedText.length,
          explanation_length: explanation.length + changes.length,
          optimized_prompt: optimizedText,
          explanation,
          changes,
        })
        .eq('id', logId)
        .eq('user_id', auth.user.id);
      if (error) console.error('Failed to update optimization log:', error);
      inserted = false;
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
    await dropLog();
    console.error('[api/optimize-sync]', err);
    return Response.json({ error: 'Failed to optimize prompt' }, { status: 500 });
  }
}