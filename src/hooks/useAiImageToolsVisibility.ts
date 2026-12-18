import { useCallback, useEffect, useState } from 'react';
import { getVisiblePublicAiImageToolCount } from '@/lib/ai-image-tools-public';

export const AI_IMAGE_TOOLS_PUBLIC_STATUS_URL = '/api/admin-users?action=ai_image_tools_public_status';
export type AiImageToolsVisibilityStatus = 'loading' | 'ready' | 'error';

/**
 * Parses only an explicit hidden ID array. A malformed or HTML response returns null so the
 * caller fails closed instead of accidentally showing deleted tools.
 */
export function parseHiddenAiImageToolIds(payload: unknown): string[] | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const raw = (payload as { hiddenToolIds?: unknown }).hiddenToolIds;
  if (!Array.isArray(raw)) return null;
  const ids = raw
    .filter((id): id is string => typeof id === 'string')
    .map((id) => id.trim())
    .filter(Boolean);
  return [...new Set(ids)];
}

/**
 * Reads the Admin-managed AI Image Tools availability list from production. The catalog must
 * wait for this response, and on failure it stays closed with a retry action. This prevents a
 * permanently deleted tool from flashing or remaining accessible when the status API is down.
 */
export function useAiImageToolsVisibility() {
  const [activeToolIds, setActive] = useState<ReadonlySet<string> | null>(null);
  const [hiddenToolIds, setHiddenToolIds] = useState<ReadonlySet<string>>(() => new Set());
  const [status, setStatus] = useState<AiImageToolsVisibilityStatus>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setStatus(current => current === 'ready' ? current : 'loading');
    });

    void fetch(`${AI_IMAGE_TOOLS_PUBLIC_STATUS_URL}&_t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('AI_IMAGE_TOOLS_STATUS_HTTP_' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((payload) => {
        const ids = parseHiddenAiImageToolIds(payload);
        if (ids === null) throw new Error('AI_IMAGE_TOOLS_STATUS_INVALID_RESPONSE');
        if (cancelled) return;
        const data = payload as { activeToolIds?: unknown; ok?: boolean };
        const active = data.activeToolIds;
        setActive(data.ok === true && Array.isArray(active) && active.every(id => typeof id === 'string') ? new Set(active) : null);
        setHiddenToolIds(new Set(ids));
        setStatus('ready');
      })
      .catch((error: unknown) => {
        const aborted = Boolean(error && typeof error === 'object' && 'name' in error && (error as { name?: string }).name === 'AbortError');
        if (cancelled || aborted) return;
        setHiddenToolIds(new Set());
        setStatus('error');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const visibleToolCount = status === 'ready' ? getVisiblePublicAiImageToolCount(hiddenToolIds) : null;
  return { activeToolIds: status === 'ready' ? activeToolIds : null, hiddenToolIds, status, visibleToolCount, retry };
}
