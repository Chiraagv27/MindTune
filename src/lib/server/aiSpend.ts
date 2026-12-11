import * as Sentry from '@sentry/nextjs';

import { isSentryEnabled } from '@/lib/sentry/state';
import { logEvent } from '@/lib/server/log';
import { getRedis, warnRedisMissing } from '@/lib/server/redis';

/** Default daily token total that raises one alert. Set the env var to 0 to disable. */
export const DEFAULT_DAILY_TOKEN_THRESHOLD = 1_000_000;

const memoryTotals = new Map<string, number>();
const memoryAlerts = new Set<string>();

export function dailyTokenThreshold(): number {
  const raw = process.env.AI_SPEND_DAILY_TOKEN_THRESHOLD?.trim();
  if (!raw) return DEFAULT_DAILY_TOKEN_THRESHOLD;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return DEFAULT_DAILY_TOKEN_THRESHOLD;
  return value;
}

export function shouldAlertSpend(total: number, threshold: number, alreadyAlerted: boolean): boolean {
  if (threshold <= 0) return false;
  return total >= threshold && !alreadyAlerted;
}

function dayStamp(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

async function addTokens(day: string, tokens: number): Promise<{ total: number; alreadyAlerted: boolean }> {
  const redis = getRedis();
  if (!redis) {
    warnRedisMissing('AI spend totals are kept in memory for this process only.');
    const total = (memoryTotals.get(day) ?? 0) + tokens;
    memoryTotals.set(day, total);
    return { total, alreadyAlerted: memoryAlerts.has(day) };
  }

  const total = await redis.incrby(`mindtune:spend:${day}`, tokens);
  if (total === tokens) await redis.expire(`mindtune:spend:${day}`, 60 * 60 * 48);
  const marked = await redis.get(`mindtune:spend:alerted:${day}`);
  return { total, alreadyAlerted: marked != null };
}

async function markAlerted(day: string): Promise<boolean> {
  const redis = getRedis();
  if (!redis) {
    if (memoryAlerts.has(day)) return false;
    memoryAlerts.add(day);
    return true;
  }
  const marked = await redis.set(`mindtune:spend:alerted:${day}`, '1', { nx: true, ex: 60 * 60 * 48 });
  return marked === 'OK';
}

/** Record real token usage and alert once when the UTC daily total crosses the threshold. */
export async function recordAiUsage(
  tokens: number,
  meta: { operation: string; provider: string; model: string },
) {
  if (!Number.isFinite(tokens) || tokens <= 0) return;
  const threshold = dailyTokenThreshold();
  if (threshold === 0) return;

  try {
    const day = dayStamp();
    const { total, alreadyAlerted } = await addTokens(day, tokens);
    if (!shouldAlertSpend(total, threshold, alreadyAlerted)) return;
    const first = await markAlerted(day);
    if (!first) return;

    logEvent('warn', 'ai.spend.alert', {
      day,
      total,
      threshold,
      operation: meta.operation,
      provider: meta.provider,
      model: meta.model,
    });

    if (isSentryEnabled()) {
      Sentry.captureMessage('AI token spend exceeded the daily threshold.', {
        level: 'warning',
        tags: { kind: 'ai-spend', operation: meta.operation, provider: meta.provider },
        extra: { day, total, threshold },
      });
    }
  } catch {
    logEvent('error', 'ai.spend.record', { ok: false, error: 'Error' });
  }
}
