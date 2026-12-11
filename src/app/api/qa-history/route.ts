import { type NextRequest, NextResponse } from 'next/server';

import { clientIp, consumeBurst, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

/** GET /api/qa-history?session_id=: Q&A for a session the signed-in user owns. */
async function getQaHistory(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeBurst(`qa-history:${auth.user.id}:${clientIp(req)}`, 60, 10 * 60 * 1000, 'memory');
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const session_id = req.nextUrl.searchParams.get('session_id')?.trim();
    if (!session_id) {
      return NextResponse.json({ error: 'session_id is required' }, { status: 400 });
    }

    const { data: log, error: logErr } = await auth.admin
      .from('optimization_logs')
      .select('session_id')
      .eq('session_id', session_id)
      .eq('user_id', auth.user.id)
      .maybeSingle();

    if (logErr) {
      console.error('[api/qa-history] log', logErr);
      return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 });
    }
    if (!log) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const { data, error } = await auth.admin
      .from('optimization_qa')
      .select('role, content')
      .eq('session_id', session_id)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[api/qa-history]', error);
      return NextResponse.json({ error: 'Could not load questions.' }, { status: 500 });
    }

    const messages = (data ?? []).map((row) => ({
      role: row.role as 'user' | 'assistant',
      content: row.content,
    }));

    return NextResponse.json({ messages });
  } catch (err) {
    console.error('[api/qa-history]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const GET = withLoggedRoute('GET /api/qa-history', getQaHistory);
