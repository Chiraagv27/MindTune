import { NextRequest, NextResponse } from 'next/server';
import { generateText } from 'ai';
import { getLanguageModel, getDefaultModels } from '@/lib/providers';
import { aiTelemetry, usageTokens } from '@/lib/server/aiTelemetry';
import { recordAiUsage } from '@/lib/server/aiSpend';
import { logEvent } from '@/lib/server/log';
import { consumeSharedLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { requestIdFrom, withLoggedRoute } from '@/lib/server/withLoggedRoute';
import type { ProviderId } from '@/lib/types';

const VALID_PROVIDERS: ProviderId[] = ['google', 'openai', 'anthropic', 'groq'];

function isProvider(p: unknown): p is ProviderId {
  return VALID_PROVIDERS.includes(p as ProviderId);
}

async function postVerifyKey(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeSharedLimit(`verify-key:${auth.user.id}`, 10, 10 * 60 * 1000);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { provider, apiKey } = await req.json();

    if (!isProvider(provider)) {
      return NextResponse.json({ error: 'Invalid provider' }, { status: 400 });
    }
    if (!apiKey?.trim()) {
      return NextResponse.json({ error: 'API key is required' }, { status: 400 });
    }

    const models = getDefaultModels(provider);
    if (!models.length) {
      return NextResponse.json({ error: 'No models available for provider' }, { status: 400 });
    }

    const requestId = requestIdFrom(req);
    const started = Date.now();
    const modelId = models[0];
    const { usage } = await generateText({
      model: getLanguageModel({ provider, apiKey: apiKey.trim(), model: '' }, modelId),
      prompt: 'Say "ok".',
      maxOutputTokens: 5,
      experimental_telemetry: aiTelemetry('verify-key', { provider, model: modelId }),
    });
    const tokens = usageTokens(usage);
    logEvent('info', 'ai.call', {
      requestId,
      operation: 'verify-key',
      provider,
      model: modelId,
      ok: true,
      durationMs: Date.now() - started,
      inputTokens: tokens.input,
      outputTokens: tokens.output,
    });
    await recordAiUsage(tokens.total, { operation: 'verify-key', provider, model: modelId });

    return NextResponse.json({ valid: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    let reason = 'Invalid API key or insufficient permissions.';

    if (msg.toLowerCase().includes('api key') || msg.toLowerCase().includes('authentication') || msg.includes('401') || msg.includes('403')) {
      reason = 'Invalid API key.';
    } else if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate limit')) {
      reason = 'Key is valid but rate limited or quota exceeded.';
    } else if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
      reason = 'Model not found, but your key may still be valid.';
    }

    return NextResponse.json({ valid: false, reason }, { status: 200 });
  }
}

export const POST = withLoggedRoute('POST /api/verify-key', postVerifyKey);
