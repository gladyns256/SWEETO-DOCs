/**
 * SWEETO DOCs — Studio 05 Photo Studio & Visa/Passport Engine
 * Pure client-side pixel processing, smart cutout + manual mask painting,
 * auto-enhance histogram analysis, 14 filters, layers (text, shapes, strokes,
 * privacy pixelate), frames/borders, and aspect/resolution calculations.
 */

export type StudioMode = 'photo' | 'passport';

export type PhotoFormatId =
  | 'original'
  | 'free_1_1'
  | 'free_4_5'
  | 'free_16_9'
  | 'free_3_2'
  | 'free_2_3'
  | 'free_a4'
  | 'custom'
  | 'passport_eu'
  | 'passport_us'
  | 'id_40'
  | 'visa_33x48'
  | 'visa_canada'
  | 'cv_square';

export interface PhotoFormatConfig {
  id: PhotoFormatId;
  mode: StudioMode;
  labelEn: string;
  labelFr: string;
  subEn: string;
  subFr: string;
  mmW: number;
  mmH: number;
  pxW: number;
  pxH: number;
  isPassport: boolean;
}

export const FULL_PHOTO_FORMATS: PhotoFormatConfig[] = [
  {
    id: 'original',
    mode: 'photo',
    labelEn: 'Original Ratio',
    labelFr: 'Format original',
    subEn: 'Keep full image proportions',
    subFr: 'Conserve les proportions d’origine',
    mmW: 150,
    mmH: 100,
    pxW: 1600,
    pxH: 1067,
    isPassport: false,
  },
  {
    id: 'free_1_1',
    mode: 'photo',
    labelEn: 'Square 1:1',
    labelFr: 'Carré 1:1',
    subEn: 'Instagram · Profile · Product',
    subFr: 'Instagram · Profil · Produit',
    mmW: 100,
    mmH: 100,
    pxW: 1200,
    pxH: 1200,
    isPassport: false,
  },
  {
    id: 'free_4_5',
    mode: 'photo',
    labelEn: 'Portrait 4:5',
    labelFr: 'Portrait 4:5',
    subEn: 'Social Post · Flyer · Story',
    subFr: 'Post social · Affiche · Portrait',
    mmW: 100,
    mmH: 125,
    pxW: 1080,
    pxH: 1350,
    isPassport: false,
  },
  {
    id: 'free_16_9',
    mode: 'photo',
    labelEn: 'Widescreen 16:9',
    labelFr: 'Paysage 16:9',
    subEn: 'YouTube · Cover · Presentation',
    subFr: 'YouTube · Couverture · Slide',
    mmW: 160,
    mmH: 90,
    pxW: 1600,
    pxH: 900,
    isPassport: false,
  },
  {
    id: 'free_3_2',
    mode: 'photo',
    labelEn: 'Classic 3:2',
    labelFr: 'Classique 3:2',
    subEn: '10×15 cm / 4×6" Photo Print',
    subFr: 'Tirage photo 10×15 cm',
    mmW: 150,
    mmH: 100,
    pxW: 1500,
    pxH: 1000,
    isPassport: false,
  },
  {
    id: 'free_2_3',
    mode: 'photo',
    labelEn: 'Vertical 2:3',
    labelFr: 'Vertical 2:3',
    subEn: 'Poster · Portrait Print',
    subFr: 'Affiche · Tirage vertical',
    mmW: 100,
    mmH: 150,
    pxW: 1000,
    pxH: 1500,
    isPassport: false,
  },
  {
    id: 'free_a4',
    mode: 'photo',
    labelEn: 'Document A4',
    labelFr: 'Page A4',
    subEn: '210×297 mm Print Page',
    subFr: 'Impression 210×297 mm',
    mmW: 210,
    mmH: 297,
    pxW: 1240,
    pxH: 1754,
    isPassport: false,
  },
  {
    id: 'custom',
    mode: 'photo',
    labelEn: 'Custom Size (px)',
    labelFr: 'Taille personnalisée (px)',
    subEn: 'Exact pixel width & height',
    subFr: 'Largeur & hauteur exactes en px',
    mmW: 100,
    mmH: 100,
    pxW: 1200,
    pxH: 900,
    isPassport: false,
  },
];

