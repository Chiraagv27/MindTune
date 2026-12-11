import { type NextRequest } from 'next/server';

import { rateLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';

const CHECK_EMAIL_LIMIT = 20;
const CHECK_EMAIL_WINDOW_MS = 10 * 60 * 1000;

/**
 * POST /api/auth/check-email
 * Body: { email: string }
 * Header: Authorization: Bearer <access token>
 * Returns { exists: true } only when a different account already uses that email.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = rateLimit(`check-email:${auth.user.id}`, CHECK_EMAIL_LIMIT, CHECK_EMAIL_WINDOW_MS);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { email } = (await req.json()) as { email?: string };
    const lookup = email?.trim().toLowerCase() ?? '';
    if (!lookup.includes('@')) {
      return Response.json({ error: 'A valid email is required.' }, { status: 400 });
    }

    if ((auth.user.email ?? '').trim().toLowerCase() === lookup) {
      return Response.json({ exists: false });
    }

    const { data, error } = await auth.admin.rpc('auth_email_taken_by_other', {
      lookup_email: lookup,
      current_user_id: auth.user.id,
    });
    if (error) throw error;

    return Response.json({ exists: Boolean(data) });
  } catch (err) {
    console.error('check-email error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
