import type { SupabaseClient } from '@supabase/supabase-js';

/** Remove the row this request inserted when the tune failed or was aborted. */
export async function discardOptimizationLog(
  admin: SupabaseClient,
  userId: string,
  logId: string,
): Promise<void> {
  const id = logId.trim();
  if (!id) return;

  const { error } = await admin
    .from('optimization_logs')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) console.error('[optimization-log] discard', error);
}
