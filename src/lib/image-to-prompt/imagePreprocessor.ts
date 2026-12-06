/**
 * Fixprom Image-to-Prompt Visual Decoder — Phase 1 Client Preprocessor
 * Pure HTML5 <canvas> + Web Crypto API pipeline (0 server/GPU dependencies).
 * Performs magic-byte header validation, max-1024px WebP 0.82 compression,
 * closest cinema aspect-ratio resolution, deterministic 5-swatch HEX extraction,
 * and SHA-256 content hashing before any network call.
 */

export type StandardCinemaAspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '3:2' | '2.39:1';

export type SupportedSourceMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/avif';

export interface PreprocessedImageResult {
  fileName: string;
  detectedMime: SupportedSourceMime;
  webpDataUrl: string;
  sha256Hash: string;
  originalWidth: number;
  originalHeight: number;
  compressedWidth: number;
  compressedHeight: number;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  aspectRatio: StandardCinemaAspectRatio;
  dominantColors: [string, string, string, string, string];
}

export const MAX_UPLOAD_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
export const TARGET_MAX_EDGE_PX = 1024;
export const TARGET_WEBP_QUALITY = 0.82;

const STANDARD_ASPECT_RATIOS: ReadonlyArray<{
  label: StandardCinemaAspectRatio;
  ratio: number;
}> = [
  { label: '16:9', ratio: 16 / 9 },
  { label: '9:16', ratio: 9 / 16 },
  { label: '1:1', ratio: 1 },
  { label: '4:5', ratio: 4 / 5 },
  { label: '3:2', ratio: 3 / 2 },
  { label: '2.39:1', ratio: 2.39 },
];

/**
 * Inspect actual binary magic bytes (first 16 bytes) rather than trusting file extension or MIME string.
 * Supports PNG, JPEG, WEBP, and AVIF (ISO BMFF ftyp box).
 */
export function detectImageMagicBytes(headerBytes: Uint8Array): SupportedSourceMime | null {
  if (!headerBytes || headerBytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    headerBytes[0] === 0x89 &&
    headerBytes[1] === 0x50 &&
    headerBytes[2] === 0x4e &&
    headerBytes[3] === 0x47 &&
    headerBytes[4] === 0x0d &&
    headerBytes[5] === 0x0a &&
    headerBytes[6] === 0x1a &&
    headerBytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (headerBytes[0] === 0xff && headerBytes[1] === 0xd8 && headerBytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    headerBytes[0] === 0x52 &&
    headerBytes[1] === 0x49 &&
    headerBytes[2] === 0x46 &&
    headerBytes[3] === 0x46 &&
    headerBytes[8] === 0x57 &&
    headerBytes[9] === 0x45 &&
    headerBytes[10] === 0x42 &&
    headerBytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  // AVIF: ISO BMFF [size:4]["ftyp":4][brand:4] where brand is avif / avis / mif1
  if (
    headerBytes[4] === 0x66 &&
    headerBytes[5] === 0x74 &&
    headerBytes[6] === 0x79 &&
    headerBytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(
      headerBytes[8],
      headerBytes[9],
      headerBytes[10],
      headerBytes[11]
    ).toLowerCase();
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1' || brand === 'msf1') {
      return 'image/avif';
    }
  }

  return null;
}

/**
 * Resolve closest cinema/social aspect ratio using scale-invariant log-ratio distance.
 */
export function resolveClosestCinemaAspectRatio(
  width: number,
  height: number
): StandardCinemaAspectRatio {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return '16:9';
  }
  const actual = width / height;
  let best: StandardCinemaAspectRatio = '16:9';
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const candidate of STANDARD_ASPECT_RATIOS) {
    const dist = Math.abs(Math.log(actual / candidate.ratio));
    if (dist < bestDistance) {
      bestDistance = dist;
      best = candidate.label;
    }
  }
  return best;
}

/**
 * Calculate proportional downscale dimensions with longest edge <= maxEdge.
 */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxEdge: number = TARGET_MAX_EDGE_PX
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const longest = Math.max(safeW, safeH);
  if (longest <= maxEdge) {
    return { width: safeW, height: safeH };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0').toUpperCase())
      .join('')
  );
}

