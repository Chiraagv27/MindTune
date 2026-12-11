import { handleCallback } from '@vercel/queue';

import {
  failOptimizeJob,
  processOptimizeJob,
  reportQueueFailure,
  shouldFailQueueAttempt,
} from '@/lib/server/optimizeJobs';
import { queueRetry } from '@/lib/server/queues';

export const maxDuration = 300;

export const POST = handleCallback<{ jobId?: string }>(
  async (message, metadata) => {
    const jobId = message?.jobId;
    if (!jobId) return;
    try {
      await processOptimizeJob(jobId);
    } catch (err) {
      if (shouldFailQueueAttempt(metadata.deliveryCount)) {
        await failOptimizeJob(jobId).catch(() => undefined);
        reportQueueFailure(err);
        return;
      }
      throw err;
    }
  },
  {
    visibilityTimeoutSeconds: 300,
    retry: queueRetry,
  },
);
