import type { SupabaseClient } from '@supabase/supabase-js';

/** Remove a tune that failed or was aborted so it does not stay in history. */
export async function discardOptimizationLog(
  admin: SupabaseClient,
  userId: string,
  sessionId: string,
): Promise<void> {
  const id = sessionId.trim();
  if (!id) return;

  const { error } = await admin
    .from('optimization_logs')
    .delete()
    .eq('session_id', id)
    .eq('user_id', userId);

  if (error) console.error('[optimization-log] discard', error);
}
