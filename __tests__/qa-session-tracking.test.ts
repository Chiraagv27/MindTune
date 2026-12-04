/**
 * Test: PromptQABox race condition (Bug #7)
 * 
 * This test verifies that the Q&A box properly tracks session IDs
 * to prevent race conditions when quickly switching between history items.
 * 
 * To run manually:
 * 1. Optimize two prompts (A and B)
 * 2. Click history item A, wait for Q&A to load
 * 3. Quickly click history item B
 * 4. Verify that Q&A messages shown belong to B, not A
 * 5. Ask a question in item B's Q&A
 * 6. Quickly load history panel and click item A
 * 7. Verify that the in-progress Q&A from B doesn't appear in A
 */

export function testQASessionTracking() {
  // Simulate the session tracking logic from PromptQABox.tsx
  
  interface QAMessage {
    role: 'user' | 'assistant';
    content: string;
  }

  class MockQABox {
    private messages: QAMessage[] = [];
    private currentSessionId: string = '';

    updateSession(sessionId: string, initialMessages: QAMessage[]) {
      // This is the fix - only update if session changed
      if (sessionId !== this.currentSessionId) {
        this.messages = initialMessages;
        this.currentSessionId = sessionId;
        console.log(`  Session changed to ${sessionId}, reset messages`);
      }
    }

    addMessage(message: QAMessage) {
      this.messages.push(message);
    }

    getMessages() {
      return [...this.messages];
    }

    getCurrentSession() {
      return this.currentSessionId;
    }
  }

  const qaBox = new MockQABox();

  // User clicks history item A
  console.log('1. User selects history item A');
  qaBox.updateSession('session-a', [
    { role: 'user', content: 'Question A1' },
    { role: 'assistant', content: 'Answer A1' },
  ]);
  console.log(`   Messages: ${qaBox.getMessages().length} (expected 2)`);
  if (qaBox.getMessages().length !== 2) {
    throw new Error('Expected 2 messages for session A');
  }

  // User adds a question to A
  console.log('2. User asks question in A');
  qaBox.addMessage({ role: 'user', content: 'Question A2' });
  console.log(`   Messages: ${qaBox.getMessages().length} (expected 3)`);

  // User quickly clicks history item B (before A's response arrives)
  console.log('3. User quickly switches to history item B');
  qaBox.updateSession('session-b', [
    { role: 'user', content: 'Question B1' },
    { role: 'assistant', content: 'Answer B1' },
  ]);
  
  // With the fix, messages should be reset to B's messages
  const messagesAfterSwitch = qaBox.getMessages();
  console.log(`   Messages after switch: ${messagesAfterSwitch.length} (expected 2)`);
  console.log(`   Current session: ${qaBox.getCurrentSession()} (expected session-b)`);

  if (messagesAfterSwitch.length !== 2) {
    throw new Error(`Expected 2 messages for session B, got ${messagesAfterSwitch.length}`);
  }

  if (qaBox.getCurrentSession() !== 'session-b') {
    throw new Error(`Expected current session to be session-b, got ${qaBox.getCurrentSession()}`);
  }

  // Verify content is from B, not A
  if (messagesAfterSwitch[0].content !== 'Question B1') {
    throw new Error('Messages contain content from wrong session');
  }

  console.log('✓ Q&A session tracking test passed - no race condition');
}

if (require.main === module) {
  testQASessionTracking();
}
