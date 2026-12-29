export interface OcrWordBox {
  id: string;
  text: string;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  width: number; // 0..1 normalized
  height: number; // 0..1 normalized
  confidence: number;
}

/**
 * Runs in-browser OCR via Tesseract.js (French + English) and returns word-level
 * normalized bounding boxes so scanned PDF/image words become directly clickable & editable.
 */
export async function detectScannedWords(
  pageImageDataUrl: string,
  imageWidth: number,
  imageHeight: number,
  onProgress?: (pct: number) => void
): Promise<OcrWordBox[]> {
  const Tesseract = await import('tesseract.js');
  const result = await Tesseract.recognize(pageImageDataUrl, 'fra+eng', {
    logger: (m: { status?: string; progress?: number }) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(Math.min(99, Math.round(m.progress * 100)));
      }
    },
  });

  onProgress?.(100);

  const safeW = Math.max(1, imageWidth);
  const safeH = Math.max(1, imageHeight);
  const words: OcrWordBox[] = [];

  // Tesseract v5/v6 returns blocks -> paragraphs -> lines -> words (or legacy data.words)
  const data = result.data as unknown as {
    words?: Array<{ text: string; confidence?: number; bbox?: { x0: number; y0: number; x1: number; y1: number } }>;
    blocks?: Array<{
      paragraphs?: Array<{
        lines?: Array<{
          words?: Array<{ text: string; confidence?: number; bbox?: { x0: number; y0: number; x1: number; y1: number } }>;
        }>;
      }>;
    }>;
  };

  const collected: Array<{ text: string; confidence?: number; bbox?: { x0: number; y0: number; x1: number; y1: number } }> = [];
  if (Array.isArray(data?.words) && data.words.length > 0) {
    collected.push(...data.words);
  } else if (Array.isArray(data?.blocks)) {
    for (const blk of data.blocks) {
      for (const para of blk.paragraphs || []) {
        for (const line of para.lines || []) {
          for (const w of line.words || []) {
            collected.push(w);
          }
        }
      }
    }
  }

  collected.forEach((w, idx) => {
    const clean = (w.text || '').trim();
    if (!clean || !w.bbox) return;
    const { x0, y0, x1, y1 } = w.bbox;
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 4 || bh < 4) return;
    words.push({
      id: `ocr_${idx}_${x0}_${y0}`,
      text: clean,
      x: Math.max(0, (x0 - 2) / safeW),
      y: Math.max(0, (y0 - 2) / safeH),
      width: Math.min(1, (bw + 6) / safeW),
      height: Math.min(1, (bh + 5) / safeH),
      confidence: typeof w.confidence === 'number' ? w.confidence : 80,
    });
  });

  return words;
}

/**
 * Samples the immediate border pixels around a scanned word on the source image
 * and returns the median paper hex color so the edited word blends seamlessly
 * without an ugly bright-white patch.
 */
export function samplePaperColorAroundBox(
  pageImg: HTMLImageElement,
  normX: number,
  normY: number,
  normW: number,
  normH: number
): string {
  try {
    const w = pageImg.naturalWidth;
    const h = pageImg.naturalHeight;
    if (!w || !h) return '#FFFFFF';

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return '#FFFFFF';
    ctx.drawImage(pageImg, 0, 0, w, h);

    const pad = 4;
    const x0 = Math.max(0, Math.floor(normX * w) - pad);
    const y0 = Math.max(0, Math.floor(normY * h) - pad);
    const x1 = Math.min(w - 1, Math.ceil((normX + normW) * w) + pad);
    const y1 = Math.min(h - 1, Math.ceil((normY + normH) * h) + pad);
    const sw = Math.max(1, x1 - x0 + 1);
    const sh = Math.max(1, y1 - y0 + 1);

    const data = ctx.getImageData(x0, y0, sw, sh).data;
    const samples: Array<{ r: number; g: number; b: number; lum: number }> = [];

    const pushPixel = (px: number, py: number) => {
      const idx = (py * sw + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      samples.push({ r, g, b, lum });
    };

    // Sample top & bottom border rows and left & right border cols
    for (let px = 0; px < sw; px += 2) {
      pushPixel(px, 0);
      pushPixel(px, sh - 1);
    }
    for (let py = 0; py < sh; py += 2) {
      pushPixel(0, py);
      pushPixel(sw - 1, py);
    }

    if (samples.length === 0) return '#FFFFFF';
    // Keep the brightest 60% of border pixels (avoids adjacent dark letters/lines)
    samples.sort((a, b) => b.lum - a.lum);
    const topSlice = samples.slice(0, Math.max(1, Math.ceil(samples.length * 0.6)));
    const avgR = Math.round(topSlice.reduce((s, p) => s + p.r, 0) / topSlice.length);
    const avgG = Math.round(topSlice.reduce((s, p) => s + p.g, 0) / topSlice.length);
    const avgB = Math.round(topSlice.reduce((s, p) => s + p.b, 0) / topSlice.length);

    const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`;
  } catch {
    return '#FFFFFF';
  }
}
