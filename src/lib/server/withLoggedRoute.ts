import { NextRequest } from 'next/server';

import { logEvent } from '@/lib/server/log';

export function requestIdFrom(req: NextRequest | Request): string {
  return req.headers.get('x-request-id')?.trim() || crypto.randomUUID();
}

/**
 * JSON access log for an API route. The body is never logged.
 * The response always carries `x-request-id`.
 */
type NextRouteContext = { params: Promise<Record<string, string | string[]>> };

export function withLoggedRoute<C = NextRouteContext>(
  route: string,
  handler: (req: NextRequest, ctx: C) => Promise<Response> | Response,
) {
  return async (req: NextRequest, ctx?: { params: Promise<unknown> }): Promise<Response> => {
    const requestId = requestIdFrom(req);
    const started = Date.now();
    try {
      const res = await handler(req, ctx as C);
      const headers = new Headers(res.headers);
      headers.set('x-request-id', requestId);
      const status = res.status;
      logEvent(status >= 500 ? 'error' : 'info', 'api.request', {
        requestId,
        route,
        method: req.method,
        status,
        durationMs: Date.now() - started,
      });
      return new Response(res.body, { status, statusText: res.statusText, headers });
    } catch (err) {
      logEvent('error', 'api.request', {
        requestId,
        route,
        method: req.method,
        status: 500,
        durationMs: Date.now() - started,
        error: err instanceof Error ? err.name : 'Error',
      });
      throw err;
    }
  };
}
