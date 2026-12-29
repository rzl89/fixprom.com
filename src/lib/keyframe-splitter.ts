import { dramaGrid } from './flowstoryboard/drama-grid.mjs';
/**
 * Fixprom — 2-Keyframe Sheet Splitter (0 credits, 100% in-browser)
 *
 * Splits a rendered 2-panel keyframe diptych into separate Start Frame & End Frame images ready
 * to upload into First & Last Frame AI video engines (Kling, Runway, Luma, Veo, Wan):
 *  - Side-by-side layout (9:16 / 1:1 videos): Left half = Start Frame, Right half = End Frame.
 *  - Stacked layout (16:9 videos): Top half = Start Frame, Bottom half = End Frame.
 * The white center divider and any uniform white outer margins are detected and trimmed away.
 */

export type KeyframeSheetLayout = 'side_by_side' | 'stacked';

export interface KeyframeCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface KeyframeCropResult {
  start: KeyframeCropRect;
  end: KeyframeCropRect;
  dividerDetected: boolean;
}

const WHITE_LUMA_THRESHOLD = 232;
const WHITE_LINE_RATIO = 0.9;

function lumaAt(data: Uint8ClampedArray, width: number, x: number, y: number): number {
  const i = (y * width + x) * 4;
  return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
}

function whiteRatioOfColumn(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y0 = 0,
  y1 = height
): number {
  const step = Math.max(1, Math.floor((y1 - y0) / 160));
  let white = 0;
  let total = 0;
  for (let y = y0; y < y1; y += step) {
    total++;
    if (lumaAt(data, width, x, y) >= WHITE_LUMA_THRESHOLD) white++;
  }
  return total > 0 ? white / total : 0;
}

function whiteRatioOfRow(
  data: Uint8ClampedArray,
  width: number,
  y: number,
  x0 = 0,
  x1 = width
): number {
  const step = Math.max(1, Math.floor((x1 - x0) / 160));
  let white = 0;
  let total = 0;
  for (let x = x0; x < x1; x += step) {
    total++;
    if (lumaAt(data, width, x, y) >= WHITE_LUMA_THRESHOLD) white++;
  }
  return total > 0 ? white / total : 0;
}

/**
 * Pure function (unit-testable): computes Start/End crop rectangles from raw RGBA pixel data.
 */
