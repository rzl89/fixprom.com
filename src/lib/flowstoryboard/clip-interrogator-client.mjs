/**
 * Official Cloud GPU Client for `pharmapsychotic/clip-interrogator` (via Replicate HTTP API)
 * Repository: https://github.com/pharmapsychotic/clip-interrogator
 * Zero heavy Python/PyTorch/CUDA footprint inside Vercel Serverless Functions (0 MB bundle weight).
 */

export const DEFAULT_CLIP_INTERROGATOR_VERSION =
  '8151e1c9f47e696fa316146a2e35812ccf79cfc9eba05b11c7f450155102af70';

export const DEFAULT_CLIP_MODEL_NAME = 'ViT-L-14/openai';
export const DEFAULT_CLIP_MODE = 'fast';

const VALID_CLIP_MODES = new Set(['best', 'fast', 'classic', 'negative']);
const VALID_CLIP_MODELS = new Set([
  'ViT-L-14/openai',
  'ViT-H-14/laion2b_s32b_b79k',
  'ViT-bigG-14/laion2b_s39b_b160k',
]);

// Boilerplate SD 1.5 community tags / artist attributions filtered out when fusing into 1:1 literal prompts,
// while keeping `raw_prompt` 100% untouched for users viewing raw CLIP Interrogator output.
const NOISY_BOILERPLATE_TAG_RE =
  /\b(trending on artstation|artstation|deviantart|cgsociety|behance|pixiv|zbrush central|contest winner|inspired by |^by [a-z0-9 .'-]+$)\b/i;

/**
 * Parse raw string output from `pharmapsychotic/clip-interrogator` into:
 * - `raw_prompt`: verbatim CLIP Interrogator output
 * - `blip_caption`: initial BLIP visual caption (first clause)
 * - `raw_tags`: all comma-separated OpenCLIP flavor/medium/movement matches
 * - `clean_style_tags`: high-signal medium & aesthetic tags safe to fuse with Forensic 1:1 Vision
 */
export function parseClipInterrogatorOutput(rawOutput, meta = {}) {
  const rawPrompt = typeof rawOutput === 'string' ? rawOutput.replace(/\s+/g, ' ').trim() : '';
  if (!rawPrompt) return null;

  const segments = rawPrompt
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const blipCaption = segments[0] || rawPrompt;
  const rawTags = segments.slice(1);
  const cleanStyleTags = rawTags
    .filter((tag) => !NOISY_BOILERPLATE_TAG_RE.test(tag))
    .slice(0, 8);

  return {
    raw_prompt: rawPrompt,
    blip_caption: blipCaption,
    raw_tags: rawTags.slice(0, 16),
    clean_style_tags: cleanStyleTags,
    clip_model: meta.clipModelName || DEFAULT_CLIP_MODEL_NAME,
    mode: meta.mode || DEFAULT_CLIP_MODE,
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Execute `pharmapsychotic/clip-interrogator` on Replicate Cloud GPU.
 * Gracefully returns `{ ok: false, skipped: true }` when `REPLICATE_API_TOKEN` is not configured.
 */
export async function runClipInterrogator({
  imageDataUrl = '',
  mode = process.env.CLIP_INTERROGATOR_MODE || DEFAULT_CLIP_MODE,
  clipModelName = process.env.CLIP_INTERROGATOR_MODEL || DEFAULT_CLIP_MODEL_NAME,
  version = process.env.CLIP_INTERROGATOR_VERSION || DEFAULT_CLIP_INTERROGATOR_VERSION,
  replicateApiToken = process.env.REPLICATE_API_TOKEN || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 24_000,
} = {}) {
  const token = String(replicateApiToken || '').trim();
  if (!token || token.length < 8) {
    return {
      ok: false,
      skipped: true,
      reason: 'REPLICATE_TOKEN_NOT_CONFIGURED',
    };
  }

  if (!imageDataUrl || typeof imageDataUrl !== 'string') {
    return {
      ok: false,
      skipped: false,
      reason: 'MISSING_IMAGE',
      error: 'Image data URL is required for CLIP Interrogator.',
    };
  }

  const resolvedMode = VALID_CLIP_MODES.has(mode) ? mode : DEFAULT_CLIP_MODE;
  const resolvedClipModel = VALID_CLIP_MODELS.has(clipModelName)
    ? clipModelName
    : DEFAULT_CLIP_MODEL_NAME;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const waitSec = Math.min(25, Math.max(5, Math.floor(timeoutMs / 1000) - 2));

  try {
    const createRes = await fetchImpl('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Prefer: `wait=${waitSec}`,
      },
      body: JSON.stringify({
        version,
        input: {
          image: imageDataUrl,
          mode: resolvedMode,
          clip_model_name: resolvedClipModel,
        },
      }),
      ...(controller ? { signal: controller.signal } : {}),
    });

    let prediction = await createRes.json().catch(() => ({}));
    if (!createRes.ok) {
      return {
        ok: false,
        skipped: false,
        reason: 'REPLICATE_HTTP_ERROR',
        error: prediction?.detail || prediction?.error || `Replicate HTTP ${createRes.status}`,
      };
    }

    // Poll briefly if Replicate returned while still warming up container (`starting` / `processing`)
    let pollAttempts = 0;
    while (
      (prediction.status === 'starting' || prediction.status === 'processing') &&
      prediction.urls?.get &&
      pollAttempts < 8
    ) {
      await sleep(1400);
      pollAttempts += 1;
      const pollRes = await fetchImpl(prediction.urls.get, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (!pollRes.ok) break;
      prediction = await pollRes.json().catch(() => prediction);
    }

    if (prediction.status !== 'succeeded' || !prediction.output) {
      return {
        ok: false,
        skipped: false,
        reason: `REPLICATE_${String(prediction.status || 'FAILED').toUpperCase()}`,
        error: prediction.error || 'CLIP Interrogator prediction did not complete in time.',
      };
    }

    const rawText = Array.isArray(prediction.output)
      ? prediction.output.join(', ')
      : String(prediction.output);

    const parsed = parseClipInterrogatorOutput(rawText, {
      mode: resolvedMode,
      clipModelName: resolvedClipModel,
    });
    if (!parsed) {
      return {
        ok: false,
        skipped: false,
        reason: 'EMPTY_CLIP_OUTPUT',
        error: 'CLIP Interrogator returned empty output.',
      };
    }

    return {
      ok: true,
      skipped: false,
      clipInterrogator: parsed,
    };
  } catch (err) {
    return {
      ok: false,
      skipped: false,
      reason: 'CLIP_INTERROGATOR_NETWORK_ERROR',
      error: err?.message || 'Failed to reach Replicate CLIP Interrogator API.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