export const PASSPORT_FORMATS: PhotoFormatConfig[] = [
  {
    id: 'passport_eu',
    mode: 'passport',
    labelEn: 'Passport 35×45 mm',
    labelFr: 'Passeport 35×45 mm',
    subEn: 'EU · FR ANTS · Côte d’Ivoire · Schengen · UK',
    subFr: 'UE · FR (ANTS) · Côte d’Ivoire · Schengen',
    mmW: 35,
    mmH: 45,
    pxW: 413,
    pxH: 531,
    isPassport: true,
  },
  {
    id: 'passport_us',
    mode: 'passport',
    labelEn: 'US Passport / Visa 2×2 in',
    labelFr: 'Passeport / Visa US 51×51 mm',
    subEn: 'US Visa · DV Lottery · India (600×600px)',
    subFr: 'Visa US · Loterie DV · Inde (600×600px)',
    mmW: 51,
    mmH: 51,
    pxW: 600,
    pxH: 600,
    isPassport: true,
  },
  {
    id: 'id_40',
    mode: 'passport',
    labelEn: 'ID / CNI 40×40 mm',
    labelFr: 'Identité / CNI 40×40 mm',
    subEn: 'Official Badge · School · Work Card',
    subFr: 'Carte d’identité · Badge · École',
    mmW: 40,
    mmH: 40,
    pxW: 472,
    pxH: 472,
    isPassport: true,
  },
  {
    id: 'visa_33x48',
    mode: 'passport',
    labelEn: 'Visa 33×48 mm',
    labelFr: 'Visa 33×48 mm',
    subEn: 'China & International Consulates',
    subFr: 'Visa Chine & consulats internationaux',
    mmW: 33,
    mmH: 48,
    pxW: 390,
    pxH: 567,
    isPassport: true,
  },
  {
    id: 'visa_canada',
    mode: 'passport',
    labelEn: 'Canada Visa 50×70 mm',
    labelFr: 'Visa Canada 50×70 mm',
    subEn: 'Canada Passport & PR Card (591×827px)',
    subFr: 'Passeport & Résidence Canada (591×827px)',
    mmW: 50,
    mmH: 70,
    pxW: 591,
    pxH: 827,
    isPassport: true,
  },
  {
    id: 'cv_square',
    mode: 'passport',
    labelEn: 'CV Portrait 1:1',
    labelFr: 'Portrait CV 1:1',
    subEn: 'Circle, Rounded or Square Headshot',
    subFr: 'Cercle, Arrondi ou Carré pour CV',
    mmW: 50,
    mmH: 50,
    pxW: 760,
    pxH: 760,
    isPassport: false,
  },
];

export const ALL_STUDIO_FORMATS: PhotoFormatConfig[] = [
  ...PASSPORT_FORMATS,
  ...FULL_PHOTO_FORMATS,
];

export interface BackdropSwatch {
  id: string;
  labelEn: string;
  labelFr: string;
  color: string; // hex, 'transparent', or 'grad:c1:c2'
}

export const BACKDROP_SWATCHES: BackdropSwatch[] = [
  { id: 'white', labelEn: 'Pure White', labelFr: 'Blanc pur', color: '#FFFFFF' },
  { id: 'eu-gray', labelEn: 'EU Light Gray', labelFr: 'Gris clair UE', color: '#F1F4F8' },
  { id: 'id-blue', labelEn: 'Passport Blue', labelFr: 'Bleu passeport', color: '#2E86DE' },
  { id: 'sky-blue', labelEn: 'Sky Blue', labelFr: 'Bleu ciel', color: '#74B9FF' },
  { id: 'visa-red', labelEn: 'Visa Red', labelFr: 'Rouge visa', color: '#D63031' },
  { id: 'studio-slate', labelEn: 'Studio Slate', labelFr: 'Gris studio', color: '#DDE4EE' },
  { id: 'exec-navy', labelEn: 'Executive Navy', labelFr: 'Bleu marine', color: '#16325C' },
  { id: 'grad-studio', labelEn: 'Soft Blue Studio', labelFr: 'Dégradé studio bleu', color: 'grad:#E6F0FF:#93C5FD' },
  { id: 'grad-warm', labelEn: 'Warm Studio', labelFr: 'Dégradé studio chaud', color: 'grad:#FFF7ED:#FDBA74' },
  { id: 'grad-dark', labelEn: 'Midnight Studio', labelFr: 'Dégradé nuit pro', color: 'grad:#1E3A8A:#071738' },
  { id: 'transparent', labelEn: 'Transparent PNG', labelFr: 'Transparent PNG', color: 'transparent' },
];

export type FilterPresetId =
  | 'original'
  | 'passport'
  | 'natural'
  | 'vivid'
  | 'cinematic'
  | 'golden'
  | 'cool_crisp'
  | 'matte'
  | 'vintage'
  | 'executive'
  | 'portrait_soft'
  | 'high_key'
  | 'mono'
  | 'noir'
  | 'sepia';

export interface PhotoAdjustments {
  brightness: number; // 50..160 (100 neutral)
  contrast: number; // 50..160 (100 neutral)
  highlights: number; // -50..50 (0 neutral)
  shadowLift: number; // 0..60 (0 neutral)
  saturate: number; // 0..180 (100 neutral)
  temperature: number; // -40..40 (0 neutral)
  tint: number; // -35..35 (0 neutral, green..magenta)
  hueRotate: number; // -180..180 (0 neutral)
  sharpness: number; // 0..100 (0 neutral)
  smoothness: number; // 0..40 (0 neutral)
  vignette: number; // 0..75 (0 neutral)
  sepia: number; // 0..100 (0 neutral)
}

export const NEUTRAL_ADJUSTMENTS: PhotoAdjustments = {
  brightness: 100,
  contrast: 100,
  highlights: 0,
  shadowLift: 0,
  saturate: 100,
  temperature: 0,
  tint: 0,
  hueRotate: 0,
  sharpness: 0,
  smoothness: 0,
  vignette: 0,
  sepia: 0,
};

