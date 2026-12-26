import {
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { UILocale } from '../types/cv';
import { readApiJson, resolveUploadMimeType } from './fileUpload';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export interface ExtractedDocBlock {
  type: 'heading' | 'subheading' | 'paragraph' | 'bullet';
  text: string;
}

export interface ExtractedDocStructure {
  title: string;
  blocks: ExtractedDocBlock[];
}

export interface RenderedPdfPageImage {
  pageNumber: number;
  width: number;
  height: number;
  dataUrl: string;
  mimeType: 'image/png' | 'image/jpeg';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerDataUrlDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9À-ÿ._ -]/g, '').trim() || 'document';
}

// 1. PDF or Image -> Structured Editable Document -> Word (.docx)
export async function extractDocumentForWord(
  file: File,
  locale: UILocale
): Promise<ExtractedDocStructure> {
  const base64Data = await readFileAsBase64(file);
  const mimeType = resolveUploadMimeType(file);
  const res = await fetch('/api/convert/extract-document', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mimeType,
      base64Data,
      fileName: file.name,
      locale,
    }),
  });
  const payload = await readApiJson(
    res,
    locale === 'fr'
      ? 'Impossible de convertir ce fichier en Word pour le moment.'
      : 'Could not convert this file to Word right now.'
  );
  if (!res.ok || !payload.document) {
    throw new Error(
      String(
        payload.error ||
          (locale === 'fr'
            ? 'Impossible de convertir ce fichier en Word pour le moment.'
            : 'Could not convert this file to Word right now.')
      )
    );
  }
  const doc = payload.document as ExtractedDocStructure;
  return {
    title: typeof doc.title === 'string' ? doc.title.trim() : '',
    blocks: Array.isArray(doc.blocks)
      ? doc.blocks.filter(
          (b): b is ExtractedDocBlock =>
            Boolean(b && typeof b.text === 'string' && b.text.trim())
        )
      : [],
  };
}

export async function downloadStructuredDocAsWord(
  structure: ExtractedDocStructure,
  sourceFilename: string
): Promise<void> {
  const children: Paragraph[] = [];

  if (structure.title.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: structure.title.trim(),
            bold: true,
            size: 36,
            color: '0F244D',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  for (const block of structure.blocks) {
    const cleanText = block.text.trim();
    if (!cleanText) continue;

    if (block.type === 'heading') {
      children.push(
        new Paragraph({
          spacing: { before: 240, after: 100 },
          border: {
            bottom: {
              color: 'CBD5E1',
              space: 4,
              style: BorderStyle.SINGLE,
              size: 6,
            },
          },
          children: [
            new TextRun({
              text: cleanText,
              bold: true,
              size: 26,
              color: '1D4ED8',
              font: 'Calibri',
            }),
          ],
        })
      );
    } else if (block.type === 'subheading') {
      children.push(
        new Paragraph({
          spacing: { before: 160, after: 60 },
          children: [
            new TextRun({
              text: cleanText,
              bold: true,
              size: 22,
              color: '0F172A',
              font: 'Calibri',
            }),
          ],
        })
      );
    } else if (block.type === 'bullet') {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60, line: 276 },
          children: [
            new TextRun({
              text: cleanText.replace(/^[-•*]\s*/, ''),
              size: 21,
              color: '1E293B',
              font: 'Calibri',
            }),
          ],
        })
      );
    } else {
      children.push(
        new Paragraph({
          spacing: { after: 110, line: 276 },
          children: [
            new TextRun({
              text: cleanText,
              size: 21,
              color: '1E293B',
              font: 'Calibri',
            }),
          ],
        })
      );
    }
  }

  if (children.length === 0) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: ' ', size: 21, font: 'Calibri' })],
      })
    );
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  triggerBlobDownload(blob, `${stripExtension(sourceFilename)}.docx`);
}

