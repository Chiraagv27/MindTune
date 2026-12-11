import { type NextRequest, NextResponse } from 'next/server';

import { consumeSharedLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

/**
 * POST /api/auth/resolve-login
 * Signed-in only. Returns whether a username exists, never the account email.
 */
async function postResolveLogin(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeSharedLimit(`resolve-login:${auth.user.id}`, 20, 10 * 60 * 1000);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { username } = (await req.json()) as { username?: string };
    const lookup = username?.trim();
    if (!lookup) {
      return NextResponse.json({ error: 'username is required' }, { status: 400 });
    }

    const { data, error } = await auth.admin.rpc('username_is_taken', {
      p_username: lookup,
      p_user_id: null,
    });
    if (error) throw error;

    return NextResponse.json({ found: data === true });
  } catch (err) {
    console.error('resolve-login error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withLoggedRoute('POST /api/auth/resolve-login', postResolveLogin);