export interface FilterPreset {
  id: FilterPresetId;
  labelEn: string;
  labelFr: string;
  swatch: string;
  adjustments: PhotoAdjustments;
  backdrop?: string;
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'original',
    labelEn: 'Original',
    labelFr: 'Original',
    swatch: 'linear-gradient(135deg,#e2e8f0,#94a3b8)',
    adjustments: { ...NEUTRAL_ADJUSTMENTS },
  },
  {
    id: 'passport',
    labelEn: 'Official ID',
    labelFr: 'Officiel ID',
    swatch: 'linear-gradient(135deg,#ffffff,#dbeafe)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 103,
      contrast: 103,
      shadowLift: 12,
      sharpness: 18,
    },
    backdrop: '#FFFFFF',
  },
  {
    id: 'natural',
    labelEn: 'Studio Pro',
    labelFr: 'Studio Pro',
    swatch: 'linear-gradient(135deg,#f8fafc,#93c5fd)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 105,
      contrast: 106,
      saturate: 104,
      temperature: 4,
      shadowLift: 10,
      sharpness: 16,
      vignette: 8,
    },
  },
  {
    id: 'vivid',
    labelEn: 'Vivid Pop',
    labelFr: 'Éclatant',
    swatch: 'linear-gradient(135deg,#38bdf8,#f43f5e)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 104,
      contrast: 114,
      saturate: 132,
      shadowLift: 8,
      sharpness: 24,
    },
  },
  {
    id: 'cinematic',
    labelEn: 'Cinematic',
    labelFr: 'Cinéma',
    swatch: 'linear-gradient(135deg,#0f766e,#f59e0b)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 98,
      contrast: 116,
      highlights: -10,
      shadowLift: 12,
      saturate: 92,
      temperature: -6,
      tint: -4,
      sharpness: 18,
      vignette: 26,
    },
  },
  {
    id: 'golden',
    labelEn: 'Golden Hour',
    labelFr: 'Heure dorée',
    swatch: 'linear-gradient(135deg,#fde68a,#f97316)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 106,
      contrast: 105,
      saturate: 114,
      temperature: 18,
      shadowLift: 10,
      vignette: 14,
    },
  },
  {
    id: 'cool_crisp',
    labelEn: 'Cool Crisp',
    labelFr: 'Frais & Net',
    swatch: 'linear-gradient(135deg,#bae6fd,#2563eb)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 104,
      contrast: 110,
      saturate: 98,
      temperature: -12,
      sharpness: 26,
    },
  },
  {
    id: 'matte',
    labelEn: 'Matte Film',
    labelFr: 'Film Mat',
    swatch: 'linear-gradient(135deg,#cbd5e1,#64748b)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 105,
      contrast: 90,
      shadowLift: 20,
      saturate: 84,
      temperature: 6,
      vignette: 16,
    },
  },
  {
    id: 'vintage',
    labelEn: 'Vintage 90s',
    labelFr: 'Vintage 90s',
    swatch: 'linear-gradient(135deg,#fef3c7,#b45309)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 103,
      contrast: 96,
      saturate: 85,
      temperature: 14,
      tint: 6,
      sepia: 28,
      vignette: 24,
    },
  },
  {
    id: 'executive',
    labelEn: 'Executive',
    labelFr: 'Exécutif',
    swatch: 'linear-gradient(135deg,#1e3a8a,#475569)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 106,
      contrast: 110,
      saturate: 94,
      temperature: -3,
      shadowLift: 10,
      sharpness: 22,
      vignette: 16,
    },
  },
  {
    id: 'portrait_soft',
    labelEn: 'Soft Portrait',
    labelFr: 'Portrait Doux',
    swatch: 'linear-gradient(135deg,#fce7f3,#fda4af)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 107,
      contrast: 98,
      saturate: 104,
      temperature: 6,
      shadowLift: 14,
      smoothness: 18,
      vignette: 10,
    },
  },
  {
    id: 'high_key',
    labelEn: 'High-Key Bright',
    labelFr: 'Lumineux',
    swatch: 'linear-gradient(135deg,#ffffff,#f1f5f9)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 114,
      contrast: 104,
      highlights: 12,
      shadowLift: 22,
      saturate: 96,
    },
  },
  {
    id: 'mono',
    labelEn: 'Classic B&W',
    labelFr: 'Noir & Blanc',
    swatch: 'linear-gradient(135deg,#f8fafc,#1e293b)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 104,
      contrast: 116,
      saturate: 0,
      shadowLift: 8,
      sharpness: 20,
      vignette: 18,
    },
  },
  {
    id: 'noir',
    labelEn: 'Dramatic Noir',
    labelFr: 'Noir Profond',
    swatch: 'linear-gradient(135deg,#334155,#020617)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 96,
      contrast: 138,
      saturate: 0,
      sharpness: 32,
      vignette: 38,
    },
  },
  {
    id: 'sepia',
    labelEn: 'Warm Sepia',
    labelFr: 'Sépia Chaud',
    swatch: 'linear-gradient(135deg,#e7d3b7,#78350f)',
    adjustments: {
      ...NEUTRAL_ADJUSTMENTS,
      brightness: 102,
      contrast: 106,
      saturate: 80,
      sepia: 75,
      vignette: 22,
    },
  },
];

export interface TextOverlayLayer {
  id: string;
  kind: 'text';
  text: string;
  xPct: number; // 0..100
  yPct: number; // 0..100
  fontSizePct: number; // relative to output height (2..18)
  fontFamily: 'sans' | 'serif' | 'display' | 'script' | 'mono';
  color: string;
  bgColor: string; // '' for none
  bold: boolean;
  italic: boolean;
  rotation: number; // -45..45
}

