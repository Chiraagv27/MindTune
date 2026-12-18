import { describe, expect, it } from 'vitest';

import { gravatarUrl, normalizeAvatarUrl, robotAvatarUrl } from '@/lib/robotAvatar';

describe('robotAvatarUrl', () => {
  it('uses the .png path so RoboHash does not return 403', () => {
    const url = robotAvatarUrl('test@example.com');
    expect(url).toMatch(/^https:\/\/robohash\.org\/[a-f0-9]{32}\.png\?/);
    expect(url).toContain('set=set1');
  });

  it('matches Gravatar MD5 for the same email', () => {
    const gravatar = gravatarUrl('test@example.com');
    expect(gravatar).toBe(
      'https://www.gravatar.com/avatar/55502f40dc8b7c769880b10874abc9d0?s=256&d=identicon&r=g',
    );
    const hash = gravatar.split('/avatar/')[1]?.split('?')[0];
    expect(robotAvatarUrl('test@example.com')).toContain(`/${hash}.png?`);
  });
});

describe('normalizeAvatarUrl', () => {
  it('rewrites legacy RoboHash URLs', () => {
    const legacy = 'https://robohash.org/abcd1234abcd1234abcd1234abcd1234?set=set1&size=128x128';
    expect(normalizeAvatarUrl(legacy)).toBe(
      'https://robohash.org/abcd1234abcd1234abcd1234abcd1234.png?set=set1&size=128x128',
    );
  });

  it('leaves Gravatar URLs unchanged', () => {
    const url = gravatarUrl('user@example.com');
    expect(normalizeAvatarUrl(url)).toBe(url);
  });
});