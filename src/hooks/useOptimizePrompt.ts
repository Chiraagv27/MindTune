'use client';

import { useCallback, useRef, useState } from 'react';

import {
  createSplitStreamCache,
  splitOptimizedOutput,
  splitOptimizedOutputStreaming,
} from '@/lib/delimiter';
import { createThrottle } from '@/lib/throttle';
import {
  postOptimizeStream,
  postOptimizeSync,
  readUint8Stream,
} from '@/lib/client/optimizeApi';
import { extractStreamError, stripStreamErrorEnvelope } from '@/lib/server/streamError';
import { isRetryableProviderError } from '@/lib/providers';
import type { Mode, OptimizeVersion, ProviderId } from '@/lib/types';

interface OptimizeState {
  optimizedText: string;
  explanation: string;
  changes: string;
  rawText: string;
  sessionId: string;
  provider: ProviderId;
  model: string;
  isLoading: boolean;
  error: string | null;
}

const DEFAULT_PROVIDER: ProviderId = 'google';

function generateSessionId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function initialState(): OptimizeState {
  return {
    optimizedText: '',
    explanation: '',
    changes: '',
    rawText: '',
    sessionId: '',
    provider: DEFAULT_PROVIDER,
    model: '',
    isLoading: false,
    error: null,
  };
}

export function useOptimizePrompt() {
  const [state, setState] = useState<OptimizeState>(initialState);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState(initialState());
  }, []);

  const optimize = useCallback(
    async (args: {
      prompt: string;
      mode: Mode;
      provider: ProviderId;
      version: OptimizeVersion;
      apiKey?: string;
      model?: string;
      userId?: string;
    }) => {
      const prompt = args.prompt.trim();
      if (!prompt) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const sessionId = generateSessionId();
      setState((s) => ({
        ...s,
        optimizedText: '',
        explanation: '',
        changes: '',
        rawText: '',
        sessionId,
        provider: args.provider,
        model: '',
        isLoading: true,
        error: null,
      }));

      try {
        if (args.version === 'v1') {
          const data = await postOptimizeSync({
            prompt,
            mode: args.mode,
            session_id: sessionId,
            user_id: args.userId,
            version: 'v1',
            provider: args.provider,
            apiKey: args.apiKey,
            model: args.model,
            signal: controller.signal,
          });

          setState((s) => ({
            ...s,
            optimizedText: data.optimizedText,
            explanation: data.explanation,
            changes: data.changes,
            rawText: data.rawText,
            provider: data.provider ?? s.provider,
            model: data.model ?? '',
            isLoading: false,
          }));

          return;
        }

        const { provider, model, reader } = await postOptimizeStream({
          prompt,
          mode: args.mode,
          session_id: sessionId,
          user_id: args.userId,
          version: 'v2',
          provider: args.provider,
          apiKey: args.apiKey,
          model: args.model,
          signal: controller.signal,
        });

        let buffer = '';
        const splitCache = createSplitStreamCache();
        const flushStream = createThrottle(140);

        const applyBuffer = () => {
          const { optimizedText, explanation, changes } = splitOptimizedOutputStreaming(buffer, splitCache);
          setState((s) => {
            if (
              s.rawText === buffer &&
              s.optimizedText === optimizedText &&
              s.explanation === explanation &&
              s.changes === changes &&
              s.provider === provider &&
              s.model === model
            ) {
              return s;
            }
            return {
              ...s,
              rawText: buffer,
              optimizedText,
              explanation,
              changes,
              provider,
              model,
            };
          });
        };

        await readUint8Stream(reader, (chunkText) => {
          buffer += chunkText;
          flushStream(applyBuffer);
        });

        const streamError = extractStreamError(buffer);
        buffer = stripStreamErrorEnvelope(buffer);
        applyBuffer();

        // streamText can fail after response headers are sent (e.g. a 402
        // RESOURCE_EXHAUSTED). The server wraps that into a detectable
        // envelope so we can surface it instead of showing an empty result.
        if (streamError) {
          const visible = splitOptimizedOutput(buffer);
          setState((s) => ({
            ...s,
            rawText: buffer,
            optimizedText: visible.optimizedText,
            explanation: visible.explanation,
            changes: visible.changes,
            isLoading: false,
            error: streamError,
          }));
          return;
        }

        const { optimizedText, explanation, changes } = splitOptimizedOutput(buffer);

        setState((s) => ({
          ...s,
          isLoading: false,
          optimizedText,
          explanation,
          changes,
        }));
      } catch (err) {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : 'Something went wrong';
        // Add hint for retryable errors
        const hint = isRetryableProviderError(err) ? ' (may resolve on retry)' : '';
        setState((s) => ({
          ...s,
          isLoading: false,
          error: message + hint,
        }));
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [],
  );

  const loadSession = useCallback((data: {
    optimizedText: string;
    explanation: string;
    changes: string;
    sessionId: string;
    provider: ProviderId;
    model: string;
    error?: string | null;
  }) => {
    setState((s) => ({
      ...s,
      optimizedText: data.optimizedText,
      explanation: data.explanation,
      changes: data.changes,
      rawText: '',
      sessionId: data.sessionId,
      provider: data.provider,
      model: data.model,
      isLoading: false,
      error: data.error ?? null,
    }));
  }, []);

  return { ...state, optimize, reset, loadSession };
}

