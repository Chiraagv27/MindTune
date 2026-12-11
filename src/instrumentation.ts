import * as Sentry from '@sentry/nextjs';

import { isSentryEnabled } from '@/lib/sentry/state';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
    const { registerTelemetry } = await import('@/lib/server/registerTelemetry');
    registerTelemetry();
    return;
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config');
  }
}

export async function onRequestError(
  error: unknown,
  request: {
    path: string;
    method: string;
    headers: Record<string, string | string[] | undefined>;
  },
  context: {
    routerKind: 'Pages Router' | 'App Router';
    routePath: string;
    routeType: 'render' | 'route' | 'action' | 'proxy';
  },
) {
  if (!isSentryEnabled()) return;

  const headers: Record<string, string | string[] | undefined> = { ...request.headers };
  delete headers.authorization;
  delete headers.cookie;
  delete headers['x-api-key'];

  Sentry.captureRequestError(
    error,
    {
      path: request.path.split('?')[0] || request.path,
      method: request.method,
      headers,
    },
    {
      routerKind: context.routerKind,
      routePath: context.routePath,
      routeType: context.routeType,
    },
  );
}
