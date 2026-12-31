import { zipSync } from 'fflate';
import { UILocale } from '../types/cv';
import { readApiJson } from './fileUpload';
import {
  buildExactLayoutDocxBlob,
  ExactLayoutPage,
  extractExactLayoutPages,
} from './exactLayoutDocx';
import {
  extractDocxPreviewText,
  renderPdfToImages,
  triggerBlobDownload,
} from './documentConverter';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export type ConvertFormat = 'pdf' | 'docx' | 'png' | 'jpg';

export type BatchItemStatus = 'ready' | 'converting' | 'finished' | 'error';

export interface BatchQueueItem {
  id: string;
  file: File;
  fromFormat: ConvertFormat;
  toFormat: ConvertFormat;
  status: BatchItemStatus;
  statusDetail?: string;
  error?: string;
  outputBlob?: Blob;
  outputFileName?: string;
  outputSizeBytes?: number;
  engineLabel?: string;
  exactPages?: ExactLayoutPage[];
}

export function formatFileBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function detectConvertFormatFromFile(file: File): ConvertFormat {
  const name = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();
  if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (
    mime.includes('wordprocessingml') ||
    name.endsWith('.docx') ||
    name.endsWith('.doc')
  ) {
    return 'docx';
  }
  if (mime === 'image/png' || name.endsWith('.png')) return 'png';
  return 'jpg';
}

export function getAllowedTargetsForFormat(from: ConvertFormat): ConvertFormat[] {
  if (from === 'pdf') return ['docx', 'png', 'jpg'];
  if (from === 'docx') return ['pdf'];
  return ['docx', 'pdf'];
}

export function getDefaultTargetFormat(from: ConvertFormat): ConvertFormat {
  if (from === 'pdf') return 'docx';
  if (from === 'docx') return 'pdf';
  return 'docx';
}

export function swapConversionPair(
  from: ConvertFormat,
  to: ConvertFormat
): { from: ConvertFormat; to: ConvertFormat } {
  const allowedFromNext = getAllowedTargetsForFormat(to);
  if (allowedFromNext.includes(from)) {
    return { from: to, to: from };
  }
  return { from: to, to: getDefaultTargetFormat(to) };
}

function stripExt(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9À-ÿ._ -]/g, '').trim() || 'document';
}

function base64ToUint8Array(base64: string): Uint8Array {
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = typeof reader.result === 'string' ? reader.result : '';
      const idx = s.indexOf(',');
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/**
 * Fetches a remote file securely through /api/convert/fetch-url and wraps it as a standard File.
 */
export async function fetchRemoteFileByUrl(
  url: string,
  locale: UILocale
): Promise<File> {
  const res = await fetch('/api/convert/fetch-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: url.trim(), locale }),
  });
  const payload = await readApiJson(
    res,
    locale === 'fr'
      ? 'Impossible de récupérer le fichier depuis ce lien.'
      : 'Could not import the file from that URL.'
  );
  if (!res.ok || !payload.base64Data) {
    throw new Error(
      String(
        payload.error ||
          (locale === 'fr'
            ? 'Impossible de récupérer le fichier depuis ce lien.'
            : 'Could not import the file from that URL.')
      )
    );
  }
  const bytes = base64ToUint8Array(String(payload.base64Data));
  const mime = String(payload.mimeType || 'application/octet-stream');
  const fileName = String(payload.fileName || 'imported-document.pdf');
  return new File([bytes.buffer as ArrayBuffer], fileName, { type: mime });
}

/**
 * Tries optional server vector PDF->DOCX engine (CloudConvert API or pdf2docx worker)
 * when configured; returns null immediately when not configured so browser Exact-Layout runs.
 */
