# Bug Fix Tests

This directory contains focused tests for the comprehensive bug fixes in PR #7.

## Running Tests

These tests are written as standalone modules that can be run directly:

```bash
# Run all tests
npx tsx __tests__/history-filter.test.ts
npx tsx __tests__/qa-session-tracking.test.ts
npx tsx __tests__/username-rate-limit.test.ts
```

Or with Node.js:

```bash
node --loader tsx __tests__/history-filter.test.ts
```

## Test Coverage

### 1. History Filter (Bug #1)
**File:** `history-filter.test.ts`

Tests that the history panel filter doesn't crash when `optimized_prompt` is null or undefined (happens after failed/cancelled runs).

**Manual verification:**
1. Create an optimization that fails or gets cancelled
2. Open history panel
3. Use the search filter
4. Should not crash

### 2. Q&A Session Tracking (Bug #7)
**File:** `qa-session-tracking.test.ts`

Tests that the PromptQABox properly tracks session IDs to prevent race conditions when quickly switching between history items.

**Manual verification:**
1. Optimize two prompts
2. Click first prompt in history, wait for Q&A to load
3. Quickly click second prompt
4. Verify Q&A shows correct messages for second prompt

### 3. Username Rate Limiting (Bug #14)
**File:** `username-rate-limit.test.ts`

Tests the rate limiting logic for username availability checks, ensuring signup works while preventing enumeration attacks.

**Manual verification:**
1. Try checking 10 usernames in signup - should work
2. Try checking 11th username - should get rate limited
3. Different IP should still work

## Integration Testing

For full integration testing, manually verify:

1. **Fire-and-forget RPC calls (Bug #2):**
   - Sign up with Google OAuth
   - Check database: `signup_intents` table should have your user_id
   - Check rate limit cleanup runs periodically

2. **Quota before validation (Bug #6):**
   - Send invalid Q&A request (empty question)
   - Verify quota was not consumed

3. **Delete account re-auth (Bug #10):**
   - Sign in
   - Wait 10 minutes (past token refresh)
   - Try to delete account
   - Should work (not ask to sign in again)

4. **Duplicate Supabase clients (Bug #4):**
   - Open two tabs
   - Sign in with Google OAuth in both simultaneously
   - Both should complete successfully without random sign-outs
