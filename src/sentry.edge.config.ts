import * as Sentry from '@sentry/nextjs';
import type { VercelEdgeOptions } from '@sentry/vercel-edge';

import { scrubSentryEvent } from '@/lib/sentry/scrub';
import { sentryDataCollection, sentryEnvironment, serverSentryDsn } from '@/lib/sentry/options';
import { markSentryEnabled } from '@/lib/sentry/state';
import { warnOnce } from '@/lib/warnOnce';

const dsn = serverSentryDsn();

if (!dsn) {
  warnOnce('sentry', 'Sentry DSN is not set. Error tracking is disabled.');
} else {
  const options: VercelEdgeOptions = {
    dsn,
    environment: sentryEnvironment(),
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    dataCollection: sentryDataCollection,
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