export async function tryVectorPdfToDocx(
  file: File
): Promise<{ blob: Blob; fileName: string; sizeBytes: number; engine: string } | null> {
  try {
    if (file.size > 3.2 * 1024 * 1024) return null;
    const base64Data = await fileToBase64(file);
    const res = await fetch('/api/convert/vector-pdf-to-docx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data, fileName: file.name }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      available?: boolean;
      base64Data?: string;
      fileName?: string;
      sizeBytes?: number;
      engine?: string;
    };
    if (!data.available || !data.base64Data) return null;
    const bytes = base64ToUint8Array(data.base64Data);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    return {
      blob,
      fileName: data.fileName || `${stripExt(file.name)}.docx`,
      sizeBytes: bytes.byteLength,
      engine: data.engine || 'vector',
    };
  } catch {
    return null;
  }
}

async function buildSingleImagePdfBlob(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not load ${file.name}`));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const jpgBlob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encode error'))), 'image/jpeg', 0.92)
    );
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const pdfDoc = await PDFDocument.create();
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    const isLandscape = img.naturalWidth > img.naturalHeight;
    const pageW = isLandscape ? 841.89 : 595.28;
    const pageH = isLandscape ? 595.28 : 841.89;
    const margin = 24;
    const ratio = Math.min((pageW - margin * 2) / img.naturalWidth, (pageH - margin * 2) / img.naturalHeight, 1);
    const drawW = img.naturalWidth * ratio;
    const drawH = img.naturalHeight * ratio;
    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawImage(embedded, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
    const pdfBytes = await pdfDoc.save();
    return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function buildDocxTextPdfBlob(file: File, locale: UILocale): Promise<Blob> {
  const rawText = await extractDocxPreviewText(file, locale);
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pageW = 595.28;
  const pageH = 841.89;
  const marginX = 52;
  const maxW = pageW - marginX * 2;
  let page = pdfDoc.addPage([pageW, pageH]);
  let y = pageH - 56;
  const safeText = rawText
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');

  for (const rawLine of safeText.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y -= 8;
      continue;
    }
    const words = trimmed.split(/\s+/);
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (font.widthOfTextAtSize(next, 11) <= maxW) {
        cur = next;
      } else {
        if (y < 54) {
          page = pdfDoc.addPage([pageW, pageH]);
          y = pageH - 56;
        }
        if (cur) {
          page.drawText(cur, { x: marginX, y, size: 11, font, color: rgb(0.1, 0.14, 0.22) });
          y -= 16;
        }
        cur = w;
      }
    }
    if (cur) {
      if (y < 54) {
        page = pdfDoc.addPage([pageW, pageH]);
        y = pageH - 56;
      }
      page.drawText(cur, { x: marginX, y, size: 11, font, color: rgb(0.1, 0.14, 0.22) });
      y -= 18;
    }
  }
  const bytes = await pdfDoc.save();
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}

/**
 * Converts a single BatchQueueItem according to its fromFormat -> toFormat pair.
 */
export async function convertBatchItem(
  item: BatchQueueItem,
  locale: UILocale,
  onDetail?: (detail: string) => void
): Promise<{
  blob: Blob;
  fileName: string;
  sizeBytes: number;
  engineLabel: string;
  exactPages?: ExactLayoutPage[];
}> {
  const base = stripExt(item.file.name);

  if (item.toFormat === 'docx') {
    // 1. If PDF and vector server engine is configured, prefer ultra-clean vector DOCX
    if (item.fromFormat === 'pdf') {
      onDetail?.(locale === 'fr' ? 'Conversion vectorielle / exacte...' : 'Running layout-exact conversion...');
      const vector = await tryVectorPdfToDocx(item.file);
      if (vector) {
        // Also extract exact preview pages lazily or return vector directly
        const pages = await extractExactLayoutPages(item.file, onDetail, 8).catch(() => undefined);
        return {
          blob: vector.blob,
          fileName: vector.fileName,
          sizeBytes: vector.sizeBytes,
          engineLabel: vector.engine === 'cloudconvert' ? 'Vector HD' : 'Vector Engine',
          exactPages: pages,
        };
      }
    }

    // 2. Built-in Exact-Coordinate Editable DOCX Engine (works for digital PDF, scanned PDF, & images)
    const pages = await extractExactLayoutPages(item.file, onDetail);
    const blob = await buildExactLayoutDocxBlob(pages);
    return {
      blob,
      fileName: `${base}.docx`,
      sizeBytes: blob.size,
      engineLabel:
        pages[0]?.sourceMode === 'ocr'
          ? 'Exact OCR'
          : locale === 'fr'
          ? 'Mise en page exacte'
          : 'Exact Layout',
      exactPages: pages,
    };
  }

  if (item.toFormat === 'png' || item.toFormat === 'jpg') {
    const fmt = item.toFormat === 'jpg' ? 'jpeg' : 'png';
    const pages = await renderPdfToImages(item.file, fmt, 2.0, (c, t) =>
      onDetail?.(`Page ${c}/${t}...`)
    );
    if (pages.length === 1) {
      const res = await fetch(pages[0].dataUrl);
      const blob = await res.blob();
      return {
        blob,
        fileName: `${base}.${item.toFormat}`,
        sizeBytes: blob.size,
        engineLabel: 'HD 2×',
      };
    }
    const zipEntries: Record<string, Uint8Array> = {};
    for (const pg of pages) {
      const res = await fetch(pg.dataUrl);
      zipEntries[`${base}-page-${pg.pageNumber}.${item.toFormat}`] = new Uint8Array(
        await res.arrayBuffer()
      );
    }
    const zipped = zipSync(zipEntries, { level: 1 });
    const blob = new Blob([zipped.buffer as ArrayBuffer], { type: 'application/zip' });
    return {
      blob,
      fileName: `${base}-pages.zip`,
      sizeBytes: blob.size,
      engineLabel: `${pages.length} pages`,
    };
  }

  // Target: PDF
  if (item.fromFormat === 'docx') {
    onDetail?.(locale === 'fr' ? 'Conversion Word → PDF...' : 'Converting Word → PDF...');
    const blob = await buildDocxTextPdfBlob(item.file, locale);
    return {
      blob,
      fileName: `${base}.pdf`,
      sizeBytes: blob.size,
      engineLabel: 'PDF A4',
    };
  }

  onDetail?.(locale === 'fr' ? 'Conversion Image → PDF...' : 'Converting Image → PDF...');
  const blob = await buildSingleImagePdfBlob(item.file);
  return {
    blob,
    fileName: `${base}.pdf`,
    sizeBytes: blob.size,
    engineLabel: 'PDF HD',
  };
}

/**
 * Bundles multiple converted files cleanly into a single downloadable .zip archive.
 */
export async function buildBatchZipBlob(
  items: Array<{ fileName: string; blob: Blob }>
): Promise<Blob> {
  const entries: Record<string, Uint8Array> = {};
  const usedNames = new Set<string>();

  for (const item of items) {
    let name = item.fileName || 'file';
    let counter = 2;
    while (usedNames.has(name)) {
      const dot = name.lastIndexOf('.');
      name =
        dot > 0
          ? `${item.fileName.slice(0, dot)}-${counter}${item.fileName.slice(dot)}`
          : `${item.fileName}-${counter}`;
      counter++;
    }
    usedNames.add(name);
    entries[name] = new Uint8Array(await item.blob.arrayBuffer());
  }

  const zipped = zipSync(entries, { level: 6 });
  return new Blob([zipped.buffer as ArrayBuffer], { type: 'application/zip' });
}

export async function downloadBatchAsZip(
  items: Array<{ fileName: string; blob: Blob }>,
  archiveName = 'sweeto-docs-converted.zip'
): Promise<void> {
  if (items.length === 1) {
    triggerBlobDownload(items[0].blob, items[0].fileName);
    return;
  }
  const zipBlob = await buildBatchZipBlob(items);
  triggerBlobDownload(zipBlob, archiveName);
}
