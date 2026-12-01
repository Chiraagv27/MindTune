import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let adminCached: SupabaseClient | null = null;

/** Server-only Supabase client. Bypasses row security. */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (adminCached) return adminCached;

  const urlRaw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const keyRaw = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = typeof urlRaw === 'string' ? urlRaw.trim().replace(/\/+$/, '') : '';
  const key = typeof keyRaw === 'string' ? keyRaw.trim() : '';
  if (!url || !key) return null;

  adminCached = createClient(url, key);
  return adminCached;
}
