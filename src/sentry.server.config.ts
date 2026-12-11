import * as Sentry from '@sentry/nextjs';
import type { NodeOptions } from '@sentry/node';

import { scrubSentryEvent } from '@/lib/sentry/scrub';
import { sentryDataCollection, sentryEnvironment, serverSentryDsn } from '@/lib/sentry/options';
import { markSentryEnabled } from '@/lib/sentry/state';
import { warnOnce } from '@/lib/warnOnce';

const dsn = serverSentryDsn();

if (!dsn) {
  warnOnce('sentry', 'Sentry DSN is not set. Error tracking is disabled.');
} else {
  const options: NodeOptions = {
    dsn,
    environment: sentryEnvironment(),
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    dataCollection: sentryDataCollection,
    // @vercel/otel owns the tracer. Sentry stays on errors so the two do not fight.
    enableOpenTelemetrySetup: false,
    beforeSend(event) {
      return scrubSentryEvent(event);
    },
    beforeBreadcrumb(breadcrumb) {
      return scrubSentryEvent(breadcrumb);
    },
  };
  Sentry.init(options);
  markSentryEnabled();
}
