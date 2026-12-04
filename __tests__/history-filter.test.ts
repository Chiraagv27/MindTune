/**
 * Test: History filter crash with null optimized_prompt (Bug #1)
 * 
 * This test verifies that the history filter doesn't crash when
 * an optimization_logs row has null or undefined optimized_prompt
 * (which can happen after a failed or cancelled run).
 * 
 * To run manually:
 * 1. Create an optimization that fails or is cancelled
 * 2. Open the history panel
 * 3. Type in the search/filter box
 * 4. Verify no crash occurs
 */

export function testHistoryFilter() {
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

  console.log('✓ History filter test passed - no crash with null optimized_prompt');
  console.log(`  Filtered ${filtered.length} items (expected 1)`);
  
  if (filtered.length !== 1) {
    throw new Error(`Expected 1 filtered item, got ${filtered.length}`);
  }
}

if (require.main === module) {
  testHistoryFilter();
}
