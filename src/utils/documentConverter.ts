import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { UILocale } from '../types/cv';
import { compressImageFileToBase64, readApiJson, resolveUploadMimeType } from './fileUpload';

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

export type ExtractedBlockAlignment = 'left' | 'center' | 'right';

export interface ExtractedDocBlock {
  type:
    | 'heading'
    | 'subheading'
    | 'paragraph'
    | 'bullet'
    | 'columns'
    | 'table'
    | 'callout'
    | 'divider';
  text: string;
  rightText?: string;
  align?: ExtractedBlockAlignment;
  bold?: boolean;
  leftLines?: string[];
  rightLines?: string[];
  rightBoxed?: boolean;
  headers?: string[];
  rows?: string[][];
  alignments?: ExtractedBlockAlignment[];
  highlightLastRow?: boolean;
}

export interface ExtractedDocStructure {
  title: string;
  subtitle?: string;
  accentHex?: string;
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

/**
 * Extracts readable text directly in the browser from any selectable PDF using pdfjs-dist.
 * Works offline and handles arbitrarily large PDFs without hitting serverless upload limits.
 */
export async function extractPdfTextInBrowser(file: File, maxPages = 25): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const total = Math.min(pdf.numPages, maxPages);
  const pageTexts: string[] = [];

  for (let p = 1; p <= total; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const lines: { y: number; parts: { x: number; text: string }[] }[] = [];

    for (const rawItem of content.items) {
      const item = rawItem as { str?: string; transform?: number[] };
      const str = typeof item.str === 'string' ? item.str : '';
      if (!str.trim()) continue;
      const x = Array.isArray(item.transform) ? Number(item.transform[4] || 0) : 0;
      const y = Array.isArray(item.transform) ? Number(item.transform[5] || 0) : 0;
      let line = lines.find((l) => Math.abs(l.y - y) <= 4.5);
      if (!line) {
        line = { y, parts: [] };
        lines.push(line);
      }
      line.parts.push({ x, text: str });
    }

    lines.sort((a, b) => b.y - a.y);
    const renderedLines = lines
      .map((l) =>
        l.parts
          .sort((a, b) => a.x - b.x)
          .map((pt) => pt.text)
          .join(' ')
          .replace(/\s{2,}/g, ' ')
          .trim()
      )
      .filter(Boolean);

    if (renderedLines.length > 0) {
      pageTexts.push(renderedLines.join('\n'));
    }
  }

  return pageTexts.join('\n\n').trim();
}

function buildStructureFromRawText(rawText: string, fallbackTitle: string): ExtractedDocStructure {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { title: fallbackTitle, blocks: [] };
  }

  let title = fallbackTitle;
  let start = 0;
  if (lines[0].length <= 95 && !/^[-•*]\s+/.test(lines[0])) {
    title = lines[0];
    start = 1;
  }

  const blocks: ExtractedDocBlock[] = [];
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    if (/^[-•*▪●]\s+/.test(line)) {
      blocks.push({ type: 'bullet', text: line.replace(/^[-•*▪●]\s+/, '') });
    } else if (
      line.length <= 72 &&
      (line === line.toUpperCase() || /^[A-ZÀ-Ý0-9][A-Za-zÀ-ÿ0-9 &/'-]{2,58}:?$/.test(line))
    ) {
      blocks.push({ type: 'heading', text: line.replace(/:$/, '') });
    } else {
      blocks.push({ type: 'paragraph', text: line });
    }
  }
  return { title, blocks };
}

async function runBrowserOcrFallback(file: File, isPdf: boolean): Promise<string> {
  const Tesseract = await import('tesseract.js');
  if (isPdf) {
    const pages = await renderPdfToImages(file, 'jpeg', 1.6);
    const texts: string[] = [];
    for (const page of pages.slice(0, 6)) {
      const res = await Tesseract.recognize(page.dataUrl, 'fra+eng');
      if (res.data?.text?.trim()) texts.push(res.data.text.trim());
    }
    return texts.join('\n\n').trim();
  }
  const url = URL.createObjectURL(file);
  try {
    const res = await Tesseract.recognize(url, 'fra+eng');
    return (res.data?.text || '').trim();
  } finally {
    URL.revokeObjectURL(url);
  }
}

