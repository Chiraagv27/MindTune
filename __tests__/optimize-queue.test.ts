import { describe, expect, it } from 'vitest';

import {
  INGEST_TOPIC,
  LONG_OPTIMIZE_CHARS,
  OPTIMIZE_TOPIC,
  ingestQueueMessage,
  optimizeQueueMessage,
  queueRetry,
  shouldQueueOptimization,
} from '@/lib/server/queues';

describe('optimize queue', () => {
  it('publishes only the job id', () => {
    expect(optimizeQueueMessage('job-1')).toEqual({ jobId: 'job-1' });
    expect(Object.keys(optimizeQueueMessage('job-1'))).toEqual(['jobId']);
  });

  it('queues prompts at the long threshold', () => {
    expect(LONG_OPTIMIZE_CHARS).toBe(4000);
    expect(shouldQueueOptimization(3999)).toBe(false);
    expect(shouldQueueOptimization(4000)).toBe(true);
  });

  it('keeps ingestion messages free of document bytes', () => {
    expect(ingestQueueMessage({ jobId: 'job-2', userId: 'user-2' })).toEqual({
      jobId: 'job-2',
      userId: 'user-2',
      source: 'upload',
    });
  });

  it('uses topic names the queue accepts', () => {
    expect(OPTIMIZE_TOPIC).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(INGEST_TOPIC).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('acks after three deliveries and backs off before that', () => {
    expect(queueRetry(new Error('nope'), { deliveryCount: 1 })).toEqual({ afterSeconds: 5 });
    expect(queueRetry(new Error('nope'), { deliveryCount: 2 })).toEqual({ afterSeconds: 10 });
    expect(queueRetry(new Error('nope'), { deliveryCount: 3 })).toEqual({ acknowledge: true });
  });
});
