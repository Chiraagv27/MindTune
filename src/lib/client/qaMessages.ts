export type QaMessage = { role: 'user' | 'assistant'; content: string };

/** Keep questions typed before history finished loading. */
export function mergeLoadedQaMessages(loaded: QaMessage[], local: QaMessage[]): QaMessage[] {
  if (local.length === 0) return loaded;
  const seen = new Set(loaded.map((message) => `${message.role}\0${message.content}`));
  const extra = local.filter((message) => !seen.has(`${message.role}\0${message.content}`));
  return extra.length === 0 ? loaded : [...loaded, ...extra];
}
