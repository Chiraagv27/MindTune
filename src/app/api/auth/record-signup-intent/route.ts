import { type NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/server/adminClient';
import { consumeBurst, tooManyRequests } from '@/lib/server/rateLimit';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

/**
 * POST /api/auth/record-signup-intent
 * Records that this user came through the signup flow (not login).
 * Called immediately after OAuth signup completes.
 */
async function postRecordSignupIntent(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return NextResponse.json({ error: 'Missing session' }, { status: 401 });
    }

    const admin = getSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ error: 'Admin client not configured' }, { status: 500 });
    }

    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const limited = await consumeBurst(`record-signup:${data.user.id}`, 10, 10 * 60 * 1000, 'shared');
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    await admin.rpc('mark_signup_completed', { p_user_id: data.user.id });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('record-signup-intent error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withLoggedRoute('POST /api/auth/record-signup-intent', postRecordSignupIntent);
