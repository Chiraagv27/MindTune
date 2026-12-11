import { type NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/server/adminClient';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

/**
 * POST /api/auth/check-username
 * Body: { username: string, exceptUserId?: string }
 * Rate-limited username availability check for signup and profile edit.
 * Anonymous access allowed (for signup flow), but heavily rate-limited.
 */
async function postCheckUsername(req: NextRequest) {
  try {
    // Rate limit by IP to prevent enumeration abuse
    const ip = clientIp(req);
    const limited = rateLimit(`username-check:${ip}`, 10, 60 * 1000); // 10 per minute per IP
    if (!limited.ok) {
      return NextResponse.json(
        { error: 'Too many requests. Try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(limited.retryAfter) } },
      );
    }

    const { username, exceptUserId } = (await req.json().catch(() => ({}))) as {
      username?: string;
      exceptUserId?: string;
    };

    const trimmedUsername = username?.trim() ?? '';
    if (trimmedUsername.length < 3) {
      return NextResponse.json({ error: 'Username must be at least 3 characters.' }, { status: 400 });
    }

    const admin = getSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ error: 'Service temporarily unavailable' }, { status: 503 });
    }

    const { data, error } = await admin.rpc('username_is_taken', {
      p_username: trimmedUsername,
      p_user_id: exceptUserId ?? null,
    });

    if (error) {
      console.error('[check-username] RPC error:', error);
      return NextResponse.json({ error: 'Could not check username availability' }, { status: 500 });
    }

    return NextResponse.json({ taken: Boolean(data) });
  } catch (err) {
    console.error('check-username error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withLoggedRoute('POST /api/auth/check-username', postCheckUsername);
