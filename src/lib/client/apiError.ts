import { rateLimitMessage } from '@/lib/rateLimitMessage';

/** Read an API error. A 429 prefers the server's Retry-After when the body is generic. */
export async function readApiError(res: Response): Promise<string> {
  let message = `Request failed: ${res.status}`;
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const data = (await res.json()) as { error?: string };
      if (typeof data.error === 'string' && data.error.trim()) message = data.error.trim();
    } catch {
      message = `Request failed: ${res.status}`;
    }
  } else {
    const text = await res.text().catch(() => '');
    if (text.trim()) message = text.trim();
  }

  if (res.status === 429) {
    const retryAfter = Number(res.headers.get('retry-after'));
    if (Number.isFinite(retryAfter) && retryAfter > 0 && /shortly|a moment/i.test(message)) {
      return rateLimitMessage(retryAfter);
    }
  }
  return message;
}
