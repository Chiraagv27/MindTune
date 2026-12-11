import { readApiError } from '@/lib/client/apiError';
import { authHeaders } from '@/lib/client/authHeader';
import type { Mode, ProviderId } from '@/lib/types';

export interface OptimizeApiArgs {
  prompt: string;
  mode: Mode;
  session_id?: string;
  user_id?: string;
  version?: 'v1' | 'v2';
  provider: ProviderId;
  apiKey?: string;
  model?: string;
  signal?: AbortSignal;
  onPending?: () => void;
}

export const OPTIMIZE_PENDING_NOTE = 'This longer prompt is tuning in the background.';

export interface OptimizeSyncResult {
  optimizedText: string;
  explanation: string;
  changes: string;
  rawText: string;
  provider: ProviderId;
  model: string;
}

function trimOrUndefined(value?: string) {
  const v = value?.trim();
  return v ? v : undefined;
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('The operation was aborted.', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function pollOptimizeJob(jobId: string, signal?: AbortSignal): Promise<OptimizeSyncResult> {
  const started = Date.now();
  while (Date.now() - started < 270_000) {
    if (signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError');
    const res = await fetch(`/api/jobs/${jobId}`, { headers: await authHeaders(), signal });
    if (!res.ok) throw new Error(await readApiError(res));
    const data = (await res.json()) as {
      status?: string;
      result?: OptimizeSyncResult;
      error?: string;
    };
    if (data.status === 'succeeded' && data.result) return data.result;
    if (data.status === 'failed') throw new Error(data.error || 'Optimization failed. Try again.');
    await wait(2000, signal);
  }
  throw new Error('This optimization is taking longer than expected. Try again.');
}

async function waitForQueuedOptimization(
  res: Response,
  args: OptimizeApiArgs,
): Promise<OptimizeSyncResult | null> {
  if (res.status !== 202) return null;
  const data = (await res.json()) as { jobId?: string };
  if (!data.jobId) throw new Error('Optimization could not be queued.');
  args.onPending?.();
  return pollOptimizeJob(data.jobId, args.signal);
}

export async function postOptimizeSync(args: OptimizeApiArgs): Promise<OptimizeSyncResult> {
  const res = await fetch('/api/optimize-sync', {
    method: 'POST',
    headers: await authHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({
      prompt: args.prompt.trim(),
      mode: args.mode,
      session_id: args.session_id?.trim() || undefined,
      user_id: args.user_id?.trim() || undefined,
      version: args.version,
      provider: args.provider,
      apiKey: trimOrUndefined(args.apiKey),
      model: trimOrUndefined(args.model),
    }),
    signal: args.signal,
  });

  const queued = await waitForQueuedOptimization(res, args);
  if (queued) return queued;
  if (!res.ok) throw new Error(await readApiError(res));
  return (await res.json()) as OptimizeSyncResult;
}

export async function postOptimizeStream(args: OptimizeApiArgs): Promise<{
  provider: ProviderId;
  model: string;
  reader: ReadableStreamDefaultReader<Uint8Array>;
}> {
  const res = await fetch('/api/optimize', {
    method: 'POST',
    headers: await authHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({
      prompt: args.prompt.trim(),
      mode: args.mode,
      session_id: args.session_id?.trim() || undefined,
      user_id: args.user_id?.trim() || undefined,
      version: args.version,
      provider: args.provider,
      apiKey: trimOrUndefined(args.apiKey),
      model: trimOrUndefined(args.model),
    }),
    signal: args.signal,
  });

  const queued = await waitForQueuedOptimization(res, args);
  if (queued) {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(queued.rawText));
        controller.close();
      },
    });
    return { provider: queued.provider, model: queued.model, reader: stream.getReader() };
  }

  if (!res.ok || !res.body) {
    throw new Error(await readApiError(res));
  }

  const provider = (res.headers.get('x-promptperfect-provider') as ProviderId | null) ?? args.provider;
  const model = res.headers.get('x-promptperfect-model') ?? '';
  return { provider, model, reader: res.body.getReader() };
}

export async function readUint8Stream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  onChunk: (chunkText: string) => void,
) {
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) onChunk(decoder.decode(value, { stream: true }));
  }
  onChunk(decoder.decode());
}

