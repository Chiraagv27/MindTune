import type { NextRequest } from 'next/server';

import { hasServerKey } from '@/lib/providers';
import { requireUser } from '@/lib/server/requireUser';

/** Which providers have a server-side fallback key (boolean only; never exposes secrets). */
export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ('error' in auth) return auth.error;

  return Response.json({
    providers: {
      google: hasServerKey('google'),
      openai: hasServerKey('openai'),
      anthropic: hasServerKey('anthropic'),
      groq: hasServerKey('groq'),
    },
  });
}
