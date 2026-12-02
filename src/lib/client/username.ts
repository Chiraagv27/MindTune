import { getSupabaseClient } from '@/lib/client/supabase';

/** True when another account already uses this name, ignoring letter case. */
export async function usernameIsTaken(username: string, exceptUserId?: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase client not initialized');

  const { data, error } = await supabase.rpc('username_is_taken', {
    p_username: username,
    p_user_id: exceptUserId ?? null,
  });
  if (error) throw error;
  return data === true;
}
