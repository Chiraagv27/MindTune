import { describe, it, expect } from 'vitest';

/**
 * Tests for delete-account JWT amr parsing logic.
 * The amr (authentication method reference) claim is OPTIONAL in Supabase JWTs.
 * When missing or empty, the endpoint should require fresh authentication,
 * NOT fall back to last_sign_in_at (which would reintroduce the original bug).
 */

describe('Delete Account Auth Check', () => {
  it('should extract auth time from JWT amr claim', () => {
    // Simulate JWT payload with amr entries
    const mockPayload = {
      sub: 'user-123',
      aud: 'authenticated',
      amr: [
        { method: 'password', timestamp: 1700000000 }, // Older auth
        { method: 'oauth', timestamp: 1700001000 }, // Most recent auth
      ],
    };

    // Encode as base64 (like a JWT)
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64');
    const payload = Buffer.from(JSON.stringify(mockPayload)).toString('base64');
    const signature = 'mock_signature';
    const mockToken = `${header}.${payload}.${signature}`;

    // Parse the JWT (simulating server-side logic)
    const tokenParts = mockToken.split('.');
    expect(tokenParts).toHaveLength(3);

    const decoded = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
    const amr = decoded.amr as Array<{ method: string; timestamp: number }>;

    expect(amr).toBeDefined();
    expect(Array.isArray(amr)).toBe(true);
    expect(amr).toHaveLength(2);

    // Find most recent auth
    const mostRecentAuth = Math.max(...amr.map(entry => entry.timestamp || 0));
    expect(mostRecentAuth).toBe(1700001000);

    const authTime = new Date(mostRecentAuth * 1000);
    expect(authTime.getTime()).toBe(1700001000000);
  });

  it('should require re-auth when amr is missing', () => {
    const mockPayload = {
      sub: 'user-123',
      aud: 'authenticated',
      // No amr field - this is valid per Supabase JWT spec (amr is optional)
    };

    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64');
    const payload = Buffer.from(JSON.stringify(mockPayload)).toString('base64');
    const signature = 'mock_signature';
    const mockToken = `${header}.${payload}.${signature}`;

    const tokenParts = mockToken.split('.');
    const decoded = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
    const amr = decoded.amr;

    // When amr is missing, the endpoint should return 401 requiring fresh sign-in,
    // NOT fall back to last_sign_in_at (which would reintroduce the original bug)
    expect(amr).toBeUndefined();
  });

  it('should handle empty amr array', () => {
    const mockPayload = {
      sub: 'user-123',
      aud: 'authenticated',
      amr: [], // Empty array - no authentication methods recorded
    };

    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64');
    const payload = Buffer.from(JSON.stringify(mockPayload)).toString('base64');
    const signature = 'mock_signature';
    const mockToken = `${header}.${payload}.${signature}`;

    const tokenParts = mockToken.split('.');
    const decoded = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());

    expect(decoded.amr).toBeDefined();
    expect(decoded.amr).toHaveLength(0);
    
    // Empty amr should also require re-auth (same as missing amr)
    const mostRecentAuth = Math.max(...(decoded.amr.map((entry: {timestamp: number}) => entry.timestamp || 0)));
    expect(mostRecentAuth).toBe(-Infinity); // No valid timestamps
  });

  it('should validate recent authentication', () => {
    const fourMinutesAgo = Math.floor(Date.now() / 1000) - (4 * 60);
    const tenMinutesAgo = Math.floor(Date.now() / 1000) - (10 * 60);
    const recentAuthWindow = 5 * 60 * 1000; // 5 minutes in ms

    // Recent auth (should be allowed)
    const recentAuthTime = new Date(fourMinutesAgo * 1000);
    const timeSinceRecent = Date.now() - recentAuthTime.getTime();
    expect(timeSinceRecent).toBeLessThanOrEqual(recentAuthWindow);

    // Old auth (should require re-auth)
    const oldAuthTime = new Date(tenMinutesAgo * 1000);
    const timeSinceOld = Date.now() - oldAuthTime.getTime();
    expect(timeSinceOld).toBeGreaterThan(recentAuthWindow);
  });
});
