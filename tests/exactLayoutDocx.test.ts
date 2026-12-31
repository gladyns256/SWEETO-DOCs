import { describe, expect, it } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import {
  buildExactLayoutDocxBlob,
  detectFontStyleFromName,
  ExactLayoutPage,
  groupSpansIntoExactBoxes,
  ptToEmu,
  ptToPx96,
  ptToTwips,
  resolveCleanPaperHex,
} from '../src/utils/exactLayoutDocx';

// Minimal valid 1x1 white PNG as data URL
const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

describe('Exact-Coordinate Editable DOCX Engine', () => {
  it('converts PDF points accurately to OOXML twips, EMUs, and 96-DPI pixels', () => {
    expect(ptToTwips(72)).toBe(1440);
    expect(ptToEmu(72)).toBe(914400);
    expect(ptToPx96(72)).toBe(96);
  });

  it('detects bold, italic, serif, mono, and sans font styles cleanly', () => {
    expect(detectFontStyleFromName('Helvetica-Bold')).toEqual({
      bold: true,
      italic: false,
      fontFamily: 'Arial',
    });
    expect(detectFontStyleFromName('TimesNewRomanPS-ItalicMT')).toEqual({
      bold: false,
      italic: true,
      fontFamily: 'Times New Roman',
    });
    expect(detectFontStyleFromName('CourierNew-BoldOblique')).toEqual({
      bold: true,
      italic: true,
      fontFamily: 'Courier New',
    });
  });

  it('merges same-line words while keeping separate columns distinct', () => {
    const boxes = groupSpansIntoExactBoxes(
      [
        {
          text: 'Montant',
          xPt: 400,
          yPt: 180,
          widthPt: 42,
          heightPt: 11,
          fontSizePt: 10,
          bold: true,
          italic: false,
          fontFamily: 'Arial',
        },
        {
          text: 'envoyé:',
          xPt: 446,
          yPt: 180,
          widthPt: 38,
          heightPt: 11,
          fontSizePt: 10,
          bold: true,
          italic: false,
          fontFamily: 'Arial',
        },
        {
          text: '567 287',
          xPt: 540,
          yPt: 180,
          widthPt: 40,
          heightPt: 11,
          fontSizePt: 10,
          bold: false,
          italic: false,
          fontFamily: 'Arial',
        },
      ],
      600,
      400
    );

    expect(boxes).toHaveLength(2);
    expect(boxes[0].text).toBe('Montant envoyé:');
    expect(boxes[1].text).toBe('567 287');
    expect(boxes[1].xPt).toBeGreaterThan(boxes[0].xPt + boxes[0].widthPt);
  });

  it('builds a valid OOXML .docx with behind-text background and floating editable text boxes', async () => {
    const samplePage: ExactLayoutPage = {
      pageNumber: 1,
      pageWidthPt: 841.89, // Landscape receipt/form
      pageHeightPt: 595.28,
      renderWidthPx: 1684,
      renderHeightPx: 1191,
      originalDataUrl: TINY_PNG_DATA_URL,
      cleanBgDataUrl: TINY_PNG_DATA_URL,
      sourceMode: 'pdf-text',
      boxes: [
        {
          id: 'b1',
          text: 'BULLETIN DE PAIE',
          xPt: 320,
          yPt: 30,
          widthPt: 160,
          heightPt: 18,
          fontSizePt: 14,
          bold: true,
          italic: false,
          fontFamily: 'Arial',
          colorHex: '#0F244D',
          bgHex: '#FFFFFF',
        },
        {
          id: 'b2',
          text: 'NET A PAYER : 301 510',
          xPt: 500,
          yPt: 420,
          widthPt: 180,
          heightPt: 14,
          fontSizePt: 11,
          bold: true,
          italic: false,
          fontFamily: 'Arial',
          colorHex: '#1D4ED8',
          bgHex: '#F1F5F9',
        },
      ],
    };

    const blob = await buildExactLayoutDocxBlob([samplePage]);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const unzipped = unzipSync(bytes);

    expect(unzipped['word/document.xml']).toBeDefined();
    const docXml = strFromU8(unzipped['word/document.xml']);

    // Verify background image is anchored BEHIND document text
    expect(docXml).toContain('behindDoc="1"');
    // Verify editable text boxes exist with exact extracted text
    expect(docXml).toContain('BULLETIN DE PAIE');
    expect(docXml).toContain('NET A PAYER : 301 510');
    expect(docXml).toContain('txbxContent');
    // Verify landscape orientation AND exact width > height in page size
    expect(docXml).toContain('landscape');
    expect(docXml).toMatch(/w:pgSz[^>]*w:w="16838"[^>]*w:h="11906"|w:pgSz[^>]*w:h="11906"[^>]*w:w="16838"/);
  });

  it('keeps individual comb-grid letter boxes separate so letters stay centered inside each box', () => {
    const combLetters = ['H', 'A', 'S', 'S', 'A', 'N', 'E'].map((ch, idx) => ({
      text: ch,
      xPt: 120 + idx * 14, // 14pt grid cell pitch
      yPt: 80,
      widthPt: 6.5, // ~7.5pt gap between adjacent cell letters
      heightPt: 10,
      fontSizePt: 9,
      bold: false,
      italic: false,
      fontFamily: 'Arial' as const,
    }));

    const boxes = groupSpansIntoExactBoxes(combLetters, 595, 842);
    expect(boxes).toHaveLength(7);
    expect(boxes.map((b) => b.text)).toEqual(['H', 'A', 'S', 'S', 'A', 'N', 'E']);
    expect(boxes[6].xPt).toBe(120 + 6 * 14);
  });

  it('resolves clean #FFFFFF paper even when box borders contain heavy black grid lines', () => {
    const pixels = [
      // 70% dark border/ink pixels + 30% white paper pixels
      ...Array.from({ length: 70 }, () => ({ r: 15, g: 15, b: 15, lum: 15 })),
      ...Array.from({ length: 30 }, () => ({ r: 252, g: 250, b: 248, lum: 250 })),
    ];
    const paper = resolveCleanPaperHex(pixels);
    expect(paper.hex).toBe('#FFFFFF');
  });
});