// 1. PDF or Image -> Structured Editable Document -> Word (.docx)
export async function extractDocumentForWord(
  file: File,
  locale: UILocale
): Promise<ExtractedDocStructure> {
  const resolvedMime = resolveUploadMimeType(file);
  const isPdf = resolvedMime === 'application/pdf';
  const isImg = resolvedMime.startsWith('image/');
  const fallbackTitle = stripExtension(file.name);

  // Try AI server extraction first (with smart compression so Vercel's 4.5 MB limit is never exceeded)
  const canSendToServer = isImg || (isPdf && file.size <= 3 * 1024 * 1024);
  if (canSendToServer) {
    try {
      let base64Data: string;
      let mimeType = resolvedMime;
      if (isImg && file.size > 1024 * 1024) {
        const compressed = await compressImageFileToBase64(file, 1800, 0.86);
        base64Data = compressed.base64Data;
        mimeType = compressed.mimeType;
      } else {
        base64Data = await readFileAsBase64(file);
      }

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
      if (res.ok && payload.document) {
        const doc = payload.document as Partial<ExtractedDocStructure> & {
          blocks?: Partial<ExtractedDocBlock>[];
        };
        const allowedTypes = new Set<ExtractedDocBlock['type']>([
          'heading',
          'subheading',
          'paragraph',
          'bullet',
          'columns',
          'table',
          'callout',
          'divider',
        ]);
        const blocks: ExtractedDocBlock[] = Array.isArray(doc.blocks)
          ? doc.blocks
              .map((raw): ExtractedDocBlock | null => {
                if (!raw || typeof raw !== 'object') return null;
                const type: ExtractedDocBlock['type'] =
                  raw.type && allowedTypes.has(raw.type) ? raw.type : 'paragraph';
                const align: ExtractedBlockAlignment | undefined =
                  raw.align === 'center' || raw.align === 'right' || raw.align === 'left'
                    ? raw.align
                    : undefined;

                if (type === 'divider') {
                  return { type: 'divider', text: '' };
                }
                if (type === 'columns') {
                  const leftLines = Array.isArray(raw.leftLines)
                    ? raw.leftLines.map((l) => String(l ?? '').trim()).filter(Boolean)
                    : [];
                  const rightLines = Array.isArray(raw.rightLines)
                    ? raw.rightLines.map((l) => String(l ?? '').trim()).filter(Boolean)
                    : [];
                  if (leftLines.length === 0 && rightLines.length === 0) return null;
                  return {
                    type: 'columns',
                    text: [...leftLines, ...rightLines].join(' · '),
                    leftLines,
                    rightLines,
                    rightBoxed: Boolean(raw.rightBoxed),
                  };
                }
                if (type === 'table') {
                  const headers = Array.isArray(raw.headers)
                    ? raw.headers.map((h) => String(h ?? '').trim())
                    : [];
                  const rows = Array.isArray(raw.rows)
                    ? raw.rows
                        .filter((r): r is string[] => Array.isArray(r))
                        .map((r) => r.map((c) => String(c ?? '').trim()))
                        .filter((r) => r.some(Boolean))
                    : [];
                  if (headers.length === 0 && rows.length === 0) return null;
                  const alignments = Array.isArray(raw.alignments)
                    ? raw.alignments.map((a): ExtractedBlockAlignment =>
                        a === 'right' || a === 'center' ? a : 'left'
                      )
                    : undefined;
                  return {
                    type: 'table',
                    text: headers.filter(Boolean).join(' | '),
                    headers,
                    rows,
                    alignments,
                    highlightLastRow: Boolean(raw.highlightLastRow),
                  };
                }
                if (type === 'callout') {
                  const text = typeof raw.text === 'string' ? raw.text.trim() : '';
                  const rightText =
                    typeof raw.rightText === 'string' ? raw.rightText.trim() : '';
                  if (!text && !rightText) return null;
                  return {
                    type: 'callout',
                    text,
                    rightText: rightText || undefined,
                    bold: true,
                  };
                }
                const text = typeof raw.text === 'string' ? raw.text.trim() : '';
                if (!text) return null;
                return {
                  type,
                  text,
                  align,
                  bold: Boolean(raw.bold),
                };
              })
              .filter((b): b is ExtractedDocBlock => b !== null)
          : [];
        if (blocks.length > 0 || (typeof doc.title === 'string' && doc.title.trim())) {
          return {
            title: typeof doc.title === 'string' ? doc.title.trim() : fallbackTitle,
            subtitle:
              typeof doc.subtitle === 'string' && doc.subtitle.trim()
                ? doc.subtitle.trim()
                : undefined,
            accentHex:
              typeof doc.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(doc.accentHex.trim())
                ? doc.accentHex.trim()
                : '#0F244D',
            blocks,
          };
        }
      }
    } catch {
      // Automatically fall through to local browser PDF/OCR extraction below
    }
  }

  // Automatic local browser fallback (pdfjs-dist text layer + Tesseract OCR for scans/images)
  let localText = '';
  if (isPdf) {
    try {
      localText = await extractPdfTextInBrowser(file);
    } catch {
      localText = '';
    }
  }
  if (!localText.trim() && (isPdf || isImg)) {
    try {
      localText = await runBrowserOcrFallback(file, isPdf);
    } catch {
      localText = '';
    }
  }

  const structured = buildStructureFromRawText(localText, fallbackTitle);
  if (structured.blocks.length === 0 && !localText.trim()) {
    throw new Error(
      locale === 'fr'
        ? 'Aucun texte lisible n’a été détecté dans ce fichier. Essayez un PDF ou une image plus nette.'
        : 'No readable text was detected in this file. Please try a clearer PDF or image.'
    );
  }
  return structured;
}

