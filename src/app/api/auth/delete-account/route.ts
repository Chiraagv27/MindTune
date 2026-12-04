import { type NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/server/adminClient';

/**
 * POST /api/auth/delete-account
 * Body: { userId: string, confirmationPhrase: string }
 * Permanently deletes the account and all associated data.
 * Requires recent authentication (within 5 minutes).
 */
export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }

    const { userId, confirmationPhrase } = (await req.json().catch(() => ({}))) as {
      userId?: string;
      confirmationPhrase?: string;
    };
    const target = typeof userId === 'string' ? userId.trim() : '';
    const phrase = typeof confirmationPhrase === 'string' ? confirmationPhrase.trim() : '';

    if (!target) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }
    if (!phrase) {
      return NextResponse.json({ error: 'Confirmation phrase is required' }, { status: 400 });
    }

    const admin = getSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ error: 'Admin client not configured' }, { status: 500 });
    }

    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }

    if (userData.user.id !== target) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    // Use the token's issued-at time for recent auth check (more reliable than last_sign_in_at)
    // JWT iat is in seconds since epoch
    const userWithIat = userData.user as unknown as { iat?: number; aud?: string };
    const tokenIat = userWithIat.aud === 'authenticated' && userWithIat.iat
      ? userWithIat.iat
      : null;
    const authTime = tokenIat 
      ? new Date(tokenIat * 1000)
      : userData.user.last_sign_in_at
        ? new Date(userData.user.last_sign_in_at)
        : new Date(userData.user.created_at);

    try {
      const { error: deleteError } = await admin.rpc('delete_account_atomic', {
        p_user_id: target,
        p_confirmation_phrase: phrase,
        p_auth_time: authTime.toISOString(),
      });

      if (deleteError) {
        if (deleteError.message === 'INVALID_CONFIRMATION') {
          return NextResponse.json(
            { error: 'Type DELETE to confirm.' },
            { status: 400 },
          );
        }
        if (deleteError.message === 'REAUTH_REQUIRED') {
          return NextResponse.json(
            { error: 'Please sign in again to delete your account.' },
            { status: 401 },
          );
        }
        throw deleteError;
      }

      return NextResponse.json({ ok: true });
    } catch (err) {
      console.error('delete-account: atomic delete failed:', err);
      throw err;
    }
  } catch (err) {
    console.error('delete-account error:', err);
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
  }
}