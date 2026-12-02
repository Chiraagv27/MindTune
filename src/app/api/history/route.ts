import { type NextRequest, NextResponse } from 'next/server';

import { consumeSharedLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';

/** GET /api/history: recent optimizations for the signed-in user only. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeSharedLimit(`history:${auth.user.id}`, 60, 10 * 60 * 1000);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { data, error } = await auth.admin
      .from('optimization_logs')
      .select(
        'id, original_prompt, optimized_prompt, mode, created_at, explanation, changes, session_id, provider, model',
      )
      .eq('user_id', auth.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[api/history]', error);
      return NextResponse.json({ error: 'Could not load history.' }, { status: 500 });
    }

    return NextResponse.json({ history: data ?? [] });
  } catch (err) {
    console.error('[api/history]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
