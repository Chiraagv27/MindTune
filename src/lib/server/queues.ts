import { send } from '@vercel/queue';

import { logEvent } from '@/lib/server/log';
import { warnOnce } from '@/lib/warnOnce';

/**
 * Vercel Queues, not Workflow and not Inngest.
 * A long optimization is one unit of work that needs retries and a status
 * the UI can poll. Workflow is for multi-step runs that sleep or wait on
 * hooks. Inngest would add another broker. Queues is the Vercel-native fit:
 * `send` plus a consumer route, with Redis holding status because the
 * queue has no job-status API.
 *
 * Topic names must match [A-Za-z0-9_-]+.
 */
export const OPTIMIZE_TOPIC = 'mindtune-optimize';
export const INGEST_TOPIC = 'mindtune-ingest';

/** Prompts at least this long leave the request when the queue and Redis are up. */
export const LONG_OPTIMIZE_CHARS = 4000;

export const QUEUE_MAX_ATTEMPTS = 3;

export function shouldQueueOptimization(promptLength: number): boolean {
  return promptLength >= LONG_OPTIMIZE_CHARS;
}

/** Queue body is the job id only. The prompt and any API key stay in Redis. */
export function optimizeQueueMessage(jobId: string): { jobId: string } {
  return { jobId };
}

/**
 * Future document ingestion. The message names the job and the owner.
 * File bytes stay in storage, not on the queue.
 */
export function ingestQueueMessage(input: { jobId: string; userId: string }): {
  jobId: string;
  userId: string;
  source: 'upload';
} {
  return { jobId: input.jobId, userId: input.userId, source: 'upload' };
}

export function queueRetry(_error: unknown, metadata: { deliveryCount: number }) {
  if (metadata.deliveryCount >= QUEUE_MAX_ATTEMPTS) return { acknowledge: true as const };
  const afterSeconds = Math.min(60, 5 * 2 ** (metadata.deliveryCount - 1));
  return { afterSeconds };
}

export async function publishOptimizeJob(jobId: string): Promise<void> {
  try {
    await send(OPTIMIZE_TOPIC, optimizeQueueMessage(jobId), {
      idempotencyKey: jobId,
      retentionSeconds: 60 * 30,
    });
  } catch (err) {
    noteQueueFailure(err);
    throw err;
  }
}

function noteQueueFailure(err: unknown) {
  const name = err instanceof Error ? err.name : 'Error';
  const message = err instanceof Error ? err.message : '';
  if (name === 'UnauthorizedError' || /OIDC|local development|not configured/i.test(message)) {
    warnOnce(
      'vercel-queue',
      'Vercel Queues is not configured. Long optimizations run in the request.',
    );
    return;
  }
  logEvent('error', 'queue.publish', { error: name });
}
