import { type NextRequest, NextResponse } from 'next/server';

import { consumeSharedLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

/**
 * POST /api/auth/account-exists
 * Signed-in only. Anonymous callers cannot probe whether an email is registered.
 */
async function postAccountExists(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeSharedLimit(`account-exists:${auth.user.id}`, 20, 10 * 60 * 1000);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { email } = (await req.json()) as { email?: string };
    const lookup = email?.trim();
    if (!lookup) {
      return NextResponse.json({ error: 'email is required' }, { status: 400 });
    }

    const { data, error } = await auth.admin.rpc('auth_email_exists', { lookup_email: lookup });
    if (error) throw error;

    return NextResponse.json({ exists: Boolean(data) });
  } catch (err) {
    console.error('account-exists error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withLoggedRoute('POST /api/auth/account-exists', postAccountExists);
