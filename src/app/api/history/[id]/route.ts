import { type NextRequest, NextResponse } from 'next/server';

import { clientIp, consumeBurst, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/** DELETE /api/history/[id]: delete one of the signed-in user's history rows. */
async function deleteHistory(req: NextRequest, context: RouteParams) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeBurst(`history-delete:${auth.user.id}:${clientIp(req)}`, 30, 10 * 60 * 1000, 'memory');
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { data: target, error: targetErr } = await auth.admin
      .from('optimization_logs')
      .select('id, original_prompt, optimized_prompt, mode, provider')
      .eq('id', id)
      .eq('user_id', auth.user.id)
      .maybeSingle();

    if (targetErr) {
      console.error('[api/history/[id]] target lookup', targetErr);
      return NextResponse.json({ error: 'Could not delete that run.' }, { status: 500 });
    }

    if (!target) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const { error } = await auth.admin
      .from('optimization_logs')
      .delete()
      .eq('id', id)
      .eq('user_id', auth.user.id);

    if (error) {
      console.error('[api/history/[id]]', error);
      return NextResponse.json({ error: 'Could not delete that run.' }, { status: 500 });
    }

    const { error: libraryDeleteError } = await auth.admin
      .from('pp_saved_prompts')
      .delete()
      .eq('user_id', auth.user.id)
      .eq('original_prompt', target.original_prompt)
      .eq('optimized_prompt', target.optimized_prompt)
      .eq('mode', target.mode)
      .eq('provider', target.provider ?? 'google');

    if (libraryDeleteError) {
      console.error('[api/history/[id]] library cleanup', libraryDeleteError);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/history/[id]]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const DELETE = withLoggedRoute('DELETE /api/history/[id]', deleteHistory);
