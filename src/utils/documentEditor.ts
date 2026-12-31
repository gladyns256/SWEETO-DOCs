import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import {
  ExtractedDocStructure,
  RenderedPdfPageImage,
  triggerBlobDownload,
} from './documentConverter';

export type EditableBlockType = 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'divider';
export type EditableAlign = 'left' | 'center' | 'right';
export type EditorFontStyle = 'sans' | 'serif' | 'mono';

export interface EditableDocBlock {
  id: string;
  type: EditableBlockType;
  text: string;
  bold?: boolean;
  italic?: boolean;
  align?: EditableAlign;
}

export interface EditableDocument {
  title: string;
  sourceFilename: string;
  paperSize: 'a4' | 'letter';
  fontStyle: EditorFontStyle;
  accentHex: string;
  blocks: EditableDocBlock[];
}

export type PdfOverlayKind = 'text' | 'whiteout' | 'highlight' | 'signature' | 'image';

export interface PdfPageOverlay {
  id: string;
  pageIndex: number; // 0-based index in the original uploaded PDF
  kind: PdfOverlayKind;
  x: number; // 0..1 normalized from left
  y: number; // 0..1 normalized from top
  width: number; // 0..1 normalized
  height: number; // 0..1 normalized
  text?: string;
  fontSize?: number;
  bold?: boolean;
  colorHex?: string;
  bgColorHex?: string;
  imageDataUrl?: string;
}

