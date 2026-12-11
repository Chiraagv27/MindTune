import type { NextRequest } from 'next/server';

import { readOptimizeJob } from '@/lib/server/optimizeJobs';
import { consumeBurst, tooManyRequests } from '@/lib/server/rateLimit';
import { requireUser } from '@/lib/server/requireUser';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

export const dynamic = 'force-dynamic';

const JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function notFound() {
  return Response.json({ error: 'Not found' }, { status: 404 });
}

export const GET = withLoggedRoute('GET /api/jobs/[id]', async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requireUser(req);
  if ('error' in auth) return auth.error;

  const burst = await consumeBurst(`job-status:${auth.user.id}`, 600, 10 * 60 * 1000, 'memory');
  if (!burst.ok) return tooManyRequests(burst.retryAfter);

  const { id } = await ctx.params;
  if (!JOB_ID.test(id)) return notFound();

  const job = await readOptimizeJob(id);
  if (!job || job.userId !== auth.user.id) return notFound();

  return Response.json({ status: job.status, result: job.result, error: job.error });
});
