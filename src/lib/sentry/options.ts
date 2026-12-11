import type { DataCollection } from '@sentry/core';

/** Prompts, cookies, headers, and model inputs stay out of error reports. */
export const sentryDataCollection: DataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  genAI: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
};

export function publicSentryDsn(): string {
  return process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || '';
}

export function serverSentryDsn(): string {
  return process.env.SENTRY_DSN?.trim() || publicSentryDsn();
}

export function sentryEnvironment(): string | undefined {
  return process.env.VERCEL_ENV || process.env.NODE_ENV;
}
