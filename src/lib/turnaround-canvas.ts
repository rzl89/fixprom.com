/**
 * In-Browser HTML5 Canvas Post-Processing Utilities for Character Turnaround Studio (0 Credits).
 * Replaces external Python scripts (`turnaround_tools.py`):
 *  - Auto-label clean AI turnaround sheets cleanly without AI text typos
 *  - Compose individual Track 2 (C0..C4) view renders onto one baseline-aligned #D9D9D9 sheet
 *  - Crop multi-view turnaround sheets into individual full-figure view PNGs
 *  - Extract dominant HEX color swatches from character pixels & render Palette Swatch Card PNG
 */

export interface PaletteSwatch {
  hex: string;
  r: number;
  g: number;
  b: number;
  percent: number;
}

export interface CroppedTurnaroundView {
  index: number;
  label: string;
  dataUrl: string;
  width: number;
  height: number;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar ke Canvas browser.'));
    img.src = src;
  });
}

function toHex2(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
}

/**
 * Pure pixel-bounding box detector to trim uniform neutral light-gray / white backgrounds.
 */
export function computeSubjectBoundsFromRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance = 24
): { left: number; top: number; right: number; bottom: number; found: boolean } {
  if (!rgba || width <= 0 || height <= 0) {
    return { left: 0, top: 0, right: Math.max(0, width - 1), bottom: Math.max(0, height - 1), found: false };
  }
  const bgR = rgba[0];
  const bgG = rgba[1];
  const bgB = rgba[2];

  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const alpha = rgba[idx + 3];
      if (alpha < 16) continue;
      const diff = Math.max(
        Math.abs(rgba[idx] - bgR),
        Math.abs(rgba[idx + 1] - bgG),
        Math.abs(rgba[idx + 2] - bgB)
      );
      if (diff > tolerance) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }

  if (right <= left || bottom <= top) {
    return { left: 0, top: 0, right: width - 1, bottom: height - 1, found: false };
  }

  return { left, top, right, bottom, found: true };
}

/**
 * Quantizes character pixels (skipping neutral #D9D9D9 / pure white background) into top HEX palette swatches.
 */
export function extractPaletteFromRgba(
  rgba: Uint8ClampedArray,
  maxColors = 7,
  bgColor = { r: 217, g: 217, b: 217 }
): PaletteSwatch[] {
  const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();
  let totalSubjectPixels = 0;

  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3];
    if (a < 128) continue;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];

    // Skip near-background light gray (#D9D9D9) or pure white studio sweep
    const distBg = Math.max(Math.abs(r - bgColor.r), Math.abs(g - bgColor.g), Math.abs(b - bgColor.b));
    if (distBg < 24) continue;
    if (r > 240 && g > 240 && b > 240) continue;

    totalSubjectPixels++;
    const qr = (r >> 4) << 4;
    const qg = (g >> 4) << 4;
    const qb = (b >> 4) << 4;
    const key = `${qr},${qg},${qb}`;
    const prev = buckets.get(key);
    if (prev) {
      prev.count++;
      prev.rSum += r;
      prev.gSum += g;
      prev.bSum += b;
    } else {
      buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  }

  if (totalSubjectPixels === 0) return [];

  const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
  const picked: PaletteSwatch[] = [];

  for (const bkt of sorted) {
    const avgR = Math.round(bkt.rSum / bkt.count);
    const avgG = Math.round(bkt.gSum / bkt.count);
    const avgB = Math.round(bkt.bSum / bkt.count);

    // Avoid near-duplicate shades so swatches represent genuinely distinct materials/skin/hair
    const tooClose = picked.some(
      (p) =>
        Math.abs(p.r - avgR) + Math.abs(p.g - avgG) + Math.abs(p.b - avgB) < 42
    );
    if (tooClose) continue;

    picked.push({
      hex: rgbToHex(avgR, avgG, avgB),
      r: avgR,
      g: avgG,
      b: avgB,
      percent: Math.round((bkt.count / totalSubjectPixels) * 100),
    });

    if (picked.length >= maxColors) break;
  }

  return picked;
}

/**
 * Stamps clean bottom view labels evenly across an existing clean turnaround sheet (0 Credits).
 */
