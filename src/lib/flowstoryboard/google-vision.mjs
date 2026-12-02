/**
 * Google Cloud Vision API (v1 REST) helper for Fixprom FlowStoryboard-Pro.
 * Enriches uploaded product (IMAGE_B) and model (IMAGE_A) images with OCR text,
 * brand logos, labels, localized objects, and dominant hex colors.
 */

const VISION_ANNOTATE_ENDPOINT = 'https://vision.googleapis.com/v1/images:annotate';
const DEFAULT_TIMEOUT_MS = 5000;
const MAX_BASE64_LENGTH = 1500000;

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
];

/**
 * Validate whether a string is a safe data URL or public HTTPS image URL.
 */
export function isSafeVisionImageSource(source) {
  if (typeof source !== 'string') return false;
  const trimmed = source.trim();
  if (!trimmed || trimmed.length >= MAX_BASE64_LENGTH) return false;

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (PRIVATE_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Convert an image data URL or HTTPS URL into a Cloud Vision API `image` payload.
 */
export function buildVisionImageInput(source) {
  if (!isSafeVisionImageSource(source)) return null;
  const trimmed = source.trim();
  const dataUrlMatch = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,([\s\S]+)$/i.exec(trimmed);
  if (dataUrlMatch) {
    return { content: dataUrlMatch[1].replace(/\s+/g, '') };
  }
  return { source: { imageUri: trimmed } };
}

function rgbChannelToHex(value) {
  const clamped = Math.max(0, Math.min(255, Math.round(Number(value) || 0)));
  return clamped.toString(16).padStart(2, '0').toUpperCase();
}

function formatRgbToHex(color = {}) {
  return `#${rgbChannelToHex(color.red)}${rgbChannelToHex(color.green)}${rgbChannelToHex(color.blue)}`;
}

function sanitizeOcrText(rawText, maxLength = 240) {
  if (typeof rawText !== 'string') return '';
  const collapsed = rawText.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  return collapsed.length > maxLength ? `${collapsed.slice(0, maxLength - 1)}…` : collapsed;
}

/**
 * Parse a single `annotateImageResponse` object from Cloud Vision API into concise descriptors.
 */
export function parseVisionAnnotation(annotation = {}) {
  if (!annotation || typeof annotation !== 'object' || annotation.error) {
    return {
      ok: false,
      labels: [],
      logos: [],
      objects: [],
      texts: '',
      dominantColors: [],
      summary: '',
      error: annotation?.error?.message || '',
    };
  }

  const labels = (Array.isArray(annotation.labelAnnotations) ? annotation.labelAnnotations : [])
    .map((item) => item?.description)
    .filter(Boolean)
    .slice(0, 6);

  const logos = (Array.isArray(annotation.logoAnnotations) ? annotation.logoAnnotations : [])
    .map((item) => item?.description)
    .filter(Boolean)
    .slice(0, 4);

  const objects = (Array.isArray(annotation.localizedObjectAnnotations)
    ? annotation.localizedObjectAnnotations
    : []
  )
    .map((item) => item?.name)
    .filter(Boolean)
    .slice(0, 5);

  const uniqueObjects = [...new Set(objects)];
  const rawFullText =
    annotation.fullTextAnnotation?.text ||
    annotation.textAnnotations?.[0]?.description ||
    '';
  const texts = sanitizeOcrText(rawFullText);

  const rawColors =
    annotation.imagePropertiesAnnotation?.dominantColors?.colors || [];
  const dominantColors = rawColors
    .slice()
    .sort((a, b) => (b?.pixelFraction || 0) - (a?.pixelFraction || 0))
    .slice(0, 4)
    .map((entry) => formatRgbToHex(entry?.color));

  const parts = [];
  if (logos.length) parts.push(`Logos: ${logos.join(', ')}`);
  if (texts) parts.push(`Packaging/OCR Text: "${texts}"`);
  if (uniqueObjects.length) parts.push(`Objects: ${uniqueObjects.join(', ')}`);
  if (labels.length) parts.push(`Labels: ${labels.join(', ')}`);
  if (dominantColors.length) parts.push(`Dominant Colors: ${dominantColors.join(', ')}`);

  return {
    ok: parts.length > 0,
    labels,
    logos,
    objects: uniqueObjects,
    texts,
    dominantColors,
    summary: parts.join(' | '),
    error: '',
  };
}

/**
 * Analyze a single image using Google Cloud Vision API (`images:annotate`).
 * Never throws; returns `{ ok: false, summary: '' }` on missing key or upstream error.
 */
export async function analyzeImageWithGoogleVision(
  imageSource,
  {
    apiKey = process.env.GOOGLE_VISION_API_KEY || '',
    fetchImpl = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = {}
) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return { ok: false, reason: 'GOOGLE_VISION_API_KEY_MISSING', summary: '' };
  }
  if (typeof fetchImpl !== 'function') {
    return { ok: false, reason: 'FETCH_UNAVAILABLE', summary: '' };
  }

  const image = buildVisionImageInput(imageSource);
  if (!image) {
    return { ok: false, reason: 'INVALID_IMAGE_SOURCE', summary: '' };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetchImpl(
      `${VISION_ANNOTATE_ENDPOINT}?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...(controller ? { signal: controller.signal } : {}),
        body: JSON.stringify({
          requests: [
            {
              image,
              features: [
                { type: 'LOGO_DETECTION', maxResults: 4 },
                { type: 'TEXT_DETECTION', maxResults: 5 },
                { type: 'LABEL_DETECTION', maxResults: 6 },
                { type: 'OBJECT_LOCALIZATION', maxResults: 5 },
                { type: 'IMAGE_PROPERTIES', maxResults: 4 },
              ],
            },
          ],
        }),
      }
    );

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        reason: `VISION_HTTP_${response.status}`,
        error: payload?.error?.message || `HTTP ${response.status}`,
        summary: '',
      };
    }

    const firstAnnotation = Array.isArray(payload?.responses) ? payload.responses[0] : null;
    const parsed = parseVisionAnnotation(firstAnnotation);
    return {
      ...parsed,
      reason: parsed.ok ? 'OK' : 'NO_ANNOTATIONS',
    };
  } catch (err) {
    return {
      ok: false,
      reason: err?.name === 'AbortError' ? 'VISION_TIMEOUT' : 'VISION_NETWORK_ERROR',
      error: err?.message || 'Vision request failed',
      summary: '',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Enrich IMAGE_B (product) and IMAGE_A (model) in parallel for flowstoryboard_pro.
 */
export async function enrichVisionAttachments({
  productImage = '',
  modelImage = '',
  apiKey = process.env.GOOGLE_VISION_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const key = String(apiKey || '').trim();
  if (!key || (!isSafeVisionImageSource(productImage) && !isSafeVisionImageSource(modelImage))) {
    return {
      used: false,
      product: null,
      model: null,
      combinedNotes: '',
    };
  }

  const [productResult, modelResult] = await Promise.all([
    isSafeVisionImageSource(productImage)
      ? analyzeImageWithGoogleVision(productImage, { apiKey: key, fetchImpl, timeoutMs })
      : Promise.resolve(null),
    isSafeVisionImageSource(modelImage)
      ? analyzeImageWithGoogleVision(modelImage, { apiKey: key, fetchImpl, timeoutMs })
      : Promise.resolve(null),
  ]);

  const notes = [];
  if (productResult?.ok && productResult.summary) {
    notes.push(`IMAGE_B (Product — Cloud Vision): ${productResult.summary}`);
  }
  if (modelResult?.ok && modelResult.summary) {
    notes.push(`IMAGE_A (Model — Cloud Vision): ${modelResult.summary}`);
  }

  return {
    used: Boolean(productResult?.ok || modelResult?.ok),
    product: productResult,
    model: modelResult,
    combinedNotes: notes.join(' || '),
  };
}
