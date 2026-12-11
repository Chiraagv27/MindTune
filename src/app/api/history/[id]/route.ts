import { type NextRequest, NextResponse } from 'next/server';

import { clientIp, rateLimit, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/** DELETE /api/history/[id]: delete one of the signed-in user's history rows. */
export async function DELETE(req: NextRequest, context: RouteParams) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = rateLimit(`history-delete:${auth.user.id}:${clientIp(req)}`, 30, 10 * 60 * 1000);
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { data: removed, error } = await auth.admin
      .from('optimization_logs')
      .delete()
      .eq('id', id)
      .eq('user_id', auth.user.id)
      .select('id');

    if (error) {
      console.error('[api/history/[id]]', error);
      return NextResponse.json({ error: 'Could not delete that run.' }, { status: 500 });
    }

    if (!removed?.length) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/history/[id]]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