export function createBlockId(): string {
  return `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function cleanBaseName(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9À-ÿ._ -]/g, '').trim() || 'document';
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [0.06, 0.14, 0.3];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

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

export function createEditableBlocksFromText(
  rawText: string,
  fallbackTitle: string
): { title: string; blocks: EditableDocBlock[] } {
  const rawLines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return {
      title: fallbackTitle,
      blocks: [
        {
          id: createBlockId(),
          type: 'paragraph',
          text: '',
          align: 'left',
        },
      ],
    };
  }

  let title = fallbackTitle;
  let startIdx = 0;
  if (rawLines[0].length <= 95 && !/^[-•*]\s+/.test(rawLines[0])) {
    title = rawLines[0];
    startIdx = 1;
  }

  const blocks: EditableDocBlock[] = [];
  for (let i = startIdx; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (/^[-•*]\s+/.test(line)) {
      blocks.push({
        id: createBlockId(),
        type: 'bullet',
        text: line.replace(/^[-•*]\s+/, ''),
        align: 'left',
      });
    } else if (
      line.length < 70 &&
      (line === line.toUpperCase() ||
        /^[A-Z0-9][A-Za-zÀ-ÿ0-9 &/-]{2,55}$/.test(line))
    ) {
      blocks.push({
        id: createBlockId(),
        type: 'heading',
        text: line,
        bold: true,
        align: 'left',
      });
    } else {
      blocks.push({
        id: createBlockId(),
        type: 'paragraph',
        text: line,
        align: 'left',
      });
    }
  }

  if (blocks.length === 0) {
    blocks.push({
      id: createBlockId(),
      type: 'paragraph',
      text: '',
      align: 'left',
    });
  }

  return { title, blocks };
}

export function createEditableBlocksFromStructure(
  structure: ExtractedDocStructure,
  fallbackTitle: string
): { title: string; blocks: EditableDocBlock[] } {
  const title = structure.title.trim() || fallbackTitle;
  const blocks: EditableDocBlock[] = [];

  for (const b of structure.blocks) {
    if (b.type === 'divider') {
      blocks.push({ id: createBlockId(), type: 'divider', text: '', align: 'left' });
    } else if (b.type === 'columns') {
      const lines = [...(b.leftLines || []), ...(b.rightLines || [])];
      if (lines.length > 0) {
        blocks.push({
          id: createBlockId(),
          type: 'paragraph',
          text: lines.join('\n'),
          align: 'left',
        });
      }
    } else if (b.type === 'table') {
      const headerLine = (b.headers || []).filter(Boolean).join('  |  ');
      if (headerLine) {
        blocks.push({
          id: createBlockId(),
          type: 'subheading',
          text: headerLine,
          bold: true,
          align: 'left',
        });
      }
      for (const row of b.rows || []) {
        const line = row.filter(Boolean).join('  |  ');
        if (line) {
          blocks.push({
            id: createBlockId(),
            type: 'paragraph',
            text: line,
            align: 'left',
          });
        }
      }
    } else if (b.type === 'callout') {
      blocks.push({
        id: createBlockId(),
        type: 'heading',
        text: b.rightText ? `${b.text} — ${b.rightText}` : b.text,
        bold: true,
        align: 'left',
      });
    } else {
      blocks.push({
        id: createBlockId(),
        type: b.type,
        text: b.type === 'bullet' ? b.text.replace(/^[-•*]\s*/, '') : b.text,
        bold: b.bold ?? (b.type === 'heading' || b.type === 'subheading'),
        align: b.align || 'left',
      });
    }
  }

  if (blocks.length === 0) {
    blocks.push({
      id: createBlockId(),
      type: 'paragraph',
      text: '',
      align: 'left',
    });
  }

  return { title, blocks };
}

function mapDocxAlignment(align?: EditableAlign) {
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  return AlignmentType.LEFT;
}

export async function exportEditableDocToWord(doc: EditableDocument): Promise<void> {
  const docxFont =
    doc.fontStyle === 'serif'
      ? 'Georgia'
      : doc.fontStyle === 'mono'
      ? 'Consolas'
      : 'Calibri';
  const accentClean = doc.accentHex.replace('#', '').toUpperCase() || '1D4ED8';
  const children: Paragraph[] = [];

  if (doc.title.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 220 },
        children: [
          new TextRun({
            text: doc.title.trim(),
            bold: true,
            size: 38,
            color: '0F244D',
            font: docxFont,
          }),
        ],
      })
    );
  }

  for (const block of doc.blocks) {
    if (block.type === 'divider') {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 140 },
          border: {
            bottom: {
              color: 'CBD5E1',
              space: 4,
              style: BorderStyle.SINGLE,
              size: 6,
            },
          },
          children: [new TextRun({ text: '', size: 8, font: docxFont })],
        })
      );
      continue;
    }

    const cleanText = block.text.trim();
    if (!cleanText) {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [new TextRun({ text: ' ', size: 20, font: docxFont })],
        })
      );
      continue;
    }

    if (block.type === 'heading') {
      children.push(
        new Paragraph({
          alignment: mapDocxAlignment(block.align),
          spacing: { before: 240, after: 100 },
          border: {
            bottom: {
              color: 'DCE7FB',
              space: 4,
              style: BorderStyle.SINGLE,
              size: 6,
            },
          },
          children: [
            new TextRun({
              text: cleanText,
              bold: block.bold ?? true,
              italics: Boolean(block.italic),
              size: 27,
              color: accentClean,
              font: docxFont,
            }),
          ],
        })
      );
    } else if (block.type === 'subheading') {
      children.push(
        new Paragraph({
          alignment: mapDocxAlignment(block.align),
          spacing: { before: 160, after: 60 },
          children: [
            new TextRun({
              text: cleanText,
              bold: block.bold ?? true,
              italics: Boolean(block.italic),
              size: 23,
              color: '0F172A',
              font: docxFont,
            }),
          ],
        })
      );
    } else if (block.type === 'bullet') {
      children.push(
        new Paragraph({
          alignment: mapDocxAlignment(block.align),
          bullet: { level: 0 },
          spacing: { after: 65, line: 276 },
          children: [
            new TextRun({
              text: cleanText.replace(/^[-•*]\s*/, ''),
              bold: Boolean(block.bold),
              italics: Boolean(block.italic),
              size: 21,
              color: '1E293B',
              font: docxFont,
            }),
          ],
        })
      );
    } else {
      const lines = cleanText.split('\n');
      children.push(
        new Paragraph({
          alignment: mapDocxAlignment(block.align),
          spacing: { after: 115, line: 280 },
          children: lines.map(
            (lineText, idx) =>
              new TextRun({
                text: lineText,
                break: idx > 0 ? 1 : undefined,
                bold: Boolean(block.bold),
                italics: Boolean(block.italic),
                size: 21,
                color: '1E293B',
                font: docxFont,
              })
          ),
        })
      );
    }
  }

  if (children.length === 0) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: ' ', size: 21, font: docxFont })],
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
  triggerBlobDownload(blob, `${cleanBaseName(doc.sourceFilename)}-edited.docx`);
}

export async function exportEditableDocToPdf(doc: EditableDocument): Promise<number> {
  const pdfDoc = await PDFDocument.create();

  const regularFontName =
    doc.fontStyle === 'serif'
      ? StandardFonts.TimesRoman
      : doc.fontStyle === 'mono'
      ? StandardFonts.Courier
      : StandardFonts.Helvetica;
  const boldFontName =
    doc.fontStyle === 'serif'
      ? StandardFonts.TimesRomanBold
      : doc.fontStyle === 'mono'
      ? StandardFonts.CourierBold
      : StandardFonts.HelveticaBold;
  const italicFontName =
    doc.fontStyle === 'serif'
      ? StandardFonts.TimesRomanItalic
      : doc.fontStyle === 'mono'
      ? StandardFonts.CourierOblique
      : StandardFonts.HelveticaOblique;
  const boldItalicFontName =
    doc.fontStyle === 'serif'
      ? StandardFonts.TimesRomanBoldItalic
      : doc.fontStyle === 'mono'
      ? StandardFonts.CourierBoldOblique
      : StandardFonts.HelveticaBoldOblique;

  const fontRegular = await pdfDoc.embedFont(regularFontName);
  const fontBold = await pdfDoc.embedFont(boldFontName);
  const fontItalic = await pdfDoc.embedFont(italicFontName);
  const fontBoldItalic = await pdfDoc.embedFont(boldItalicFontName);

  const pickFont = (bold?: boolean, italic?: boolean) => {
    if (bold && italic) return fontBoldItalic;
    if (bold) return fontBold;
    if (italic) return fontItalic;
    return fontRegular;
  };

  const pageWidth = doc.paperSize === 'letter' ? 612 : 595.28;
  const pageHeight = doc.paperSize === 'letter' ? 792 : 841.89;
  const marginX = 52;
  const marginTop = 56;
  const marginBottom = 52;
  const maxWidth = pageWidth - marginX * 2;
  const [ar, ag, ab] = hexToRgbTuple(doc.accentHex);
  const accentColor = rgb(ar, ag, ab);
  const navyColor = rgb(0.06, 0.14, 0.3);
  const bodyColor = rgb(0.12, 0.16, 0.23);

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - marginTop;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < marginBottom) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - marginTop;
    }
  };

  const drawWrappedLines = (
    text: string,
    opts: {
      size: number;
      lineHeight: number;
      font: typeof fontRegular;
      color: ReturnType<typeof rgb>;
      align?: EditableAlign;
      indentX?: number;
      bulletPrefix?: boolean;
      extraGapAfter?: number;
    }
  ) => {
    const indent = opts.indentX ?? 0;
    const availW = maxWidth - indent;
    const paragraphs = toWinAnsiSafe(text).split('\n');

    paragraphs.forEach((para, pIdx) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        cursorY -= opts.lineHeight * 0.6;
        return;
      }

      const wrapped: string[] = [];
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (opts.font.widthOfTextAtSize(candidate, opts.size) <= availW) {
          current = candidate;
        } else {
          if (current) wrapped.push(current);
          current = word;
        }
      }
      if (current) wrapped.push(current);

      wrapped.forEach((line, lineIdx) => {
        ensureSpace(opts.lineHeight);
        const lineWidth = opts.font.widthOfTextAtSize(line, opts.size);
        let drawX = marginX + indent;
        if (opts.align === 'center') {
          drawX = marginX + (maxWidth - lineWidth) / 2;
        } else if (opts.align === 'right') {
          drawX = marginX + maxWidth - lineWidth;
        }

        if (opts.bulletPrefix && pIdx === 0 && lineIdx === 0) {
          page.drawText('•', {
            x: marginX + 6,
            y: cursorY,
            size: opts.size,
            font: fontBold,
            color: accentColor,
          });
        }

        page.drawText(line, {
          x: drawX,
          y: cursorY,
          size: opts.size,
          font: opts.font,
          color: opts.color,
        });
        cursorY -= opts.lineHeight;
      });
    });

    cursorY -= opts.extraGapAfter ?? 4;
  };

  if (doc.title.trim()) {
    drawWrappedLines(doc.title.trim(), {
      size: 18,
      lineHeight: 24,
      font: fontBold,
      color: navyColor,
      align: 'left',
      extraGapAfter: 10,
    });
  }

  for (const block of doc.blocks) {
    if (block.type === 'divider') {
      ensureSpace(16);
      cursorY -= 4;
      page.drawLine({
        start: { x: marginX, y: cursorY },
        end: { x: pageWidth - marginX, y: cursorY },
        thickness: 0.8,
        color: rgb(0.8, 0.85, 0.93),
      });
      cursorY -= 12;
      continue;
    }

    if (!block.text.trim()) {
      cursorY -= 8;
      continue;
    }

    if (block.type === 'heading') {
      cursorY -= 4;
      drawWrappedLines(block.text, {
        size: 13,
        lineHeight: 19,
        font: pickFont(block.bold ?? true, block.italic),
        color: accentColor,
        align: block.align,
        extraGapAfter: 2,
      });
      page.drawLine({
        start: { x: marginX, y: cursorY + 4 },
        end: { x: pageWidth - marginX, y: cursorY + 4 },
        thickness: 0.5,
        color: rgb(0.86, 0.91, 0.98),
      });
      cursorY -= 4;
    } else if (block.type === 'subheading') {
      drawWrappedLines(block.text, {
        size: 11.5,
        lineHeight: 17,
        font: pickFont(block.bold ?? true, block.italic),
        color: navyColor,
        align: block.align,
        extraGapAfter: 4,
      });
    } else if (block.type === 'bullet') {
      drawWrappedLines(block.text.replace(/^[-•*]\s*/, ''), {
        size: 10.5,
        lineHeight: 15.5,
        font: pickFont(block.bold, block.italic),
        color: bodyColor,
        align: block.align,
        indentX: 16,
        bulletPrefix: true,
        extraGapAfter: 3,
      });
    } else {
      drawWrappedLines(block.text, {
        size: 10.5,
        lineHeight: 16,
        font: pickFont(block.bold, block.italic),
        color: bodyColor,
        align: block.align,
        extraGapAfter: 6,
      });
    }
  }

  const pdfBytes = await pdfDoc.save();
  triggerBlobDownload(
    new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
    `${cleanBaseName(doc.sourceFilename)}-edited.pdf`
  );
  return pdfDoc.getPageCount();
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function createPdfFromImageFile(
  file: File
): Promise<{ pdfBytes: Uint8Array; rendered: RenderedPdfPageImage }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = dataUrl;
  });

  // Normalize to clean high-res JPEG canvas so pdf-lib can always embed reliably (even WebP/HEIC-decoded)
  const maxDim = 2200;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);

  const pdfDoc = await PDFDocument.create();
  const embedded = await pdfDoc.embedJpg(dataUrlToUint8Array(jpegDataUrl));
  const pageW = 595.28;
  const pageH = Math.max(240, (h / w) * pageW);
  const page = pdfDoc.addPage([pageW, pageH]);
  page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
  const pdfBytes = new Uint8Array(await pdfDoc.save());

  return {
    pdfBytes,
    rendered: {
      pageNumber: 1,
      dataUrl: jpegDataUrl,
      mimeType: 'image/jpeg',
      width: w,
      height: h,
    },
  };
}

export function removeWhiteBackgroundFromFile(file: File, removeWhite = true): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 700;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        if (removeWhite) {
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
            if (lum > 228 && maxDiff < 26) {
              d[i + 3] = 0;
            } else if (lum > 196 && maxDiff < 22) {
              d[i + 3] = Math.round(((228 - lum) / 32) * d[i + 3]);
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Could not decode image.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export async function exportAnnotatedPdf(
  originalPdfBytes: Uint8Array,
  pageOrder: number[],
  overlays: PdfPageOverlay[],
  sourceFilename: string,
  pageRotations?: Record<number, number>
): Promise<number> {
  const srcDoc = await PDFDocument.load(originalPdfBytes, { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();
  const fontRegular = await outDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);

  const validIndices = pageOrder.filter(
    (idx) => idx >= 0 && idx < srcDoc.getPageCount()
  );
  if (validIndices.length === 0) {
    throw new Error('At least one page is required to save the PDF.');
  }

  const copiedPages = await outDoc.copyPages(srcDoc, validIndices);

  for (let outIdx = 0; outIdx < copiedPages.length; outIdx++) {
    const page = copiedPages[outIdx];
    outDoc.addPage(page);
    const originalPageIndex = validIndices[outIdx];
    const rot = pageRotations?.[originalPageIndex] || 0;
    if (rot % 360 !== 0) {
      const currentRot = page.getRotation().angle;
      page.setRotation(degrees((currentRot + rot) % 360));
    }

    const pageOverlays = overlays.filter((o) => o.pageIndex === originalPageIndex);
    if (pageOverlays.length === 0) continue;

    const { width: pageW, height: pageH } = page.getSize();

    // Draw layer order: whiteout -> highlight -> image -> signature -> text
    const ordered = [
      ...pageOverlays.filter((o) => o.kind === 'whiteout'),
      ...pageOverlays.filter((o) => o.kind === 'highlight'),
      ...pageOverlays.filter((o) => o.kind === 'image'),
      ...pageOverlays.filter((o) => o.kind === 'signature'),
      ...pageOverlays.filter((o) => o.kind === 'text'),
    ];

    for (const item of ordered) {
      const boxX = item.x * pageW;
      const boxW = Math.max(8, item.width * pageW);
      const boxH = Math.max(8, item.height * pageH);
      const boxY = pageH - (item.y + item.height) * pageH;

      if (item.kind === 'whiteout') {
        const [wr, wg, wb] = item.bgColorHex ? hexToRgbTuple(item.bgColorHex) : [1, 1, 1];
        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxW,
          height: boxH,
          color: rgb(wr, wg, wb),
        });
      } else if (item.kind === 'highlight') {
        const [r, g, b] = hexToRgbTuple(item.colorHex || '#FDE047');
        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxW,
          height: boxH,
          color: rgb(r, g, b),
          opacity: 0.36,
        });
      } else if ((item.kind === 'signature' || item.kind === 'image') && item.imageDataUrl) {
        try {
          const bytes = dataUrlToUint8Array(item.imageDataUrl);
          const isJpg = /^data:image\/jpe?g/i.test(item.imageDataUrl);
          const embedded = isJpg ? await outDoc.embedJpg(bytes) : await outDoc.embedPng(bytes);
          page.drawImage(embedded, {
            x: boxX,
            y: boxY,
            width: boxW,
            height: boxH,
          });
        } catch {
          // Skip invalid image safely
        }
      } else if (item.kind === 'text' && item.text?.trim()) {
        if (item.bgColorHex) {
          const [br, bg, bb] = hexToRgbTuple(item.bgColorHex);
          page.drawRectangle({
            x: boxX - 1,
            y: boxY - 1,
            width: boxW + 2,
            height: boxH + 2,
            color: rgb(br, bg, bb),
          });
        }
        const activeFont = item.bold ? fontBold : fontRegular;
        const size = Math.max(7, Math.min(36, item.fontSize ?? 13));
        const lineHeight = size * 1.24;
        const [r, g, b] = hexToRgbTuple(item.colorHex || '#0F172A');
        const textColor = rgb(r, g, b);

        let textCursorY = pageH - item.y * pageH - size * 0.88;
        const paragraphs = toWinAnsiSafe(item.text).split('\n');

        for (const para of paragraphs) {
          const words = para.split(/\s+/).filter(Boolean);
          if (words.length === 0) {
            textCursorY -= lineHeight * 0.7;
            continue;
          }
          let current = '';
          for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (activeFont.widthOfTextAtSize(candidate, size) <= Math.max(boxW, 40)) {
              current = candidate;
            } else {
              if (current) {
                page.drawText(current, {
                  x: boxX + 2,
                  y: textCursorY,
                  size,
                  font: activeFont,
                  color: textColor,
                });
                textCursorY -= lineHeight;
              }
              current = word;
            }
          }
          if (current) {
            page.drawText(current, {
              x: boxX + 2,
              y: textCursorY,
              size,
              font: activeFont,
              color: textColor,
            });
            textCursorY -= lineHeight;
          }
        }
      }
    }
  }

  const outBytes = await outDoc.save();
  triggerBlobDownload(
    new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
    `${cleanBaseName(sourceFilename)}-edited.pdf`
  );
  return outDoc.getPageCount();
}
