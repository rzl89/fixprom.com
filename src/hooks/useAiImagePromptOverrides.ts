import { useCallback, useEffect, useState } from 'react';
import { normalizeNanoBananaPromptOverride } from '@/lib/nano-banana/prompt-overrides.mjs';

export const AI_IMAGE_PUBLIC_PROMPTS_URL = '/api/admin-users?action=ai_image_tools_public_prompts';
export type PromptOverrideBlocks = Record<string, string>;
export type PublicPromptOverrides = Record<string, PromptOverrideBlocks>;

/**
 * Reads only complete override objects returned by the server API. Missing, malformed, or
 * partial entries are dropped so the compiler falls back to the code-owned default.
 */
export function parsePublicAiImagePromptOverrides(payload: unknown): PublicPromptOverrides | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const raw = (payload as { prompts?: unknown }).prompts;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const result: PublicPromptOverrides = {};
  for (const [toolId, value] of Object.entries(raw as Record<string, unknown>)) {
    const normalized = normalizeNanoBananaPromptOverride(value) as PromptOverrideBlocks | null;
    if (normalized) result[toolId] = normalized;
  }
  return result;
}

export async function fetchPublicAiImagePromptOverrides(signal?: AbortSignal): Promise<PublicPromptOverrides> {
  const response = await fetch(`${AI_IMAGE_PUBLIC_PROMPTS_URL}&_t=${Date.now()}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new Error('AI_IMAGE_PROMPTS_HTTP_' + response.status);
  const payload: unknown = await response.json();
  const parsed = parsePublicAiImagePromptOverrides(payload);
  if (!parsed) throw new Error('AI_IMAGE_PROMPTS_INVALID_RESPONSE');
  return parsed;
}

export function useAiImagePromptOverrides() {
  const [overrides, setOverrides] = useState<PublicPromptOverrides>({});

  const refresh = useCallback(async (): Promise<PublicPromptOverrides | null> => {
    try {
      const next = await fetchPublicAiImagePromptOverrides();
      setOverrides(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const load = () => {
      void fetchPublicAiImagePromptOverrides(controller.signal)
        .then((next) => { if (!cancelled) setOverrides(next); })
        .catch(() => { /* Keep the last known overrides; compiler falls back to code defaults. */ });
    };
    queueMicrotask(() => { if (!cancelled) load(); });
    const onVisibilityChange = () => { if (document.visibilityState === 'visible') load(); };
    const onWindowFocus = () => load();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onWindowFocus);
    return () => {
      cancelled = true;
      controller.abort();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onWindowFocus);
    };
  }, []);

  return { overrides, refresh };
}
