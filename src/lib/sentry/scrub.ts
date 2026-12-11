const REDACTED = '[redacted]';

const SENSITIVE_KEY =
  /^(prompt|prompts|apikey|api_key|authorization|cookie|cookies|password|passwd|secret|email|question|original_prompt|optimized_prompt|explanation|changes|set-cookie|x-api-key|query_string)$/i;

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const BEARER = /Bearer\s+[A-Za-z0-9._\-+/=]+/gi;
const SECRET_TOKEN = /\b(?:sk|sk-ant|sk-proj|rk)-[A-Za-z0-9_-]{8,}\b/g;

export function scrubString(value: string): string {
  return value.replace(EMAIL, '[email]').replace(BEARER, 'Bearer [redacted]').replace(SECRET_TOKEN, REDACTED);
}

function scrub(value: unknown, key?: string): unknown {
  if (key && SENSITIVE_KEY.test(key)) return REDACTED;

  if (key === 'request' && value && typeof value === 'object') {
    const request = { ...(value as Record<string, unknown>) };
    if ('data' in request) request.data = REDACTED;
    if ('cookies' in request) request.cookies = REDACTED;
    return scrub(request, 'request-fields');
  }

  if (typeof value === 'string') {
    const cleaned = scrubString(value);
    return cleaned.length > 240 ? `${cleaned.slice(0, 240)}...` : cleaned;
  }

  if (Array.isArray(value)) return value.map((item) => scrub(item));

  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [childKey, child] of Object.entries(value as Record<string, unknown>)) {
      out[childKey] = scrub(child, childKey);
    }
    return out;
  }

  return value;
}

/** Drop prompts, keys, and other personal data before an event leaves the process. */
export function scrubSentryEvent<T>(event: T): T {
  return scrub(event) as T;
}

const SPAN_SENSITIVE =
  /(^|\.)(prompt|prompts|messages|completion|api[_-]?key|authorization|cookie|email|password|secret)($|\.)/i;

/** Mutates span attributes in place. Token counts and model ids stay. */
export function scrubSpanAttributes(attributes: Record<string, unknown>): void {
  for (const key of Object.keys(attributes)) {
    const value = attributes[key];
    if (SPAN_SENSITIVE.test(key)) {
      attributes[key] = REDACTED;
      continue;
    }
    if (typeof value === 'string') attributes[key] = scrubString(value);
  }
}