export function computeKeyframeCropRects(params: {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  layout: KeyframeSheetLayout;
}): KeyframeCropResult {
  const { data, width, height, layout } = params;
  const isSideBySide = layout === 'side_by_side';
  const span = isSideBySide ? width : height;
  const maxMargin = Math.floor(span * 0.06);
  const inset = Math.max(2, Math.round(span * 0.004));

  const lineRatio = (pos: number) =>
    isSideBySide ? whiteRatioOfColumn(data, width, height, pos) : whiteRatioOfRow(data, width, pos);

  // 1. Detect the white divider run closest to the center (search window 40%–60%)
  const center = Math.floor(span / 2);
  const searchStart = Math.floor(span * 0.4);
  const searchEnd = Math.ceil(span * 0.6);
  const whiteLines: number[] = [];
  for (let p = searchStart; p < searchEnd; p++) {
    if (lineRatio(p) >= WHITE_LINE_RATIO) whiteLines.push(p);
  }

  let dividerStart = center;
  let dividerEnd = center;
  let dividerDetected = false;
  if (whiteLines.length > 0) {
    const runs: Array<[number, number]> = [];
    let runStart = whiteLines[0];
    let prev = whiteLines[0];
    for (let i = 1; i < whiteLines.length; i++) {
      if (whiteLines[i] !== prev + 1) {
        runs.push([runStart, prev]);
        runStart = whiteLines[i];
      }
      prev = whiteLines[i];
    }
    runs.push([runStart, prev]);
    const best = runs.reduce((acc, run) =>
      Math.abs((run[0] + run[1]) / 2 - center) < Math.abs((acc[0] + acc[1]) / 2 - center) ? run : acc
    );
    dividerStart = best[0];
    dividerEnd = best[1];
    dividerDetected = true;
  }

  // 2. Trim uniform white outer margins along the split axis
  let outerStart = 0;
  while (outerStart < maxMargin && lineRatio(outerStart) >= WHITE_LINE_RATIO) outerStart++;
  let outerEnd = span - 1;
  while (span - 1 - outerEnd < maxMargin && lineRatio(outerEnd) >= WHITE_LINE_RATIO) outerEnd--;

  // 3. Trim uniform white outer margins along the cross axis
  const crossSpan = isSideBySide ? height : width;
  const crossMax = Math.floor(crossSpan * 0.06);
  const crossRatio = (pos: number) =>
    isSideBySide ? whiteRatioOfRow(data, width, pos) : whiteRatioOfColumn(data, width, height, pos);
  let crossStart = 0;
  while (crossStart < crossMax && crossRatio(crossStart) >= WHITE_LINE_RATIO) crossStart++;
  let crossEnd = crossSpan - 1;
  while (crossSpan - 1 - crossEnd < crossMax && crossRatio(crossEnd) >= WHITE_LINE_RATIO) crossEnd--;

  const firstFrom = outerStart + (outerStart > 0 ? inset : 0);
  const firstTo = Math.max(firstFrom + 1, dividerStart - (dividerDetected ? inset : 0));
  const secondFrom = Math.min(outerEnd - 1, dividerEnd + 1 + (dividerDetected ? inset : 0));
  const secondTo = Math.max(secondFrom + 1, outerEnd + 1 - (outerEnd < span - 1 ? inset : 0));
  const crossFrom = crossStart + (crossStart > 0 ? inset : 0);
  const crossTo = Math.max(crossFrom + 1, crossEnd + 1 - (crossEnd < crossSpan - 1 ? inset : 0));

  if (isSideBySide) {
    return {
      start: { x: firstFrom, y: crossFrom, width: firstTo - firstFrom, height: crossTo - crossFrom },
      end: { x: secondFrom, y: crossFrom, width: secondTo - secondFrom, height: crossTo - crossFrom },
      dividerDetected,
    };
  }
  return {
    start: { x: crossFrom, y: firstFrom, width: crossTo - crossFrom, height: firstTo - firstFrom },
    end: { x: crossFrom, y: secondFrom, width: crossTo - crossFrom, height: secondTo - secondFrom },
    dividerDetected,
  };
}

/**
 * Resolves the keyframe sheet layout from the video aspect ratio (16:9 = stacked, otherwise side-by-side).
 */
export function resolveKeyframeSheetLayout(aspectRatio?: string): KeyframeSheetLayout {
  return String(aspectRatio || '9:16').trim() === '16:9' ? 'stacked' : 'side_by_side';
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar storyboard gagal dimuat untuk dipotong.'));
    img.src = src;
  });
}

export function panelSize(width:number, height:number, aspectRatio?:string) {
  if (!aspectRatio || !['9:16','16:9','1:1'].includes(aspectRatio)) return {width,height};
  const [w,h] = aspectRatio.split(':').map(Number);
  const scale = Math.ceil(Math.max(width / w, height / h));
  return {width:w*scale, height:h*scale};
}

// Fit the whole composition. Only the background extends beyond the original frame.
function drawPanel(ctx:CanvasRenderingContext2D, img:HTMLImageElement, rect:KeyframeCropRect,
  x:number, y:number, width:number, height:number) {
  const scale = Math.min(width / rect.width, height / rect.height);
  const w = rect.width * scale, h = rect.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,width,height);
  ctx.clip();
  if (w < width || h < height) {
    ctx.filter = 'blur(10px)';
    ctx.drawImage(img,rect.x,rect.y,rect.width,rect.height,x-30,y-30,width+60,height+60);
    ctx.filter = 'none';
  }
  ctx.drawImage(img,rect.x,rect.y,rect.width,rect.height,x+(width-w)/2,y+(height-h)/2,w,h);
  ctx.restore();
}

