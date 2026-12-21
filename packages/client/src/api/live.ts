import type { MoodResponse } from '@vibemosphere/shared';
import { isAnalyzeRequestFailure, isOffline, type AnalyzeRequestFailure } from './analyzeErrors';
import { getSessionId } from './session';
import type { JournalEntry, VibeApi } from './types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

const REFINE_OPTIONS = [
  'Lighter',
  'Deeper',
  'Warmer',
  'Cooler',
  'More energetic',
  'More still',
  'More hopeful',
  'More nostalgic',
];

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-session-id': getSessionId(),
    },
  });
  if (!response.ok) {
    throw new Error(`${path} failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

async function analyze(image: string): Promise<MoodResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`${API_URL}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image }),
      signal: controller.signal,
    });

    const raw = await response.text();
    let payload: unknown = null;

    if (raw) {
      try {
        payload = JSON.parse(raw);
      } catch {
        throw { kind: 'malformedResponse' } satisfies AnalyzeRequestFailure;
      }
    }

    if (!response.ok) {
      const code =
        payload && typeof payload === 'object' && 'code' in payload
          ? (payload as { code?: unknown }).code
          : null;

      if (code === 'MALFORMED_AI_RESPONSE') {
        throw { kind: 'malformedResponse' } satisfies AnalyzeRequestFailure;
      }

      if (response.status === 429) {
        throw { kind: 'rateLimit' } satisfies AnalyzeRequestFailure;
      }

      if (response.status === 503 || response.status === 529) {
        throw { kind: 'serviceUnavailable' } satisfies AnalyzeRequestFailure;
      }

      throw { kind: 'transient' } satisfies AnalyzeRequestFailure;
    }

    if (!payload || typeof payload !== 'object') {
      throw { kind: 'malformedResponse' } satisfies AnalyzeRequestFailure;
    }

    return payload as MoodResponse;
  } catch (error) {
    if (isAnalyzeRequestFailure(error)) {
      throw error;
    }

    if (isOffline()) {
      throw { kind: 'offline' } satisfies AnalyzeRequestFailure;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw { kind: 'transient' } satisfies AnalyzeRequestFailure;
    }

    if (error instanceof TypeError) {
      throw { kind: 'transient' } satisfies AnalyzeRequestFailure;
    }

    throw { kind: 'transient' } satisfies AnalyzeRequestFailure;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const liveApi: VibeApi = {
  analyze,

  refine: (image, currentVibe, refinement) =>
    requestJson<MoodResponse>('/api/refine', {
      method: 'POST',
      body: JSON.stringify({ image, currentVibe, refinement }),
    }),

  getRefineOptions: () => REFINE_OPTIONS,

  getEntries: async () => {
    const data = await requestJson<{ entries?: JournalEntry[] }>('/api/entries');
    return data.entries ?? [];
  },

  saveEntry: async (entry) => {
    await requestJson('/api/entries', { method: 'POST', body: JSON.stringify(entry) });
  },

  getInsight: async (request) => {
    const data = await requestJson<{ insight?: string }>('/api/insight', {
      method: 'POST',
      body: JSON.stringify(request),
    });
    return data.insight ?? null;
  },
};
