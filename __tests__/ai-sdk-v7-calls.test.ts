import type {
  LanguageModelV4,
  LanguageModelV4CallOptions,
  LanguageModelV4FinishReason,
  LanguageModelV4GenerateResult,
  LanguageModelV4StreamPart,
  LanguageModelV4StreamResult,
  LanguageModelV4Usage,
} from '@ai-sdk/provider';
import { generateText, streamText } from 'ai';
import { describe, expect, it } from 'vitest';

import { aiTelemetry, usageTokens } from '@/lib/server/aiTelemetry';

const INSTRUCTIONS = 'You rewrite prompts. Do not invent secrets.';
const USER_PROMPT = 'make this clearer';
const GENERATED = 'Rewrite the request so the goal, audience, and constraints are explicit.';

const finishReason: LanguageModelV4FinishReason = { unified: 'stop', raw: undefined };

function usage(): LanguageModelV4Usage {
  return {
    inputTokens: { total: 11, noCache: 11, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 7, text: 7, reasoning: 0 },
  };
}

function mockModel(seen: LanguageModelV4CallOptions[]): LanguageModelV4 {
  return {
    specificationVersion: 'v4',
    provider: 'mock',
    modelId: 'mock-model',
    supportedUrls: {},
    async doGenerate(options): Promise<LanguageModelV4GenerateResult> {
      seen.push(options);
      return {
        content: [{ type: 'text', text: GENERATED }],
        finishReason,
        usage: usage(),
        warnings: [],
      };
    },
    async doStream(options): Promise<LanguageModelV4StreamResult> {
      seen.push(options);
      return {
        stream: new ReadableStream<LanguageModelV4StreamPart>({
          start(controller) {
            controller.enqueue({ type: 'text-start', id: 't1' });
            controller.enqueue({ type: 'text-delta', id: 't1', delta: GENERATED });
            controller.enqueue({ type: 'text-end', id: 't1' });
            controller.enqueue({
              type: 'finish',
              finishReason,
              usage: usage(),
            });
            controller.close();
          },
        }),
      };
    },
  };
}

describe('AI SDK v7 call sites', () => {
  it('generates a Q&A answer with instructions and token usage', async () => {
    const seen: LanguageModelV4CallOptions[] = [];
    const { text, usage } = await generateText({
      model: mockModel(seen),
      instructions: INSTRUCTIONS,
      prompt: USER_PROMPT,
      maxOutputTokens: 2048,
      ...aiTelemetry('qa', { provider: 'google', model: 'gemini-2.5-flash' }),
    });

    expect(text).toBe(GENERATED);
    expect(usageTokens(usage)).toEqual({ input: 11, output: 7, total: 18 });
    expect(JSON.stringify(seen[0]?.prompt)).toContain(INSTRUCTIONS);
    expect(JSON.stringify(seen[0]?.prompt)).toContain(USER_PROMPT);
  });

  it('streams an optimized prompt and reports usage when the stream ends', async () => {
    const seen: LanguageModelV4CallOptions[] = [];
    let finished = '';
    const result = streamText({
      model: mockModel(seen),
      instructions: INSTRUCTIONS,
      prompt: USER_PROMPT,
      maxOutputTokens: 8192,
      ...aiTelemetry('optimize', { provider: 'groq', model: 'llama-3.3-70b-versatile', mode: 'developer' }),
      onEnd: async ({ text, usage }) => {
        finished = `${text}|${usageTokens(usage).total}`;
      },
    });

    const response = result.toTextStreamResponse();
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(GENERATED);
    expect(finished).toBe(`${GENERATED}|18`);
    expect(JSON.stringify(seen[0]?.prompt)).toContain(INSTRUCTIONS);
  });
});
