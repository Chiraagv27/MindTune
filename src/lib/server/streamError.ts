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

/** End index of one JSON object, or null when the value is unfinished or not an object. */
function jsonObjectEnd(text: string, start: number): number | null {
  if (text[start] !== '{') return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (char === '\\') escape = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return null;
}

function streamErrorSpan(text: string): { start: number; end: number; message: string } | null {
  let from = 0;
  while (from < text.length) {
    const start = text.indexOf(STREAM_ERROR_PREFIX, from);
    if (start === -1) return null;
    const jsonStart = start + STREAM_ERROR_PREFIX.length;
    const jsonEnd = jsonObjectEnd(text, jsonStart);
    const framed =
      jsonEnd !== null && text.startsWith(STREAM_ERROR_SUFFIX, jsonEnd);
    if (framed && jsonEnd !== null) {
      try {
        const parsed = JSON.parse(text.slice(jsonStart, jsonEnd)) as { error?: unknown };
        if (typeof parsed.error === 'string') {
          return {
            start,
            end: jsonEnd + STREAM_ERROR_SUFFIX.length,
            message: parsed.error,
          };
        }
      } catch {
        // A literal marker in prompt text is not an envelope.
      }
    }
    from = jsonStart;
  }
  return null;
}

/** Remove a complete __PP_ERROR__ envelope so it is not shown as prompt text. */
export function stripStreamErrorEnvelope(text: string): string {
  const span = streamErrorSpan(text);
  if (!span) return text;
  let before = text.slice(0, span.start);
  let after = text.slice(span.end);
  if (before.endsWith('\n')) before = before.slice(0, -1);
  if (after.startsWith('\n')) after = after.slice(1);
  return before + after;
}

/** Read the error message from a complete __PP_ERROR__ envelope, if present. */
export function extractStreamError(text: string): string | null {
  return streamErrorSpan(text)?.message ?? null;
}