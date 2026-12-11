import { describe, expect, it } from 'vitest';

import { shouldAlertSpend } from '@/lib/server/aiSpend';

describe('AI spend alert', () => {
  it('alerts once when the running total crosses the threshold', () => {
    expect(shouldAlertSpend(999, 1000, false)).toBe(false);
    expect(shouldAlertSpend(1000, 1000, false)).toBe(true);
    expect(shouldAlertSpend(1500, 1000, true)).toBe(false);
  });

  it('stays quiet when the threshold is disabled', () => {
    expect(shouldAlertSpend(10_000, 0, false)).toBe(false);
  });
});