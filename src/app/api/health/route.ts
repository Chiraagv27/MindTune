import type { NextRequest } from 'next/server';

import { checkRedis, checkSupabase, healthReport } from '@/lib/server/health';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

export const dynamic = 'force-dynamic';

async function getHealth(req: NextRequest) {
  const ready = new URL(req.url).searchParams.get('ready') === '1';
  const report = ready
    ? healthReport(true, {
        supabase: await checkSupabase(),
        redis: await checkRedis(),
      })
    : healthReport(false);

  return Response.json(report.body, {
    status: report.status,
    headers: { 'cache-control': 'no-store' },
  });
}

export const GET = withLoggedRoute('GET /api/health', getHealth);
