import { handleCallback } from '@vercel/queue';

import { logEvent } from '@/lib/server/log';
import { queueRetry } from '@/lib/server/queues';

export const maxDuration = 300;

/**
 * Pattern for a future document-ingestion worker. The handler acknowledges
 * the message today. When ingestion is implemented, throw to use the same
 * retry policy. Do not put file bytes on the queue.
 */
export const POST = handleCallback<{ jobId?: string; userId?: string; source?: string }>(
  async (message) => {
    if (!message?.jobId) return;
    logEvent('info', 'queue.ingest', { source: message.source === 'upload' ? 'upload' : 'unknown' });
  },
  {
    visibilityTimeoutSeconds: 300,
    retry: queueRetry,
  },
);
