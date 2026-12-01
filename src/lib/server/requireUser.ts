import { NextResponse, type NextRequest } from 'next/server';

import { getSupabaseAdminClient } from '@/lib/server/adminClient';

type AdminClient = NonNullable<ReturnType<typeof getSupabaseAdminClient>>;
type AuthUser = NonNullable<Awaited<ReturnType<AdminClient['auth']['getUser']>>['data']['user']>;

export async function requireUser(
  req: NextRequest,
): Promise<{ user: AuthUser; admin: AdminClient } | { error: NextResponse }> {
  const header = req.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return { error: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }) };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { error: NextResponse.json({ error: 'Admin client not configured' }, { status: 500 }) };
  }

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return { error: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }) };
  }

  return { user: data.user, admin };
}