/**
 * Deterministically extract 5 distinct dominant HEX colors from RGBA pixel buffer (0 LLM tokens).
 * Quantizes into 4-bit-per-channel color cells, ranks by pixel frequency + subtle chroma boost,
 * and merges perceptually close clusters so all 5 swatches remain visually informative.
 */
export function extractDominantHexPaletteFromRgba(
  rgba: Uint8ClampedArray | Uint8Array,
  minColorDistance = 38
): [string, string, string, string, string] {
  const buckets = new Map<
    number,
    { count: number; sumR: number; sumG: number; sumB: number }
  >();

  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const a = rgba[i + 3];
    if (a < 110) continue; // Ignore transparent pixels
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];

    const qr = r >> 4;
    const qg = g >> 4;
    const qb = b >> 4;
    const key = (qr << 8) | (qg << 4) | qb;

    const existing = buckets.get(key);
    if (existing) {
      existing.count += 1;
      existing.sumR += r;
      existing.sumG += g;
      existing.sumB += b;
    } else {
      buckets.set(key, { count: 1, sumR: r, sumG: g, sumB: b });
    }
  }

  const ranked = Array.from(buckets.values())
    .map((b) => {
      const avgR = b.sumR / b.count;
      const avgG = b.sumG / b.count;
      const avgB = b.sumB / b.count;
      const maxC = Math.max(avgR, avgG, avgB);
      const minC = Math.min(avgR, avgG, avgB);
      const chroma = maxC - minC;
      // Gently reward chromatic accents so key highlights aren't drowned by flat backgrounds
      const score = b.count * (1 + (chroma / 255) * 0.25);
      return { r: avgR, g: avgG, b: avgB, count: b.count, score };
    })
    .sort((a, b) => b.score - a.score);

  const chosen: Array<{ r: number; g: number; b: number }> = [];
  for (const cand of ranked) {
    if (chosen.length >= 5) break;
    const tooClose = chosen.some((c) => {
      const dr = c.r - cand.r;
      const dg = c.g - cand.g;
      const db = c.b - cand.b;
      return Math.sqrt(dr * dr + dg * dg + db * db) < minColorDistance;
    });
    if (!tooClose) {
      chosen.push({ r: cand.r, g: cand.g, b: cand.b });
    }
  }

  // Relax threshold if image has very few distinct hues (e.g. monochrome portrait)
  if (chosen.length < 5) {
    for (const cand of ranked) {
      if (chosen.length >= 5) break;
      const hexCand = rgbToHex(cand.r, cand.g, cand.b);
      if (!chosen.some((c) => rgbToHex(c.r, c.g, c.b) === hexCand)) {
        chosen.push({ r: cand.r, g: cand.g, b: cand.b });
      }
    }
  }

  const fallbackPalette = ['#141413', '#57534E', '#A8A29E', '#DDD6C9', '#F6F4EE'];
  const hexes = chosen.map((c) => rgbToHex(c.r, c.g, c.b));
  let fallbackIdx = 0;
  while (hexes.length < 5) {
    const candidate = fallbackPalette[fallbackIdx % fallbackPalette.length];
    if (!hexes.includes(candidate)) {
      hexes.push(candidate);
    } else {
      hexes.push(fallbackPalette[fallbackIdx % fallbackPalette.length]);
    }
    fallbackIdx += 1;
  }

  return [hexes[0], hexes[1], hexes[2], hexes[3], hexes[4]];
}

/**
 * Compute lowercase 64-character SHA-256 hex digest using Web Crypto API.
 */
export async function computeSha256Hex(
  bytes: ArrayBuffer | Uint8Array | Uint8ClampedArray
): Promise<string> {
  const buffer: ArrayBuffer = ArrayBuffer.isView(bytes)
    ? (bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer)
    : bytes;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer);
  const view = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < view.length; i += 1) {
    hex += view[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca hasil kompresi WebP.'));
    };
    reader.onerror = () => reject(new Error('Gagal mengonversi gambar ke Data URL.'));
    reader.readAsDataURL(blob);
  });
}

