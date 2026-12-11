const seen = new Set<string>();

/** One warning per process. Cold starts log again, which is the signal operators need. */
export function warnOnce(code: string, message: string) {
  if (seen.has(code)) return;
  seen.add(code);
  console.warn(JSON.stringify({ level: 'warn', code, message }));
}
