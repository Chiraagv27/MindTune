import * as Sentry from '@sentry/nextjs';

import { isSentryEnabled } from '@/lib/sentry/state';

/** Report a server error without attaching request bodies or prompts. */
export function reportServerError(err: unknown, tags: Record<string, string> = {}) {
  if (!isSentryEnabled()) return;
  Sentry.withScope((scope) => {
    for (const [key, value] of Object.entries(tags)) {
      if (value) scope.setTag(key, value);
    }
    Sentry.captureException(err);
  });
}
