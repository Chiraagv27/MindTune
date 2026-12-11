import { getSupabaseClient } from '@/lib/client/supabase';

export interface OptimizationHistoryRow {
  id: string;
  original_prompt: string | null;
  optimized_prompt: string | null;
  mode: string;
  created_at: string;
  explanation?: string;
  changes?: string;
  session_id: string;
  provider?: string;
  model?: string;
}

const HISTORY_SELECT =
  'id, original_prompt, optimized_prompt, mode, created_at, explanation, changes, session_id, provider, model';

/** Load recent runs in the browser (avoids server→Supabase timeouts on /api/history). */
export async function fetchOptimizationHistory(userId: string): Promise<{
  history: OptimizationHistoryRow[];
  error: string | null;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { history: [], error: 'Database client is not configured.' };
  }

  const { data, error } = await supabase
    .from('optimization_logs')
    .select(HISTORY_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    return { history: [], error: error.message };
  }

  return { history: (data ?? []) as OptimizationHistoryRow[], error: null };
}

/** Delete one history row. Saved library prompts are left in place. */
export async function deleteOptimizationHistoryRow(userId: string, rowId: string): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return 'Database client is not configured.';

  const { error } = await supabase
    .from('optimization_logs')
    .delete()
    .eq('id', rowId)
    .eq('user_id', userId);

  if (error) return error.message;
  return null;
}
