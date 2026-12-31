import {
  Document,
  HorizontalPositionRelativeFrom,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
} from 'docx';
import { ShapeRun } from 'docx/shapes';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { triggerBlobDownload } from './documentConverter';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface EraseRectPt {
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
}

export interface ExactTextBox {
  id: string;
  text: string;
  /** Left coordinate in PDF points (1 pt = 1/72 inch) from top-left of page */
  xPt: number;
  /** Top coordinate in PDF points from top-left of page */
  yPt: number;
  /** Width in PDF points */
  widthPt: number;
  /** Height in PDF points */
  heightPt: number;
  /** Tight per-span rects (before line grouping) so erasure preserves vertical grid dividers */
  eraseRects?: EraseRectPt[];
  /** Font size in PDF points */
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  fontFamily: 'Arial' | 'Times New Roman' | 'Courier New';
  colorHex: string; // e.g. "#111827"
  bgHex: string; // sampled surrounding background paper color
}

export interface ExactLayoutPage {
  pageNumber: number;
  pageWidthPt: number;
  pageHeightPt: number;
  renderWidthPx: number;
  renderHeightPx: number;
  /** Original untouched page image (for side-by-side comparison) */
  originalDataUrl: string;
  /** Clean background graphics layer with detected text erased (keeps logos, borders, stamps, signatures) */
  cleanBgDataUrl: string;
  /** Whether text came from PDF vector text layer or OCR */
  sourceMode: 'pdf-text' | 'ocr';
  boxes: ExactTextBox[];
}

export interface RawSpanItem {
  text: string;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  fontFamily: 'Arial' | 'Times New Roman' | 'Courier New';
}

export const PT_TO_TWIPS = 20;
export const PT_TO_EMU = 12700;
export const PT_TO_PX_96 = 96 / 72;

export function ptToTwips(pt: number): number {
  return Math.max(1, Math.round(pt * PT_TO_TWIPS));
}

export function ptToEmu(pt: number): number {
  return Math.max(0, Math.round(pt * PT_TO_EMU));
}

export function ptToPx96(pt: number): number {
  return Math.max(1, Math.round(pt * PT_TO_PX_96));
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9À-ÿ._ -]/g, '').trim() || 'document';
}

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

export function detectFontStyleFromName(
  fontName: string,
  fontFamilyHint?: string
): {
  bold: boolean;
  italic: boolean;
  fontFamily: 'Arial' | 'Times New Roman' | 'Courier New';
} {
  const combined = `${fontName || ''} ${fontFamilyHint || ''}`;
  const bold = /bold|black|heavy|demi|semi|medium|bd\b/i.test(combined);
  const italic = /italic|oblique|slanted|it\b/i.test(combined);
  const isMono = /courier|mono|consolas|code/i.test(combined);
  const isSerif = !isMono && /times|serif|georgia|garamond|cambria|palatino/i.test(combined);
  return {
    bold,
    italic,
    fontFamily: isMono ? 'Courier New' : isSerif ? 'Times New Roman' : 'Arial',
  };
}

/**
 * Checks whether a continuous dark vertical border/divider line exists on the canvas
 * between two horizontally adjacent text spans (e.g. letter-box comb grids in official forms).
 */