export async function labelTurnaroundSheet(
  sheetDataUrl: string,
  labels: string[],
  options: { footerHeight?: number; backgroundColor?: string; title?: string } = {}
): Promise<string> {
  const img = await loadImageElement(sheetDataUrl);
  const footerHeight = options.footerHeight ?? 68;
  const bg = options.backgroundColor ?? '#D9D9D9';

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height + footerHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  // Subtle horizontal footer divider
  ctx.strokeStyle = 'rgba(22, 21, 19, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, img.height + 6);
  ctx.lineTo(canvas.width - 40, img.height + 6);
  ctx.stroke();

  const cols = Math.max(1, labels.length);
  const colW = canvas.width / cols;
  ctx.fillStyle = '#161513';
  ctx.font = `700 ${Math.max(18, Math.round(canvas.width * 0.015))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  labels.forEach((lbl, idx) => {
    const cx = colW * idx + colW / 2;
    const cy = img.height + footerHeight / 2 + 2;
    ctx.fillText(lbl.toUpperCase(), cx, cy);
  });

  if (options.title) {
    ctx.fillStyle = 'rgba(22, 21, 19, 0.65)';
    ctx.font = '600 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(options.title, 28, 26);
  }

  return canvas.toDataURL('image/png');
}

/**
 * Composes separate Track 2 per-view renders (C0..C4) onto one aligned #D9D9D9 sheet with optional labels (0 Credits).
 */
export async function composeTurnaroundViews(
  viewImages: Array<{ dataUrl: string; label: string; heightRatio?: number }>,
  options: { targetFigureHeight?: number; gapPx?: number; marginPx?: number; addLabels?: boolean; title?: string } = {}
): Promise<string> {
  if (!viewImages || viewImages.length === 0) {
    throw new Error('Tidak ada gambar view untuk digabungkan.');
  }
  const targetFigH = options.targetFigureHeight ?? 920;
  const gapPx = options.gapPx ?? 54;
  const marginPx = options.marginPx ?? 72;
  const footerH = options.addLabels !== false ? 66 : 0;

  const loaded = await Promise.all(
    viewImages.map(async (item) => {
      const img = await loadImageElement(item.dataUrl);
      const off = document.createElement('canvas');
      off.width = img.width;
      off.height = img.height;
      const octx = off.getContext('2d');
      if (!octx) throw new Error('Canvas tidak tersedia.');
      octx.drawImage(img, 0, 0);
      const data = octx.getImageData(0, 0, off.width, off.height);
      const bounds = computeSubjectBoundsFromRgba(data.data, off.width, off.height, 24);
      const cropW = Math.max(1, bounds.right - bounds.left + 1);
      const cropH = Math.max(1, bounds.bottom - bounds.top + 1);
      const scale = ((item.heightRatio ?? 1) * targetFigH) / cropH;
      return {
        img,
        label: item.label,
        bounds,
        cropW,
        cropH,
        drawW: Math.round(cropW * scale),
        drawH: Math.round(cropH * scale),
      };
    })
  );

  const maxDrawH = Math.max(...loaded.map((l) => l.drawH));
  const totalWidth =
    marginPx * 2 +
    loaded.reduce((acc, l) => acc + l.drawW, 0) +
    gapPx * Math.max(0, loaded.length - 1);
  const totalHeight = marginPx * 2 + maxDrawH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1024, totalWidth);
  canvas.height = Math.max(768, totalHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');

  ctx.fillStyle = '#D9D9D9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const baselineY = canvas.height - marginPx - footerH;
  const contentW = loaded.reduce((acc, l) => acc + l.drawW, 0) + gapPx * Math.max(0, loaded.length - 1);
  let cursorX = Math.round((canvas.width - contentW) / 2);

  // Faint alignment baseline & head guide
  ctx.strokeStyle = 'rgba(22, 21, 19, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginPx / 2, baselineY);
  ctx.lineTo(canvas.width - marginPx / 2, baselineY);
  ctx.stroke();

  const labelCenters: Array<{ x: number; label: string }> = [];
  for (const item of loaded) {
    const drawY = baselineY - item.drawH;
    ctx.drawImage(
      item.img,
      item.bounds.left,
      item.bounds.top,
      item.cropW,
      item.cropH,
      cursorX,
      drawY,
      item.drawW,
      item.drawH
    );
    labelCenters.push({ x: cursorX + item.drawW / 2, label: item.label });
    cursorX += item.drawW + gapPx;
  }

  if (options.addLabels !== false) {
    ctx.fillStyle = '#161513';
    ctx.font = `700 ${Math.max(18, Math.round(canvas.width * 0.014))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cy = baselineY + footerH / 2 + 8;
    for (const lc of labelCenters) {
      ctx.fillText(lc.label.toUpperCase(), lc.x, cy);
    }
  }

  if (options.title) {
    ctx.fillStyle = 'rgba(22, 21, 19, 0.65)';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(options.title, 32, 32);
  }

  return canvas.toDataURL('image/png');
}

