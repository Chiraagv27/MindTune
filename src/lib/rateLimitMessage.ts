export type LimitResult = { ok: true } | { ok: false; retryAfter: number };

export function retryAfterFromReset(resetMs: number, now = Date.now()): number {
  return Math.max(1, Math.ceil((resetMs - now) / 1000));
}

function waitPhrase(seconds: number): string {
  if (seconds < 60) return `${seconds} ${seconds === 1 ? 'second' : 'seconds'}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.ceil(seconds / 3600);
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

/** Plain sentence the existing error UI can show as-is. */
export function rateLimitMessage(retryAfter: number, subject = 'Too many requests'): string {
  const seconds = Math.max(1, Math.ceil(retryAfter));
  return `${subject}. Try again in ${waitPhrase(seconds)}.`;
}