export interface ShapeOverlayLayer {
  id: string;
  kind: 'shape';
  shapeType: 'rect' | 'circle' | 'arrow' | 'badge';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  color: string;
  fill: boolean;
  strokeWidth: number;
  label?: string;
}

export interface DrawStroke {
  id: string;
  tool: 'pen' | 'highlighter' | 'mosaic';
  color: string;
  sizePct: number; // relative to canvas min dimension (0.4..12)
  opacity: number;
  points: Array<{ xPct: number; yPct: number }>;
}

export interface MaskBrushStroke {
  id: string;
  mode: 'erase' | 'restore';
  sizePct: number; // relative to cutout width
  points: Array<{ xPct: number; yPct: number }>; // normalized 0..100 in output canvas space!
}

export interface FrameConfig {
  widthPct: number; // 0..8
  color: string;
  radiusPct: number; // 0..25
  polaroid: boolean;
  caption: string;
}

export const DEFAULT_FRAME: FrameConfig = {
  widthPct: 0,
  color: '#FFFFFF',
  radiusPct: 0,
  polaroid: false,
  caption: '',
};

/**
 * Blend adjustments between neutral and a target preset by strength (0..100).
 */
export function blendAdjustments(
  target: PhotoAdjustments,
  strengthPct: number
): PhotoAdjustments {
  const t = Math.max(0, Math.min(1, strengthPct / 100));
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * t);
  return {
    brightness: lerp(NEUTRAL_ADJUSTMENTS.brightness, target.brightness),
    contrast: lerp(NEUTRAL_ADJUSTMENTS.contrast, target.contrast),
    highlights: lerp(NEUTRAL_ADJUSTMENTS.highlights, target.highlights),
    shadowLift: lerp(NEUTRAL_ADJUSTMENTS.shadowLift, target.shadowLift),
    saturate: lerp(NEUTRAL_ADJUSTMENTS.saturate, target.saturate),
    temperature: lerp(NEUTRAL_ADJUSTMENTS.temperature, target.temperature),
    tint: lerp(NEUTRAL_ADJUSTMENTS.tint, target.tint),
    hueRotate: lerp(NEUTRAL_ADJUSTMENTS.hueRotate, target.hueRotate),
    sharpness: lerp(NEUTRAL_ADJUSTMENTS.sharpness, target.sharpness),
    smoothness: lerp(NEUTRAL_ADJUSTMENTS.smoothness, target.smoothness),
    vignette: lerp(NEUTRAL_ADJUSTMENTS.vignette, target.vignette),
    sepia: lerp(NEUTRAL_ADJUSTMENTS.sepia, target.sepia),
  };
}

/**
 * Resolve exact pixel output dimensions for any format + source image aspect.
 */
export function resolveOutputDimensions(
  format: PhotoFormatConfig,
  naturalW: number,
  naturalH: number,
  customW: number,
  customH: number,
  rotateQuarter: number
): { pxW: number; pxH: number } {
  if (format.id === 'custom') {
    return {
      pxW: Math.max(100, Math.min(4000, Math.round(customW || 1200))),
      pxH: Math.max(100, Math.min(4000, Math.round(customH || 900))),
    };
  }
  if (format.id === 'original' && naturalW > 0 && naturalH > 0) {
    const isQuarter = rotateQuarter % 180 !== 0;
    const effW = isQuarter ? naturalH : naturalW;
    const effH = isQuarter ? naturalW : naturalH;
    const maxEdge = 2000;
    const scale = Math.min(1, maxEdge / Math.max(effW, effH));
    return {
      pxW: Math.max(100, Math.round(effW * scale)),
      pxH: Math.max(100, Math.round(effH * scale)),
    };
  }
  return { pxW: format.pxW, pxH: format.pxH };
}

/**
 * Analyze an image's luminance & white-balance histogram to compute 1-tap Auto-Enhance adjustments.
 */
export function computeAutoEnhanceAdjustments(
  img: HTMLImageElement,
  isPassport: boolean
): PhotoAdjustments {
  const sampleW = 160;
  const ratio = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
  const sampleH = Math.max(40, Math.round(sampleW / Math.max(0.25, ratio)));
  const c = document.createElement('canvas');
  c.width = sampleW;
  c.height = sampleH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { ...NEUTRAL_ADJUSTMENTS, brightness: 104, contrast: 106, sharpness: 18 };

  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
  const n = data.length / 4;
  let sumLum = 0;
  let sumR = 0;
  let sumB = 0;
  let darkCount = 0;
  let brightCount = 0;
  let minLum = 255;
  let maxLum = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    sumLum += lum;
    sumR += r;
    sumB += b;
    if (lum < 75) darkCount++;
    if (lum > 225) brightCount++;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }

  const avgLum = sumLum / Math.max(1, n);
  const darkFrac = darkCount / Math.max(1, n);
  const brightFrac = brightCount / Math.max(1, n);
  const spread = maxLum - minLum;

  // Target balanced ~138 luminance
  const rawBright = Math.round(100 + (138 - avgLum) * 0.24);
  const brightness = Math.max(92, Math.min(122, rawBright));
  const contrast = spread < 170 ? 114 : spread < 210 ? 108 : 103;
  const shadowLift = darkFrac > 0.25 ? 20 : darkFrac > 0.12 ? 12 : 6;
  const highlights = brightFrac > 0.22 ? -14 : 0;

  // Gentle auto white balance
  const rbDiff = (sumR - sumB) / Math.max(1, n);
  const temperature = Math.max(-12, Math.min(12, Math.round(-rbDiff * 0.16)));

  return {
    ...NEUTRAL_ADJUSTMENTS,
    brightness,
    contrast,
    highlights,
    shadowLift,
    saturate: isPassport ? 102 : 110,
    temperature,
    sharpness: isPassport ? 18 : 22,
    vignette: 0,
  };
}

