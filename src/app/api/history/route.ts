import { type NextRequest, NextResponse } from 'next/server';

import { consumeSharedLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

/** GET /api/history: recent optimizations for the signed-in user only. */
async function getHistory(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeSharedLimit(`history:${auth.user.id}`, 60, 10 * 60 * 1000);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { searchParams } = new URL(req.url);
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');
    
    const limit = Math.min(
      Math.max(1, parseInt(limitParam ?? String(DEFAULT_LIMIT), 10) || DEFAULT_LIMIT),
      MAX_LIMIT
    );
    const offset = Math.max(0, parseInt(offsetParam ?? '0', 10) || 0);

    const { data, error } = await auth.admin
      .from('optimization_logs')
      .select(
        'id, original_prompt, optimized_prompt, mode, created_at, explanation, changes, session_id, provider, model',
      )
      .eq('user_id', auth.user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('[api/history]', error);
      return NextResponse.json({ error: 'Could not load history.' }, { status: 500 });
    }

    return NextResponse.json({ 
      history: data ?? [],
      limit,
      offset,
      hasMore: data && data.length === limit,
    });
  } catch (err) {
    console.error('[api/history]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const GET = withLoggedRoute('GET /api/history', getHistory);
