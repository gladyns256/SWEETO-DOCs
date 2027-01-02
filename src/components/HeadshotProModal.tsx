import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Crop,
  Download,
  Eraser,
  Eye,
  FlipHorizontal2,
  Grid2x2,
  Image as ImageIcon,
  Loader2,
  Printer,
  RotateCcw,
  RotateCw,
  ScanFace,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { PDFDocument, rgb } from 'pdf-lib';
import { UILocale } from '../types/cv';
import { AIHeadshotReviewResult, reviewHeadshotWithAI } from '../utils/aiClient';
import { shareRealFile } from '../utils/shareDocument';

interface HeadshotProModalProps {
  locale: UILocale;
  initialPhotoUrl?: string;
  onClose: () => void;
  onApplyToCv: (dataUrl: string, shape: 'circle' | 'rounded' | 'square') => void;
}

type StudioPresetId = 'passport' | 'natural' | 'executive' | 'warm' | 'crisp' | 'mono';
type PhotoFormatId = 'cv_square' | 'passport_eu' | 'passport_us' | 'id_40' | 'visa_33x48';
type ControlTabId = 'format' | 'retouch' | 'export';
type PrintSheetId = '4x6' | 'a4';

interface PhotoFormatConfig {
  id: PhotoFormatId;
  labelEn: string;
  labelFr: string;
  subEn: string;
  subFr: string;
  mmW: number;
  mmH: number;
  pxW: number; // Exact 300 DPI export width
  pxH: number; // Exact 300 DPI export height
  isPassport: boolean;
}

const PHOTO_FORMATS: PhotoFormatConfig[] = [
  {
    id: 'passport_eu',
    labelEn: 'Passport 35×45 mm',
    labelFr: 'Passeport 35×45 mm',
    subEn: 'EU · FR · UK · Africa (ICAO)',
    subFr: 'UE · FR (ANTS) · Afrique',
    mmW: 35,
    mmH: 45,
    pxW: 413,
    pxH: 531,
    isPassport: true,
  },
  {
    id: 'passport_us',
    labelEn: 'US Passport 2×2 in',
    labelFr: 'Passeport US 51×51 mm',
    subEn: 'US Passport & Visa (51×51 mm)',
    subFr: 'Passeport & Visa US (2×2")',
    mmW: 51,
    mmH: 51,
    pxW: 600,
    pxH: 600,
    isPassport: true,
  },
  {
    id: 'id_40',
    labelEn: 'ID Square 40×40 mm',
    labelFr: 'Identité 40×40 mm',
    subEn: 'Official Badge & Card',
    subFr: 'Carte & Badge officiel',
    mmW: 40,
    mmH: 40,
    pxW: 472,
    pxH: 472,
    isPassport: true,
  },
  {
    id: 'visa_33x48',
    labelEn: 'Visa 33×48 mm',
    labelFr: 'Visa 33×48 mm',
    subEn: 'China & International Visa',
    subFr: 'Visa Chine & international',
    mmW: 33,
    mmH: 48,
    pxW: 390,
    pxH: 567,
    isPassport: true,
  },
  {
    id: 'cv_square',
    labelEn: 'CV Portrait 1:1',
    labelFr: 'Portrait CV 1:1',
    subEn: 'Circle, Rounded or Square',
    subFr: 'Cercle, Arrondi ou Carré',
    mmW: 50,
    mmH: 50,
    pxW: 760,
    pxH: 760,
    isPassport: false,
  },
];

interface BackdropSwatch {
  id: string;
  labelEn: string;
  labelFr: string;
  color: string; // hex or 'transparent'
}

const BACKDROP_SWATCHES: BackdropSwatch[] = [
  { id: 'white', labelEn: 'Pure White', labelFr: 'Blanc pur', color: '#FFFFFF' },
  { id: 'eu-gray', labelEn: 'EU Light Gray', labelFr: 'Gris clair UE', color: '#F1F4F8' },
  { id: 'id-blue', labelEn: 'Passport Blue', labelFr: 'Bleu passeport', color: '#2E86DE' },
  { id: 'sky-blue', labelEn: 'Sky Blue', labelFr: 'Bleu ciel', color: '#74B9FF' },
  { id: 'visa-red', labelEn: 'Visa Red', labelFr: 'Rouge visa', color: '#D63031' },
  { id: 'studio-slate', labelEn: 'Studio Slate', labelFr: 'Gris studio', color: '#DDE4EE' },
  { id: 'exec-navy', labelEn: 'Executive Navy', labelFr: 'Bleu marine', color: '#16325C' },
  { id: 'transparent', labelEn: 'Transparent PNG', labelFr: 'Transparent PNG', color: 'transparent' },
];

interface StudioPreset {
  id: StudioPresetId;
  labelEn: string;
  labelFr: string;
  brightness: number;
  contrast: number;
  saturate: number;
  temperature: number;
  shadowLift: number;
  sharpness: number;
  vignette: number;
  backdrop: string;
}

const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'passport',
    labelEn: 'Official Passport',
    labelFr: 'Passeport officiel',
    brightness: 103,
    contrast: 102,
    saturate: 100,
    temperature: 0,
    shadowLift: 12,
    sharpness: 18,
    vignette: 0,
    backdrop: '#FFFFFF',
  },
  {
    id: 'natural',
    labelEn: 'Natural Studio',
    labelFr: 'Studio naturel',
    brightness: 105,
    contrast: 104,
    saturate: 102,
    temperature: 4,
    shadowLift: 8,
    sharpness: 14,
    vignette: 10,
    backdrop: '#EEF2F7',
  },
  {
    id: 'executive',
    labelEn: 'Executive Light',
    labelFr: 'Exécutif clair',
    brightness: 108,
    contrast: 108,
    saturate: 96,
    temperature: -2,
    shadowLift: 10,
    sharpness: 20,
    vignette: 18,
    backdrop: '#16325C',
  },
  {
    id: 'warm',
    labelEn: 'Warm Portrait',
    labelFr: 'Portrait chaleureux',
    brightness: 106,
    contrast: 105,
    saturate: 108,
    temperature: 12,
    shadowLift: 8,
    sharpness: 12,
    vignette: 14,
    backdrop: '#F4EFEA',
  },
  {
    id: 'crisp',
    labelEn: 'Crisp Editorial',
    labelFr: 'Éditorial net',
    brightness: 104,
    contrast: 114,
    saturate: 98,
    temperature: 0,
    shadowLift: 6,
    sharpness: 28,
    vignette: 20,
    backdrop: '#DDE4EE',
  },
  {
    id: 'mono',
    labelEn: 'Classic B&W',
    labelFr: 'Noir & blanc',
    brightness: 106,
    contrast: 116,
    saturate: 0,
    temperature: 0,
    shadowLift: 10,
    sharpness: 22,
    vignette: 22,
    backdrop: '#D4D4D8',
  },
];

const MAX_HEADSHOT_BYTES = 10 * 1024 * 1024;

/**
 * Smart border-connected portrait cutout (client-side, zero-latency).
 * Estimates background tones along top/left/right borders (avoiding torso at bottom)
 * and removes edge-connected background pixels with smooth alpha feathering.
 */