/**
 * Smart border-connected portrait cutout (client-side, zero-latency).
 */
export function buildCutoutCanvas(
  img: HTMLImageElement,
  sensitivity: number,
  featherPx: number
): HTMLCanvasElement {
  const maxDim = 980;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * ratio));
  const h = Math.max(1, Math.round(img.naturalHeight * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Sample border reference colors
  const samples: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));

  for (let x = 0; x < w; x += stepX) {
    const idx = x * 4;
    samples.push([data[idx], data[idx + 1], data[idx + 2]]);
  }
  const sideMaxY = Math.floor(h * 0.72);
  for (let y = 0; y < sideMaxY; y += stepY) {
    const lIdx = y * w * 4;
    const rIdx = (y * w + (w - 1)) * 4;
    samples.push([data[lIdx], data[lIdx + 1], data[lIdx + 2]]);
    samples.push([data[rIdx], data[rIdx + 1], data[rIdx + 2]]);
  }

  const thirds = Math.max(1, Math.floor(samples.length / 3));
  const refColors: Array<[number, number, number]> = [];
  for (let g = 0; g < 3; g++) {
    const slice = samples.slice(g * thirds, g === 2 ? samples.length : (g + 1) * thirds);
    if (!slice.length) continue;
    let r = 0;
    let gr = 0;
    let b = 0;
    for (const s of slice) {
      r += s[0];
      gr += s[1];
      b += s[2];
    }
    refColors.push([r / slice.length, gr / slice.length, b / slice.length]);
  }

  const colorDist = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) => {
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
  };

  const minRefDist = (r: number, g: number, b: number) => {
    let best = 999;
    for (const ref of refColors) {
      const d = colorDist(r, g, b, ref[0], ref[1], ref[2]);
      if (d < best) best = d;
    }
    return best;
  };

  const threshold = sensitivity * 1.18;
  const localStepThreshold = Math.max(10, sensitivity * 0.52);

  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isLikelySkinOrInnerFace = (x: number, y: number, r: number, g: number, b: number) => {
    const nx = x / w - 0.5;
    const ny = y / h - 0.44;
    const inInnerFace = (nx * nx) / 0.045 + (ny * ny) / 0.085 < 1;
    const warmSkin = r > 95 && g > 55 && b > 35 && r > g && g > b && r - b > 16;
    return inInnerFace || (warmSkin && Math.abs(nx) < 0.26 && y > h * 0.14 && y < h * 0.85);
  };

  const trySeed = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (minRefDist(data[idx], data[idx + 1], data[idx + 2]) <= threshold * 1.05) {
      visited[pos] = 1;
      bgMask[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) trySeed(x, 0);
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % w;
    const y = (pos - x) / w;
    const pIdx = pos * 4;
    const pr = data[pIdx];
    const pg = data[pIdx + 1];
    const pb = data[pIdx + 2];

    const neighbors = [
      x > 0 ? pos - 1 : -1,
      x < w - 1 ? pos + 1 : -1,
      y > 0 ? pos - w : -1,
      y < h - 1 ? pos + w : -1,
    ];

    for (let i = 0; i < 4; i++) {
      const nPos = neighbors[i];
      if (nPos < 0 || visited[nPos]) continue;
      const nx = nPos % w;
      const ny = (nPos - nx) / w;
      const nIdx = nPos * 4;
      const nr = data[nIdx];
      const ng = data[nIdx + 1];
      const nb = data[nIdx + 2];
      const dRef = minRefDist(nr, ng, nb);
      const dLocal = colorDist(pr, pg, pb, nr, ng, nb);
      const guard = isLikelySkinOrInnerFace(nx, ny, nr, ng, nb);
      const maxRef = guard ? threshold * 0.34 : threshold;
      const maxLocal = guard ? localStepThreshold * 0.45 : localStepThreshold;
      if (dRef <= maxRef && dLocal <= maxLocal) {
        visited[nPos] = 1;
        bgMask[nPos] = 1;
        queue[tail++] = nPos;
      }
    }
  }

  const alpha = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (bgMask[i]) {
      alpha[i] = 0;
    } else {
      const idx = i * 4;
      const dRef = minRefDist(data[idx], data[idx + 1], data[idx + 2]);
      if (dRef < threshold * 1.1) {
        const hasBgNeighbor =
          (i >= 1 && bgMask[i - 1]) ||
          (i + 1 < w * h && bgMask[i + 1]) ||
          (i >= w && bgMask[i - w]) ||
          (i + w < w * h && bgMask[i + w]);
        alpha[i] = hasBgNeighbor ? Math.min(255, (dRef / (threshold * 1.1)) * 255) : 255;
      } else {
        alpha[i] = 255;
      }
    }
  }

  const radius = Math.max(0, Math.min(5, Math.round(featherPx)));
  if (radius > 0) {
    const tmp = new Float32Array(w * h);
    const span = radius * 2 + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sx = Math.max(0, Math.min(w - 1, x + k));
          sum += alpha[row + sx];
        }
        tmp[row + x] = sum / span;
      }
    }
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sy = Math.max(0, Math.min(h - 1, y + k));
          sum += tmp[sy * w + x];
        }
        alpha[y * w + x] = sum / span;
      }
    }
  }

  for (let i = 0; i < w * h; i++) {
    data[i * 4 + 3] = Math.round(Math.max(0, Math.min(255, alpha[i])));
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Pixel-level post-processing: Highlights, Shadow Lift, Temperature, Tint, Sharpness, and Skin Smoothness.
 */
export function applyPixelRetouch(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  adj: Pick<
    PhotoAdjustments,
    'highlights' | 'shadowLift' | 'temperature' | 'tint' | 'sharpness' | 'smoothness'
  >
) {
  const { highlights, shadowLift, temperature, tint, sharpness, smoothness } = adj;
  if (
    highlights === 0 &&
    shadowLift === 0 &&
    temperature === 0 &&
    tint === 0 &&
    sharpness === 0 &&
    smoothness === 0
  ) {
    return;
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 1. Highlights, Shadows, Temperature & Tint
  if (highlights !== 0 || shadowLift > 0 || temperature !== 0 || tint !== 0) {
    const liftAmt = (shadowLift / 100) * 0.72;
    const hiAmt = (highlights / 100) * 0.85;
    const tempR = temperature * 1.15;
    const tempB = -temperature * 1.15;
    const tintG = -tint * 0.9;
    const tintRB = tint * 0.45;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      if (liftAmt > 0 || hiAmt !== 0) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        if (liftAmt > 0) {
          const shadowWeight = Math.pow(1 - lum, 2.1);
          const boost = shadowWeight * liftAmt * 110;
          r += boost;
          g += boost;
          b += boost;
        }
        if (hiAmt !== 0) {
          const hiWeight = Math.pow(lum, 2.0);
          const shift = hiWeight * hiAmt * 90;
          r += shift;
          g += shift;
          b += shift;
        }
      }

      if (temperature !== 0) {
        r += tempR;
        b += tempB;
      }

      if (tint !== 0) {
        r += tintRB;
        g += tintG;
        b += tintRB;
      }

      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }

  // 2. Subtle portrait skin smoothing (edge-preserving 3x3 bilateral-style blend)
  if (smoothness > 0 && w > 2 && h > 2) {
    const strength = Math.min(0.65, (smoothness / 40) * 0.65);
    const copy = new Uint8ClampedArray(d);
    const stride = w * 4;
    for (let y = 1; y < h - 1; y++) {
      const row = y * stride;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x * 4;
        if (copy[idx + 3] < 16) continue;
        const cr = copy[idx];
        const cg = copy[idx + 1];
        const cb = copy[idx + 2];
        // Only smooth pixels where neighbors are close in tone (preserves eyes/hair edges!)
        let sr = cr;
        let sg = cg;
        let sb = cb;
        let wt = 1;
        const nOffsets = [-stride, stride, -4, 4];
        for (let k = 0; k < 4; k++) {
          const ni = idx + nOffsets[k];
          const diff =
            Math.abs(copy[ni] - cr) +
            Math.abs(copy[ni + 1] - cg) +
            Math.abs(copy[ni + 2] - cb);
          if (diff < 68) {
            sr += copy[ni];
            sg += copy[ni + 1];
            sb += copy[ni + 2];
            wt += 1;
          }
        }
        if (wt > 1) {
          d[idx] = cr + (sr / wt - cr) * strength;
          d[idx + 1] = cg + (sg / wt - cg) * strength;
          d[idx + 2] = cb + (sb / wt - cb) * strength;
        }
      }
    }
  }

  // 3. Clean 3x3 unsharp mask sharpness
  if (sharpness > 0 && w > 2 && h > 2) {
    const amount = (sharpness / 100) * 0.72;
    const copy = new Uint8ClampedArray(d);
    const stride = w * 4;

    for (let y = 1; y < h - 1; y++) {
      const row = y * stride;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x * 4;
        if (copy[idx + 3] < 16) continue;
        for (let c = 0; c < 3; c++) {
          const center = copy[idx + c];
          const blur =
            (copy[idx - stride + c] +
              copy[idx + stride + c] +
              copy[idx - 4 + c] +
              copy[idx + 4 + c]) *
            0.25;
          const val = center + (center - blur) * amount;
          d[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Draw backdrop color or studio gradient onto a canvas.
 */
export function fillBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdropColor: string,
  isPreview: boolean
) {
  if (backdropColor === 'transparent') {
    if (isPreview) {
      const cell = Math.max(10, Math.round(Math.min(w, h) / 28));
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          ctx.fillStyle = ((Math.floor(x / cell) + Math.floor(y / cell)) & 1) === 0 ? '#FFFFFF' : '#E2E8F0';
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
    return;
  }

  if (backdropColor.startsWith('grad:')) {
    const [, c1, c2] = backdropColor.split(':');
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    grad.addColorStop(0, c1 || '#E6F0FF');
    grad.addColorStop(1, c2 || '#93C5FD');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  ctx.fillStyle = backdropColor;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Render privacy mosaic (pixelation) strokes directly onto the target canvas.
 */
export function applyMosaicStroke(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stroke: DrawStroke
) {
  if (stroke.points.length === 0) return;
  const minDim = Math.min(w, h);
  const brushR = Math.max(8, (stroke.sizePct / 100) * minDim * 0.55);
  const blockSize = Math.max(6, Math.round(minDim * 0.022));

  // Build bounding box of stroke for fast read/write
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (const pt of stroke.points) {
    const px = (pt.xPct / 100) * w;
    const py = (pt.yPct / 100) * h;
    if (px - brushR < minX) minX = px - brushR;
    if (py - brushR < minY) minY = py - brushR;
    if (px + brushR > maxX) maxX = px + brushR;
    if (py + brushR > maxY) maxY = py + brushR;
  }

  const rx = Math.max(0, Math.floor(minX));
  const ry = Math.max(0, Math.floor(minY));
  const rw = Math.min(w - rx, Math.ceil(maxX - rx));
  const rh = Math.min(h - ry, Math.ceil(maxY - ry));
  if (rw <= 2 || rh <= 2) return;

  const region = ctx.getImageData(rx, ry, rw, rh);
  const d = region.data;

  // Pixelate blocks that fall within brushR of any stroke point
  for (let by = 0; by < rh; by += blockSize) {
    for (let bx = 0; bx < rw; bx += blockSize) {
      const cx = rx + bx + blockSize * 0.5;
      const cy = ry + by + blockSize * 0.5;
      let hit = false;
      for (let i = 0; i < stroke.points.length; i++) {
        const px = (stroke.points[i].xPct / 100) * w;
        const py = (stroke.points[i].yPct / 100) * h;
        const dx = cx - px;
        const dy = cy - py;
        if (dx * dx + dy * dy <= brushR * brushR) {
          hit = true;
          break;
        }
      }
      if (!hit) continue;

      let sr = 0;
      let sg = 0;
      let sb = 0;
      let count = 0;
      const limY = Math.min(rh, by + blockSize);
      const limX = Math.min(rw, bx + blockSize);
      for (let y = by; y < limY; y++) {
        for (let x = bx; x < limX; x++) {
          const idx = (y * rw + x) * 4;
          sr += d[idx];
          sg += d[idx + 1];
          sb += d[idx + 2];
          count++;
        }
      }
      if (count === 0) continue;
      const ar = Math.round(sr / count);
      const ag = Math.round(sg / count);
      const ab = Math.round(sb / count);
      for (let y = by; y < limY; y++) {
        for (let x = bx; x < limX; x++) {
          const idx = (y * rw + x) * 4;
          d[idx] = ar;
          d[idx + 1] = ag;
          d[idx + 2] = ab;
        }
      }
    }
  }

  ctx.putImageData(region, rx, ry);
}

/**
 * Render all vector drawing strokes (pen, highlighter, privacy mosaic).
 */
export function renderDrawStrokes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strokes: DrawStroke[]
) {
  const minDim = Math.min(w, h);
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    if (stroke.tool === 'mosaic') {
      applyMosaicStroke(ctx, w, h, stroke);
      continue;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke.color;
    ctx.globalAlpha = stroke.tool === 'highlighter' ? Math.min(0.42, stroke.opacity) : stroke.opacity;
    ctx.lineWidth = Math.max(2, (stroke.sizePct / 100) * minDim);
    ctx.beginPath();
    const p0 = stroke.points[0];
    ctx.moveTo((p0.xPct / 100) * w, (p0.yPct / 100) * h);
    if (stroke.points.length === 1) {
      ctx.lineTo((p0.xPct / 100) * w + 0.5, (p0.yPct / 100) * h + 0.5);
    } else {
      for (let i = 1; i < stroke.points.length; i++) {
        const pt = stroke.points[i];
        ctx.lineTo((pt.xPct / 100) * w, (pt.yPct / 100) * h);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
}

function resolveFontStack(family: TextOverlayLayer['fontFamily']): string {
  switch (family) {
    case 'serif':
      return '"Fraunces", Georgia, serif';
    case 'display':
      return '"Poppins", "Plus Jakarta Sans", sans-serif';
    case 'script':
      return '"Dancing Script", cursive';
    case 'mono':
      return '"IBM Plex Mono", monospace';
    default:
      return '"Plus Jakarta Sans", system-ui, sans-serif';
  }
}

/**
 * Render draggable text overlays and shapes/badges onto the output canvas.
 */
export function renderOverlays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shapes: ShapeOverlayLayer[],
  texts: TextOverlayLayer[],
  selectedOverlayId: string | null,
  isPreview: boolean
) {
  // 1. Shapes & Badges
  for (const sh of shapes) {
    const cx = (sh.xPct / 100) * w;
    const cy = (sh.yPct / 100) * h;
    const sw = (sh.wPct / 100) * w;
    const shH = (sh.hPct / 100) * h;
    const lw = Math.max(2, (sh.strokeWidth / 100) * Math.min(w, h) * 0.45);

    ctx.save();
    ctx.strokeStyle = sh.color;
    ctx.fillStyle = sh.color;
    ctx.lineWidth = lw;

    if (sh.shapeType === 'rect') {
      if (sh.fill) {
        ctx.globalAlpha = 0.25;
        ctx.fillRect(cx - sw / 2, cy - shH / 2, sw, shH);
        ctx.globalAlpha = 1;
      }
      ctx.strokeRect(cx - sw / 2, cy - shH / 2, sw, shH);
    } else if (sh.shapeType === 'circle') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(4, sw / 2), Math.max(4, shH / 2), 0, 0, Math.PI * 2);
      if (sh.fill) {
        ctx.globalAlpha = 0.25;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.stroke();
    } else if (sh.shapeType === 'arrow') {
      const x1 = cx - sw / 2;
      const y1 = cy + shH / 4;
      const x2 = cx + sw / 2;
      const y2 = cy - shH / 4;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = Math.max(12, lw * 4.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    } else if (sh.shapeType === 'badge') {
      const padX = Math.max(12, sw * 0.14);
      const padY = Math.max(6, shH * 0.16);
      const rad = Math.min(14, shH * 0.28);
      const bx = cx - sw / 2;
      const by = cy - shH / 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, sw, shH, rad);
      if (sh.fill) {
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.stroke();
      }
      if (sh.label) {
        ctx.fillStyle = sh.fill ? '#FFFFFF' : sh.color;
        const fontPx = Math.max(11, Math.min(shH - padY, (sw - padX) / Math.max(3, sh.label.length * 0.62)));
        ctx.font = `800 ${Math.round(fontPx)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sh.label.toUpperCase(), cx, cy + 1);
      }
    }

    if (isPreview && selectedOverlayId === sh.id) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - sw / 2 - 5, cy - shH / 2 - 5, sw + 10, shH + 10);
    }
    ctx.restore();
  }

  // 2. Text Captions
  for (const t of texts) {
    if (!t.text.trim()) continue;
    const tx = (t.xPct / 100) * w;
    const ty = (t.yPct / 100) * h;
    const fontPx = Math.max(12, Math.round((t.fontSizePct / 100) * h));
    const weight = t.bold ? '800' : '500';
    const style = t.italic ? 'italic' : 'normal';

    ctx.save();
    ctx.translate(tx, ty);
    if (t.rotation) ctx.rotate((t.rotation * Math.PI) / 180);
    ctx.font = `${style} ${weight} ${fontPx}px ${resolveFontStack(t.fontFamily)}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = t.text.split('\n');
    const lineH = fontPx * 1.24;
    let maxLineW = 0;
    for (const line of lines) {
      const m = ctx.measureText(line);
      if (m.width > maxLineW) maxLineW = m.width;
    }
    const totalH = lines.length * lineH;

    if (t.bgColor) {
      const padX = Math.max(10, fontPx * 0.45);
      const padY = Math.max(5, fontPx * 0.25);
      ctx.fillStyle = t.bgColor;
      ctx.beginPath();
      ctx.roundRect(-maxLineW / 2 - padX, -totalH / 2 - padY, maxLineW + padX * 2, totalH + padY * 2, Math.min(14, fontPx * 0.35));
      ctx.fill();
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = Math.max(3, fontPx * 0.14);
      ctx.shadowOffsetY = 1;
    }

    ctx.fillStyle = t.color;
    lines.forEach((line, idx) => {
      const ly = -totalH / 2 + lineH * (idx + 0.5);
      ctx.fillText(line, 0, ly);
    });

    if (isPreview && selectedOverlayId === t.id) {
      ctx.shadowColor = 'transparent';
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2;
      ctx.strokeRect(-maxLineW / 2 - 10, -totalH / 2 - 8, maxLineW + 20, totalH + 16);
    }
    ctx.restore();
  }
}

/**
 * Draw decorative border / polaroid frame around the finished image.
 */
export function renderFrameBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: FrameConfig
) {
  if (frame.widthPct <= 0 && !frame.polaroid) return;
  const minDim = Math.min(w, h);
  const borderPx = Math.round(((frame.polaroid ? Math.max(3.5, frame.widthPct) : frame.widthPct) / 100) * minDim);
  const bottomPx = frame.polaroid ? Math.round(minDim * 0.14) : borderPx;

  ctx.save();
  ctx.fillStyle = frame.polaroid ? '#FFFFFF' : frame.color;
  // Top, left, right, bottom bars
  ctx.fillRect(0, 0, w, borderPx);
  ctx.fillRect(0, 0, borderPx, h);
  ctx.fillRect(w - borderPx, 0, borderPx, h);
  ctx.fillRect(0, h - bottomPx, w, bottomPx);

  if (frame.polaroid && frame.caption.trim()) {
    ctx.fillStyle = '#0F244D';
    const fontPx = Math.max(12, Math.round(bottomPx * 0.36));
    ctx.font = `600 ${fontPx}px "Dancing Script", cursive`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(frame.caption.trim(), w / 2, h - bottomPx / 2);
  }
  ctx.restore();
}
