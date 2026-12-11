import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';

import { consumeBurst, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

async function postShare(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeBurst(`share:${auth.user.id}`, 30, 10 * 60 * 1000, 'shared');
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { session_id } = (await req.json()) as { session_id?: string };
    const sessionId = session_id?.trim() ?? '';
    if (!sessionId) {
      return NextResponse.json({ error: 'session_id is required' }, { status: 400 });
    }

    const { data: existing, error: lookupError } = await auth.admin
      .from('optimization_logs')
      .select('share_id')
      .eq('session_id', sessionId)
      .eq('user_id', auth.user.id)
      .maybeSingle();

    if (lookupError) {
      console.error('[api/share] lookup', lookupError);
      return NextResponse.json({ error: 'Could not create a share link.' }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (existing.share_id) {
      return NextResponse.json({ share_id: existing.share_id });
    }

    const share_id = nanoid(10);
    const { error } = await auth.admin
      .from('optimization_logs')
      .update({ share_id })
      .eq('session_id', sessionId)
      .eq('user_id', auth.user.id);

    if (error) {
      console.error('[api/share] update', error);
      return NextResponse.json({ error: 'Could not create a share link.' }, { status: 500 });
    }

    return NextResponse.json({ share_id });
  } catch (err) {
    console.error('[api/share]', err);
    return NextResponse.json({ error: 'Request failed' }, { status: 500 });
  }
}

async function deleteShare(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if ('error' in auth) return auth.error;

    const limited = await consumeBurst(`unshare:${auth.user.id}`, 30, 10 * 60 * 1000, 'shared');
    if (!limited.ok) return tooManyRequests(limited.retryAfter);

    const { session_id } = (await req.json()) as { session_id?: string };
    const sessionId = session_id?.trim() ?? '';
    if (!sessionId) {
      return NextResponse.json({ error: 'session_id is required' }, { status: 400 });
    }

    const { data, error } = await auth.admin
      .from('optimization_logs')
      .update({ share_id: null })
      .eq('session_id', sessionId)
      .eq('user_id', auth.user.id)
      .select('session_id');

    if (error) {
      console.error('[api/share] unshare', error);
      return NextResponse.json({ error: 'Could not stop sharing.' }, { status: 500 });
    }
    if (!data?.length) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/share] unshare', err);
    return NextResponse.json({ error: 'Request failed' }, { status: 500 });
  }
}

export const POST = withLoggedRoute('POST /api/share', postShare);
export const DELETE = withLoggedRoute('DELETE /api/share', deleteShare);