// 2. PDF -> PNG / JPG Images (100% browser-side using pdfjs-dist)
export async function renderPdfToImages(
  file: File,
  format: 'png' | 'jpeg',
  scale = 2,
  onProgress?: (current: number, total: number) => void
): Promise<RenderedPdfPageImage[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;
  const total = Math.min(pdf.numPages, 30);
  const pages: RenderedPdfPageImage[] = [];
  const mimeType: 'image/png' | 'image/jpeg' =
    format === 'jpeg' ? 'image/jpeg' : 'image/png';

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    onProgress?.(pageNum, total);
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);

    // White background so transparent PDFs look clean in JPEG/PNG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const dataUrl =
      mimeType === 'image/jpeg'
        ? canvas.toDataURL('image/jpeg', 0.92)
        : canvas.toDataURL('image/png');

    pages.push({
      pageNumber: pageNum,
      width: canvas.width,
      height: canvas.height,
      dataUrl,
      mimeType,
    });
  }

  return pages;
}

export async function renderPdfFirstPageThumbnail(
  file: File,
  scale = 0.6
): Promise<{ dataUrl: string; pageCount: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: '', pageCount: pdf.numPages };
  }
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.85),
    pageCount: pdf.numPages,
  };
}

// 3. Images (JPG/PNG/WebP) -> Multi-page PDF (100% browser-side using pdf-lib)
function loadImageForPdf(file: File): Promise<{ pngBytes?: Uint8Array; jpgBytes?: Uint8Array; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(
          async (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error('Could not encode image'));
              return;
            }
            const buf = new Uint8Array(await blob.arrayBuffer());
            resolve({ jpgBytes: buf, width: canvas.width, height: canvas.height });
          },
          'image/jpeg',
          0.92
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not read image ${file.name}`));
    };
    img.src = objectUrl;
  });
}

export async function convertImagesToPdf(
  files: File[],
  paperSize: 'a4' | 'letter'
): Promise<void> {
  const pdfDoc = await PDFDocument.create();
  const pageWidth = paperSize === 'letter' ? 612 : 595.28;
  const pageHeight = paperSize === 'letter' ? 792 : 841.89;
  const margin = 28;

  for (const file of files) {
    const loaded = await loadImageForPdf(file);
    const embedded = loaded.jpgBytes
      ? await pdfDoc.embedJpg(loaded.jpgBytes)
      : await pdfDoc.embedPng(loaded.pngBytes!);

    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;
    const ratio = Math.min(maxW / loaded.width, maxH / loaded.height, 1);
    const drawW = loaded.width * ratio;
    const drawH = loaded.height * ratio;

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    page.drawImage(embedded, {
      x: (pageWidth - drawW) / 2,
      y: (pageHeight - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  const pdfBytes = await pdfDoc.save();
  const safeName = files.length === 1 ? `${stripExtension(files[0].name)}.pdf` : 'sweeto-docs-images.pdf';
  triggerBlobDownload(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), safeName);
}

// 4. Word (.docx) -> Clean Multi-page PDF
function toWinAnsiSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u0153/g, 'oe')
    .replace(/\u0152/g, 'OE')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

export async function extractDocxPreviewText(
  file: File,
  locale: UILocale
): Promise<string> {
  const base64Data = await readFileAsBase64(file);
  const res = await fetch('/api/convert/docx-to-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64Data, locale }),
  });
  const payload = await readApiJson(
    res,
    locale === 'fr'
      ? 'Impossible de lire ce fichier Word (.docx).'
      : 'Could not read this Word (.docx) file.'
  );
  if (!res.ok || !payload.text) {
    throw new Error(
      String(
        payload.error ||
          (locale === 'fr'
            ? 'Impossible de lire ce fichier Word (.docx).'
            : 'Could not read this Word (.docx) file.')
      )
    );
  }
  return String(payload.text);
}

export async function downloadTextAsPdf(
  rawText: string,
  sourceFilename: string,
  paperSize: 'a4' | 'letter'
): Promise<number> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = paperSize === 'letter' ? 612 : 595.28;
  const pageHeight = paperSize === 'letter' ? 792 : 841.89;
  const marginX = 52;
  const marginTop = 56;
  const marginBottom = 52;
  const maxWidth = pageWidth - marginX * 2;
  const fontSize = 11;
  const lineHeight = 16;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - marginTop;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < marginBottom) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - marginTop;
    }
  };

  const lines = toWinAnsiSafe(rawText).split('\n');
  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      cursorY -= 8;
      return;
    }

    const isTitle = index === 0 && trimmed.length < 90;
    const isHeading =
      !isTitle &&
      trimmed.length < 70 &&
      (trimmed === trimmed.toUpperCase() || /^[A-Z0-9][A-Za-zÀ-ÿ0-9 &/-]{2,55}$/.test(trimmed));
    const activeFont = isTitle || isHeading ? boldFont : font;
    const activeSize = isTitle ? 16 : isHeading ? 12.5 : fontSize;
    const activeLineH = isTitle ? 22 : isHeading ? 19 : lineHeight;
    const activeColor = isTitle
      ? rgb(0.06, 0.14, 0.3)
      : isHeading
      ? rgb(0.11, 0.31, 0.85)
      : rgb(0.12, 0.16, 0.23);

    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (activeFont.widthOfTextAtSize(candidate, activeSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          ensureSpace(activeLineH);
          page.drawText(current, {
            x: marginX,
            y: cursorY,
            size: activeSize,
            font: activeFont,
            color: activeColor,
          });
          cursorY -= activeLineH;
        }
        current = word;
      }
    }
    if (current) {
      ensureSpace(activeLineH);
      page.drawText(current, {
        x: marginX,
        y: cursorY,
        size: activeSize,
        font: activeFont,
        color: activeColor,
      });
      cursorY -= activeLineH + (isTitle ? 8 : isHeading ? 4 : 2);
    }
  });

  const pdfBytes = await pdfDoc.save();
  triggerBlobDownload(
    new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
    `${stripExtension(sourceFilename)}.pdf`
  );
  return pdfDoc.getPageCount();
}

export async function convertDocxFileToPdf(
  file: File,
  paperSize: 'a4' | 'letter',
  locale: UILocale
): Promise<{ pageCount: number; previewText: string }> {
  const rawText = await extractDocxPreviewText(file, locale);
  const pageCount = await downloadTextAsPdf(rawText, file.name, paperSize);
  return { pageCount, previewText: rawText };
}

// 5. Merge Multiple PDFs (100% browser-side using pdf-lib)
export async function mergePdfFiles(files: File[]): Promise<number> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  const outBytes = await merged.save();
  triggerBlobDownload(
    new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
    'sweeto-docs-merged.pdf'
  );
  return merged.getPageCount();
}

// 6. Inspect & Split / Extract Pages from a PDF
export async function getPdfPageCount(file: File): Promise<number> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return src.getPageCount();
}

export function parsePageSelection(spec: string, totalPages: number): number[] {
  const result: number[] = [];
  const seen = new Set<number>();
  const parts = spec
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, Math.min(totalPages, Number(rangeMatch[1])));
      const end = Math.max(1, Math.min(totalPages, Number(rangeMatch[2])));
      const step = start <= end ? 1 : -1;
      for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
        if (!seen.has(i - 1)) {
          seen.add(i - 1);
          result.push(i - 1);
        }
      }
    } else if (/^\d+$/.test(part)) {
      const num = Number(part);
      if (num >= 1 && num <= totalPages && !seen.has(num - 1)) {
        seen.add(num - 1);
        result.push(num - 1);
      }
    }
  }
  return result;
}

export async function extractPdfPages(file: File, pageSpec: string): Promise<number> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const indices = parsePageSelection(pageSpec, src.getPageCount());
  if (indices.length === 0) {
    throw new Error('No valid pages selected.');
  }
  const nextDoc = await PDFDocument.create();
  const copied = await nextDoc.copyPages(src, indices);
  copied.forEach((p) => nextDoc.addPage(p));
  const outBytes = await nextDoc.save();
  triggerBlobDownload(
    new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
    `${stripExtension(file.name)}-pages.pdf`
  );
  return indices.length;
}
