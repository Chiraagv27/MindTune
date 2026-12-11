import { scrubString } from '@/lib/sentry/scrub';

const SENSITIVE_KEY =
  /^(prompt|prompts|apikey|api_key|authorization|cookie|password|email|question|body|input|output)$/i;

type Level = 'info' | 'warn' | 'error';

function sanitize(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (SENSITIVE_KEY.test(key)) continue;
    if (typeof value === 'string') out[key] = scrubString(value).slice(0, 300);
    else if (typeof value === 'number' || typeof value === 'boolean' || value == null) out[key] = value;
  }
  return out;
}

export function logEvent(level: Level, event: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...sanitize(fields),
  });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}
