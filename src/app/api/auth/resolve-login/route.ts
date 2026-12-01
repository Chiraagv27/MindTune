import { type NextRequest, NextResponse } from 'next/server';

import { clientIp, rateLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';

/**
 * POST /api/auth/resolve-login
 * Signed-in only. Returns whether a username exists, never the account email.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = rateLimit(`resolve-login:${auth.user.id}:${clientIp(req)}`, 20, 10 * 60 * 1000);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { username } = (await req.json()) as { username?: string };
    const lookup = username?.trim();
    if (!lookup) {
      return NextResponse.json({ error: 'username is required' }, { status: 400 });
    }

    const { data, error } = await auth.admin
      .from('personal_info')
      .select('id')
      .ilike('username', lookup)
      .maybeSingle();
    if (error) throw error;

    return NextResponse.json({ found: Boolean(data) });
  } catch (err) {
    console.error('resolve-login error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
