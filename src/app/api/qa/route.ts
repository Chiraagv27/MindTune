import { generateText } from 'ai';
import type { NextRequest } from 'next/server';

import { getLanguageModel, hasServerKey, resolveModelList } from '@/lib/providers';
import { aiTelemetry, usageTokens } from '@/lib/server/aiTelemetry';
import { recordAiUsage } from '@/lib/server/aiSpend';
import { logEvent } from '@/lib/server/log';
import { reportServerError } from '@/lib/sentry/report';
import { requestIdFrom, withLoggedRoute } from '@/lib/server/withLoggedRoute';
import {
  consumeSharedLimit,
  consumeTokenBudget,
  DAILY_WINDOW_MS,
  estimateQaTokens,
  MAX_PROMPT_CHARS,
  MAX_QA_QUESTION_CHARS,
  QA_DAILY_LIMIT,
  QA_DAILY_TOKEN_BUDGET,
  QA_USER_LIMIT,
  QA_WINDOW_MS,
} from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import type { ProviderId } from '@/lib/types';

function isProvider(value: unknown): value is ProviderId {
  return (
    value === 'google' ||
    value === 'openai' ||
    value === 'anthropic' ||
    value === 'groq'
  );
}

/** POST /api/qa: answer a follow-up question about the optimized prompt; persists Q&A rows */
async function postQa(req: NextRequest) {
  const auth = await requireUser(req);
  if ('error' in auth) return auth.error;

  // Rate limit checks moved to after validation

  try {
    let body: {
      prompt?: unknown;
      explanation?: unknown;
      question?: unknown;
      provider?: unknown;
      apiKey?: unknown;
      model?: unknown;
      session_id?: unknown;
    };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return Response.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const optimizedPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const explanation = typeof body.explanation === 'string' ? body.explanation.trim() : '';
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const session_id = typeof body.session_id === 'string' ? body.session_id.trim() : '';
    const provider = isProvider(body.provider) ? body.provider : null;
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : undefined;
    const modelOverride = typeof body.model === 'string' ? body.model.trim() : undefined;

    if (!optimizedPrompt || !question || !session_id || !provider) {
      return Response.json({ error: 'prompt, question, session_id, and provider are required' }, { status: 400 });
    }
    if (
      question.length > MAX_QA_QUESTION_CHARS ||
      optimizedPrompt.length > MAX_PROMPT_CHARS ||
      explanation.length > MAX_PROMPT_CHARS
    ) {
      return Response.json({ error: 'That question is too long.' }, { status: 400 });
    }

    // Check rate limits AFTER validation but BEFORE consuming quota
    const burst = await consumeSharedLimit(`qa:${auth.user.id}`, QA_USER_LIMIT, QA_WINDOW_MS);
    if (!burst.ok) {
      return Response.json(
        { error: `Too many questions. Please wait ${burst.retryAfter} seconds and try again.` },
        { status: 429, headers: { 'Retry-After': String(burst.retryAfter) } },
      );
    }
    const daily = await consumeSharedLimit(`qa-day:${auth.user.id}`, QA_DAILY_LIMIT, DAILY_WINDOW_MS);
    if (!daily.ok) {
      return Response.json(
        { error: `Daily question limit reached. Try again in ${Math.ceil(daily.retryAfter / 3600)} hours.` },
        { status: 429, headers: { 'Retry-After': String(daily.retryAfter) } },
      );
    }

    const estimatedTokens = estimateQaTokens(optimizedPrompt.length, question.length);
    const tokenBudget = await consumeTokenBudget(
      auth.user.id,
      'qa-tokens',
      estimatedTokens,
      QA_DAILY_TOKEN_BUDGET,
      DAILY_WINDOW_MS,
    );
    if (!tokenBudget.ok) {
      return Response.json(
        { error: 'Daily token budget exceeded. Try again tomorrow.' },
        { status: 429, headers: { 'Retry-After': String(tokenBudget.retryAfter) } },
      );
    }

    const hasKey = Boolean(apiKey) || hasServerKey(provider);
    if (!hasKey) {
      return Response.json({ error: 'Missing API key for this provider' }, { status: 400 });
    }

    const { data: log, error: logErr } = await auth.admin
      .from('optimization_logs')
      .select('session_id')
      .eq('session_id', session_id)
      .eq('user_id', auth.user.id)
      .maybeSingle();

    if (logErr) {
      console.error('[api/qa] log lookup', logErr);
      return Response.json({ error: 'Could not answer that question.' }, { status: 500 });
    }
    if (!log) {
      return Response.json({ error: 'Session not found' }, { status: 404 });
    }

    const modelIds = resolveModelList({ provider, model: modelOverride ?? '', apiKey });
    const requested = modelOverride?.trim();
    const modelId = (requested && modelIds.includes(requested)) ? requested : modelIds[0];
    if (!modelId) {
      return Response.json({ error: 'No model available for provider' }, { status: 400 });
    }

    const model = getLanguageModel({ provider, model: modelId, apiKey }, modelId);

    const system = `You help users understand an optimized AI prompt and the edits that produced it.
Answer clearly and concisely. Use Markdown when it helps (short lists, bold for emphasis).
If the question is unrelated to the prompt or explanation, politely steer back to clarifying the prompt or the edits.
Do not invent API keys or instructions that were not present in the optimized prompt unless the user asks for general guidance.`;

    const userContent = `## Optimized prompt\n${optimizedPrompt}\n\n## What changed / why\n${explanation || '(none)'}\n\n## User question\n${question}`;

    const requestId = requestIdFrom(req);
    const started = Date.now();
    const { text, usage } = await generateText({
      model,
      system,
      prompt: userContent,
      maxOutputTokens: 2048,
      experimental_telemetry: aiTelemetry('qa', { provider, model: modelId }),
    });
    const tokens = usageTokens(usage);
    logEvent('info', 'ai.call', {
      requestId,
      operation: 'qa',
      provider,
      model: modelId,
      ok: true,
      durationMs: Date.now() - started,
      inputTokens: tokens.input,
      outputTokens: tokens.output,
    });
    await recordAiUsage(tokens.total, { operation: 'qa', provider, model: modelId });

    const answer = text.trim() || 'Sorry, no answer was generated.';

    // Only save to database after successful generation
    const { error: insUserErr } = await auth.admin.from('optimization_qa').insert({
      session_id,
      role: 'user',
      content: question,
    });
    if (insUserErr) {
      console.error('[api/qa] insert user', insUserErr);
    }

    const { error: insAsstErr } = await auth.admin.from('optimization_qa').insert({
      session_id,
      role: 'assistant',
      content: answer,
    });
    if (insAsstErr) {
      console.error('[api/qa] insert assistant', insAsstErr);
    }

    return Response.json({ answer });
  } catch (err) {
    logEvent('error', 'ai.call', {
      requestId: requestIdFrom(req),
      operation: 'qa',
      ok: false,
      error: err instanceof Error ? err.name : 'Error',
    });
    reportServerError(err, { operation: 'qa' });
    return Response.json({ error: 'Could not answer that question.' }, { status: 500 });
  }
}

export const POST = withLoggedRoute('POST /api/qa', postQa);
