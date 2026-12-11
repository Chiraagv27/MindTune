import { describe, expect, it } from 'vitest';

import { clientIpFromHeaders } from '@/lib/server/rateLimit';

function headers(values: Record<string, string>) {
  return {
    get(name: string) {
      return values[name.toLowerCase()] ?? null;
    },
  };
}

describe('clientIpFromHeaders', () => {
  it('prefers x-real-ip over a spoofed forwarding header', () => {
    const ip = clientIpFromHeaders(
      headers({
        'x-real-ip': '203.0.113.10',
        'x-forwarded-for': '1.2.3.4, 203.0.113.10',
        'x-vercel-forwarded-for': '198.51.100.8',
      }),
    );
    expect(ip).toBe('203.0.113.10');
  });

  it('uses the first x-vercel-forwarded-for address when x-real-ip is absent', () => {
    const ip = clientIpFromHeaders(
      headers({
        'x-vercel-forwarded-for': '198.51.100.8, 10.0.0.1',
        'x-forwarded-for': '1.2.3.4',
      }),
    );
    expect(ip).toBe('198.51.100.8');
  });

  it('ignores a client-supplied x-forwarded-for list', () => {
    const ip = clientIpFromHeaders(headers({ 'x-forwarded-for': '1.2.3.4, 203.0.113.10' }));
    expect(ip).toBe('unknown');
  });
});
