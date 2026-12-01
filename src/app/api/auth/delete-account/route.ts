import { type NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/client/supabase';

/**
 * POST /api/auth/delete-account
 * Body: { userId: string }
 * Permanently deletes the account and all associated data.
 */
export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }

    const { userId } = (await req.json().catch(() => ({}))) as { userId?: string };
    const target = typeof userId === 'string' ? userId.trim() : '';
    if (!target) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const admin = getSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ error: 'Admin client not configured' }, { status: 500 });
    }

    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }

    // Only delete your own account.
    if (userData.user.id !== target) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    // Delete dependent rows first.
    const tables = ['optimization_qa', 'pp_saved_prompts', 'optimization_logs', 'personal_info'];
    for (const table of tables) {
      const { error } = await admin.from(table).delete().eq('user_id', target);
      if (error && table !== 'personal_info' && table !== 'optimization_qa') {
        console.error(`delete-account: failed to clear ${table}:`, error);
      }
    }

    // optimization_qa rows are linked by session_id; delete via the sessions that
    // belonged to this user.
    const { data: sessions } = await admin
      .from('optimization_logs')
      .select('session_id')
      .eq('user_id', target);
    const sessionIds = (sessions ?? []).map((row: { session_id: string }) => row.session_id).filter(Boolean);
    if (sessionIds.length > 0) {
      await admin.from('optimization_qa').delete().in('session_id', sessionIds);
    }

    // Finally remove the auth user (triggers cascade any remaining rows).
    const { error: deleteError } = await admin.auth.admin.deleteUser(target);
    if (deleteError) throw deleteError;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('delete-account error:', err);
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
  }
}