function hasVerticalDividerBetween(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  prev: RawSpanItem,
  next: RawSpanItem,
  pageWidthPt: number,
  pageHeightPt: number
): boolean {
  try {
    const scaleX = canvasW / Math.max(1, pageWidthPt);
    const scaleY = canvasH / Math.max(1, pageHeightPt);
    const xStart = Math.max(0, Math.floor((prev.xPt + prev.widthPt) * scaleX));
    const xEnd = Math.min(canvasW - 1, Math.ceil(next.xPt * scaleX));
    if (xEnd <= xStart) return false;

    const yTop = Math.max(0, Math.floor(Math.min(prev.yPt, next.yPt) * scaleY) - 2);
    const yBot = Math.min(
      canvasH - 1,
      Math.ceil(Math.max(prev.yPt + prev.heightPt, next.yPt + next.heightPt) * scaleY) + 2
    );
    const sw = xEnd - xStart + 1;
    const sh = yBot - yTop + 1;
    if (sw < 1 || sh < 6) return false;

    const data = ctx.getImageData(xStart, yTop, sw, sh).data;
    for (let px = 0; px < sw; px++) {
      let darkCount = 0;
      for (let py = 0; py < sh; py++) {
        const i = (py * sw + px) * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (lum < 175) darkCount++;
      }
      if (darkCount / sh >= 0.72) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Groups adjacent text spans on the same baseline into editable line segments while
 * keeping separate columns, table cells, and individual comb-grid letter boxes distinct.
 */
export function groupSpansIntoExactBoxes(
  spans: RawSpanItem[],
  pageWidthPt: number,
  pageHeightPt: number,
  isBlockedByWall?: (prev: RawSpanItem, next: RawSpanItem) => boolean
): ExactTextBox[] {
  const clean = spans
    .filter((s) => s.text.trim().length > 0 && s.widthPt > 0.5 && s.heightPt > 0.5)
    .sort((a, b) => {
      const yTol = Math.max(2.2, Math.min(a.fontSizePt, b.fontSizePt) * 0.32);
      if (Math.abs(a.yPt - b.yPt) <= yTol) {
        return a.xPt - b.xPt;
      }
      return a.yPt - b.yPt;
    });

  const groups: RawSpanItem[][] = [];

  for (const span of clean) {
    let placed = false;
    // Try matching the most recent group on the same baseline with a normal word/kerning gap
    for (let i = groups.length - 1; i >= Math.max(0, groups.length - 14); i--) {
      const grp = groups[i];
      const last = grp[grp.length - 1];
      const avgSize = (last.fontSizePt + span.fontSizePt) / 2;
      const yDiff = Math.abs(last.yPt - span.yPt);
      const lastRight = last.xPt + last.widthPt;
      const gap = span.xPt - lastRight;

      const sameBaseline = yDiff <= Math.max(2.2, avgSize * 0.34);
      const compatibleSize =
        Math.abs(last.fontSizePt - span.fontSizePt) <= Math.max(2.0, avgSize * 0.25);
      if (!sameBaseline || !compatibleSize) continue;

      // Never merge single-character boxed form cells (e.g. [H][A][S][S][A][N][E] or [1][4])
      // when there is a comb-cell spacing gap between them
      const lastLen = last.text.trim().length;
      const nextLen = span.text.trim().length;
      const isCombCellGap = (lastLen === 1 || nextLen === 1) && gap > Math.max(avgSize * 0.34, 2.6);
      if (isCombCellGap) continue;

      // Normal word spacing in prose is ~0.25-0.45 * fontSize; larger gaps mean separate columns/fields
      const maxNormalGap = Math.max(avgSize * 0.52, 3.6);
      const samePhraseGap = gap >= -avgSize * 0.45 && gap <= maxNormalGap;
      if (!samePhraseGap) continue;

      // Never merge across a vertical grid border or box wall drawn on the page
      if (isBlockedByWall && isBlockedByWall(last, span)) continue;

      grp.push(span);
      placed = true;
      break;
    }
    if (!placed) {
      groups.push([span]);
    }
  }

  return groups.map((grp, idx) => {
    grp.sort((a, b) => a.xPt - b.xPt);
    let combinedText = '';
    for (let i = 0; i < grp.length; i++) {
      const cur = grp[i];
      if (i > 0) {
        const prev = grp[i - 1];
        const gap = cur.xPt - (prev.xPt + prev.widthPt);
        const needsSpace =
          gap > Math.max(1.2, cur.fontSizePt * 0.16) &&
          !combinedText.endsWith(' ') &&
          !cur.text.startsWith(' ');
        if (needsSpace) combinedText += ' ';
      }
      combinedText += cur.text;
    }

    const xMin = Math.max(0, Math.min(...grp.map((g) => g.xPt)));
    const yMin = Math.max(0, Math.min(...grp.map((g) => g.yPt)));
    const xMax = Math.min(pageWidthPt, Math.max(...grp.map((g) => g.xPt + g.widthPt)));
    const yMax = Math.min(pageHeightPt, Math.max(...grp.map((g) => g.yPt + g.heightPt)));
    const weightedFontSize =
      grp.reduce((acc, g) => acc + g.fontSizePt * Math.max(1, g.text.length), 0) /
      grp.reduce((acc, g) => acc + Math.max(1, g.text.length), 0);

    const boldCount = grp.filter((g) => g.bold).length;
    const italicCount = grp.filter((g) => g.italic).length;

    return {
      id: `box_${idx}_${Math.round(xMin)}_${Math.round(yMin)}`,
      text: combinedText.replace(/\s{2,}/g, ' ').trim(),
      xPt: xMin,
      yPt: yMin,
      widthPt: Math.max(6, xMax - xMin),
      heightPt: Math.max(6, yMax - yMin),
      eraseRects: grp.map((g) => ({
        xPt: g.xPt,
        yPt: g.yPt,
        widthPt: g.widthPt,
        heightPt: g.heightPt,
      })),
      fontSizePt: Math.max(5.5, Math.min(48, Number(weightedFontSize.toFixed(1)))),
      bold: boldCount >= grp.length / 2,
      italic: italicCount > grp.length / 2,
      fontFamily: grp[0].fontFamily,
      colorHex: '#111827',
      bgHex: '#FFFFFF',
    };
  });
}

/**
 * Picks the true paper/cell background color from a set of sampled RGB pixels using the
 * brightest 15% (85th-100th percentile) so dark box borders or adjacent grid lines NEVER
 * contaminate white paper into gray or brown.
 */
export function resolveCleanPaperHex(
  pixels: Array<{ r: number; g: number; b: number; lum: number }>
): { hex: string; r: number; g: number; b: number; lum: number } {
  if (pixels.length === 0) {
    return { hex: '#FFFFFF', r: 255, g: 255, b: 255, lum: 255 };
  }
  const sorted = [...pixels].sort((a, b) => b.lum - a.lum);
  const topCount = Math.max(1, Math.ceil(sorted.length * 0.15));
  const topSlice = sorted.slice(0, topCount);
  const avgR = topSlice.reduce((s, p) => s + p.r, 0) / topSlice.length;
  const avgG = topSlice.reduce((s, p) => s + p.g, 0) / topSlice.length;
  const avgB = topSlice.reduce((s, p) => s + p.b, 0) / topSlice.length;
  const avgLum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;
  const chroma = Math.max(avgR, avgG, avgB) - Math.min(avgR, avgG, avgB);

  // Snap clean white/near-white paper directly to pure #FFFFFF so no faint gray/brown tint shows
  if (avgLum >= 230 && chroma <= 18) {
    return { hex: '#FFFFFF', r: 255, g: 255, b: 255, lum: 255 };
  }
  return {
    hex: `#${toHexByte(avgR)}${toHexByte(avgG)}${toHexByte(avgB)}`,
    r: Math.round(avgR),
    g: Math.round(avgG),
    b: Math.round(avgB),
    lum: avgLum,
  };
}

/**
 * Samples the paper background color around/inside a box AND the ink color inside the box
 * directly from an existing 2D canvas context.
 */
function sampleBoxColorsFromCanvas(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  xPx: number,
  yPx: number,
  wPx: number,
  hPx: number
): { bgHex: string; inkHex: string; looksBold: boolean } {
  try {
    const pad = 2;
    const rx0 = Math.max(0, Math.floor(xPx) - pad);
    const ry0 = Math.max(0, Math.floor(yPx) - pad);
    const rx1 = Math.min(canvasW - 1, Math.ceil(xPx + wPx) + pad);
    const ry1 = Math.min(canvasH - 1, Math.ceil(yPx + hPx) + pad);
    const sw = Math.max(1, rx1 - rx0 + 1);
    const sh = Math.max(1, ry1 - ry0 + 1);

    const data = ctx.getImageData(rx0, ry0, sw, sh).data;
    const allSamples: Array<{ r: number; g: number; b: number; lum: number }> = [];
    const innerSamples: Array<{ r: number; g: number; b: number; lum: number }> = [];

    const readPx = (px: number, py: number) => {
      const idx = (py * sw + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      return { r, g, b, lum: 0.299 * r + 0.587 * g + 0.114 * b };
    };

    const stepX = Math.max(1, Math.floor(sw / 40));
    const stepY = Math.max(1, Math.floor(sh / 18));
    for (let py = 0; py < sh; py += stepY) {
      for (let px = 0; px < sw; px += stepX) {
        const sample = readPx(px, py);
        allSamples.push(sample);
        if (px >= pad && px < sw - pad && py >= pad && py < sh - pad) {
          innerSamples.push(sample);
        }
      }
    }

    const paper = resolveCleanPaperHex(allSamples);
    const bgLum = paper.lum;
    const bgHex = paper.hex;

    // Ink = darkest pixels inside box significantly darker than background
    const inkSource = innerSamples.length > 0 ? innerSamples : allSamples;
    inkSource.sort((a, b) => a.lum - b.lum);
    const darkPixels = inkSource.filter((p) => bgLum - p.lum > 40);
    const darkRatio = inkSource.length > 0 ? darkPixels.length / inkSource.length : 0;

    let inkHex = '#111827';
    if (darkPixels.length > 0) {
      const inkSlice = darkPixels.slice(0, Math.max(1, Math.ceil(darkPixels.length * 0.4)));
      const inR = inkSlice.reduce((s, p) => s + p.r, 0) / inkSlice.length;
      const inG = inkSlice.reduce((s, p) => s + p.g, 0) / inkSlice.length;
      const inB = inkSlice.reduce((s, p) => s + p.b, 0) / inkSlice.length;
      inkHex = `#${toHexByte(inR)}${toHexByte(inG)}${toHexByte(inB)}`;
    }

    return { bgHex, inkHex, looksBold: darkRatio > 0.34 };
  } catch {
    return { bgHex: '#FFFFFF', inkHex: '#111827', looksBold: false };
  }
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [255, 255, 255];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/**
 * Erases detected text from a cloned canvas WITHOUT creating muddy gray/brown rectangles
 * and WITHOUT erasing horizontal or vertical form gridlines / box borders.
 */
function buildCleanBackgroundDataUrl(
  sourceCanvas: HTMLCanvasElement,
  boxes: ExactTextBox[],
  pageWidthPt: number,
  pageHeightPt: number
): string {
  const clean = document.createElement('canvas');
  clean.width = sourceCanvas.width;
  clean.height = sourceCanvas.height;
  const ctx = clean.getContext('2d', { willReadFrequently: true });
  if (!ctx) return sourceCanvas.toDataURL('image/png');

  ctx.drawImage(sourceCanvas, 0, 0);
  const scaleX = clean.width / Math.max(1, pageWidthPt);
  const scaleY = clean.height / Math.max(1, pageHeightPt);

  for (const box of boxes) {
    const [bgR, bgG, bgB] = parseHexToRgb(box.bgHex || '#FFFFFF');
    const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
    const rects: EraseRectPt[] =
      box.eraseRects && box.eraseRects.length > 0
        ? box.eraseRects
        : [{ xPt: box.xPt, yPt: box.yPt, widthPt: box.widthPt, heightPt: box.heightPt }];

    for (const r of rects) {
      const x0 = Math.max(0, Math.floor(r.xPt * scaleX));
      const y0 = Math.max(0, Math.floor(r.yPt * scaleY));
      const wPx = Math.min(clean.width - x0, Math.ceil(r.widthPt * scaleX) + 1);
      const hPx = Math.min(clean.height - y0, Math.ceil(r.heightPt * scaleY) + 1);
      if (wPx < 2 || hPx < 2) continue;

      // Expand sample window by 3px vertically & horizontally to detect continuous border lines
      const pad = 3;
      const sx0 = Math.max(0, x0 - pad);
      const sy0 = Math.max(0, y0 - pad);
      const sx1 = Math.min(clean.width - 1, x0 + wPx - 1 + pad);
      const sy1 = Math.min(clean.height - 1, y0 + hPx - 1 + pad);
      const sw = sx1 - sx0 + 1;
      const sh = sy1 - sy0 + 1;

      const imgData = ctx.getImageData(sx0, sy0, sw, sh);
      const pixels = imgData.data;

      const isDark = (px: number, py: number) => {
        const i = (py * sw + px) * 4;
        const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        return bgLum - lum > 28;
      };

      // Detect continuous horizontal rules (table/form top or bottom borders)
      const protectedRows = new Uint8Array(sh);
      if (sw >= 10) {
        for (let py = 0; py < sh; py++) {
          let darkCount = 0;
          for (let px = 0; px < sw; px++) {
            if (isDark(px, py)) darkCount++;
          }
          if (darkCount / sw >= 0.78) {
            protectedRows[py] = 1;
          }
        }
      }

      // Detect continuous vertical grid dividers (like letter-box cell walls in passport forms)
      const protectedCols = new Uint8Array(sw);
      if (sh >= 8) {
        for (let px = 0; px < sw; px++) {
          let darkCount = 0;
          for (let py = 0; py < sh; py++) {
            if (isDark(px, py)) darkCount++;
          }
          if (darkCount / sh >= 0.76) {
            protectedCols[px] = 1;
          }
        }
      }

      // Replace only non-border ink pixels inside the inner text rect with clean paper color
      const ix0 = x0 - sx0;
      const iy0 = y0 - sy0;
      const ix1 = Math.min(sw, ix0 + wPx);
      const iy1 = Math.min(sh, iy0 + hPx);

      for (let py = iy0; py < iy1; py++) {
        if (protectedRows[py]) continue;
        for (let px = ix0; px < ix1; px++) {
          if (protectedCols[px]) continue;
          const i = (py * sw + px) * 4;
          const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
          // Only erase ink/anti-aliased text pixels; leave pure paper pixels untouched
          if (bgLum - lum > 14) {
            pixels[i] = bgR;
            pixels[i + 1] = bgG;
            pixels[i + 2] = bgB;
            pixels[i + 3] = 255;
          }
        }
      }

      ctx.putImageData(imgData, sx0, sy0);
    }
  }

  return clean.toDataURL('image/png');
}

/**
 * Extracts OCR line/column boxes from a rendered canvas using Tesseract.js (French + English).
 * Splits a line into separate column boxes whenever there is a large horizontal gap between words.
 */
async function extractOcrExactBoxesFromCanvas(
  canvas: HTMLCanvasElement,
  pageWidthPt: number,
  pageHeightPt: number,
  onOcrProgress?: (pct: number) => void
): Promise<ExactTextBox[]> {
  const Tesseract = await import('tesseract.js');
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const result = await Tesseract.recognize(dataUrl, 'fra+eng', {
    logger: (m: { status?: string; progress?: number }) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onOcrProgress?.(Math.min(99, Math.round(m.progress * 100)));
      }
    },
  });
  onOcrProgress?.(100);

  const scaleX = pageWidthPt / Math.max(1, canvas.width);
  const scaleY = pageHeightPt / Math.max(1, canvas.height);

  interface TessWord {
    text: string;
    confidence?: number;
    bbox?: { x0: number; y0: number; x1: number; y1: number };
  }
  const data = result.data as unknown as {
    words?: TessWord[];
    blocks?: Array<{
      paragraphs?: Array<{
        lines?: Array<{
          words?: TessWord[];
        }>;
      }>;
    }>;
  };

  const words: TessWord[] = [];
  if (Array.isArray(data?.words) && data.words.length > 0) {
    words.push(...data.words);
  } else if (Array.isArray(data?.blocks)) {
    for (const blk of data.blocks) {
      for (const para of blk.paragraphs || []) {
        for (const line of para.lines || []) {
          for (const w of line.words || []) {
            words.push(w);
          }
        }
      }
    }
  }

  const rawSpans: RawSpanItem[] = [];
  for (const w of words) {
    const cleanText = (w.text || '').trim();
    if (!cleanText || !w.bbox) continue;
    if (typeof w.confidence === 'number' && w.confidence < 32 && cleanText.length <= 2) {
      continue;
    }
    const { x0, y0, x1, y1 } = w.bbox;
    const wPx = x1 - x0;
    const hPx = y1 - y0;
    if (wPx < 3 || hPx < 4) continue;
    // Skip giant boxes (usually logos or entire page borders misread as a glyph)
    if (hPx > canvas.height * 0.16) continue;

    const heightPt = hPx * scaleY;
    rawSpans.push({
      text: cleanText,
      xPt: x0 * scaleX,
      yPt: y0 * scaleY,
      widthPt: wPx * scaleX,
      heightPt,
      fontSizePt: Math.max(6, Math.min(36, heightPt * 0.84)),
      bold: false,
      italic: false,
      fontFamily: 'Arial',
    });
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return groupSpansIntoExactBoxes(
    rawSpans,
    pageWidthPt,
    pageHeightPt,
    ctx
      ? (prev, next) =>
          hasVerticalDividerBetween(ctx, canvas.width, canvas.height, prev, next, pageWidthPt, pageHeightPt)
      : undefined
  );
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not load image ${file.name}`));
    };
    img.src = url;
  });
}

/**
 * Extracts exact-coordinate editable layout pages from ANY PDF (digital or scanned) or Image.
 * Preserves exact page dimensions, logos, borders, stamps, signatures, and clickable text boxes.
 */
export async function extractExactLayoutPages(
  file: File,
  onStatus?: (msg: string) => void,
  maxPages = 12
): Promise<ExactLayoutPage[]> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (!isPdf) {
    onStatus?.('Analyzing image dimensions & running OCR...');
    const img = await loadImageElement(file);
    const isLandscape = img.naturalWidth > img.naturalHeight * 1.08;
    const baseWidthPt = isLandscape ? 841.89 : 595.28;
    const pageWidthPt = baseWidthPt;
    const pageHeightPt = Math.max(
      240,
      Math.min(1190, (img.naturalHeight / Math.max(1, img.naturalWidth)) * baseWidthPt)
    );

    const maxRenderDim = 1800;
    const scale = Math.min(1, maxRenderDim / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas unavailable');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const originalDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const boxes = await extractOcrExactBoxesFromCanvas(
      canvas,
      pageWidthPt,
      pageHeightPt,
      (pct) => onStatus?.(`Detecting exact text positions (${pct}%)...`)
    );

    const sx = canvas.width / pageWidthPt;
    const sy = canvas.height / pageHeightPt;
    const coloredBoxes = boxes.map((box) => {
      const sampled = sampleBoxColorsFromCanvas(
        ctx,
        canvas.width,
        canvas.height,
        box.xPt * sx,
        box.yPt * sy,
        box.widthPt * sx,
        box.heightPt * sy
      );
      return {
        ...box,
        bgHex: sampled.bgHex,
        colorHex: sampled.inkHex,
        bold: box.bold || sampled.looksBold,
      };
    });

    const cleanBgDataUrl = buildCleanBackgroundDataUrl(
      canvas,
      coloredBoxes,
      pageWidthPt,
      pageHeightPt
    );

    return [
      {
        pageNumber: 1,
        pageWidthPt,
        pageHeightPt,
        renderWidthPx: canvas.width,
        renderHeightPx: canvas.height,
        originalDataUrl,
        cleanBgDataUrl,
        sourceMode: 'ocr',
        boxes: coloredBoxes,
      },
    ];
  }

  // PDF Processing (Digital Text Layer + Automatic OCR Fallback for Scanned Pages)
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const totalPages = Math.min(pdf.numPages, maxPages);
  const renderScale = totalPages <= 3 ? 2.1 : 1.75;
  const pages: ExactLayoutPage[] = [];

  for (let p = 1; p <= totalPages; p++) {
    onStatus?.(`Processing page ${p} of ${totalPages}...`);
    const page = await pdf.getPage(p);
    const viewport1x = page.getViewport({ scale: 1 });
    const viewportRender = page.getViewport({ scale: renderScale });

    const pageWidthPt = viewport1x.width;
    const pageHeightPt = viewport1x.height;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewportRender.width);
    canvas.height = Math.round(viewportRender.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: viewportRender, canvas }).promise;

    const originalDataUrl = canvas.toDataURL('image/jpeg', 0.92);

    // 1. Try vector PDF text stream first
    const textContent = await page.getTextContent();
    const stylesMap = (textContent.styles || {}) as Record<
      string,
      { fontFamily?: string }
    >;
    const rawSpans: RawSpanItem[] = [];

    for (const rawItem of textContent.items) {
      const item = rawItem as {
        str?: string;
        transform?: number[];
        width?: number;
        height?: number;
        fontName?: string;
      };
      const str = typeof item.str === 'string' ? item.str : '';
      if (!str.trim() || !Array.isArray(item.transform) || item.transform.length < 6) continue;

      const m = pdfjsLib.Util.transform(viewport1x.transform, item.transform);
      const fontSizePt = Math.max(
        5.5,
        Math.min(54, Math.hypot(m[2], m[3]) || Math.hypot(m[0], m[1]) || item.height || 10)
      );
      const xPt = m[4];
      // In pdfjs viewport1x transform, m[5] is baseline Y from top; shift up by balanced cap-ascent (~0.80)
      const yPt = Math.max(0, m[5] - fontSizePt * 0.8);
      const widthPt = Math.max(
        typeof item.width === 'number' && item.width > 0 ? item.width : 0,
        str.length * fontSizePt * 0.44
      );
      const heightPt = Math.max(fontSizePt * 1.12, item.height || fontSizePt);

      const fontStyle = detectFontStyleFromName(
        item.fontName || '',
        item.fontName ? stylesMap[item.fontName]?.fontFamily : undefined
      );

      rawSpans.push({
        text: str,
        xPt,
        yPt,
        widthPt,
        heightPt,
        fontSizePt,
        bold: fontStyle.bold,
        italic: fontStyle.italic,
        fontFamily: fontStyle.fontFamily,
      });
    }

    let sourceMode: 'pdf-text' | 'ocr' = 'pdf-text';
    let boxes: ExactTextBox[];

    if (rawSpans.length >= 3) {
      boxes = groupSpansIntoExactBoxes(rawSpans, pageWidthPt, pageHeightPt, (prev, next) =>
        hasVerticalDividerBetween(ctx, canvas.width, canvas.height, prev, next, pageWidthPt, pageHeightPt)
      );
    } else {
      sourceMode = 'ocr';
      onStatus?.(`Page ${p}/${totalPages}: Scanned page detected — running OCR...`);
      boxes = await extractOcrExactBoxesFromCanvas(
        canvas,
        pageWidthPt,
        pageHeightPt,
        (pct) => onStatus?.(`Page ${p}/${totalPages}: Reading scanned text (${pct}%)...`)
      );
    }

    const sx = canvas.width / Math.max(1, pageWidthPt);
    const sy = canvas.height / Math.max(1, pageHeightPt);
    const coloredBoxes = boxes.map((box) => {
      const sampled = sampleBoxColorsFromCanvas(
        ctx,
        canvas.width,
        canvas.height,
        box.xPt * sx,
        box.yPt * sy,
        box.widthPt * sx,
        box.heightPt * sy
      );
      return {
        ...box,
        bgHex: sampled.bgHex,
        colorHex: sampled.inkHex,
        bold: sourceMode === 'ocr' ? sampled.looksBold : box.bold,
      };
    });

    const cleanBgDataUrl = buildCleanBackgroundDataUrl(
      canvas,
      coloredBoxes,
      pageWidthPt,
      pageHeightPt
    );

    pages.push({
      pageNumber: p,
      pageWidthPt,
      pageHeightPt,
      renderWidthPx: canvas.width,
      renderHeightPx: canvas.height,
      originalDataUrl,
      cleanBgDataUrl,
      sourceMode,
      boxes: coloredBoxes,
    });
  }

  return pages;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

/**
 * Generates a valid Microsoft Word (.docx) Blob where every page matches the original PDF's
 * exact dimensions & orientation, places the clean graphics layer (logos, borders, stamps,
 * signatures) BEHIND text, and places every extracted line as a transparent, borderless,
 * editable Word text box (DrawingML ShapeRun) at its exact (x, y) coordinates.
 */
export async function buildExactLayoutDocxBlob(pages: ExactLayoutPage[]): Promise<Blob> {
  if (pages.length === 0) {
    throw new Error('No pages available to export.');
  }

  const sections = pages.map((page) => {
    const isLandscape = page.pageWidthPt > page.pageHeightPt;
    const bgBytes = dataUrlToUint8Array(page.cleanBgDataUrl);
    const bgType: 'png' | 'jpg' = page.cleanBgDataUrl.startsWith('data:image/png')
      ? 'png'
      : 'jpg';

    const bgImageRun = new ImageRun({
      type: bgType,
      data: bgBytes,
      transformation: {
        width: ptToPx96(page.pageWidthPt),
        height: ptToPx96(page.pageHeightPt),
      },
      floating: {
        horizontalPosition: {
          relative: HorizontalPositionRelativeFrom.PAGE,
          offset: 0,
        },
        verticalPosition: {
          relative: VerticalPositionRelativeFrom.PAGE,
          offset: 0,
        },
        behindDocument: true,
        allowOverlap: true,
        lockAnchor: true,
        wrap: { type: TextWrappingType.NONE },
        zIndex: 1,
      },
    });

    const textShapeRuns = page.boxes
      .filter((b) => b.text.trim().length > 0)
      .map((box, idx) => {
        const cleanHex = (box.colorHex || '#111827').replace('#', '').toUpperCase();
        const safeHex = /^[0-9A-F]{6}$/.test(cleanHex) ? cleanHex : '111827';
        // Slight padding prevents Word from clipping the rightmost glyph due to font metric variance
        const boxWidthPx = Math.max(18, ptToPx96(box.widthPt + Math.max(10, box.fontSizePt * 1.1)));
        const boxHeightPx = Math.max(12, ptToPx96(box.heightPt + Math.max(4, box.fontSizePt * 0.45)));

        return new ShapeRun({
          type: 'rectangle',
          fill: 'none',
          line: 'none',
          transformation: {
            width: boxWidthPx,
            height: boxHeightPx,
          },
          floating: {
            horizontalPosition: {
              relative: HorizontalPositionRelativeFrom.PAGE,
              offset: ptToEmu(Math.max(0, box.xPt - 1)),
            },
            verticalPosition: {
              relative: VerticalPositionRelativeFrom.PAGE,
              offset: ptToEmu(Math.max(0, box.yPt - 1.5)),
            },
            allowOverlap: true,
            behindDocument: false,
            wrap: { type: TextWrappingType.NONE },
            zIndex: 10 + idx,
          },
          textOptions: {
            verticalAlignment: 'top',
            margins: { top: 0, right: 0, bottom: 0, left: 0 },
            wrap: false,
          },
          children: [
            new Paragraph({
              spacing: { before: 0, after: 0, line: Math.max(140, Math.round(box.fontSizePt * 22)) },
              children: [
                new TextRun({
                  text: box.text,
                  size: Math.max(10, Math.min(96, Math.round(box.fontSizePt * 2))),
                  bold: box.bold,
                  italics: box.italic,
                  font: box.fontFamily,
                  color: safeHex,
                }),
              ],
            }),
          ],
        });
      });

    // Note: docx swaps width & height automatically when orientation === LANDSCAPE
    const rawW = ptToTwips(page.pageWidthPt);
    const rawH = ptToTwips(page.pageHeightPt);
    return {
      properties: {
        page: {
          size: {
            width: isLandscape ? rawH : rawW,
            height: isLandscape ? rawW : rawH,
            orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
          },
          margin: { top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0, gutter: 0 },
        },
      },
      children: [
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [bgImageRun, ...textShapeRuns],
        }),
      ],
    };
  });

  const wordDoc = new Document({ sections });
  return Packer.toBlob(wordDoc);
}

export async function downloadExactLayoutDocx(
  pages: ExactLayoutPage[],
  sourceFilename: string
): Promise<void> {
  const blob = await buildExactLayoutDocxBlob(pages);
  triggerBlobDownload(blob, `${stripExtension(sourceFilename)}.docx`);
}