function mapDocxAlignment(align?: ExtractedBlockAlignment) {
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  return AlignmentType.LEFT;
}

function isNumericCell(val: string): boolean {
  const clean = val.trim();
  if (!clean) return false;
  return /^[+-]?[\d\s.,]+(%|€|\$|FCFA|XOF|F)?$/i.test(clean);
}

export async function downloadStructuredDocAsWord(
  structure: ExtractedDocStructure,
  sourceFilename: string
): Promise<void> {
  const accentClean = (structure.accentHex || '#0F244D').replace('#', '').toUpperCase();
  const safeAccent = /^[0-9A-F]{6}$/.test(accentClean) ? accentClean : '0F244D';
  const children: Array<Paragraph | Table> = [];

  if (structure.title.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: structure.subtitle?.trim() ? 40 : 140 },
        children: [
          new TextRun({
            text: structure.title.trim(),
            bold: true,
            size: 30,
            color: safeAccent,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  if (structure.subtitle?.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: structure.subtitle.trim(),
            bold: true,
            size: 20,
            color: '475569',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

  for (const block of structure.blocks) {
    if (block.type === 'divider') {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 100 },
          border: {
            bottom: {
              color: '94A3B8',
              space: 1,
              style: BorderStyle.SINGLE,
              size: 6,
            },
          },
          children: [],
        })
      );
      continue;
    }

    if (block.type === 'columns') {
      const leftLines = block.leftLines || [];
      const rightLines = block.rightLines || [];
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: noBorder,
            bottom: noBorder,
            left: noBorder,
            right: noBorder,
            insideHorizontal: noBorder,
            insideVertical: noBorder,
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 52, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.TOP,
                  margins: { top: 60, bottom: 60, left: 40, right: 140 },
                  borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
                  children:
                    leftLines.length > 0
                      ? leftLines.map(
                          (line, i) =>
                            new Paragraph({
                              spacing: { after: 35, line: 240 },
                              children: [
                                new TextRun({
                                  text: line,
                                  bold: i === 0,
                                  size: i === 0 ? 20 : 18,
                                  color: i === 0 ? safeAccent : '1E293B',
                                  font: 'Calibri',
                                }),
                              ],
                            })
                        )
                      : [new Paragraph({ children: [] })],
                }),
                new TableCell({
                  width: { size: 48, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.TOP,
                  margins: { top: 80, bottom: 80, left: 140, right: 120 },
                  shading: block.rightBoxed
                    ? { fill: 'F1F5F9', type: ShadingType.CLEAR, color: 'auto' }
                    : undefined,
                  borders: block.rightBoxed
                    ? {
                        top: thinBorder,
                        bottom: thinBorder,
                        left: thinBorder,
                        right: thinBorder,
                      }
                    : { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
                  children:
                    rightLines.length > 0
                      ? rightLines.map(
                          (line, i) =>
                            new Paragraph({
                              alignment: block.rightBoxed ? AlignmentType.LEFT : AlignmentType.RIGHT,
                              spacing: { after: 35, line: 240 },
                              children: [
                                new TextRun({
                                  text: line,
                                  bold: i === 0,
                                  size: i === 0 ? 20 : 18,
                                  color: i === 0 ? safeAccent : '1E293B',
                                  font: 'Calibri',
                                }),
                              ],
                            })
                        )
                      : [new Paragraph({ children: [] })],
                }),
              ],
            }),
          ],
        })
      );
      children.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
      continue;
    }

    if (block.type === 'table') {
      const headers = block.headers || [];
      const rows = block.rows || [];
      const colCount = Math.max(
        headers.length,
        ...rows.map((r) => r.length),
        1
      );
      const alignments: ExtractedBlockAlignment[] = Array.from({ length: colCount }, (_, idx) => {
        if (block.alignments?.[idx]) return block.alignments[idx];
        const sampleVals = rows.map((r) => r[idx] || '').filter(Boolean);
        if (sampleVals.length > 0 && sampleVals.every((v) => isNumericCell(v))) {
          return 'right';
        }
        return 'left';
      });

      const tableRows: TableRow[] = [];

      if (headers.length > 0) {
        tableRows.push(
          new TableRow({
            tableHeader: true,
            children: Array.from({ length: colCount }, (_, cIdx) => {
              const cellText = headers[cIdx] || '';
              return new TableCell({
                shading: { fill: 'EEF3FA', type: ShadingType.CLEAR, color: 'auto' },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 65, bottom: 65, left: 70, right: 70 },
                borders: {
                  top: thinBorder,
                  bottom: { style: BorderStyle.SINGLE, size: 8, color: safeAccent },
                  left: thinBorder,
                  right: thinBorder,
                },
                children: [
                  new Paragraph({
                    alignment: mapDocxAlignment(alignments[cIdx]),
                    spacing: { after: 0 },
                    children: [
                      new TextRun({
                        text: cellText,
                        bold: true,
                        size: colCount >= 6 ? 15 : 17,
                        color: safeAccent,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              });
            }),
          })
        );
      }

      rows.forEach((row, rIdx) => {
        const isHighlighted = Boolean(block.highlightLastRow && rIdx === rows.length - 1);
        const isStriped = !isHighlighted && rIdx % 2 === 1;
        tableRows.push(
          new TableRow({
            children: Array.from({ length: colCount }, (_, cIdx) => {
              const cellText = row[cIdx] || '';
              return new TableCell({
                shading: isHighlighted
                  ? { fill: 'E2E8F0', type: ShadingType.CLEAR, color: 'auto' }
                  : isStriped
                  ? { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' }
                  : undefined,
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 50, bottom: 50, left: 70, right: 70 },
                borders: {
                  top: thinBorder,
                  bottom: thinBorder,
                  left: thinBorder,
                  right: thinBorder,
                },
                children: [
                  new Paragraph({
                    alignment: mapDocxAlignment(alignments[cIdx]),
                    spacing: { after: 0 },
                    children: [
                      new TextRun({
                        text: cellText,
                        bold: isHighlighted,
                        size: colCount >= 6 ? 15 : 17,
                        color: isHighlighted ? safeAccent : '1E293B',
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              });
            }),
          })
        );
      });

      if (tableRows.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          })
        );
        children.push(new Paragraph({ spacing: { after: 90 }, children: [] }));
      }
      continue;
    }

    if (block.type === 'callout') {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: block.rightText ? 65 : 100, type: WidthType.PERCENTAGE },
                  shading: { fill: 'EEF3FA', type: ShadingType.CLEAR, color: 'auto' },
                  margins: { top: 80, bottom: 80, left: 120, right: 120 },
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 6, color: safeAccent },
                    bottom: { style: BorderStyle.SINGLE, size: 6, color: safeAccent },
                    left: { style: BorderStyle.SINGLE, size: 12, color: safeAccent },
                    right: block.rightText
                      ? noBorder
                      : { style: BorderStyle.SINGLE, size: 6, color: safeAccent },
                  },
                  children: [
                    new Paragraph({
                      spacing: { after: 0 },
                      children: [
                        new TextRun({
                          text: block.text.trim(),
                          bold: true,
                          size: 22,
                          color: safeAccent,
                          font: 'Calibri',
                        }),
                      ],
                    }),
                  ],
                }),
                ...(block.rightText
                  ? [
                      new TableCell({
                        width: { size: 35, type: WidthType.PERCENTAGE },
                        shading: { fill: 'EEF3FA', type: ShadingType.CLEAR, color: 'auto' },
                        margins: { top: 80, bottom: 80, left: 80, right: 120 },
                        borders: {
                          top: { style: BorderStyle.SINGLE, size: 6, color: safeAccent },
                          bottom: { style: BorderStyle.SINGLE, size: 6, color: safeAccent },
                          left: noBorder,
                          right: { style: BorderStyle.SINGLE, size: 6, color: safeAccent },
                        },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.RIGHT,
                            spacing: { after: 0 },
                            children: [
                              new TextRun({
                                text: block.rightText.trim(),
                                bold: true,
                                size: 22,
                                color: '1D4ED8',
                                font: 'Calibri',
                              }),
                            ],
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        })
      );
      children.push(new Paragraph({ spacing: { after: 90 }, children: [] }));
      continue;
    }

    const cleanText = block.text.trim();
    if (!cleanText) continue;

    if (block.type === 'heading') {
      children.push(
        new Paragraph({
          alignment: mapDocxAlignment(block.align),
          spacing: { before: 160, after: 80 },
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
              size: 23,
              color: safeAccent,
              font: 'Calibri',
            }),
          ],
        })
      );
    } else if (block.type === 'subheading') {
      children.push(
        new Paragraph({
          alignment: mapDocxAlignment(block.align),
          spacing: { before: 120, after: 50 },
          children: [
            new TextRun({
              text: cleanText,
              bold: true,
              size: 20,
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
          spacing: { after: 50, line: 255 },
          children: [
            new TextRun({
              text: cleanText.replace(/^[-•*]\s*/, ''),
              size: 19,
              color: '1E293B',
              font: 'Calibri',
            }),
          ],
        })
      );
    } else {
      children.push(
        new Paragraph({
          alignment: mapDocxAlignment(block.align),
          spacing: { after: 75, line: 255 },
          children: [
            new TextRun({
              text: cleanText,
              bold: Boolean(block.bold),
              size: 19,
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
        children: [new TextRun({ text: ' ', size: 20, font: 'Calibri' })],
      })
    );
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 680, right: 680, bottom: 680, left: 680 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  triggerBlobDownload(blob, `${stripExtension(sourceFilename)}.docx`);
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
 * Creates a 100% visually identical Word (.docx) file by rendering each PDF page (or image)
 * at crisp resolution and embedding it edge-to-edge on full A4 pages — keeping logos, stamps,
 * exact table grids, and signatures untouched.
 */
export async function downloadExactVisualDocAsWord(
  file: File,
  sourceFilename: string
): Promise<number> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  const pageImages: Array<{ bytes: Uint8Array; width: number; height: number; type: 'png' | 'jpg' }> = [];

  if (isPdf) {
    const rendered = await renderPdfToImages(file, 'png', 2.0);
    for (const pg of rendered) {
      pageImages.push({
        bytes: dataUrlToUint8Array(pg.dataUrl),
        width: pg.width,
        height: pg.height,
        type: 'png',
      });
    }
  } else {
    const loaded = await loadImageForPdf(file);
    if (loaded.jpgBytes) {
      pageImages.push({
        bytes: loaded.jpgBytes,
        width: loaded.width,
        height: loaded.height,
        type: 'jpg',
      });
    }
  }

  if (pageImages.length === 0) {
    throw new Error('Could not render document pages.');
  }

  // Fit inside A4 content box in pixels (~740 x 1060 at 96dpi with minimal 0.2in margins)
  const maxW = 755;
  const maxH = 1075;

  const sections = pageImages.map((pg) => {
    const ratio = Math.min(maxW / pg.width, maxH / pg.height);
    const drawW = Math.max(100, Math.round(pg.width * ratio));
    const drawH = Math.max(100, Math.round(pg.height * ratio));
    return {
      properties: {
        page: {
          margin: { top: 240, right: 240, bottom: 240, left: 240 },
        },
      },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 0 },
          children: [
            new ImageRun({
              type: pg.type,
              data: pg.bytes,
              transformation: { width: drawW, height: drawH },
            }),
          ],
        }),
      ],
    };
  });

  const wordDoc = new Document({ sections });
  const blob = await Packer.toBlob(wordDoc);
  triggerBlobDownload(blob, `${stripExtension(sourceFilename)}-exact.docx`);
  return pageImages.length;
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