/**
 * Crops a single horizontal turnaround sheet evenly into individual full-figure view PNGs (0 Credits).
 */
export async function cropTurnaroundSheetViews(
  sheetDataUrl: string,
  viewCount: number,
  labels: string[] = []
): Promise<CroppedTurnaroundView[]> {
  const img = await loadImageElement(sheetDataUrl);
  const cols = Math.max(1, viewCount);
  const sliceW = Math.floor(img.width / cols);

  const results: CroppedTurnaroundView[] = [];
  for (let i = 0; i < cols; i++) {
    const sx = i * sliceW;
    const sw = i === cols - 1 ? img.width - sx : sliceW;
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = img.height;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.drawImage(img, sx, 0, sw, img.height, 0, 0, sw, img.height);
    results.push({
      index: i + 1,
      label: labels[i] || `View ${i + 1}`,
      dataUrl: c.toDataURL('image/png'),
      width: sw,
      height: img.height,
    });
  }

  return results;
}

/**
 * Extracts dominant character palette swatches from any turnaround/reference image & optionally builds a swatch card PNG.
 */
export async function extractDominantColorPalette(
  imageDataUrl: string,
  maxColors = 7
): Promise<{ swatches: PaletteSwatch[]; cardDataUrl: string }> {
  const img = await loadImageElement(imageDataUrl);
  // Downsample to max 220px for fast palette extraction
  const scale = Math.min(1, 220 / Math.max(img.width, img.height));
  const w = Math.max(24, Math.round(img.width * scale));
  const h = Math.max(24, Math.round(img.height * scale));

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = w;
  sampleCanvas.height = h;
  const sctx = sampleCanvas.getContext('2d');
  if (!sctx) throw new Error('Canvas tidak tersedia.');
  sctx.drawImage(img, 0, 0, w, h);
  const imgData = sctx.getImageData(0, 0, w, h);

  const bgColor = {
    r: imgData.data[0],
    g: imgData.data[1],
    b: imgData.data[2],
  };
  const swatches = extractPaletteFromRgba(imgData.data, maxColors, bgColor);

  // Render crisp Palette Swatch Card PNG
  const cardCanvas = document.createElement('canvas');
  const count = Math.max(1, swatches.length);
  const swW = 140;
  const pad = 28;
  cardCanvas.width = Math.max(640, pad * 2 + count * swW);
  cardCanvas.height = 240;
  const cctx = cardCanvas.getContext('2d');
  if (!cctx) throw new Error('Canvas tidak tersedia.');

  cctx.fillStyle = '#FAF8F4';
  cctx.fillRect(0, 0, cardCanvas.width, cardCanvas.height);

  cctx.fillStyle = '#161513';
  cctx.font = '700 18px system-ui, -apple-system, sans-serif';
  cctx.fillText('CHARACTER COLOR PALETTE REFERENCE', pad, 38);

  swatches.forEach((sw, idx) => {
    const x = pad + idx * swW;
    const y = 62;
    cctx.fillStyle = sw.hex;
    cctx.fillRect(x, y, swW - 14, 110);
    cctx.strokeStyle = 'rgba(22, 21, 19, 0.2)';
    cctx.strokeRect(x, y, swW - 14, 110);

    cctx.fillStyle = '#161513';
    cctx.font = '700 14px ui-monospace, monospace';
    cctx.fillText(sw.hex, x, y + 134);
    cctx.fillStyle = '#57534E';
    cctx.font = '500 12px system-ui, sans-serif';
    cctx.fillText(`${sw.percent}%`, x, y + 154);
  });

  return {
    swatches,
    cardDataUrl: cardCanvas.toDataURL('image/png'),
  };
}
