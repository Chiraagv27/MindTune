import { describe, expect, it } from 'vitest';

import { mergeLoadedQaMessages } from '@/lib/client/qaMessages';

describe('mergeLoadedQaMessages', () => {
  it('keeps a question typed before history finished loading', () => {
    const loaded = [{ role: 'user' as const, content: 'Older question' }];
    const local = [
      { role: 'user' as const, content: 'Older question' },
      { role: 'user' as const, content: 'Just asked' },
    ];
    expect(mergeLoadedQaMessages(loaded, local)).toEqual([
      { role: 'user', content: 'Older question' },
      { role: 'user', content: 'Just asked' },
    ]);
  });
});