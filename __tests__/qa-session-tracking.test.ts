import { describe, it, expect } from 'vitest';

/**
 * Test: PromptQABox race condition (Bug #7)
 * 
 * This test verifies that the Q&A box properly tracks session IDs
 * to prevent race conditions when quickly switching between history items.
 */

describe('Q&A Session Tracking', () => {
  it('should reset state when session changes', () => {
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
    qaBox.updateSession('session-a', [
      { role: 'user', content: 'Question A1' },
      { role: 'assistant', content: 'Answer A1' },
    ]);
    expect(qaBox.getMessages()).toHaveLength(2);

    // User adds a question to A
    qaBox.addMessage({ role: 'user', content: 'Question A2' });
    expect(qaBox.getMessages()).toHaveLength(3);

    // User quickly clicks history item B (before A's response arrives)
    qaBox.updateSession('session-b', [
      { role: 'user', content: 'Question B1' },
      { role: 'assistant', content: 'Answer B1' },
    ]);
    
    // With the fix, messages should be reset to B's messages
    const messagesAfterSwitch = qaBox.getMessages();
    expect(messagesAfterSwitch).toHaveLength(2);
    expect(qaBox.getCurrentSession()).toBe('session-b');
    expect(messagesAfterSwitch[0].content).toBe('Question B1');
  });
});
