import * as Sentry from '@sentry/nextjs';
import type { BrowserOptions } from '@sentry/browser';

import { scrubSentryEvent } from '@/lib/sentry/scrub';
import { publicSentryDsn, sentryDataCollection, sentryEnvironment } from '@/lib/sentry/options';
import { markSentryEnabled } from '@/lib/sentry/state';

const dsn = publicSentryDsn();

if (dsn) {
  const options: BrowserOptions = {
    dsn,
    environment: sentryEnvironment(),
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    dataCollection: sentryDataCollection,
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
