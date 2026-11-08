export function profileGreetingName(
  username?: string | null,
  email?: string | null,
): string {
  const fromUsername = username?.trim();
  if (fromUsername) {
    const first = fromUsername.split(/\s+/)[0];
    return first || fromUsername;
  }
  return email?.split('@')[0]?.trim() || 'there';
}
