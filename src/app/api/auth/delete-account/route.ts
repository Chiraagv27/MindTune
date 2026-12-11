import { type NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/server/adminClient';
import { consumeBurst, tooManyRequests } from '@/lib/server/rateLimit';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

/**
 * POST /api/auth/delete-account
 * Body: { userId: string, confirmationPhrase: string }
 * Permanently deletes the account and all associated data.
 * Requires recent authentication (within 5 minutes).
 */
async function postDeleteAccount(req: NextRequest) {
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

    const limited = await consumeBurst(`delete-account:${userData.user.id}`, 5, 60 * 60 * 1000, 'shared');
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    // Extract the most recent authentication time from the JWT's amr (authentication method reference) claim.
    // The amr array contains entries like { method: 'oauth', timestamp: 1234567890 } showing when the user
    // actually authenticated (not just refreshed their token).
    // Note: amr is an OPTIONAL claim in Supabase JWTs and may be absent.
    let authTime: Date | null = null;
    
    try {
      // Decode the JWT to get claims (server-side, so we trust getUser() verified it)
      const tokenParts = token.split('.');
      if (tokenParts.length === 3) {
        const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
        const amr = payload.amr as Array<{ method: string; timestamp: number }> | undefined;
        
        if (amr && Array.isArray(amr) && amr.length > 0) {
          // Find the most recent authentication timestamp
          const mostRecentAuth = Math.max(...amr.map(entry => entry.timestamp || 0));
          if (mostRecentAuth > 0) {
            authTime = new Date(mostRecentAuth * 1000);
          }
        }
      }
    } catch (err) {
      console.error('[delete-account] Failed to parse JWT amr:', err);
    }

    // If amr is missing or empty, we cannot verify recent authentication.
    // Require the user to sign in again rather than falling back to last_sign_in_at
    // (which would reintroduce the original bug of blocking long-lived sessions).
    if (!authTime) {
      return NextResponse.json(
        { 
          error: 'Please sign in again to delete your account.',
          details: 'Recent authentication could not be verified. Please sign out and sign in again.'
        },
        { status: 401 }
      );
    }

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

export const POST = withLoggedRoute('POST /api/auth/delete-account', postDeleteAccount);