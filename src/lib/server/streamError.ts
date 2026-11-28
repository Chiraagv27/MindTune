/**
 * Wraps an upstream text stream so that an async error partway through the
 * stream is still delivered to the client instead of being swallowed.
 *
 * Why this exists: `streamText(...).toTextStreamResponse()` sends response
 * headers immediately and only fails when the client reads. A 402 /
 * RESOURCE_EXHAUSTED (or any provider error) therefore arrives as a `200`
 * with an empty body — the client shows nothing and no error UI appears.
 *
 * On error we append a single sentinel line the client can detect and turn
 * into an error state. Normal text is passed through byte-for-byte.
 */
export const STREAM_ERROR_PREFIX = '__PP_ERROR__';
export const STREAM_ERROR_SUFFIX = '__';

export function wrapStreamWithError(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) controller.enqueue(value);
        }
        controller.close();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Something went wrong';
        controller.enqueue(
          encoder.encode(`\n${STREAM_ERROR_PREFIX}${JSON.stringify({ error: message })}${STREAM_ERROR_SUFFIX}\n`),
        );
        controller.close();
      }
    },
  });
}

/** Strip a trailing __PP_ERROR__ envelope from streamed text, if present. */
export function extractStreamError(text: string): string | null {
  const idx = text.indexOf(STREAM_ERROR_PREFIX);
  if (idx === -1) return null;
  const start = idx + STREAM_ERROR_PREFIX.length;
  const end = text.indexOf(STREAM_ERROR_SUFFIX, start);
  if (end === -1) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end)) as { error?: unknown };
    return typeof parsed.error === 'string' ? parsed.error : null;
  } catch {
    return null;
  }
}