function cropToPngDataUrl(img: HTMLImageElement, rect: KeyframeCropRect, ratio?:string): string {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, panelSize(rect.width,rect.height,ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemotongan gambar (Canvas 2D).');
  drawPanel(ctx,img,rect,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/png');
}

/**
 * Browser-only: splits a rendered 2-panel keyframe sheet into Start & End Frame PNG data URLs.
 */
export async function splitKeyframeSheetImage(
  imageSrc: string,
  aspectRatio?: string
): Promise<{ startFrame: string; endFrame: string; dividerDetected: boolean }> {
  const img = await loadImage(imageSrc);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Browser tidak mendukung pemotongan gambar (Canvas 2D).');
  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const rects = computeKeyframeCropRects({
    data,
    width,
    height,
    layout: resolveKeyframeSheetLayout(aspectRatio),
  });
  return {
    startFrame: cropToPngDataUrl(img, rects.start),
    endFrame: cropToPngDataUrl(img, rects.end),
    dividerDetected: rects.dividerDetected,
  };
}

/**
 * Browser-only: triggers a file download for a data URL.
 */
export function downloadDataUrl(dataUrl: string, fileName: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export interface GridPanelCropItem {
  panelNumber: number;
  row: number;
  col: number;
  rect: KeyframeCropRect;
}

function findWhiteDividerRun(
  ratioFn: (pos: number) => number,
  expectedCenter: number,
  span: number
): { start: number; end: number; detected: boolean } {
  const windowRadius = Math.max(8, Math.round(span * 0.06));
  const lo = Math.max(1, expectedCenter - windowRadius);
  const hi = Math.min(span - 2, expectedCenter + windowRadius);
  const whitePositions: number[] = [];
  for (let p = lo; p <= hi; p++) {
    if (ratioFn(p) >= WHITE_LINE_RATIO) whitePositions.push(p);
  }
  if (whitePositions.length === 0) {
    return { start: expectedCenter, end: expectedCenter, detected: false };
  }
  const runs: Array<[number, number]> = [];
  let rStart = whitePositions[0];
  let prev = whitePositions[0];
  for (let i = 1; i < whitePositions.length; i++) {
    if (whitePositions[i] !== prev + 1) {
      runs.push([rStart, prev]);
      rStart = whitePositions[i];
    }
    prev = whitePositions[i];
  }
  runs.push([rStart, prev]);
  const best = runs.reduce((acc, run) =>
    Math.abs((run[0] + run[1]) / 2 - expectedCenter) <
    Math.abs((acc[0] + acc[1]) / 2 - expectedCenter)
      ? run
      : acc
  );
  return { start: best[0], end: best[1], detected: true };
}

/**
 * Pure function (unit-testable): computes clean individual crop rectangles for 1, 2, 4, 6, 8, or 9-panel
 * storyboard contact sheets, trimming outer white margins and internal white gutters so each panel can be
 * uploaded directly as a clean single-frame Image-to-Video input without collage borders.
 */
export function computeGridPanelCropRects(params: {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  panelCount: number;
  columns?: number;
}): GridPanelCropItem[] {
  const { data, width, height, panelCount } = params;
  let cols = 2;
  let rows = 4;
  if (panelCount <= 1) {
    cols = 1;
    rows = 1;
  } else if (panelCount === 2) {
    const sideBySide = width >= height;
    cols = sideBySide ? 2 : 1;
    rows = sideBySide ? 1 : 2;
  } else if (panelCount === 4) {
    cols = 2;
    rows = 2;
  } else if (panelCount === 6) {
    cols = 2;
    rows = 3;
  } else if (panelCount === 9) {
    cols = 3;
    rows = 3;
  }

  if (params.columns && panelCount % params.columns === 0) {
    cols = params.columns;
    rows = panelCount / cols;
  }

  const maxOuterX = Math.floor(width * 0.06);
  const maxOuterY = Math.floor(height * 0.06);
  let xStart = 0;
  while (xStart < maxOuterX && whiteRatioOfColumn(data, width, height, xStart) >= WHITE_LINE_RATIO) {
    xStart++;
  }
  let xEnd = width - 1;
  while (width - 1 - xEnd < maxOuterX && whiteRatioOfColumn(data, width, height, xEnd) >= WHITE_LINE_RATIO) {
    xEnd--;
  }
  let yStart = 0;
  while (yStart < maxOuterY && whiteRatioOfRow(data, width, yStart) >= WHITE_LINE_RATIO) {
    yStart++;
  }
  let yEnd = height - 1;
  while (height - 1 - yEnd < maxOuterY && whiteRatioOfRow(data, width, yEnd) >= WHITE_LINE_RATIO) {
    yEnd--;
  }

  const innerW = Math.max(10, xEnd - xStart + 1);
  const innerH = Math.max(10, yEnd - yStart + 1);
  const insetX = Math.max(2, Math.round(innerW * 0.004));
  const insetY = Math.max(2, Math.round(innerH * 0.004));

  const xBounds: Array<[number, number]> = [];
  let prevX = xStart + (xStart > 0 ? insetX : 0);
  for (let c = 1; c < cols; c++) {
    const expected = Math.round(xStart + (innerW * c) / cols);
    const run = findWhiteDividerRun(
      (x) => whiteRatioOfColumn(data, width, height, x, yStart, yEnd + 1),
      expected,
      width
    );
    const cellRight = Math.max(prevX + 2, run.start - (run.detected ? insetX : 1));
    xBounds.push([prevX, cellRight]);
    prevX = Math.min(xEnd - 1, run.end + 1 + (run.detected ? insetX : 1));
  }
  xBounds.push([prevX, Math.max(prevX + 2, xEnd + 1 - (xEnd < width - 1 ? insetX : 0))]);

  const yBounds: Array<[number, number]> = [];
  let prevY = yStart + (yStart > 0 ? insetY : 0);
  for (let r = 1; r < rows; r++) {
    const expected = Math.round(yStart + (innerH * r) / rows);
    const run = findWhiteDividerRun(
      (y) => whiteRatioOfRow(data, width, y, xStart, xEnd + 1),
      expected,
      height
    );
    const cellBottom = Math.max(prevY + 2, run.start - (run.detected ? insetY : 1));
    yBounds.push([prevY, cellBottom]);
    prevY = Math.min(yEnd - 1, run.end + 1 + (run.detected ? insetY : 1));
  }
  yBounds.push([prevY, Math.max(prevY + 2, yEnd + 1 - (yEnd < height - 1 ? insetY : 0))]);

  const items: GridPanelCropItem[] = [];
  let num = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [x0, x1] = xBounds[c];
      const [y0, y1] = yBounds[r];
      items.push({
        panelNumber: num++,
        row: r + 1,
        col: c + 1,
        rect: {
          x: x0,
          y: y0,
          width: Math.max(1, x1 - x0),
          height: Math.max(1, y1 - y0),
        },
      });
    }
  }
  return items;
}

/**
 * Browser-only: splits any rendered multi-panel storyboard contact sheet (4, 6, 8, or 9 panels)
 * into individual clean full-frame PNG panels ready for Image-to-Video engines (0 credits).
 */
export async function splitStoryboardGridPanels(
  imageSrc: string,
  panelCount: number,
  ratio?: string,
  columns?: number
): Promise<Array<{ panelNumber: number; dataUrl: string }>> {
  const img = await loadImage(imageSrc);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Browser tidak mendukung pemotongan gambar (Canvas 2D).');
  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const gridItems = computeGridPanelCropRects({ data, width, height, panelCount, columns });
  return gridItems.map((item) => ({
    panelNumber: item.panelNumber,
    dataUrl: cropToPngDataUrl(img, item.rect, ratio),
  }));
}

// Reassemble once before caching so the sheet and individual exports agree.
export async function fitDramaSheet(source:string, count:number, ratio:string) {
  const {columns,rows} = dramaGrid(count, ratio);
  const img = await loadImage(source);
  const width = img.naturalWidth, height = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  if (!ctx) throw new Error('Canvas tidak tersedia.');
  ctx.drawImage(img,0,0);
  const {data} = ctx.getImageData(0,0,width,height);
  const cells = computeGridPanelCropRects({data,width,height,panelCount:count,columns});
  const cell = panelSize(width/columns,height/rows,ratio);
  const gutter = 4;
  canvas.width = columns*cell.width + (columns-1)*gutter;
  canvas.height = rows*cell.height + (rows-1)*gutter;
  ctx.fillStyle = 'white';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  for (const {rect,col,row} of cells) {
    drawPanel(ctx,img,rect,(col-1)*(cell.width+gutter),(row-1)*(cell.height+gutter),cell.width,cell.height);
  }
  return {imageDataUrl:canvas.toDataURL('image/png'), size:canvas.width+'x'+canvas.height};
}