function buildCutoutCanvas(
  img: HTMLImageElement,
  sensitivity: number,
  featherPx: number
): HTMLCanvasElement {
  const maxDim = 920;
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

  // Sample border reference colors (top edge + upper 70% of left & right edges)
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

  // Cluster into 3 representative corner/top background averages to handle wall gradients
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

  // Gentle skin-tone & inner-face protection so bright highlights never bleed into the cutout
  const isLikelySkinOrInnerFace = (x: number, y: number, r: number, g: number, b: number) => {
    const nx = x / w - 0.5;
    const ny = y / h - 0.44;
    const inInnerFace = nx * nx / 0.045 + ny * ny / 0.085 < 1;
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

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  // BFS border-connected flood fill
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

  // Build float alpha map (0 = removed background, 255 = foreground)
  const alpha = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (bgMask[i]) {
      alpha[i] = 0;
    } else {
      // Soft edge ramp for boundary pixels close to background color
      const idx = i * 4;
      const dRef = minRefDist(data[idx], data[idx + 1], data[idx + 2]);
      if (dRef < threshold * 1.1) {
        const hasBgNeighbor =
          (i >= 1 && bgMask[i - 1]) ||
          (i + 1 < w * h && bgMask[i + 1]) ||
          (i >= w && bgMask[i - w]) ||
          (i + w < w * h && bgMask[i + w]);
        alpha[i] = hasBgNeighbor ? Math.min(255, ((dRef / (threshold * 1.1)) * 255)) : 255;
      } else {
        alpha[i] = 255;
      }
    }
  }

  // Separable feathering pass on alpha channel only
  const radius = Math.max(0, Math.min(5, Math.round(featherPx)));
  if (radius > 0) {
    const tmp = new Float32Array(w * h);
    const span = radius * 2 + 1;
    // Horizontal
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
    // Vertical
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
 * Pixel-level passport-safe post-processing: shadow lift, white-balance temperature, and unsharp-mask sharpness.
 */
function applyPixelRetouch(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shadowLift: number,
  temperature: number,
  sharpness: number
) {
  if (shadowLift === 0 && temperature === 0 && sharpness === 0) return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 1. Shadow lift + temperature shift
  if (shadowLift > 0 || temperature !== 0) {
    const liftAmt = (shadowLift / 100) * 0.72;
    const tempR = temperature * 1.15;
    const tempB = -temperature * 1.15;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      if (liftAmt > 0) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        // Boost darks/mid-shadows smoothly without blowing out highlights
        const shadowWeight = Math.pow(1 - lum, 2.1);
        const boost = shadowWeight * liftAmt * 110;
        r += boost;
        g += boost;
        b += boost;
      }

      if (temperature !== 0) {
        r += tempR;
        b += tempB;
      }

      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }

  // 2. Clean 3×3 unsharp mask sharpness
  if (sharpness > 0 && w > 2 && h > 2) {
    const amount = (sharpness / 100) * 0.65;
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

export const HeadshotProModal: React.FC<HeadshotProModalProps> = ({
  locale,
  initialPhotoUrl,
  onClose,
  onApplyToCv,
}) => {
  const isFr = locale === 'fr';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageElRef = useRef<HTMLImageElement | null>(null);
  const cutoutCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);

  // Drag-to-pan pointer refs
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  }>({ active: false, startX: 0, startY: 0, origOffsetX: 0, origOffsetY: 0 });
  const [dragging, setDragging] = useState(false);

  // Webcam state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraCountdown, setCameraCountdown] = useState<number | null>(null);

  // Source & Studio mode
  const [sourceUrl, setSourceUrl] = useState<string>(initialPhotoUrl || '');
  const [imageReady, setImageReady] = useState(false);
  const [activeTab, setActiveTab] = useState<ControlTabId>('format');
  const [formatId, setFormatId] = useState<PhotoFormatId>('passport_eu');
  const [presetId, setPresetId] = useState<StudioPresetId>('passport');
  const [shape, setShape] = useState<'circle' | 'rounded' | 'square'>('square');
  const [showBiometricGuide, setShowBiometricGuide] = useState(true);
  const [compareOriginal, setCompareOriginal] = useState(false);

  // Background removal & official backdrop
  const [removeBg, setRemoveBg] = useState(false);
  const [bgSensitivity, setBgSensitivity] = useState(18);
  const [bgFeather, setBgFeather] = useState(2);
  const [backdropColor, setBackdropColor] = useState<string>('#FFFFFF');

  // Geometry & framing (zoom goes down to 0.60 so headroom can be added!)
  const [zoom, setZoom] = useState(1.0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [rotateQuarter, setRotateQuarter] = useState(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState(false);

  // Lighting & retouching
  const [brightness, setBrightness] = useState(103);
  const [contrast, setContrast] = useState(102);
  const [saturate, setSaturate] = useState(100);
  const [temperature, setTemperature] = useState(0);
  const [shadowLift, setShadowLift] = useState(12);
  const [sharpness, setSharpness] = useState(18);
  const [vignette, setVignette] = useState(0);

  // Export & print sheet options
  const [exportFormat, setExportFormat] = useState<'jpeg' | 'png'>('jpeg');
  const [jpegQuality, setJpegQuality] = useState(92);
  const [printSheet, setPrintSheet] = useState<PrintSheetId>('4x6');
  const [sheetBusy, setSheetBusy] = useState(false);
  const [estimatedKb, setEstimatedKb] = useState<number | null>(null);

  // AI review & status
  const [reviewLoading, setReviewLoading] = useState(false);
  const [review, setReview] = useState<AIHeadshotReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const activeFormat = useMemo(
    () => PHOTO_FORMATS.find((f) => f.id === formatId) || PHOTO_FORMATS[0],
    [formatId]
  );

  // Stop webcam cleanly whenever modal unmounts or camera closes
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
    setCameraCountdown(null);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        isFr
          ? 'La caméra n’est pas disponible dans ce navigateur. Importez une photo depuis votre appareil.'
          : 'Camera capture is not available in this browser. Please upload a photo from your device.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setError(
        isFr
          ? 'Accès à la caméra refusé ou aucune webcam détectée.'
          : 'Camera permission was denied or no webcam was detected.'
      );
    }
  };

  const captureFromCamera = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const snap = document.createElement('canvas');
    snap.width = video.videoWidth;
    snap.height = video.videoHeight;
    const ctx = snap.getContext('2d');
    if (!ctx) return;
    // Mirror horizontally to match natural selfie preview
    ctx.translate(snap.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, snap.width, snap.height);
    const dataUrl = snap.toDataURL('image/jpeg', 0.94);
    stopCamera();
    setSourceUrl(dataUrl);
    setReview(null);
    setApplied(false);
  }, [stopCamera]);

  const startCountdownCapture = () => {
    setCameraCountdown(3);
    let count = 3;
    const id = window.setInterval(() => {
      count -= 1;
      if (count <= 0) {
        window.clearInterval(id);
        setCameraCountdown(null);
        captureFromCamera();
      } else {
        setCameraCountdown(count);
      }
    }, 1000);
  };

  const selectPhotoFormat = (fmt: PhotoFormatConfig) => {
    setFormatId(fmt.id);
    if (fmt.isPassport) {
      setShape('square');
      setShowBiometricGuide(true);
      setVignette(0);
      if (backdropColor === 'transparent') setBackdropColor('#FFFFFF');
    } else {
      setShape('circle');
      setShowBiometricGuide(false);
    }
  };

  const applyPreset = (preset: StudioPreset) => {
    setPresetId(preset.id);
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setSaturate(preset.saturate);
    setTemperature(preset.temperature);
    setShadowLift(preset.shadowLift);
    setSharpness(preset.sharpness);
    setVignette(activeFormat.isPassport && preset.id === 'passport' ? 0 : preset.vignette);
    if (preset.backdrop) {
      setBackdropColor(preset.backdrop);
    }
  };

  const resetAdjustments = () => {
    setZoom(1.0);
    setOffsetX(0);
    setOffsetY(0);
    setTiltDeg(0);
    setRotateQuarter(0);
    setFlipH(false);
    setRemoveBg(false);
    setBgSensitivity(18);
    setBgFeather(2);
    applyPreset(activeFormat.isPassport ? STUDIO_PRESETS[0] : STUDIO_PRESETS[1]);
  };

  useEffect(() => {
    cutoutCacheRef.current = null;
    if (!sourceUrl) {
      imageElRef.current = null;
      setImageReady(false);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      imageElRef.current = img;
      setImageReady(true);
      setError(null);
    };
    img.onerror = () => {
      if (cancelled) return;
      imageElRef.current = null;
      setImageReady(false);
      setError(
        isFr
          ? 'Impossible de charger cette image. Importez un fichier JPG, PNG ou WebP.'
          : 'Could not load this image. Please upload a JPG, PNG, or WebP photo.'
      );
    };
    img.src = sourceUrl;
    return () => {
      cancelled = true;
    };
  }, [sourceUrl, isFr]);

  const getDrawableSource = useCallback((): HTMLImageElement | HTMLCanvasElement | null => {
    const img = imageElRef.current;
    if (!img) return null;
    if (!removeBg || compareOriginal) return img;
    const key = `${sourceUrl.slice(0, 64)}_${bgSensitivity}_${bgFeather}`;
    if (cutoutCacheRef.current?.key === key) {
      return cutoutCacheRef.current.canvas;
    }
    const cutout = buildCutoutCanvas(img, bgSensitivity, bgFeather);
    cutoutCacheRef.current = { key, canvas: cutout };
    return cutout;
  }, [removeBg, compareOriginal, sourceUrl, bgSensitivity, bgFeather]);

  const drawStudioCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement, outW: number, outH: number, isPreview = false) => {
      const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
      const rawImg = imageElRef.current;
      if (!ctx) return;

      targetCanvas.width = outW;
      targetCanvas.height = outH;
      ctx.clearRect(0, 0, outW, outH);

      // Fill official backdrop unless transparent PNG export is chosen
      const transparentMode = backdropColor === 'transparent' && !compareOriginal;
      if (!transparentMode) {
        ctx.fillStyle = compareOriginal ? '#F1F5F9' : backdropColor;
        ctx.fillRect(0, 0, outW, outH);
      } else if (isPreview) {
        // Subtle checkerboard preview for transparent PNG
        const cell = 14;
        for (let y = 0; y < outH; y += cell) {
          for (let x = 0; x < outW; x += cell) {
            ctx.fillStyle = ((x / cell + y / cell) & 1) === 0 ? '#FFFFFF' : '#E2E8F0';
            ctx.fillRect(x, y, cell, cell);
          }
        }
      }

      if (!rawImg) return;
      const drawable = getDrawableSource();
      if (!drawable) return;

      const srcW =
        drawable instanceof HTMLImageElement ? drawable.naturalWidth : drawable.width;
      const srcH =
        drawable instanceof HTMLImageElement ? drawable.naturalHeight : drawable.height;

      const isQuarterRotated = rotateQuarter % 180 !== 0;
      const effW = isQuarterRotated ? srcH : srcW;
      const effH = isQuarterRotated ? srcW : srcH;

      const baseScale = Math.max(outW / effW, outH / effH);
      const drawW = srcW * baseScale * (compareOriginal ? 1 : zoom);
      const drawH = srcH * baseScale * (compareOriginal ? 1 : zoom);

      const cx = outW / 2 + (compareOriginal ? 0 : (offsetX / 100) * outW);
      const cy = outH / 2 + (compareOriginal ? 0 : (offsetY / 100) * outH);
      const totalRad = compareOriginal
        ? 0
        : ((rotateQuarter + tiltDeg) * Math.PI) / 180;

      ctx.save();
      ctx.translate(cx, cy);
      if (totalRad !== 0) ctx.rotate(totalRad);
      if (!compareOriginal && flipH) ctx.scale(-1, 1);

      if (!compareOriginal) {
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
      }
      ctx.drawImage(drawable, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Pixel-level shadow lift, temperature & sharpness
      if (!compareOriginal) {
        applyPixelRetouch(ctx, outW, outH, shadowLift, temperature, sharpness);
      }

      // Optional soft studio vignette (defaults to 0% for Passport mode)
      if (!compareOriginal && vignette > 0) {
        const maxR = Math.max(outW, outH);
        const grad = ctx.createRadialGradient(
          outW * 0.5,
          outH * 0.45,
          maxR * 0.28,
          outW * 0.5,
          outH * 0.5,
          maxR * 0.72
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(15, 23, 42, ${(vignette / 100) * 0.65})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, outW, outH);
      }
    },
    [
      backdropColor,
      compareOriginal,
      getDrawableSource,
      rotateQuarter,
      zoom,
      offsetX,
      offsetY,
      tiltDeg,
      flipH,
      brightness,
      contrast,
      saturate,
      shadowLift,
      temperature,
      sharpness,
      vignette,
    ]
  );

  // Preview dimensions keeping exact physical aspect ratio
  const previewDims = useMemo(() => {
    const maxPreview = 340;
    const aspect = activeFormat.pxW / activeFormat.pxH;
    if (aspect >= 1) {
      return { w: maxPreview, h: Math.round(maxPreview / aspect) };
    }
    return { w: Math.round(maxPreview * aspect), h: maxPreview };
  }, [activeFormat]);

  useEffect(() => {
    if (!canvasRef.current || !imageReady) return;
    drawStudioCanvas(canvasRef.current, previewDims.w * 1.5, previewDims.h * 1.5, true);
  }, [imageReady, drawStudioCanvas, previewDims]);

  // Attach non-passive wheel listener for smooth zoom without passive-listener warnings
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageReady) return;
    const onWheel = (e: WheelEvent) => {
      if (compareOriginal) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      setZoom((prev) => Math.max(0.6, Math.min(2.4, Number((prev + delta).toFixed(2)))));
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [imageReady, compareOriginal]);

  // Keep estimated digital export KB updated when export tab is active
  useEffect(() => {
    if (!imageReady || activeTab !== 'export') return;
    const timer = window.setTimeout(() => {
      const off = document.createElement('canvas');
      drawStudioCanvas(off, activeFormat.pxW, activeFormat.pxH, false);
      const mime = exportFormat === 'png' || backdropColor === 'transparent' ? 'image/png' : 'image/jpeg';
      const url = off.toDataURL(mime, jpegQuality / 100);
      const base64Len = (url.split(',')[1] || '').length;
      setEstimatedKb(Math.round((base64Len * 0.75) / 1024));
    }, 120);
    return () => window.clearTimeout(timer);
  }, [
    imageReady,
    activeTab,
    drawStudioCanvas,
    activeFormat,
    exportFormat,
    backdropColor,
    jpegQuality,
  ]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError(
        isFr
          ? 'Format non pris en charge. Choisissez une image JPG, PNG ou WebP.'
          : 'Unsupported file type. Please choose a JPG, PNG, or WebP photo.'
      );
      return;
    }
    if (file.size > MAX_HEADSHOT_BYTES) {
      setError(
        isFr
          ? 'Cette photo dépasse 10 Mo. Choisissez un fichier plus léger.'
          : 'This photo is larger than 10 MB. Please choose a smaller image.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        stopCamera();
        setSourceUrl(reader.result);
        setReview(null);
        setApplied(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Direct drag-to-pan on preview canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageReady || compareOriginal) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: offsetX,
      origOffsetY: offsetY,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = ((e.clientX - dragStateRef.current.startX) / previewDims.w) * 100;
    const dy = ((e.clientY - dragStateRef.current.startY) / previewDims.h) * 100;
    setOffsetX(Math.max(-45, Math.min(45, Math.round(dragStateRef.current.origOffsetX + dx))));
    setOffsetY(Math.max(-45, Math.min(45, Math.round(dragStateRef.current.origOffsetY + dy))));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  const exportRenderedDataUrl = (
    w = activeFormat.pxW,
    h = activeFormat.pxH,
    mime?: 'image/jpeg' | 'image/png',
    quality = jpegQuality / 100
  ): string | null => {
    if (!imageElRef.current) return null;
    const offscreen = document.createElement('canvas');
    drawStudioCanvas(offscreen, w, h, false);
    const resolvedMime =
      mime ?? (exportFormat === 'png' || backdropColor === 'transparent' ? 'image/png' : 'image/jpeg');
    return offscreen.toDataURL(resolvedMime, quality);
  };

  const handleDownloadSingle = (optimizeUnder240Kb = false) => {
    if (!imageElRef.current) return;
    const wantPng = !optimizeUnder240Kb && (exportFormat === 'png' || backdropColor === 'transparent');
    let dataUrl: string | null = null;

    if (optimizeUnder240Kb) {
      let q = 0.92;
      while (q >= 0.5) {
        dataUrl = exportRenderedDataUrl(activeFormat.pxW, activeFormat.pxH, 'image/jpeg', q);
        const kb = dataUrl ? Math.round(((dataUrl.split(',')[1] || '').length * 0.75) / 1024) : 0;
        if (kb <= 235) break;
        q -= 0.06;
      }
    } else {
      dataUrl = exportRenderedDataUrl(
        activeFormat.pxW,
        activeFormat.pxH,
        wantPng ? 'image/png' : 'image/jpeg',
        jpegQuality / 100
      );
    }
    if (!dataUrl) return;
    const ext = wantPng ? 'png' : 'jpg';
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `sweeto-docs-${activeFormat.id}-${activeFormat.pxW}x${activeFormat.pxH}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSharePhotoToWhatsApp = async () => {
    if (!imageElRef.current) return;
    const wantPng = exportFormat === 'png' || backdropColor === 'transparent';
    const dataUrl = exportRenderedDataUrl(
      activeFormat.pxW,
      activeFormat.pxH,
      wantPng ? 'image/png' : 'image/jpeg',
      jpegQuality / 100
    );
    if (!dataUrl) return;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = wantPng ? 'png' : 'jpg';
    const fileName = `sweeto-photo-${activeFormat.id}.${ext}`;
    await shareRealFile(blob, fileName, {
      title: isFr ? 'Photo d’identité 300 DPI' : '300 DPI ID / Passport Photo',
      locale,
    });
  };

  // Compute exact-mm print sheet tiling
  const sheetLayout = useMemo(() => {
    const sheetMmW = printSheet === '4x6' ? 152.4 : 210; // 6×4" landscape or A4 portrait
    const sheetMmH = printSheet === '4x6' ? 101.6 : 297;
    const marginMm = printSheet === '4x6' ? 4 : 10;
    const gapMm = 3.5;

    const cols = Math.max(
      1,
      Math.floor((sheetMmW - marginMm * 2 + gapMm) / (activeFormat.mmW + gapMm))
    );
    const rows = Math.max(
      1,
      Math.floor((sheetMmH - marginMm * 2 + gapMm) / (activeFormat.mmH + gapMm))
    );
    return {
      sheetMmW,
      sheetMmH,
      cols,
      rows,
      total: cols * rows,
      gapMm,
    };
  }, [printSheet, activeFormat]);

  const handleDownloadPrintSheet = async (outputType: 'pdf' | 'jpg') => {
    if (!imageElRef.current) return;
    setSheetBusy(true);
    setError(null);
    try {
      const photoDataUrl = exportRenderedDataUrl(
        activeFormat.pxW,
        activeFormat.pxH,
        'image/jpeg',
        0.95
      );
      if (!photoDataUrl) return;

      const { sheetMmW, sheetMmH, cols, rows, gapMm } = sheetLayout;

      if (outputType === 'jpg') {
        const dpi = 300;
        const mmToPx = dpi / 25.4;
        const canvasW = Math.round(sheetMmW * mmToPx);
        const canvasH = Math.round(sheetMmH * mmToPx);
        const photoW = Math.round(activeFormat.mmW * mmToPx);
        const photoH = Math.round(activeFormat.mmH * mmToPx);
        const gapPx = Math.round(gapMm * mmToPx);

        const totalGridW = cols * photoW + (cols - 1) * gapPx;
        const totalGridH = rows * photoH + (rows - 1) * gapPx;
        const startX = Math.round((canvasW - totalGridW) / 2);
        const startY = Math.round((canvasH - totalGridH) / 2);

        const sheetCanvas = document.createElement('canvas');
        sheetCanvas.width = canvasW;
        sheetCanvas.height = canvasH;
        const ctx = sheetCanvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvasW, canvasH);

        const photoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = photoDataUrl;
        });

        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.5;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = startX + c * (photoW + gapPx);
            const y = startY + r * (photoH + gapPx);
            ctx.drawImage(photoImg, x, y, photoW, photoH);
            ctx.strokeRect(x, y, photoW, photoH);

            // Corner crop marks
            const mark = 16;
            const pad = 6;
            ctx.beginPath();
            // Top-left
            ctx.moveTo(x - pad - mark, y);
            ctx.lineTo(x - pad, y);
            ctx.moveTo(x, y - pad - mark);
            ctx.lineTo(x, y - pad);
            // Bottom-right
            ctx.moveTo(x + photoW + pad, y + photoH);
            ctx.lineTo(x + photoW + pad + mark, y + photoH);
            ctx.moveTo(x + photoW, y + photoH + pad);
            ctx.lineTo(x + photoW, y + photoH + pad + mark);
            ctx.stroke();
          }
        }

        const sheetUrl = sheetCanvas.toDataURL('image/jpeg', 0.96);
        const link = document.createElement('a');
        link.href = sheetUrl;
        link.download = `sweeto-passport-sheet-${printSheet}-${cols * rows}x-${activeFormat.mmW}x${activeFormat.mmH}mm.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Exact millimeter vector PDF via pdf-lib (1 mm = 72 / 25.4 pt)
        const mmToPt = 72 / 25.4;
        const pageW = sheetMmW * mmToPt;
        const pageH = sheetMmH * mmToPt;
        const photoW = activeFormat.mmW * mmToPt;
        const photoH = activeFormat.mmH * mmToPt;
        const gapPt = gapMm * mmToPt;

        const totalGridW = cols * photoW + (cols - 1) * gapPt;
        const totalGridH = rows * photoH + (rows - 1) * gapPt;
        const startX = (pageW - totalGridW) / 2;
        const startY = (pageH - totalGridH) / 2;

        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([pageW, pageH]);
        const jpegBytes = await fetch(photoDataUrl).then((r) => r.arrayBuffer());
        const embedded = await pdfDoc.embedJpg(jpegBytes);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = startX + c * (photoW + gapPt);
            const y = startY + r * (photoH + gapPt);
            page.drawImage(embedded, { x, y, width: photoW, height: photoH });
            page.drawRectangle({
              x,
              y,
              width: photoW,
              height: photoH,
              borderColor: rgb(0.65, 0.7, 0.78),
              borderWidth: 0.4,
            });
          }
        }

        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `sweeto-passport-sheet-${printSheet}-${cols * rows}x-${activeFormat.mmW}x${activeFormat.mmH}mm.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      }
    } catch {
      setError(
        isFr
          ? 'Impossible de générer la planche photo pour le moment.'
          : 'Could not generate the printable photo sheet right now.'
      );
    } finally {
      setSheetBusy(false);
    }
  };

  const handleApply = () => {
    const dataUrl = exportRenderedDataUrl(
      Math.min(720, activeFormat.pxW),
      Math.min(720, activeFormat.pxH),
      backdropColor === 'transparent' ? 'image/png' : 'image/jpeg',
      0.92
    );
    if (!dataUrl) return;
    onApplyToCv(dataUrl, shape);
    setApplied(true);
    setTimeout(() => {
      onClose();
    }, 450);
  };

  const handleAICheck = async () => {
    const scale = Math.min(1, 560 / Math.max(activeFormat.pxW, activeFormat.pxH));
    const dataUrl = exportRenderedDataUrl(
      Math.round(activeFormat.pxW * scale),
      Math.round(activeFormat.pxH * scale),
      'image/jpeg',
      0.9
    );
    if (!dataUrl) return;
    setReviewLoading(true);
    setError(null);
    try {
      const base64Data = dataUrl.split(',')[1] || '';
      const result = await reviewHeadshotWithAI({
        mimeType: 'image/jpeg',
        base64Data,
        locale,
        mode: activeFormat.isPassport ? 'passport' : 'cv',
        formatLabel: isFr ? activeFormat.labelFr : activeFormat.labelEn,
      });
      setReview(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Analyse indisponible pour le moment.'
          : 'Photo check is temporarily unavailable.'
      );
    } finally {
      setReviewLoading(false);
    }
  };

  const maskClass =
    !activeFormat.isPassport && shape === 'circle'
      ? 'rounded-full'
      : !activeFormat.isPassport && shape === 'rounded'
      ? 'rounded-2xl'
      : 'rounded-md';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Headshot & Passport Photo Studio"
      className="fixed inset-0 z-50 bg-[#06132E]/60 backdrop-blur-xs text-[#0F244D] [color-scheme:light] flex items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full h-full sm:h-auto max-w-5xl sm:max-h-[94vh] bg-white rounded-none sm:rounded-3xl border-0 sm:border border-slate-200/90 shadow-[0_32px_80px_-20px_rgba(6,19,46,0.48)] flex flex-col overflow-hidden">
        {/* Bold Editorial Studio Header */}
        <div className="px-3 sm:px-6 py-3 sm:py-4 border-b border-slate-200/80 bg-gradient-to-r from-[#071738] via-[#0B2351] to-[#123B8A] text-white flex items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <ScanFace className="w-4 h-4 sm:w-5 sm:h-5 text-sky-200" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-serif text-sm sm:text-lg font-extrabold tracking-tight truncate">
                  <span className="sm:hidden">{isFr ? 'Photo Passeport & ID' : 'Passport & ID Studio'}</span>
                  <span className="hidden sm:inline">
                    {isFr ? 'Headshot Pro & Photo Passeport' : 'Headshot Pro & Passport Studio'}
                  </span>
                </h2>
                <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-mono font-bold text-sky-200">
                  300 DPI · ICAO
                </span>
              </div>
              <p className="text-xs text-blue-100/85 truncate hidden sm:block">
                {isFr
                  ? 'Formats passeport officiels, détourage du fond, guide biométrique, retouche lumière et planches prêtes à imprimer.'
                  : 'Official passport sizes, background cutout & replacement, biometric guide, studio relighting, and printable sheets.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Studio Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-[1.08fr_380px] divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
          {/* LEFT: Interactive Canvas Stage + Webcam + Biometric Overlay + AI Compliance */}
          <div className="p-3.5 sm:p-6 bg-gradient-to-b from-[#F4F8FF] to-[#EEF3FB] flex flex-col items-center justify-start gap-3.5 sm:gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Quick Mode Strip (Biometric Guide + Compare + Spec Pill) */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200/90 text-[11px] font-bold text-[#071738] shadow-2xs">
                <span className="text-blue-600">{isFr ? activeFormat.labelFr : activeFormat.labelEn}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-mono text-slate-500">
                  {activeFormat.pxW}×{activeFormat.pxH}px
                </span>
              </div>

              {imageReady && !cameraOpen && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowBiometricGuide((v) => !v)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                      showBiometricGuide
                        ? 'bg-[#071738] text-white border-[#071738]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <ScanFace className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Guide biométrique' : 'Biometric guide'}</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setCompareOriginal(true)}
                    onPointerUp={() => setCompareOriginal(false)}
                    onPointerLeave={() => setCompareOriginal(false)}
                    onClick={() => setCompareOriginal((v) => !v)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                      compareOriginal
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{compareOriginal ? (isFr ? 'Original' : 'Original') : isFr ? 'Avant / Après' : 'Before / After'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Live Webcam View OR Interactive Photo Canvas OR Upload Prompt */}
            {cameraOpen ? (
              <div className="flex flex-col items-center gap-4 w-full">
                <div className="relative p-3 bg-white rounded-3xl border border-slate-200 shadow-lg">
                  <div
                    style={{ width: previewDims.w, height: previewDims.h }}
                    className="relative rounded-xl overflow-hidden bg-slate-900"
                  >
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />
                    {/* Biometric Oval Guide on Live Camera */}
                    <svg
                      viewBox="0 0 200 257"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                    >
                      <line x1="100" y1="0" x2="100" y2="257" stroke="#38BDF8" strokeOpacity="0.65" strokeDasharray="4 4" strokeWidth="1" />
                      <line x1="0" y1="28" x2="200" y2="28" stroke="#34D399" strokeOpacity="0.85" strokeDasharray="4 3" strokeWidth="1.2" />
                      <line x1="0" y1="112" x2="200" y2="112" stroke="#38BDF8" strokeOpacity="0.85" strokeWidth="1.2" />
                      <line x1="0" y1="208" x2="200" y2="208" stroke="#34D399" strokeOpacity="0.85" strokeDasharray="4 3" strokeWidth="1.2" />
                      <ellipse cx="100" cy="118" rx="54" ry="74" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeDasharray="5 4" strokeWidth="1.5" />
                    </svg>
                    {cameraCountdown !== null && (
                      <div className="absolute inset-0 bg-[#06132E]/45 flex items-center justify-center">
                        <span className="font-mono text-6xl font-black text-white drop-shadow-lg">
                          {cameraCountdown}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={captureFromCamera}
                    className="h-10 px-5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-md"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{isFr ? 'Capturer maintenant' : 'Capture now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={startCountdownCapture}
                    disabled={cameraCountdown !== null}
                    className="h-10 px-4 rounded-full bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <span>{isFr ? 'Retardateur 3s' : '3s Timer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="h-10 px-4 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                  >
                    {isFr ? 'Annuler' : 'Cancel'}
                  </button>
                </div>
              </div>
            ) : imageReady ? (
              <div className="flex flex-col items-center gap-4 w-full">
                {/* Framed Canvas + Biometric Guide Overlay */}
                <div className="relative p-3.5 bg-white rounded-3xl border border-slate-200/90 shadow-[0_18px_46px_-18px_rgba(7,23,56,0.22)]">
                  <div
                    style={{ width: previewDims.w, height: previewDims.h }}
                    className={`relative ${maskClass} overflow-hidden border border-slate-200 select-none`}
                  >
                    <canvas
                      ref={canvasRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      style={{ width: previewDims.w, height: previewDims.h }}
                      className={`block touch-none ${
                        compareOriginal
                          ? 'cursor-default'
                          : dragging
                          ? 'cursor-grabbing'
                          : 'cursor-grab'
                      }`}
                    />

                    {/* Official ICAO Biometric Alignment Guide Overlay (preview-only) */}
                    {showBiometricGuide && !compareOriginal && (
                      <div className="pointer-events-none absolute inset-0">
                        <svg
                          viewBox="0 0 200 257"
                          preserveAspectRatio="none"
                          className="w-full h-full"
                        >
                          {/* Subtle outer safe zone */}
                          <rect
                            x="0"
                            y="98"
                            width="200"
                            height="26"
                            fill="#0284C7"
                            fillOpacity="0.1"
                          />
                          {/* Center vertical line */}
                          <line
                            x1="100"
                            y1="0"
                            x2="100"
                            y2="257"
                            stroke="#0284C7"
                            strokeOpacity="0.55"
                            strokeDasharray="4 4"
                            strokeWidth="1"
                          />
                          {/* Top of head (crown) line ~11% */}
                          <line
                            x1="0"
                            y1="28"
                            x2="200"
                            y2="28"
                            stroke="#059669"
                            strokeOpacity="0.85"
                            strokeDasharray="4 3"
                            strokeWidth="1.2"
                          />
                          {/* Eye line ~43% */}
                          <line
                            x1="0"
                            y1="111"
                            x2="200"
                            y2="111"
                            stroke="#0284C7"
                            strokeOpacity="0.85"
                            strokeWidth="1.2"
                          />
                          {/* Chin line ~81% */}
                          <line
                            x1="0"
                            y1="208"
                            x2="200"
                            y2="208"
                            stroke="#059669"
                            strokeOpacity="0.85"
                            strokeDasharray="4 3"
                            strokeWidth="1.2"
                          />
                          {/* Biometric head oval */}
                          <ellipse
                            cx="100"
                            cy="118"
                            rx="55"
                            ry="74"
                            fill="none"
                            stroke="#0284C7"
                            strokeOpacity="0.72"
                            strokeDasharray="5 4"
                            strokeWidth="1.4"
                          />
                        </svg>
                        <span className="absolute top-[7%] right-2 px-1.5 py-0.5 rounded bg-emerald-600/85 text-[9px] font-bold text-white">
                          {isFr ? 'Sommet tête' : 'Head crown'}
                        </span>
                        <span className="absolute top-[40%] right-2 px-1.5 py-0.5 rounded bg-sky-600/85 text-[9px] font-bold text-white">
                          {isFr ? 'Ligne yeux' : 'Eye line'}
                        </span>
                        <span className="absolute top-[78%] right-2 px-1.5 py-0.5 rounded bg-emerald-600/85 text-[9px] font-bold text-white">
                          {isFr ? 'Menton' : 'Chin'}
                        </span>
                      </div>
                    )}

                    {compareOriginal && (
                      <span className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#071738]/85 text-[10px] font-bold text-white">
                        {isFr ? 'Photo originale' : 'Original photo'}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-[11px] font-medium text-slate-500 text-center">
                  {isFr
                    ? 'Glissez la photo pour centrer · Molette pour zoomer (60 % – 240 %)'
                    : 'Drag photo directly to pan · Scroll to zoom (60% – 240%)'}
                </p>

                {/* CV Shape switcher (shown for CV 1:1 format) */}
                {!activeFormat.isPassport && (
                  <div className="flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200/90 shadow-2xs">
                    {(
                      [
                        { id: 'circle', label: isFr ? 'Cercle' : 'Circle' },
                        { id: 'rounded', label: isFr ? 'Arrondi' : 'Rounded' },
                        { id: 'square', label: isFr ? 'Carré' : 'Square' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setShape(item.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                          shape === item.id
                            ? 'bg-[#071738] text-white'
                            : 'text-slate-600 hover:text-blue-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Action Row: Change photo · Webcam · AI Passport / Quality Check */}
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 px-3.5 rounded-full border border-slate-200/90 bg-white hover:border-blue-300 hover:bg-blue-50/60 text-xs font-bold text-[#071738] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isFr ? 'Changer la photo' : 'Change photo'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={startCamera}
                    className="h-9 px-3.5 rounded-full border border-slate-200/90 bg-white hover:border-blue-300 hover:bg-blue-50/60 text-xs font-bold text-[#071738] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isFr ? 'Caméra' : 'Camera'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAICheck}
                    disabled={reviewLoading}
                    className="h-9 px-4 rounded-full bg-blue-50 border border-blue-200 hover:bg-blue-100 text-xs font-bold text-blue-700 inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
                  >
                    {reviewLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {reviewLoading
                        ? isFr
                          ? 'Vérification...'
                          : 'Checking...'
                        : activeFormat.isPassport
                        ? isFr
                          ? 'Vérifier conformité passeport IA'
                          : 'AI Passport Compliance Check'
                        : isFr
                        ? 'Avis qualité IA'
                        : 'AI photo check'}
                    </span>
                  </button>
                </div>

                {/* AI Compliance & Quality Card */}
                {review && (
                  <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 text-left shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        <span>
                          {activeFormat.isPassport
                            ? isFr
                              ? 'Conformité photo passeport'
                              : 'Passport photo compliance'
                            : isFr
                            ? 'Évaluation portrait CV'
                            : 'CV portrait readiness'}
                        </span>
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-extrabold tabular-nums ${
                          review.score >= 80
                            ? 'bg-emerald-50 text-emerald-700'
                            : review.score >= 60
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {review.score}/100
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{review.verdict}</p>

                    {review.checks && review.checks.length > 0 && (
                      <div className="grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-100">
                        {review.checks.map((chk, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2 text-[11.5px] leading-snug"
                          >
                            {chk.pass ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <span className="font-bold text-[#071738]">{chk.label}: </span>
                              <span className="text-slate-600">{chk.note}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {review.tips.length > 0 && (
                      <ul className="space-y-1 pt-2 border-t border-slate-100">
                        {review.tips.map((tip, i) => (
                          <li key={i} className="text-[11.5px] text-slate-600">
                            · {tip}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full max-w-sm bg-white rounded-3xl border-2 border-dashed border-blue-200 p-8 text-center space-y-4 my-auto shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-[#071738] text-white mx-auto flex items-center justify-center shadow-lg">
                  <Camera className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <p className="font-serif text-lg font-extrabold text-[#071738]">
                    {isFr ? 'Importez ou prenez une photo' : 'Upload or capture your photo'}
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {isFr
                      ? 'Formats passeport 35×45 mm, visa 2×2", détourage du fond blanc/bleu et planche prête à imprimer.'
                      : 'Official 35×45 mm & 2×2" passport formats, white/blue backdrop replacement, and printable sheets.'}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-10 px-5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-md transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isFr ? 'Choisir une photo' : 'Upload a photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="h-10 px-4 rounded-full bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Video className="w-4 h-4" />
                    <span>{isFr ? 'Caméra' : 'Use camera'}</span>
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 max-w-md text-center font-medium">
                {error}
              </p>
            )}
          </div>

          {/* RIGHT: Tabbed Studio Controls (Format & Fond · Lumière & Retouche · Export & Planche) */}
          <div className="bg-white flex flex-col min-h-0">
            {/* Control Panel Tabs */}
            <div className="px-4 pt-4 pb-3 border-b border-slate-100 shrink-0">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-100/90 border border-slate-200/70">
                {(
                  [
                    { id: 'format', icon: Crop, label: isFr ? 'Format' : 'Size & BG' },
                    { id: 'retouch', icon: SlidersHorizontal, label: isFr ? 'Lumière' : 'Retouch' },
                    { id: 'export', icon: Printer, label: isFr ? 'Planche' : 'Print & HD' },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-2 px-2 rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                        active
                          ? 'bg-[#071738] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#071738]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Tab Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* TAB 1: FORMAT, BACKGROUND CUTOUT & FRAMING */}
              {activeTab === 'format' && (
                <>
                  {/* Official Passport & CV Size Presets */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold text-[#071738]">
                        {isFr ? 'Format officiel (300 DPI)' : 'Official size preset (300 DPI)'}
                      </span>
                      <button
                        type="button"
                        onClick={resetAdjustments}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{isFr ? 'Réinitialiser' : 'Reset'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {PHOTO_FORMATS.map((fmt) => {
                        const active = fmt.id === formatId;
                        return (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => selectPhotoFormat(fmt)}
                            className={`px-3 py-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                              active
                                ? 'border-blue-600 bg-blue-50/90 text-[#071738] shadow-2xs'
                                : 'border-slate-200 hover:border-blue-300 text-slate-700'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">
                                {isFr ? fmt.labelFr : fmt.labelEn}
                              </div>
                              <div className="text-[10.5px] text-slate-500 truncate">
                                {isFr ? fmt.subFr : fmt.subEn}
                              </div>
                            </div>
                            <span className="font-mono text-[10px] font-bold text-blue-700 shrink-0">
                              {fmt.pxW}×{fmt.pxH}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Smart Background Cutout & Official Backdrop Color */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                        <Eraser className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Arrière-plan passeport' : 'Passport background'}</span>
                      </span>
                      <button
                        type="button"
                        disabled={!imageReady}
                        onClick={() => setRemoveBg((v) => !v)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all disabled:opacity-50 ${
                          removeBg
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        {removeBg
                          ? isFr
                            ? 'Fond détouré ✓'
                            : 'BG Removed ✓'
                          : isFr
                          ? 'Détourer le fond'
                          : 'Remove BG'}
                      </button>
                    </div>

                    {removeBg && (
                      <div className="p-3 rounded-2xl bg-[#F5F8FF] border border-blue-100 space-y-2.5">
                        <label className="block space-y-1">
                          <span className="flex justify-between text-[11px] font-medium text-slate-600">
                            <span>{isFr ? 'Sensibilité détourage' : 'Cutout sensitivity'}</span>
                            <span className="font-mono tabular-nums">{bgSensitivity}</span>
                          </span>
                          <input
                            type="range"
                            min={12}
                            max={62}
                            step={1}
                            value={bgSensitivity}
                            onChange={(e) => setBgSensitivity(Number(e.target.value))}
                            className="w-full accent-blue-600"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="flex justify-between text-[11px] font-medium text-slate-600">
                            <span>{isFr ? 'Douceur des contours' : 'Edge softness'}</span>
                            <span className="font-mono tabular-nums">{bgFeather}px</span>
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={4}
                            step={1}
                            value={bgFeather}
                            onChange={(e) => setBgFeather(Number(e.target.value))}
                            className="w-full accent-blue-600"
                          />
                        </label>
                      </div>
                    )}

                    {/* Backdrop Swatches */}
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 mb-2">
                        {isFr
                          ? 'Couleur de fond officielle (détourage & marges)'
                          : 'Official backdrop color (cutout & margins)'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {BACKDROP_SWATCHES.map((swatch) => {
                          const active = backdropColor === swatch.color;
                          const isTrans = swatch.color === 'transparent';
                          return (
                            <button
                              key={swatch.id}
                              type="button"
                              onClick={() => {
                                setBackdropColor(swatch.color);
                                if (isTrans) {
                                  setRemoveBg(true);
                                  setExportFormat('png');
                                }
                              }}
                              title={isFr ? swatch.labelFr : swatch.labelEn}
                              aria-label={isFr ? swatch.labelFr : swatch.labelEn}
                              style={
                                isTrans
                                  ? {
                                      backgroundImage:
                                        'linear-gradient(45deg,#cbd5e1 25%,transparent 25%),linear-gradient(-45deg,#cbd5e1 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#cbd5e1 75%),linear-gradient(-45deg,transparent 75%,#cbd5e1 75%)',
                                      backgroundSize: '8px 8px',
                                      backgroundPosition: '0 0,0 4px,4px -4px,-4px 0',
                                    }
                                  : { backgroundColor: swatch.color }
                              }
                              className={`w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center transition-transform ${
                                active
                                  ? 'ring-2 ring-offset-2 ring-blue-600 scale-110'
                                  : 'hover:scale-105'
                              }`}
                            >
                              {active && (
                                <Check
                                  className={`w-3.5 h-3.5 stroke-[3] ${
                                    ['#FFFFFF', '#F1F4F8', '#DDE4EE', 'transparent'].includes(
                                      swatch.color
                                    )
                                      ? 'text-[#071738]'
                                      : 'text-white'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Geometry: Zoom (60%–240%), Straighten, Rotate 90°, Flip, X/Y */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#071738]">
                        {isFr ? 'Cadrage & alignement' : 'Framing & alignment'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setRotateQuarter((q) => (q + 270) % 360)}
                          title={isFr ? 'Pivoter -90°' : 'Rotate 90° left'}
                          className="w-7 h-7 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700 flex items-center justify-center"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRotateQuarter((q) => (q + 90) % 360)}
                          title={isFr ? 'Pivoter +90°' : 'Rotate 90° right'}
                          className="w-7 h-7 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700 flex items-center justify-center"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFlipH((f) => !f)}
                          title={isFr ? 'Miroir horizontal' : 'Flip horizontal'}
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center ${
                            flipH
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 hover:border-blue-300 text-slate-700'
                          }`}
                        >
                          <FlipHorizontal2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Zoom (dézoomer pour l’espace tête)' : 'Zoom (zoom out for headroom)'}</span>
                        <span className="font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
                      </span>
                      <input
                        type="range"
                        min={0.6}
                        max={2.4}
                        step={0.02}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Redresser / Inclinaison' : 'Straighten / Tilt'}</span>
                        <span className="font-mono tabular-nums">{tiltDeg > 0 ? `+${tiltDeg}°` : `${tiltDeg}°`}</span>
                      </span>
                      <input
                        type="range"
                        min={-15}
                        max={15}
                        step={0.5}
                        value={tiltDeg}
                        onChange={(e) => setTiltDeg(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11px] text-slate-600">
                          <span>{isFr ? 'Vertical' : 'Vertical'}</span>
                          <span className="font-mono tabular-nums">{offsetY}</span>
                        </span>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          step={1}
                          value={offsetY}
                          onChange={(e) => setOffsetY(Number(e.target.value))}
                          className="w-full accent-blue-600"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11px] text-slate-600">
                          <span>{isFr ? 'Horizontal' : 'Horizontal'}</span>
                          <span className="font-mono tabular-nums">{offsetX}</span>
                        </span>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          step={1}
                          value={offsetX}
                          onChange={(e) => setOffsetX(Number(e.target.value))}
                          className="w-full accent-blue-600"
                        />
                      </label>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: STUDIO PRESETS & PASSPORT-SAFE RETOUCHING */}
              {activeTab === 'retouch' && (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-extrabold text-[#071738]">
                        {isFr ? 'Styles studio & passeport' : 'Studio & passport presets'}
                      </span>
                      <button
                        type="button"
                        onClick={resetAdjustments}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{isFr ? 'Réinitialiser' : 'Reset'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {STUDIO_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className={`px-3 py-2 rounded-xl border text-left text-xs font-bold transition-all ${
                            presetId === preset.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-700 hover:border-blue-300'
                          }`}
                        >
                          {isFr ? preset.labelFr : preset.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <span className="block text-xs font-extrabold text-[#071738]">
                      {isFr ? 'Lumière, ombres & netteté' : 'Lighting, shadows & clarity'}
                    </span>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Luminosité' : 'Brightness'}</span>
                        <span className="font-mono tabular-nums">{brightness}%</span>
                      </span>
                      <input
                        type="range"
                        min={80}
                        max={130}
                        step={1}
                        value={brightness}
                        onChange={(e) => setBrightness(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Éclaircir les ombres (visage)' : 'Shadow lift (even face light)'}</span>
                        <span className="font-mono tabular-nums">{shadowLift}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        step={1}
                        value={shadowLift}
                        onChange={(e) => setShadowLift(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Contraste' : 'Contrast'}</span>
                        <span className="font-mono tabular-nums">{contrast}%</span>
                      </span>
                      <input
                        type="range"
                        min={80}
                        max={135}
                        step={1}
                        value={contrast}
                        onChange={(e) => setContrast(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Balance blancs / Température' : 'White balance / Temperature'}</span>
                        <span className="font-mono tabular-nums">
                          {temperature > 0 ? `+${temperature}` : temperature}
                        </span>
                      </span>
                      <input
                        type="range"
                        min={-25}
                        max={25}
                        step={1}
                        value={temperature}
                        onChange={(e) => setTemperature(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Saturation' : 'Saturation'}</span>
                        <span className="font-mono tabular-nums">{saturate}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={140}
                        step={1}
                        value={saturate}
                        onChange={(e) => setSaturate(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Netteté (détails visage)' : 'Sharpness / Clarity'}</span>
                        <span className="font-mono tabular-nums">{sharpness}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={80}
                        step={2}
                        value={sharpness}
                        onChange={(e) => setSharpness(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Vignettage studio' : 'Studio vignette'}</span>
                        <span className="font-mono tabular-nums">{vignette}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={50}
                        step={1}
                        value={vignette}
                        onChange={(e) => setVignette(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                      {activeFormat.isPassport && vignette > 0 && (
                        <span className="block text-[10.5px] text-amber-600 font-medium">
                          {isFr
                            ? 'Conseil passeport : gardez le vignettage à 0 % pour les pièces officielles.'
                            : 'Passport tip: keep vignette at 0% for official government IDs.'}
                        </span>
                      )}
                    </label>
                  </div>
                </>
              )}

              {/* TAB 3: DIGITAL EXPORT & PRINTABLE MULTI-PHOTO SHEETS */}
              {activeTab === 'export' && (
                <>
                  {/* Single Digital Photo Export */}
                  <div className="p-4 rounded-2xl bg-[#F5F8FF] border border-blue-100 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Photo numérique (portails)' : 'Single digital photo'}</span>
                      </span>
                      {estimatedKb !== null && (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 font-mono text-[10.5px] font-bold text-blue-700">
                          ~{estimatedKb} {isFr ? 'Ko' : 'KB'}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setExportFormat('jpeg')}
                        className={`py-2 rounded-xl border text-xs font-bold transition-colors ${
                          exportFormat === 'jpeg'
                            ? 'border-blue-600 bg-white text-blue-700 shadow-2xs'
                            : 'border-slate-200 bg-white/60 text-slate-600'
                        }`}
                      >
                        JPG (300 DPI)
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportFormat('png')}
                        className={`py-2 rounded-xl border text-xs font-bold transition-colors ${
                          exportFormat === 'png'
                            ? 'border-blue-600 bg-white text-blue-700 shadow-2xs'
                            : 'border-slate-200 bg-white/60 text-slate-600'
                        }`}
                      >
                        PNG ({isFr ? 'Sans perte' : 'Lossless'})
                      </button>
                    </div>

                    {exportFormat === 'jpeg' && (
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11px] text-slate-600">
                          <span>{isFr ? 'Qualité JPG' : 'JPG quality'}</span>
                          <span className="font-mono tabular-nums">{jpegQuality}%</span>
                        </span>
                        <input
                          type="range"
                          min={60}
                          max={98}
                          step={2}
                          value={jpegQuality}
                          onChange={(e) => setJpegQuality(Number(e.target.value))}
                          className="w-full accent-blue-600"
                        />
                      </label>
                    )}

                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!imageReady}
                        onClick={() => handleDownloadSingle(false)}
                        className="w-full h-10 px-4 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {isFr
                            ? `Télécharger (${activeFormat.pxW}×${activeFormat.pxH}px)`
                            : `Download (${activeFormat.pxW}×${activeFormat.pxH}px)`}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={!imageReady}
                        onClick={() => void handleSharePhotoToWhatsApp()}
                        className="w-full h-10 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Partager sur WhatsApp (Image HD)' : 'Share to WhatsApp (HD Image)'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!imageReady}
                        onClick={() => handleDownloadSingle(true)}
                        className="w-full h-9 px-3 rounded-full bg-white border border-blue-200 hover:bg-blue-50 disabled:opacity-50 text-blue-700 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          {isFr
                            ? 'JPG optimisé < 240 Ko (portails Visa/ANTS)'
                            : 'Optimized JPG < 240 KB (Visa / Portal)'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Printable Multi-Photo Sheet Generator */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200/90 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                        <Grid2x2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Planche prête à imprimer' : 'Printable photo sheet'}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[10.5px] font-bold">
                        {sheetLayout.total} {isFr ? 'photos' : 'photos'}
                      </span>
                    </div>

                    <p className="text-[11.5px] text-slate-500 leading-relaxed">
                      {isFr
                        ? `Dimensions exactes (${activeFormat.mmW}×${activeFormat.mmH} mm) avec repères de découpe, prêt pour borne photo ou imprimante.`
                        : `Exact physical scale (${activeFormat.mmW}×${activeFormat.mmH} mm) with crop marks, ready for photo kiosks or home print.`}
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPrintSheet('4x6')}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          printSheet === '4x6'
                            ? 'border-blue-600 bg-blue-50 text-[#071738]'
                            : 'border-slate-200 text-slate-600 hover:border-blue-300'
                        }`}
                      >
                        <div className="text-xs font-bold">10 × 15 cm</div>
                        <div className="text-[10.5px] text-slate-500">4 × 6 in (Kiosk)</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintSheet('a4')}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          printSheet === 'a4'
                            ? 'border-blue-600 bg-blue-50 text-[#071738]'
                            : 'border-slate-200 text-slate-600 hover:border-blue-300'
                        }`}
                      >
                        <div className="text-xs font-bold">Format A4</div>
                        <div className="text-[10.5px] text-slate-500">210 × 297 mm</div>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!imageReady || sheetBusy}
                        onClick={() => handleDownloadPrintSheet('pdf')}
                        className="h-10 px-3 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        {sheetBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Printer className="w-3.5 h-3.5" />
                        )}
                        <span>{isFr ? 'Planche PDF' : 'Sheet PDF'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!imageReady || sheetBusy}
                        onClick={() => handleDownloadPrintSheet('jpg')}
                        className="h-10 px-3 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-50 text-[#071738] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Planche JPG' : 'Sheet JPG'}</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Persistent Bottom Primary Actions */}
            <div className="p-4 border-t border-slate-200/80 bg-[#FAFBFD] space-y-2 shrink-0">
              <button
                type="button"
                disabled={!imageReady}
                onClick={handleApply}
                className="w-full h-10 px-4 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all"
              >
                {applied ? <Check className="w-4 h-4" /> : null}
                <span>
                  {applied
                    ? isFr
                      ? 'Photo appliquée au CV'
                      : 'Applied to your CV'
                    : isFr
                    ? 'Appliquer à mon CV'
                    : 'Apply to my CV'}
                </span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!imageReady}
                  onClick={() => handleDownloadSingle(false)}
                  className="h-9 px-3 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-50 text-xs font-bold text-[#071738] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isFr ? 'Télécharger HD' : 'Download HD'}</span>
                </button>
                <button
                  type="button"
                  disabled={!imageReady || sheetBusy}
                  onClick={() => handleDownloadPrintSheet('pdf')}
                  className="h-9 px-3 rounded-full border border-blue-200 bg-blue-50/70 hover:bg-blue-100 disabled:opacity-50 text-xs font-bold text-blue-700 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isFr ? `Planche (${sheetLayout.total}×)` : `Print (${sheetLayout.total}×)`}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
