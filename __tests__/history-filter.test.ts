import { describe, expect, it } from 'vitest';

import { historyCardTitle, matchesHistoryFilter } from '@/lib/modeStyles';

describe('History filter and titles', () => {
  it('does not throw when prompt text is null', () => {
    const rows = [
      { id: '1', original_prompt: 'test prompt', optimized_prompt: 'optimized result', mode: 'developer' },
      { id: '2', original_prompt: null, optimized_prompt: null, mode: 'beginner' },
      { id: '3', original_prompt: 'cancelled prompt', optimized_prompt: null, mode: 'step-by-step' },
    ];

    expect(() => rows.filter((item) => matchesHistoryFilter(item, 'optimized'))).not.toThrow();
    expect(() => rows.map((item) => historyCardTitle(item.original_prompt, 64))).not.toThrow();

    const filtered = rows.filter((item) => matchesHistoryFilter(item, 'optimized'));
    expect(filtered.map((item) => item.id)).toEqual(['1']);
    expect(historyCardTitle(null, 64)).toBe('');
    expect(historyCardTitle(undefined, 64)).toBe('');
  });
});
