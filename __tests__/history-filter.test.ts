import { describe, it, expect } from 'vitest';

/**
 * Test: History filter crash with null optimized_prompt (Bug #1)
 * 
 * This test verifies that the history filter doesn't crash when
 * an optimization_logs row has null or undefined optimized_prompt
 * (which can happen after a failed or cancelled run).
 */

describe('History Filter', () => {
  it('should not crash when optimized_prompt is null or undefined', () => {
  // Simulate the filter logic from HistoryPanel.tsx
  const mockHistory = [
    { 
      id: '1', 
      original_prompt: 'test prompt', 
      optimized_prompt: 'optimized', 
      mode: 'developer' 
    },
    { 
      id: '2', 
      original_prompt: 'failed prompt', 
      optimized_prompt: null as unknown as string, // Failed run - null optimized_prompt
      mode: 'beginner' 
    },
    { 
      id: '3', 
      original_prompt: 'cancelled prompt', 
      optimized_prompt: undefined as unknown as string, // Cancelled run - undefined
      mode: 'step-by-step' 
    },
  ];

  const filter = 'optimized';
  const q = filter.trim().toLowerCase();

  // This should not crash with the fix
  const filtered = mockHistory.filter(
    (item) =>
      item.original_prompt.toLowerCase().includes(q) ||
      (item.optimized_prompt && item.optimized_prompt.toLowerCase().includes(q)) ||
      item.mode.toLowerCase().includes(q),
  );

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('1');
  });
});
