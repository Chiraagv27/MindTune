let enabled = false;

export function markSentryEnabled() {
  enabled = true;
}

export function isSentryEnabled() {
  return enabled;
}
