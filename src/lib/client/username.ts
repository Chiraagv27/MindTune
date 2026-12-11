import { readApiError } from '@/lib/client/apiError';

/** 
 * True when another account already uses this name, ignoring letter case.
 * Uses rate-limited server endpoint to prevent enumeration.
 */
export async function usernameIsTaken(username: string, exceptUserId?: string): Promise<boolean> {
  const response = await fetch('/api/auth/check-username', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, exceptUserId }),
  });

  if (!response.ok) {
    if (response.status === 429) throw new Error(await readApiError(response));
    throw new Error('Could not check username availability');
  }

  const data = await response.json() as { taken: boolean };
  return data.taken === true;
}