async function decodeBrowserImage(
  file: Blob
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        close: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement decoding below (e.g. certain AVIF containers)
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        close: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Format gambar rusak atau tidak didukung oleh browser ini.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Extract an image File from a paste ClipboardEvent (Ctrl+V / Cmd+V anywhere on the workspace).
 */
export function extractImageFileFromClipboard(event: ClipboardEvent): File | null {
  const items = event.clipboardData?.items;
  if (!items) return null;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }
  return null;
}

/**
 * Full client-side preprocessing pipeline:
 * 1) Reject > 15MB before decoding
 * 2) Validate binary magic bytes (PNG / JPEG / WEBP / AVIF)
 * 3) Proportional downscale to max 1024px & encode to WebP 0.82
 * 4) Extract 5 deterministic dominant HEX swatches via 64x64 sampling canvas
 * 5) Compute SHA-256 content hash of normalized WebP bytes
 */
export async function preprocessImageForDecoder(file: File): Promise<PreprocessedImageResult> {
  if (!file) {
    throw new Error('Tidak ada file gambar yang dipilih.');
  }
  if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
    throw new Error('Ukuran gambar melebihi batas maksimal 15 MB. Silakan gunakan file yang lebih kecil.');
  }
  if (file.size < 16) {
    throw new Error('File gambar tidak valid atau kosong.');
  }

  const headerBuf = await file.slice(0, 16).arrayBuffer();
  const detectedMime = detectImageMagicBytes(new Uint8Array(headerBuf));
  if (!detectedMime) {
    throw new Error(
      'Header biner gambar tidak dikenali. Gunakan file PNG, JPG, WEBP, atau AVIF asli.'
    );
  }

  const decoded = await decodeBrowserImage(file);
  try {
    const originalWidth = decoded.width;
    const originalHeight = decoded.height;
    if (originalWidth < 16 || originalHeight < 16) {
      throw new Error('Resolusi gambar terlalu kecil (minimal 16×16 piksel).');
    }

    const { width: compressedWidth, height: compressedHeight } = computeScaledDimensions(
      originalWidth,
      originalHeight,
      TARGET_MAX_EDGE_PX
    );

    const canvas = document.createElement('canvas');
    canvas.width = compressedWidth;
    canvas.height = compressedHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) {
      throw new Error('Gagal menginisialisasi HTML5 Canvas.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    decoded.draw(ctx, compressedWidth, compressedHeight);

    // Offscreen 64x64 sampling canvas for fast deterministic 5-HEX extraction
    const swatchCanvas = document.createElement('canvas');
    const sampleW = Math.max(8, Math.min(64, compressedWidth));
    const sampleH = Math.max(8, Math.min(64, compressedHeight));
    swatchCanvas.width = sampleW;
    swatchCanvas.height = sampleH;
    const swatchCtx = swatchCanvas.getContext('2d', { willReadFrequently: true });
    let dominantColors: [string, string, string, string, string] = [
      '#141413',
      '#57534E',
      '#A8A29E',
      '#DDD6C9',
      '#F6F4EE',
    ];
    if (swatchCtx) {
      swatchCtx.drawImage(canvas, 0, 0, sampleW, sampleH);
      const imgData = swatchCtx.getImageData(0, 0, sampleW, sampleH);
      dominantColors = extractDominantHexPaletteFromRgba(imgData.data);
    }

    const webpBlob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Gagal mengenkode gambar ke format WebP.'));
        },
        'image/webp',
        TARGET_WEBP_QUALITY
      );
    });

    const webpBuffer = await webpBlob.arrayBuffer();
    const sha256Hash = await computeSha256Hex(webpBuffer);
    const webpDataUrl = await blobToDataUrl(webpBlob);
    const compressedBytes = webpBlob.size;
    const savingsPercent =
      file.size > 0
        ? Math.max(0, Math.round((1 - compressedBytes / file.size) * 100))
        : 0;

    return {
      fileName: file.name || `pasted-image-${Date.now()}.webp`,
      detectedMime,
      webpDataUrl,
      sha256Hash,
      originalWidth,
      originalHeight,
      compressedWidth,
      compressedHeight,
      originalBytes: file.size,
      compressedBytes,
      savingsPercent,
      aspectRatio: resolveClosestCinemaAspectRatio(originalWidth, originalHeight),
      dominantColors,
    };
  } finally {
    decoded.close();
  }
}
