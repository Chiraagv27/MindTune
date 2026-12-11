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

function streamErrorSpan(text: string): { start: number; end: number } | null {
  const start = text.indexOf(STREAM_ERROR_PREFIX);
  if (start === -1) return null;
  const jsonStart = start + STREAM_ERROR_PREFIX.length;
  const jsonEnd = text.indexOf(STREAM_ERROR_SUFFIX, jsonStart);
  if (jsonEnd === -1) return { start, end: text.length };
  return { start, end: jsonEnd + STREAM_ERROR_SUFFIX.length };
}

/** Remove the __PP_ERROR__ envelope so it is not shown as prompt text. */
export function stripStreamErrorEnvelope(text: string): string {
  const span = streamErrorSpan(text);
  if (!span) return text;
  let before = text.slice(0, span.start);
  let after = text.slice(span.end);
  if (before.endsWith('\n')) before = before.slice(0, -1);
  if (after.startsWith('\n')) after = after.slice(1);
  return before + after;
}

/** Read the error message from a __PP_ERROR__ envelope, if present. */
export function extractStreamError(text: string): string | null {
  const span = streamErrorSpan(text);
  if (!span) return null;
  const jsonStart = span.start + STREAM_ERROR_PREFIX.length;
  const jsonEnd = text.indexOf(STREAM_ERROR_SUFFIX, jsonStart);
  if (jsonEnd === -1) return null;
  try {
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd)) as { error?: unknown };
    return typeof parsed.error === 'string' ? parsed.error : null;
  } catch {
    return null;
  }
}