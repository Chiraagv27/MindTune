import { getSupabaseClient } from '@/lib/client/supabase';

/** Bearer token for API routes that require the signed-in user. */
export async function authHeaders(extra?: HeadersInit): Promise<HeadersInit> {
  const supabase = getSupabaseClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const token = session?.access_token;
  return {
    ...(extra ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
