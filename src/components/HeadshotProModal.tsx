import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Brush,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Frame,
  Grid2x2,
  Grid3x3,
  Highlighter,
  Image as ImageIcon,
  Layers,
  Loader2,
  Move,
  Palette,
  PenLine,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  ScanFace,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Stamp,
  Trash2,
  Type,
  Undo2,
  Upload,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import { PDFDocument, rgb } from 'pdf-lib';
import { UILocale } from '../types/cv';
import { AIHeadshotReviewResult, reviewHeadshotWithAI } from '../utils/aiClient';
import { shareRealFile } from '../utils/shareDocument';
import {
  ALL_STUDIO_FORMATS,
  applyPixelRetouch,
  BACKDROP_SWATCHES,
  blendAdjustments,
  buildCutoutCanvas,
  computeAutoEnhanceAdjustments,
  DEFAULT_FRAME,
  DrawStroke,
  fillBackdrop,
  FILTER_PRESETS,
  FilterPreset,
  FilterPresetId,
  FrameConfig,
  FULL_PHOTO_FORMATS,
  MaskBrushStroke,
  NEUTRAL_ADJUSTMENTS,
  PASSPORT_FORMATS,
  PhotoAdjustments,
  PhotoFormatConfig,
  PhotoFormatId,
  renderDrawStrokes,
  renderFrameBorder,
  renderOverlays,
  resolveOutputDimensions,
  ShapeOverlayLayer,
  StudioMode,
  TextOverlayLayer,
} from '../utils/photoStudioEngine';

interface HeadshotProModalProps {
  locale: UILocale;
  initialPhotoUrl?: string;
  onClose: () => void;
  onApplyToCv: (dataUrl: string, shape: 'circle' | 'rounded' | 'square') => void;
}

type ToolPanelId = 'crop' | 'backdrop' | 'filters' | 'adjust' | 'draw' | 'overlays' | 'export';
type CanvasPointerTool = 'pan' | 'mask-erase' | 'mask-restore' | 'pen' | 'highlighter' | 'mosaic';
type PrintSheetId = '4x6' | '5x7' | 'a4';
type ExportMimeType = 'jpeg' | 'png' | 'webp';

interface HistorySnapshot {
  formatId: PhotoFormatId;
  zoom: number;
  offsetX: number;
  offsetY: number;
  tiltDeg: number;
  rotateQuarter: number;
  flipH: boolean;
  flipV: boolean;
  removeBg: boolean;
  bgSensitivity: number;
  bgFeather: number;
  bgBlur: number;
  backdropColor: string;
  adjustments: PhotoAdjustments;
  filterId: FilterPresetId;
  filterStrength: number;
  strokes: DrawStroke[];
  maskStrokes: MaskBrushStroke[];
  texts: TextOverlayLayer[];
  shapes: ShapeOverlayLayer[];
  frame: FrameConfig;
}

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const DRAW_COLORS = ['#092D64', '#2463EB', '#EF4444', '#10B981', '#F59E0B', '#FFFFFF', '#000000'];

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

  // Webcam refs & state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraCountdown, setCameraCountdown] = useState<number | null>(null);

  // Core studio mode & tool selection
  const [studioMode, setStudioMode] = useState<StudioMode>(initialPhotoUrl ? 'passport' : 'photo');
  const [activeTool, setActiveTool] = useState<ToolPanelId>('crop');
  const [pointerTool, setPointerTool] = useState<CanvasPointerTool>('pan');

  // Source image state
  const [sourceUrl, setSourceUrl] = useState<string>(initialPhotoUrl || '');
  const [imageReady, setImageReady] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1200, h: 900 });
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showBiometricGuide, setShowBiometricGuide] = useState(Boolean(initialPhotoUrl));

  // Crop & geometry state
  const [formatId, setFormatId] = useState<PhotoFormatId>(
    initialPhotoUrl ? 'passport_eu' : 'original'
  );
  const [customW, setCustomW] = useState(1200);
  const [customH, setCustomH] = useState(900);
  const [cvShape, setCvShape] = useState<'circle' | 'rounded' | 'square'>('square');
  const [zoom, setZoom] = useState(1.0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [rotateQuarter, setRotateQuarter] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Background, Cutout & Bokeh state
  const [removeBg, setRemoveBg] = useState(false);
  const [bgSensitivity, setBgSensitivity] = useState(20);
  const [bgFeather, setBgFeather] = useState(2);
  const [bgBlur, setBgBlur] = useState(0);
  const [backdropColor, setBackdropColor] = useState<string>('#FFFFFF');
  const [maskBrushSize, setMaskBrushSize] = useState(8);
  const [maskStrokes, setMaskStrokes] = useState<MaskBrushStroke[]>([]);

  // Filters & Light/Color adjustments
  const [filterId, setFilterId] = useState<FilterPresetId>('original');
  const [filterStrength, setFilterStrength] = useState(100);
  const [adjustments, setAdjustments] = useState<PhotoAdjustments>({ ...NEUTRAL_ADJUSTMENTS });

  // Draw & Privacy Blur state
  const [drawColor, setDrawColor] = useState('#2463EB');
  const [drawSize, setDrawSize] = useState(3);
  const [drawOpacity, setDrawOpacity] = useState(1);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);

  // Text, Shapes & Frame Overlays
  const [texts, setTexts] = useState<TextOverlayLayer[]>([]);
  const [shapes, setShapes] = useState<ShapeOverlayLayer[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [frame, setFrame] = useState<FrameConfig>({ ...DEFAULT_FRAME });

  // Undo / Redo history
  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);

  // Export & print sheet options
  const [exportFormat, setExportFormat] = useState<ExportMimeType>('jpeg');
  const [jpegQuality, setJpegQuality] = useState(92);
  const [printSheet, setPrintSheet] = useState<PrintSheetId>('4x6');
  const [sheetBusy, setSheetBusy] = useState(false);
  const [estimatedKb, setEstimatedKb] = useState<number | null>(null);

  // AI review & UI feedback
  const [reviewLoading, setReviewLoading] = useState(false);
  const [review, setReview] = useState<AIHeadshotReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  // Pointer interaction refs
  const pointerStateRef = useRef<{
    active: boolean;
    mode: 'pan' | 'overlay' | 'draw' | 'mask';
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
    overlayId: string | null;
    origOverlayX: number;
    origOverlayY: number;
    activeStrokeId: string | null;
  }>({
    active: false,
    mode: 'pan',
    startX: 0,
    startY: 0,
    origOffsetX: 0,
    origOffsetY: 0,
    overlayId: null,
    origOverlayX: 50,
    origOverlayY: 50,
    activeStrokeId: null,
  });
  const [isDragging, setIsDragging] = useState(false);

  const activeFormat = useMemo(
    () => ALL_STUDIO_FORMATS.find((f) => f.id === formatId) || FULL_PHOTO_FORMATS[0],
    [formatId]
  );

  const outputDims = useMemo(
    () =>
      resolveOutputDimensions(
        activeFormat,
        naturalSize.w,
        naturalSize.h,
        customW,
        customH,
        rotateQuarter
      ),
    [activeFormat, naturalSize, customW, customH, rotateQuarter]
  );

  // Responsive viewport flag so mobile canvas never clips behind header/tool strip
  const [isMobileStage, setIsMobileStage] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  useEffect(() => {
    const onResize = () => setIsMobileStage(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Responsive stage preview dimensions (large on desktop, zero-clip on mobile)
  const previewDims = useMemo(() => {
    const maxW = isMobileStage ? 300 : 540;
    const maxH = isMobileStage ? 235 : 470;
    const aspect = outputDims.pxW / Math.max(1, outputDims.pxH);
    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    return { w: Math.max(140, Math.round(w)), h: Math.max(140, Math.round(h)) };
  }, [outputDims, isMobileStage]);

  const flashStatus = useCallback((msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => {
      setStatusMsg((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  const captureSnapshot = useCallback((): HistorySnapshot => {
    return {
      formatId,
      zoom,
      offsetX,
      offsetY,
      tiltDeg,
      rotateQuarter,
      flipH,
      flipV,
      removeBg,
      bgSensitivity,
      bgFeather,
      bgBlur,
      backdropColor,
      adjustments: { ...adjustments },
      filterId,
      filterStrength,
      strokes: strokes.map((s) => ({ ...s, points: [...s.points] })),
      maskStrokes: maskStrokes.map((m) => ({ ...m, points: [...m.points] })),
      texts: texts.map((t) => ({ ...t })),
      shapes: shapes.map((s) => ({ ...s })),
      frame: { ...frame },
    };
  }, [
    formatId,
    zoom,
    offsetX,
    offsetY,
    tiltDeg,
    rotateQuarter,
    flipH,
    flipV,
    removeBg,
    bgSensitivity,
    bgFeather,
    bgBlur,
    backdropColor,
    adjustments,
    filterId,
    filterStrength,
    strokes,
    maskStrokes,
    texts,
    shapes,
    frame,
  ]);

  const pushHistory = useCallback(() => {
    const snap = captureSnapshot();
    setPast((prev) => [...prev.slice(-24), snap]);
    setFuture([]);
  }, [captureSnapshot]);

  const restoreSnapshot = useCallback((snap: HistorySnapshot) => {
    setFormatId(snap.formatId);
    setZoom(snap.zoom);
    setOffsetX(snap.offsetX);
    setOffsetY(snap.offsetY);
    setTiltDeg(snap.tiltDeg);
    setRotateQuarter(snap.rotateQuarter);
    setFlipH(snap.flipH);
    setFlipV(snap.flipV);
    setRemoveBg(snap.removeBg);
    setBgSensitivity(snap.bgSensitivity);
    setBgFeather(snap.bgFeather);
    setBgBlur(snap.bgBlur);
    setBackdropColor(snap.backdropColor);
    setAdjustments({ ...snap.adjustments });
    setFilterId(snap.filterId);
    setFilterStrength(snap.filterStrength);
    setStrokes(snap.strokes);
    setMaskStrokes(snap.maskStrokes);
    setTexts(snap.texts);
    setShapes(snap.shapes);
    setFrame({ ...snap.frame });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      const current = captureSnapshot();
      setFuture((f) => [current, ...f.slice(0, 24)]);
      restoreSnapshot(target);
      return prev.slice(0, -1);
    });
  }, [captureSnapshot, restoreSnapshot]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[0];
      const current = captureSnapshot();
      setPast((p) => [...p.slice(-24), current]);
      restoreSnapshot(target);
      return prev.slice(1);
    });
  }, [captureSnapshot, restoreSnapshot]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inInput) {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inInput) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Escape' && !inInput) {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, onClose]);

  // Stop webcam cleanly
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

  const switchStudioMode = (nextMode: StudioMode) => {
    setStudioMode(nextMode);
    if (nextMode === 'passport') {
      if (!PASSPORT_FORMATS.some((f) => f.id === formatId)) {
        setFormatId('passport_eu');
      }
      setShowBiometricGuide(true);
      setShowGrid(false);
      setCvShape('square');
      setAdjustments((prev) => ({ ...prev, vignette: 0 }));
      if (backdropColor === 'transparent') setBackdropColor('#FFFFFF');
    } else {
      if (!FULL_PHOTO_FORMATS.some((f) => f.id === formatId)) {
        setFormatId('original');
      }
      setShowBiometricGuide(false);
      setShowGrid(true);
    }
    setPointerTool('pan');
  };

  const selectPhotoFormat = (fmt: PhotoFormatConfig) => {
    pushHistory();
    setFormatId(fmt.id);
    if (fmt.id === 'custom') {
      setCustomW(outputDims.pxW);
      setCustomH(outputDims.pxH);
    }
    if (fmt.isPassport) {
      setStudioMode('passport');
      setCvShape('square');
      setShowBiometricGuide(true);
      setShowGrid(false);
      setAdjustments((prev) => ({ ...prev, vignette: 0 }));
      if (backdropColor === 'transparent') setBackdropColor('#FFFFFF');
    } else if (fmt.id === 'cv_square') {
      setCvShape('circle');
      setShowBiometricGuide(false);
    } else {
      setStudioMode('photo');
      setShowBiometricGuide(false);
    }
  };

  const applyFilterPreset = (preset: FilterPreset, strength = filterStrength) => {
    pushHistory();
    setFilterId(preset.id);
    const blended = blendAdjustments(preset.adjustments, strength);
    if (activeFormat.isPassport && preset.id === 'passport') {
      blended.vignette = 0;
    }
    setAdjustments(blended);
    if (preset.backdrop && studioMode === 'passport') {
      setBackdropColor(preset.backdrop);
    }
  };

  const handleAutoEnhance = () => {
    const img = imageElRef.current;
    if (!img) return;
    pushHistory();
    const enhanced = computeAutoEnhanceAdjustments(img, activeFormat.isPassport);
    setFilterId('natural');
    setFilterStrength(100);
    setAdjustments(enhanced);
    flashStatus(isFr ? 'Auto-amélioration appliquée !' : 'Magic Auto-Enhance applied!');
  };

  const resetAllEdits = () => {
    pushHistory();
    setZoom(1.0);
    setOffsetX(0);
    setOffsetY(0);
    setTiltDeg(0);
    setRotateQuarter(0);
    setFlipH(false);
    setFlipV(false);
    setRemoveBg(false);
    setBgSensitivity(20);
    setBgFeather(2);
    setBgBlur(0);
    setMaskStrokes([]);
    setStrokes([]);
    setTexts([]);
    setShapes([]);
    setSelectedOverlayId(null);
    setFrame({ ...DEFAULT_FRAME });
    setFilterId('original');
    setFilterStrength(100);
    setAdjustments({ ...NEUTRAL_ADJUSTMENTS });
    setPointerTool('pan');
    flashStatus(isFr ? 'Toutes les retouches ont été réinitialisées.' : 'All edits reset to original.');
  };

  // Load source image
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
      setNaturalSize({ w: img.naturalWidth || 1200, h: img.naturalHeight || 900 });
      setCustomW(Math.min(2000, img.naturalWidth || 1200));
      setCustomH(Math.min(2000, img.naturalHeight || 900));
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

  const getCutoutSource = useCallback((): HTMLCanvasElement | null => {
    const img = imageElRef.current;
    if (!img) return null;
    const key = `${sourceUrl.slice(0, 64)}_${bgSensitivity}_${bgFeather}`;
    if (cutoutCacheRef.current?.key === key) {
      return cutoutCacheRef.current.canvas;
    }
    const cutout = buildCutoutCanvas(img, bgSensitivity, bgFeather);
    cutoutCacheRef.current = { key, canvas: cutout };
    return cutout;
  }, [sourceUrl, bgSensitivity, bgFeather]);

  // Master Non-Destructive Multi-Layer Canvas Compositor
  const drawStudioCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement, outW: number, outH: number, isPreview = false) => {
      const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
      const rawImg = imageElRef.current;
      if (!ctx) return;

      targetCanvas.width = outW;
      targetCanvas.height = outH;
      ctx.clearRect(0, 0, outW, outH);

      // Optional rounded-corner clip when Frame radius > 0
      const hasCornerRadius = !compareOriginal && frame.radiusPct > 0;
      if (hasCornerRadius) {
        const rad = (frame.radiusPct / 100) * Math.min(outW, outH);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(0, 0, outW, outH, rad);
        ctx.clip();
      }

      // 1. Background Fill (Solid / Gradient / Transparent Checkerboard)
      fillBackdrop(ctx, outW, outH, compareOriginal ? '#F1F5F9' : backdropColor, isPreview);

      if (!rawImg) {
        if (hasCornerRadius) ctx.restore();
        return;
      }

      const drawTransformed = (
        destCtx: CanvasRenderingContext2D,
        src: HTMLImageElement | HTMLCanvasElement,
        filterStr: string
      ) => {
        const srcW = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
        const srcH = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
        const isQuarter = rotateQuarter % 180 !== 0;
        const effW = isQuarter ? srcH : srcW;
        const effH = isQuarter ? srcW : srcH;

        const baseScale =
          formatId === 'original'
            ? Math.min(outW / effW, outH / effH)
            : Math.max(outW / effW, outH / effH);
        const drawW = srcW * baseScale * (compareOriginal ? 1 : zoom);
        const drawH = srcH * baseScale * (compareOriginal ? 1 : zoom);

        const cx = outW / 2 + (compareOriginal ? 0 : (offsetX / 100) * outW);
        const cy = outH / 2 + (compareOriginal ? 0 : (offsetY / 100) * outH);
        const totalRad = compareOriginal ? 0 : ((rotateQuarter + tiltDeg) * Math.PI) / 180;

        destCtx.save();
        destCtx.translate(cx, cy);
        if (totalRad !== 0) destCtx.rotate(totalRad);
        if (!compareOriginal && (flipH || flipV)) {
          destCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        }
        destCtx.filter = filterStr;
        destCtx.drawImage(src, -drawW / 2, -drawH / 2, drawW, drawH);
        destCtx.restore();
      };

      const cssFilter = compareOriginal
        ? 'none'
        : `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturate}%) hue-rotate(${adjustments.hueRotate}deg) sepia(${adjustments.sepia}%)`;

      const useCutoutLayer = !compareOriginal && (removeBg || maskStrokes.length > 0 || bgBlur > 0);

      // 2. Portrait Bokeh Background Blur (blurred original behind cutout subject)
      if (!compareOriginal && bgBlur > 0) {
        const blurPx = Math.max(1, Math.round((bgBlur / 24) * Math.min(outW, outH) * 0.045));
        drawTransformed(ctx, rawImg, `${cssFilter} blur(${blurPx}px)`);
      }

      // 3. Subject Layer (with optional auto cutout + manual Erase/Restore mask brushes!)
      if (!useCutoutLayer) {
        drawTransformed(ctx, rawImg, cssFilter);
      } else {
        const subjectCanvas = document.createElement('canvas');
        subjectCanvas.width = outW;
        subjectCanvas.height = outH;
        const sCtx = subjectCanvas.getContext('2d');
        if (sCtx) {
          const baseDrawable = removeBg || bgBlur > 0 ? getCutoutSource() || rawImg : rawImg;
          drawTransformed(sCtx, baseDrawable, cssFilter);

          if (maskStrokes.length > 0) {
            const minDim = Math.min(outW, outH);
            // Prepare transformed raw image once if any restore stroke exists
            let rawLayer: HTMLCanvasElement | null = null;
            if (maskStrokes.some((m) => m.mode === 'restore')) {
              rawLayer = document.createElement('canvas');
              rawLayer.width = outW;
              rawLayer.height = outH;
              const rCtx = rawLayer.getContext('2d');
              if (rCtx) drawTransformed(rCtx, rawImg, cssFilter);
            }

            for (const mStroke of maskStrokes) {
              if (mStroke.points.length === 0) continue;
              const radiusPx = Math.max(4, (mStroke.sizePct / 100) * minDim);
              if (mStroke.mode === 'erase') {
                sCtx.save();
                sCtx.globalCompositeOperation = 'destination-out';
                sCtx.lineCap = 'round';
                sCtx.lineJoin = 'round';
                sCtx.strokeStyle = 'rgba(0,0,0,1)';
                sCtx.lineWidth = radiusPx;
                sCtx.beginPath();
                const p0 = mStroke.points[0];
                sCtx.moveTo((p0.xPct / 100) * outW, (p0.yPct / 100) * outH);
                if (mStroke.points.length === 1) {
                  sCtx.lineTo((p0.xPct / 100) * outW + 0.5, (p0.yPct / 100) * outH + 0.5);
                } else {
                  for (let i = 1; i < mStroke.points.length; i++) {
                    sCtx.lineTo((mStroke.points[i].xPct / 100) * outW, (mStroke.points[i].yPct / 100) * outH);
                  }
                }
                sCtx.stroke();
                sCtx.restore();
              } else if (mStroke.mode === 'restore' && rawLayer) {
                // Paint restored pixels from rawLayer along the stroke mask
                const patchCanvas = document.createElement('canvas');
                patchCanvas.width = outW;
                patchCanvas.height = outH;
                const pCtx = patchCanvas.getContext('2d');
                if (pCtx) {
                  pCtx.lineCap = 'round';
                  pCtx.lineJoin = 'round';
                  pCtx.strokeStyle = '#000000';
                  pCtx.lineWidth = radiusPx;
                  pCtx.beginPath();
                  const p0 = mStroke.points[0];
                  pCtx.moveTo((p0.xPct / 100) * outW, (p0.yPct / 100) * outH);
                  if (mStroke.points.length === 1) {
                    pCtx.lineTo((p0.xPct / 100) * outW + 0.5, (p0.yPct / 100) * outH + 0.5);
                  } else {
                    for (let i = 1; i < mStroke.points.length; i++) {
                      pCtx.lineTo((mStroke.points[i].xPct / 100) * outW, (mStroke.points[i].yPct / 100) * outH);
                    }
                  }
                  pCtx.stroke();
                  pCtx.globalCompositeOperation = 'source-in';
                  pCtx.drawImage(rawLayer, 0, 0);
                  sCtx.drawImage(patchCanvas, 0, 0);
                }
              }
            }
          }
          ctx.drawImage(subjectCanvas, 0, 0);
        }
      }

      // 4. Pixel-level Highlights, Shadow Lift, Temperature, Tint, Skin Smoothness & Sharpness
      if (!compareOriginal) {
        applyPixelRetouch(ctx, outW, outH, adjustments);
      }

      // 5. Optional Studio Vignette
      if (!compareOriginal && adjustments.vignette > 0) {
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
        grad.addColorStop(1, `rgba(10, 18, 35, ${(adjustments.vignette / 100) * 0.72})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, outW, outH);
      }

      // 6. Freehand Pen, Highlighter & Privacy Mosaic Strokes
      if (!compareOriginal && strokes.length > 0) {
        renderDrawStrokes(ctx, outW, outH, strokes);
      }

      // 7. Shapes, Badges & Text Overlays
      if (!compareOriginal && (shapes.length > 0 || texts.length > 0)) {
        renderOverlays(ctx, outW, outH, shapes, texts, selectedOverlayId, isPreview);
      }

      // 8. Frame / Border / Polaroid Matte
      if (!compareOriginal) {
        renderFrameBorder(ctx, outW, outH, frame);
      }

      if (hasCornerRadius) {
        ctx.restore();
      }
    },
    [
      backdropColor,
      compareOriginal,
      getCutoutSource,
      rotateQuarter,
      zoom,
      offsetX,
      offsetY,
      tiltDeg,
      flipH,
      flipV,
      formatId,
      removeBg,
      bgBlur,
      maskStrokes,
      adjustments,
      strokes,
      shapes,
      texts,
      selectedOverlayId,
      frame,
    ]
  );

  // Redraw preview canvas whenever any studio state changes
  useEffect(() => {
    if (!canvasRef.current || !imageReady) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1.5);
    drawStudioCanvas(
      canvasRef.current,
      Math.round(previewDims.w * dpr),
      Math.round(previewDims.h * dpr),
      true
    );
  }, [imageReady, drawStudioCanvas, previewDims]);

  // Smooth scroll-wheel zoom on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageReady) return;
    const onWheel = (e: WheelEvent) => {
      if (compareOriginal || pointerTool !== 'pan') return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.06 : -0.06;
      setZoom((prev) => Math.max(0.5, Math.min(3.0, Number((prev + delta).toFixed(2)))));
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [imageReady, compareOriginal, pointerTool]);

  // Keep live KB estimate updated on Export tab
  useEffect(() => {
    if (!imageReady || activeTool !== 'export') return;
    const timer = window.setTimeout(() => {
      const off = document.createElement('canvas');
      drawStudioCanvas(off, outputDims.pxW, outputDims.pxH, false);
      const mime =
        exportFormat === 'png' || backdropColor === 'transparent'
          ? 'image/png'
          : exportFormat === 'webp'
          ? 'image/webp'
          : 'image/jpeg';
      const url = off.toDataURL(mime, jpegQuality / 100);
      const base64Len = (url.split(',')[1] || '').length;
      setEstimatedKb(Math.round((base64Len * 0.75) / 1024));
    }, 150);
    return () => window.clearTimeout(timer);
  }, [imageReady, activeTool, drawStudioCanvas, outputDims, exportFormat, backdropColor, jpegQuality]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp'].includes(file.type)) {
      setError(
        isFr
          ? 'Format non pris en charge. Choisissez une image JPG, PNG ou WebP.'
          : 'Unsupported file type. Please choose a JPG, PNG, or WebP photo.'
      );
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(
        isFr
          ? 'Cette photo dépasse 15 Mo. Choisissez un fichier plus léger.'
          : 'This image is larger than 15 MB. Please choose a smaller file.'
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
        setMaskStrokes([]);
        setStrokes([]);
        setPast([]);
        setFuture([]);
      }
    };
    reader.readAsDataURL(file);
  };

  const getCanvasPct = (e: React.PointerEvent<HTMLCanvasElement>): { xPct: number; yPct: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
    return { xPct, yPct };
  };

  const hitTestOverlay = (xPct: number, yPct: number): { id: string; xPct: number; yPct: number } | null => {
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      if (Math.abs(xPct - t.xPct) <= 18 && Math.abs(yPct - t.yPct) <= 10) {
        return { id: t.id, xPct: t.xPct, yPct: t.yPct };
      }
    }
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i];
      if (Math.abs(xPct - s.xPct) <= s.wPct / 2 + 4 && Math.abs(yPct - s.yPct) <= s.hPct / 2 + 4) {
        return { id: s.id, xPct: s.xPct, yPct: s.yPct };
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageReady || compareOriginal) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPct(e);

    if (pointerTool === 'mask-erase' || pointerTool === 'mask-restore') {
      pushHistory();
      const id = `msk_${Date.now()}`;
      const nextStroke: MaskBrushStroke = {
        id,
        mode: pointerTool === 'mask-erase' ? 'erase' : 'restore',
        sizePct: maskBrushSize,
        points: [pt],
      };
      setMaskStrokes((prev) => [...prev, nextStroke]);
      pointerStateRef.current = {
        active: true,
        mode: 'mask',
        startX: e.clientX,
        startY: e.clientY,
        origOffsetX: offsetX,
        origOffsetY: offsetY,
        overlayId: null,
        origOverlayX: 50,
        origOverlayY: 50,
        activeStrokeId: id,
      };
      setIsDragging(true);
      return;
    }

    if (pointerTool === 'pen' || pointerTool === 'highlighter' || pointerTool === 'mosaic') {
      pushHistory();
      const id = `str_${Date.now()}`;
      const nextStroke: DrawStroke = {
        id,
        tool: pointerTool,
        color: drawColor,
        sizePct: pointerTool === 'mosaic' ? Math.max(4, drawSize * 1.8) : drawSize,
        opacity: drawOpacity,
        points: [pt],
      };
      setStrokes((prev) => [...prev, nextStroke]);
      pointerStateRef.current = {
        active: true,
        mode: 'draw',
        startX: e.clientX,
        startY: e.clientY,
        origOffsetX: offsetX,
        origOffsetY: offsetY,
        overlayId: null,
        origOverlayX: 50,
        origOverlayY: 50,
        activeStrokeId: id,
      };
      setIsDragging(true);
      return;
    }

    // Check if user clicked on a draggable Text or Shape overlay first!
    const hit = hitTestOverlay(pt.xPct, pt.yPct);
    if (hit) {
      pushHistory();
      setSelectedOverlayId(hit.id);
      pointerStateRef.current = {
        active: true,
        mode: 'overlay',
        startX: pt.xPct,
        startY: pt.yPct,
        origOffsetX: offsetX,
        origOffsetY: offsetY,
        overlayId: hit.id,
        origOverlayX: hit.xPct,
        origOverlayY: hit.yPct,
        activeStrokeId: null,
      };
      setIsDragging(true);
      return;
    }

    setSelectedOverlayId(null);
    pointerStateRef.current = {
      active: true,
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: offsetX,
      origOffsetY: offsetY,
      overlayId: null,
      origOverlayX: 50,
      origOverlayY: 50,
      activeStrokeId: null,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = pointerStateRef.current;
    if (!st.active) return;

    if (st.mode === 'mask' && st.activeStrokeId) {
      const pt = getCanvasPct(e);
      setMaskStrokes((prev) =>
        prev.map((s) => (s.id === st.activeStrokeId ? { ...s, points: [...s.points, pt] } : s))
      );
      return;
    }

    if (st.mode === 'draw' && st.activeStrokeId) {
      const pt = getCanvasPct(e);
      setStrokes((prev) =>
        prev.map((s) => (s.id === st.activeStrokeId ? { ...s, points: [...s.points, pt] } : s))
      );
      return;
    }

    if (st.mode === 'overlay' && st.overlayId) {
      const pt = getCanvasPct(e);
      const nx = Math.max(4, Math.min(96, st.origOverlayX + (pt.xPct - st.startX)));
      const ny = Math.max(4, Math.min(96, st.origOverlayY + (pt.yPct - st.startY)));
      setTexts((prev) => prev.map((t) => (t.id === st.overlayId ? { ...t, xPct: nx, yPct: ny } : t)));
      setShapes((prev) => prev.map((s) => (s.id === st.overlayId ? { ...s, xPct: nx, yPct: ny } : s)));
      return;
    }

    const dx = ((e.clientX - st.startX) / previewDims.w) * 100;
    const dy = ((e.clientY - st.startY) / previewDims.h) * 100;
    setOffsetX(Math.max(-60, Math.min(60, Math.round(st.origOffsetX + dx))));
    setOffsetY(Math.max(-60, Math.min(60, Math.round(st.origOffsetY + dy))));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerStateRef.current.active) return;
    pointerStateRef.current.active = false;
    pointerStateRef.current.activeStrokeId = null;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  // Add new overlays
  const handleAddText = () => {
    pushHistory();
    const id = `txt_${Date.now()}`;
    const layer: TextOverlayLayer = {
      id,
      kind: 'text',
      text: isFr ? 'Votre texte ici' : 'Your text here',
      xPct: 50,
      yPct: 80,
      fontSizePct: 6,
      fontFamily: 'sans',
      color: '#FFFFFF',
      bgColor: '#092D64',
      bold: true,
      italic: false,
      rotation: 0,
    };
    setTexts((prev) => [...prev, layer]);
    setSelectedOverlayId(id);
    setPointerTool('pan');
  };

  const handleAddShape = (shapeType: ShapeOverlayLayer['shapeType'], label?: string) => {
    pushHistory();
    const id = `shp_${Date.now()}`;
    const layer: ShapeOverlayLayer = {
      id,
      kind: 'shape',
      shapeType,
      xPct: 50,
      yPct: 50,
      wPct: shapeType === 'badge' ? 32 : 24,
      hPct: shapeType === 'badge' ? 11 : 20,
      color: shapeType === 'badge' ? '#059669' : '#2463EB',
      fill: shapeType === 'badge',
      strokeWidth: 2,
      label,
    };
    setShapes((prev) => [...prev, layer]);
    setSelectedOverlayId(id);
    setPointerTool('pan');
  };

  const deleteSelectedOverlay = () => {
    if (!selectedOverlayId) return;
    pushHistory();
    setTexts((prev) => prev.filter((t) => t.id !== selectedOverlayId));
    setShapes((prev) => prev.filter((s) => s.id !== selectedOverlayId));
    setSelectedOverlayId(null);
  };

  const selectedText = useMemo(
    () => texts.find((t) => t.id === selectedOverlayId) || null,
    [texts, selectedOverlayId]
  );
  const selectedShape = useMemo(
    () => shapes.find((s) => s.id === selectedOverlayId) || null,
    [shapes, selectedOverlayId]
  );

  // Export Helpers
  const exportRenderedDataUrl = (
    w = outputDims.pxW,
    h = outputDims.pxH,
    mime?: 'image/jpeg' | 'image/png' | 'image/webp',
    quality = jpegQuality / 100
  ): string | null => {
    if (!imageElRef.current) return null;
    const offscreen = document.createElement('canvas');
    drawStudioCanvas(offscreen, w, h, false);
    const resolvedMime =
      mime ??
      (exportFormat === 'png' || backdropColor === 'transparent'
        ? 'image/png'
        : exportFormat === 'webp'
        ? 'image/webp'
        : 'image/jpeg');
    return offscreen.toDataURL(resolvedMime, quality);
  };

  const handleDownloadSingle = (maxKbTarget?: number) => {
    if (!imageElRef.current) return;
    const wantPng = !maxKbTarget && (exportFormat === 'png' || backdropColor === 'transparent');
    const wantWebp = !maxKbTarget && !wantPng && exportFormat === 'webp';
    let dataUrl: string | null = null;

    if (maxKbTarget) {
      let q = 0.92;
      while (q >= 0.44) {
        dataUrl = exportRenderedDataUrl(outputDims.pxW, outputDims.pxH, 'image/jpeg', q);
        const kb = dataUrl ? Math.round(((dataUrl.split(',')[1] || '').length * 0.75) / 1024) : 0;
        if (kb <= maxKbTarget - 5) break;
        q -= 0.06;
      }
    } else {
      const mime = wantPng ? 'image/png' : wantWebp ? 'image/webp' : 'image/jpeg';
      dataUrl = exportRenderedDataUrl(outputDims.pxW, outputDims.pxH, mime, jpegQuality / 100);
    }
    if (!dataUrl) return;
    const ext = wantPng ? 'png' : wantWebp ? 'webp' : 'jpg';
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `sweeto-studio-${activeFormat.id}-${outputDims.pxW}x${outputDims.pxH}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    flashStatus(isFr ? 'Image HD téléchargée !' : 'HD image downloaded!');
  };

  const handleSharePhotoToWhatsApp = async () => {
    if (!imageElRef.current) return;
    const wantPng = exportFormat === 'png' || backdropColor === 'transparent';
    const dataUrl = exportRenderedDataUrl(
      outputDims.pxW,
      outputDims.pxH,
      wantPng ? 'image/png' : 'image/jpeg',
      jpegQuality / 100
    );
    if (!dataUrl) return;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = wantPng ? 'png' : 'jpg';
    const fileName = `sweeto-photo-${activeFormat.id}.${ext}`;
    const result = await shareRealFile(blob, fileName, {
      title: isFr ? 'Photo HD SWEETO DOCs' : 'SWEETO DOCs HD Photo',
      locale,
    });
    if (result.message) flashStatus(result.message);
  };

  // Printable sheet math (10×15cm, 5×7", A4)
  const sheetLayout = useMemo(() => {
    const sheetMmW = printSheet === '4x6' ? 152.4 : printSheet === '5x7' ? 177.8 : 210;
    const sheetMmH = printSheet === '4x6' ? 101.6 : printSheet === '5x7' ? 127 : 297;
    const marginMm = printSheet === 'a4' ? 10 : 4;
    const gapMm = 3.5;

    const tileW = activeFormat.isPassport ? activeFormat.mmW : Math.min(70, activeFormat.mmW);
    const tileH = activeFormat.isPassport
      ? activeFormat.mmH
      : Math.round(tileW * (outputDims.pxH / Math.max(1, outputDims.pxW)));

    const cols = Math.max(1, Math.floor((sheetMmW - marginMm * 2 + gapMm) / (tileW + gapMm)));
    const rows = Math.max(1, Math.floor((sheetMmH - marginMm * 2 + gapMm) / (tileH + gapMm)));
    return { sheetMmW, sheetMmH, tileW, tileH, cols, rows, total: cols * rows, gapMm };
  }, [printSheet, activeFormat, outputDims]);

  const handleDownloadPrintSheet = async (outputType: 'pdf' | 'jpg' | 'print') => {
    if (!imageElRef.current) return;
    setSheetBusy(true);
    setError(null);
    try {
      const photoDataUrl = exportRenderedDataUrl(outputDims.pxW, outputDims.pxH, 'image/jpeg', 0.95);
      if (!photoDataUrl) return;
      const { sheetMmW, sheetMmH, tileW, tileH, cols, rows, gapMm } = sheetLayout;

      if (outputType === 'jpg' || outputType === 'print') {
        const dpi = 300;
        const mmToPx = dpi / 25.4;
        const canvasW = Math.round(sheetMmW * mmToPx);
        const canvasH = Math.round(sheetMmH * mmToPx);
        const photoW = Math.round(tileW * mmToPx);
        const photoH = Math.round(tileH * mmToPx);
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
          }
        }

        const sheetUrl = sheetCanvas.toDataURL('image/jpeg', 0.96);
        if (outputType === 'print') {
          const win = window.open('', '_blank', 'width=900,height=700');
          if (win) {
            win.document.write(
              `<!doctype html><html><head><title>SWEETO Print Sheet</title><style>body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff}img{max-width:100%;height:auto}@media print{@page{margin:0}body{margin:0}}</style></head><body><img src="${sheetUrl}" onload="window.print()" /></body></html>`
            );
            win.document.close();
          }
        } else {
          const link = document.createElement('a');
          link.href = sheetUrl;
          link.download = `sweeto-photo-sheet-${printSheet}-${cols * rows}x.jpg`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      } else {
        const mmToPt = 72 / 25.4;
        const pageW = sheetMmW * mmToPt;
        const pageH = sheetMmH * mmToPt;
        const photoW = tileW * mmToPt;
        const photoH = tileH * mmToPt;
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
        link.download = `sweeto-photo-sheet-${printSheet}-${cols * rows}x.pdf`;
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

  const handleApplyToCv = () => {
    const scale = Math.min(1, 760 / Math.max(outputDims.pxW, outputDims.pxH));
    const dataUrl = exportRenderedDataUrl(
      Math.round(outputDims.pxW * scale),
      Math.round(outputDims.pxH * scale),
      backdropColor === 'transparent' ? 'image/png' : 'image/jpeg',
      0.92
    );
    if (!dataUrl) return;
    onApplyToCv(dataUrl, cvShape);
    setApplied(true);
    setTimeout(() => onClose(), 450);
  };

  const handleAICheck = async () => {
    const scale = Math.min(1, 560 / Math.max(outputDims.pxW, outputDims.pxH));
    const dataUrl = exportRenderedDataUrl(
      Math.round(outputDims.pxW * scale),
      Math.round(outputDims.pxH * scale),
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
    formatId === 'cv_square' && cvShape === 'circle'
      ? 'rounded-full'
      : formatId === 'cv_square' && cvShape === 'rounded'
      ? 'rounded-2xl'
      : 'rounded-lg';

  const toolRailItems: Array<{
    id: ToolPanelId;
    icon: React.ComponentType<{ className?: string }>;
    labelEn: string;
    labelFr: string;
  }> = [
    { id: 'crop', icon: Crop, labelEn: 'Crop', labelFr: 'Format' },
    { id: 'backdrop', icon: Eraser, labelEn: 'BG & Cut', labelFr: 'Fond' },
    { id: 'filters', icon: Sparkles, labelEn: 'Filters', labelFr: 'Filtres' },
    { id: 'adjust', icon: SlidersHorizontal, labelEn: 'Adjust', labelFr: 'Réglages' },
    { id: 'draw', icon: Brush, labelEn: 'Draw/Blur', labelFr: 'Dessin' },
    { id: 'overlays', icon: Type, labelEn: 'Text/Frame', labelFr: 'Texte' },
    { id: 'export', icon: Printer, labelEn: 'Export', labelFr: 'Export' },
  ];

  const updateAdj = (patch: Partial<PhotoAdjustments>) => {
    setAdjustments((prev) => ({ ...prev, ...patch }));
  };

  const activeFormatsList = studioMode === 'passport' ? PASSPORT_FORMATS : FULL_PHOTO_FORMATS;

  const canvasCursorClass = compareOriginal
    ? 'cursor-default'
    : pointerTool === 'mask-erase' ||
      pointerTool === 'mask-restore' ||
      pointerTool === 'pen' ||
      pointerTool === 'highlighter' ||
      pointerTool === 'mosaic'
    ? 'cursor-crosshair'
    : isDragging
    ? 'cursor-grabbing'
    : 'cursor-grab';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Studio 05 · Éditeur Photo & Passeport' : 'Studio 05 · Photo & Passport Editor'}
      className="fixed inset-0 z-50 bg-[#0B1528] text-[#0F244D] [color-scheme:light] flex flex-col overflow-hidden"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* ==================== TOP STUDIO TOOLBAR ==================== */}
      <header className="shrink-0 h-14 sm:h-[60px] px-2.5 sm:px-4 bg-gradient-to-r from-[#071738] via-[#0B2351] to-[#123B8A] text-white border-b border-white/10 flex items-center justify-between gap-2">
        {/* Left: Back + Brand + Mode Switch */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label={isFr ? 'Retour' : 'Back'}
            className="h-9 px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{isFr ? 'Retour' : 'Back'}</span>
          </button>

          <div className="hidden xl:flex items-center gap-2 min-w-0 pr-1">
            <span className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 text-sky-200" />
            </span>
            <div className="min-w-0">
              <h1 className="font-serif text-sm font-extrabold leading-tight truncate">
                {isFr ? 'Studio 05 · Photo & Visa Pro' : 'Studio 05 · Photo & Visa Editor'}
              </h1>
              <p className="text-[10px] text-blue-200/80 truncate">
                {isFr ? 'Éditeur complet + Passeport 300 DPI' : 'Full Image Editor + 300 DPI ID Booth'}
              </p>
            </div>
          </div>

          {/* 2-Mode Switcher: Full Photo Editor vs Passport/Visa */}
          <div className="flex items-center p-0.5 rounded-xl bg-white/10 border border-white/15 text-[10.5px] sm:text-[11px] font-extrabold shrink-0">
            <button
              type="button"
              onClick={() => switchStudioMode('photo')}
              className={`px-2 sm:px-3 py-1.5 rounded-lg inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all ${
                studioMode === 'photo'
                  ? 'bg-white text-[#071738] shadow-xs'
                  : 'text-blue-100 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
              <span>{isFr ? 'Photo' : 'Photo Editor'}</span>
            </button>
            <button
              type="button"
              onClick={() => switchStudioMode('passport')}
              className={`px-2 sm:px-3 py-1.5 rounded-lg inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all ${
                studioMode === 'passport'
                  ? 'bg-white text-[#071738] shadow-xs'
                  : 'text-blue-100 hover:text-white'
              }`}
            >
              <ScanFace className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
              <span className="sm:hidden">{isFr ? 'Visa / ID' : 'Visa / ID'}</span>
              <span className="hidden sm:inline">{isFr ? 'Passeport / Visa' : 'Passport / Visa'}</span>
            </button>
          </div>
        </div>

        {/* Right: Undo/Redo, Compare, Auto-Enhance, Upload, Export */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {imageReady && (
            <>
              <button
                type="button"
                disabled={past.length === 0}
                onClick={handleUndo}
                title={isFr ? 'Annuler (Ctrl+Z)' : 'Undo (Ctrl+Z)'}
                aria-label={isFr ? 'Annuler' : 'Undo'}
                className="hidden sm:flex w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 items-center justify-center transition-colors"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={future.length === 0}
                onClick={handleRedo}
                title={isFr ? 'Rétablir (Ctrl+Y)' : 'Redo (Ctrl+Y)'}
                aria-label={isFr ? 'Rétablir' : 'Redo'}
                className="hidden sm:flex w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 items-center justify-center transition-colors"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleAutoEnhance}
                title={isFr ? 'Auto-amélioration magique' : '1-Tap Magic Auto-Enhance'}
                className="hidden md:inline-flex h-8 px-2.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-300/35 text-sky-100 text-[11px] font-bold items-center gap-1 transition-colors"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{isFr ? 'Auto' : 'Magic'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareOriginal((v) => !v)}
                title={isFr ? 'Comparer avant / après' : 'Compare Before / After'}
                className={`hidden sm:inline-flex h-8 px-2.5 rounded-lg border text-[11px] font-bold items-center gap-1 transition-colors ${
                  compareOriginal
                    ? 'bg-amber-400 text-[#071738] border-amber-300'
                    : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{compareOriginal ? 'Original' : isFr ? 'Comparer' : 'Compare'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="hidden sm:inline-flex h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isFr ? 'Ouvrir' : 'Open'}</span>
          </button>

          <button
            type="button"
            disabled={!imageReady}
            onClick={() => setActiveTool('export')}
            className="h-9 px-3 sm:px-4 rounded-xl bg-blue-500 hover:bg-blue-400 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isFr ? 'Exporter' : 'Export'}</span>
          </button>
        </div>
      </header>

      {/* ==================== MAIN 3-COLUMN STUDIO WORKSPACE ==================== */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* 1. LEFT VERTICAL TOOL RAIL (Desktop) */}
        <aside className="hidden lg:flex w-[76px] shrink-0 bg-[#0A1426] border-r border-white/10 flex-col items-center py-3 gap-1.5 overflow-y-auto">
          {toolRailItems.map((item) => {
            const Icon = item.icon;
            const active = activeTool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTool(item.id);
                  if (item.id !== 'draw' && item.id !== 'backdrop') {
                    setPointerTool('pan');
                  }
                }}
                className={`w-[62px] py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-none truncate max-w-full">
                  {isFr ? item.labelFr : item.labelEn}
                </span>
              </button>
            );
          })}

          <div className="mt-auto pt-3 border-t border-white/10 w-10 flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={startCamera}
              title={isFr ? 'Prendre une photo (Caméra)' : 'Take photo with Camera'}
              aria-label={isFr ? 'Caméra' : 'Camera'}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-sky-200 flex items-center justify-center"
            >
              <Video className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!imageReady}
              onClick={resetAllEdits}
              title={isFr ? 'Tout réinitialiser' : 'Reset all edits'}
              aria-label={isFr ? 'Réinitialiser' : 'Reset all'}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-rose-500/30 disabled:opacity-35 text-slate-300 hover:text-white flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* 2. CENTER INTERACTIVE CANVAS STAGE */}
        <div className="flex-1 min-w-0 min-h-[42vh] lg:min-h-0 bg-[#111C33] relative flex flex-col overflow-hidden">
          {/* Top Canvas Info & Quick Pointer Bar */}
          <div className="shrink-0 px-3 sm:px-4 py-2 bg-[#0D172B]/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-sky-200">
                {isFr ? activeFormat.labelFr : activeFormat.labelEn}
              </span>
              <span className="font-mono text-slate-300">
                {outputDims.pxW} × {outputDims.pxH} px
              </span>
              {activeFormat.isPassport && (
                <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
                  300 DPI · {activeFormat.mmW}×{activeFormat.mmH}mm
                </span>
              )}
            </div>

            {imageReady && !cameraOpen && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={past.length === 0}
                  onClick={handleUndo}
                  aria-label={isFr ? 'Annuler' : 'Undo'}
                  className="sm:hidden w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={future.length === 0}
                  onClick={handleRedo}
                  aria-label={isFr ? 'Rétablir' : 'Redo'}
                  className="sm:hidden w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                {pointerTool !== 'pan' && (
                  <button
                    type="button"
                    onClick={() => setPointerTool('pan')}
                    className="px-2.5 py-1 rounded-full bg-amber-400 text-[#071738] text-[11px] font-extrabold inline-flex items-center gap-1"
                  >
                    <Move className="w-3 h-3" />
                    <span>{isFr ? 'Mode Déplacer' : 'Back to Move'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    studioMode === 'passport'
                      ? setShowBiometricGuide((v) => !v)
                      : setShowGrid((v) => !v)
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 border transition-colors ${
                    (studioMode === 'passport' ? showBiometricGuide : showGrid)
                      ? 'bg-blue-600 text-white border-blue-500'
                      : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                  }`}
                >
                  {studioMode === 'passport' ? (
                    <ScanFace className="w-3.5 h-3.5" />
                  ) : (
                    <Grid3x3 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {studioMode === 'passport'
                      ? isFr
                        ? 'Guide ICAO'
                        : 'ICAO Guide'
                      : isFr
                      ? 'Grille 3×3'
                      : 'Rule of 3rds'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleAICheck}
                  disabled={reviewLoading}
                  className="px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  {reviewLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  <span>{isFr ? 'Vérif. IA' : 'AI Check'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Center Drafting Mat */}
          <div className="flex-1 min-h-0 overflow-auto p-2.5 sm:p-6 flex flex-col items-center justify-start lg:justify-center gap-2.5 sm:gap-3">
            {cameraOpen ? (
              <div className="flex flex-col items-center gap-4 w-full max-w-md">
                <div className="relative p-2.5 bg-white rounded-3xl shadow-2xl">
                  <div
                    style={{ width: Math.min(340, previewDims.w), height: Math.min(420, previewDims.h) }}
                    className="relative rounded-2xl overflow-hidden bg-slate-900"
                  >
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />
                    {studioMode === 'passport' && (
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
                    )}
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
                    className="h-10 px-5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{isFr ? 'Capturer' : 'Capture now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={startCountdownCapture}
                    disabled={cameraCountdown !== null}
                    className="h-10 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                  >
                    {isFr ? 'Retardateur 3s' : '3s Timer'}
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="h-10 px-4 rounded-full bg-white text-[#071738] text-xs font-bold"
                  >
                    {isFr ? 'Annuler' : 'Cancel'}
                  </button>
                </div>
              </div>
            ) : imageReady ? (
              <>
                <div className="relative p-2 bg-white/10 rounded-2xl border border-white/15 shadow-2xl max-w-full">
                  <div
                    style={{
                      width: `min(100%, ${previewDims.w}px)`,
                      aspectRatio: `${outputDims.pxW} / ${outputDims.pxH}`,
                    }}
                    className={`relative ${maskClass} overflow-hidden select-none mx-auto bg-white`}
                  >
                    <canvas
                      ref={canvasRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      className={`block w-full h-full touch-none ${canvasCursorClass}`}
                    />

                    {/* Rule of Thirds Grid Overlay (Full Photo Mode) */}
                    {studioMode === 'photo' && showGrid && !compareOriginal && (
                      <div className="pointer-events-none absolute inset-0">
                        <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/40 shadow-2xs" />
                        <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/40 shadow-2xs" />
                        <div className="absolute top-1/3 left-0 right-0 h-px bg-white/40 shadow-2xs" />
                        <div className="absolute top-2/3 left-0 right-0 h-px bg-white/40 shadow-2xs" />
                      </div>
                    )}

                    {/* ICAO Biometric Alignment Guide Overlay (Passport / Visa Mode) */}
                    {studioMode === 'passport' && showBiometricGuide && !compareOriginal && (
                      <div className="pointer-events-none absolute inset-0">
                        <svg viewBox="0 0 200 257" preserveAspectRatio="none" className="w-full h-full">
                          <rect x="0" y="98" width="200" height="26" fill="#0284C7" fillOpacity="0.1" />
                          <line x1="100" y1="0" x2="100" y2="257" stroke="#0284C7" strokeOpacity="0.55" strokeDasharray="4 4" strokeWidth="1" />
                          <line x1="0" y1="28" x2="200" y2="28" stroke="#059669" strokeOpacity="0.85" strokeDasharray="4 3" strokeWidth="1.2" />
                          <line x1="0" y1="111" x2="200" y2="111" stroke="#0284C7" strokeOpacity="0.85" strokeWidth="1.2" />
                          <line x1="0" y1="208" x2="200" y2="208" stroke="#059669" strokeOpacity="0.85" strokeDasharray="4 3" strokeWidth="1.2" />
                          <ellipse cx="100" cy="118" rx="55" ry="74" fill="none" stroke="#0284C7" strokeOpacity="0.72" strokeDasharray="5 4" strokeWidth="1.4" />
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
                      <span className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#071738]/90 text-[10px] font-bold text-white">
                        {isFr ? 'Image originale' : 'Original image'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Contextual Canvas Hint */}
                <p className="text-[11px] font-medium text-blue-200/80 text-center">
                  {pointerTool === 'mask-erase'
                    ? isFr
                      ? 'Mode Gomme Fond : peignez sur l’image pour effacer le fond restant'
                      : 'Erase BG Brush: paint directly on the photo to erase leftover background'
                    : pointerTool === 'mask-restore'
                    ? isFr
                      ? 'Mode Restaurer Sujet : peignez pour restaurer cheveux, vêtements ou lunettes'
                      : 'Restore Subject Brush: paint to bring back hair, collar, or glasses'
                    : pointerTool === 'mosaic'
                    ? isFr
                      ? 'Mode Floutage Confidentialité : passez sur un visage, plaque ou numéro à masquer'
                      : 'Privacy Mosaic Brush: paint over faces, ID numbers, or text to censor'
                    : pointerTool === 'pen' || pointerTool === 'highlighter'
                    ? isFr
                      ? 'Mode Dessin actif : tracez directement sur la photo'
                      : 'Draw mode active: paint freely on the canvas'
                    : isFr
                    ? 'Glissez l’image ou un texte pour déplacer · Molette pour zoomer (50 % – 300 %)'
                    : 'Drag photo or text/shapes to move · Scroll to zoom (50% – 300%)'}
                </p>

                {/* AI Compliance / Quality Review Card */}
                {review && (
                  <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 text-left shadow-xl">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        <span>
                          {activeFormat.isPassport
                            ? isFr
                              ? 'Conformité Passeport / Visa IA'
                              : 'AI Passport / Visa Compliance'
                            : isFr
                            ? 'Analyse Qualité Photo IA'
                            : 'AI Photo Quality Review'}
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-extrabold ${
                            review.score >= 80
                              ? 'bg-emerald-50 text-emerald-700'
                              : review.score >= 60
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {review.score}/100
                        </span>
                        <button
                          type="button"
                          onClick={() => setReview(null)}
                          aria-label={isFr ? 'Fermer l’avis' : 'Close review'}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-700">{review.verdict}</p>
                    {review.checks && review.checks.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-100">
                        {review.checks.map((chk, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-[11px]">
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
                  </div>
                )}
              </>
            ) : (
              /* Empty Stage Upload / Camera Hero */
              <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 text-center space-y-5 shadow-2xl">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#071738] to-[#2463EB] text-white mx-auto flex items-center justify-center shadow-lg">
                  <Camera className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-serif text-xl font-extrabold text-[#071738]">
                    {isFr ? 'Ouvrez une image ou prenez une photo' : 'Open Any Image or Take a Photo'}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isFr
                      ? 'Éditeur photo complet (recadrage, 15 filtres, couleurs, détourage manuel, floutage confidentialité, texte, formes, cadres) + cabine Passeport/Visa 300 DPI avec planches à imprimer.'
                      : 'Full photo editor (crop, 15 filters, color grading, manual BG erase/restore, privacy mosaic blur, text, shapes & frames) plus a 300 DPI Passport/Visa booth with printable sheets.'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-11 px-4 rounded-xl bg-[#071738] hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isFr ? 'Choisir image' : 'Upload Image'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="h-11 px-4 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Video className="w-4 h-4" />
                    <span>{isFr ? 'Caméra' : 'Use Camera'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[10.5px] font-bold text-slate-500">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100">JPG · PNG · WebP</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100">35×45mm · 2×2" · Canada</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100">15 Filters · Cutout · Text</span>
                </div>
              </div>
            )}

            {statusMsg && (
              <div className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-lg">
                {statusMsg}
              </div>
            )}
            {error && (
              <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold max-w-md text-center">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* 3. RIGHT INSPECTOR & TOOL PROPERTIES PANEL */}
        <div className="w-full lg:w-[370px] xl:w-[390px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col max-h-[48vh] lg:max-h-none overflow-hidden">
          {/* Mobile Horizontal Tool Selector Strip */}
          <div className="lg:hidden shrink-0 px-2 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
            {toolRailItems.map((item) => {
              const Icon = item.icon;
              const active = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(item.id);
                    if (item.id !== 'draw' && item.id !== 'backdrop') setPointerTool('pan');
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                    active ? 'bg-[#071738] text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isFr ? item.labelFr : item.labelEn}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Tool Properties Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
            {/* ==================== PANEL 1: CROP, FORMAT & GEOMETRY ==================== */}
            {activeTool === 'crop' && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#071738]">
                      {studioMode === 'passport'
                        ? isFr
                          ? 'Formats officiels Passeport & Visa (300 DPI)'
                          : 'Official Passport & Visa Formats (300 DPI)'
                        : isFr
                        ? 'Recadrage & Proportions Photo'
                        : 'Photo Aspect Ratios & Resize'}
                    </span>
                    <button
                      type="button"
                      onClick={() => switchStudioMode(studioMode === 'photo' ? 'passport' : 'photo')}
                      className="text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      {studioMode === 'photo'
                        ? isFr
                          ? 'Voir Passeport →'
                          : 'Passport sizes →'
                        : isFr
                        ? 'Voir Photo →'
                        : 'Full photo →'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {activeFormatsList.map((fmt) => {
                      const active = fmt.id === formatId;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => selectPhotoFormat(fmt)}
                          className={`px-3 py-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                            active
                              ? 'border-blue-600 bg-blue-50 text-[#071738] shadow-2xs'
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
                            {fmt.id === 'original'
                              ? `${naturalSize.w}×${naturalSize.h}`
                              : fmt.id === 'custom'
                              ? `${customW}×${customH}`
                              : `${fmt.pxW}×${fmt.pxH}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Pixel Dimensions Input */}
                  {formatId === 'custom' && (
                    <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-blue-50/70 border border-blue-100">
                      <label className="space-y-1">
                        <span className="text-[10.5px] font-bold text-slate-600">
                          {isFr ? 'Largeur (px)' : 'Width (px)'}
                        </span>
                        <input
                          type="number"
                          min={100}
                          max={4000}
                          value={customW}
                          onChange={(e) => setCustomW(Number(e.target.value) || 800)}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[#0F244D] text-xs font-mono font-bold"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10.5px] font-bold text-slate-600">
                          {isFr ? 'Hauteur (px)' : 'Height (px)'}
                        </span>
                        <input
                          type="number"
                          min={100}
                          max={4000}
                          value={customH}
                          onChange={(e) => setCustomH(Number(e.target.value) || 800)}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[#0F244D] text-xs font-mono font-bold"
                        />
                      </label>
                    </div>
                  )}

                  {/* CV Portrait Shape Switcher */}
                  {formatId === 'cv_square' && (
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {(['circle', 'rounded', 'square'] as const).map((sh) => (
                        <button
                          key={sh}
                          type="button"
                          onClick={() => setCvShape(sh)}
                          className={`py-1.5 rounded-lg border text-xs font-bold ${
                            cvShape === sh
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {sh === 'circle'
                            ? isFr
                              ? 'Cercle'
                              : 'Circle'
                            : sh === 'rounded'
                            ? isFr
                              ? 'Arrondi'
                              : 'Rounded'
                            : isFr
                            ? 'Carré'
                            : 'Square'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Transform Controls: Rotate ±90, Flip H/V, Zoom, Straighten, X/Y */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#071738]">
                      {isFr ? 'Rotation, Miroir & Cadrage' : 'Rotate, Flip & Framing'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setRotateQuarter((q) => (q + 270) % 360);
                        }}
                        title={isFr ? 'Pivoter -90°' : 'Rotate -90°'}
                        aria-label="Rotate left 90"
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-blue-50 hover:border-blue-300 text-slate-700 flex items-center justify-center"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setRotateQuarter((q) => (q + 90) % 360);
                        }}
                        title={isFr ? 'Pivoter +90°' : 'Rotate +90°'}
                        aria-label="Rotate right 90"
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-blue-50 hover:border-blue-300 text-slate-700 flex items-center justify-center"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setFlipH((f) => !f);
                        }}
                        title={isFr ? 'Miroir horizontal' : 'Flip Horizontal'}
                        aria-label="Flip horizontal"
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                          flipH
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-700 hover:border-blue-300'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setFlipV((f) => !f);
                        }}
                        title={isFr ? 'Miroir vertical' : 'Flip Vertical'}
                        aria-label="Flip vertical"
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                          flipV
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-700 hover:border-blue-300'
                        }`}
                      >
                        <FlipVertical2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="flex justify-between text-[11px] font-medium text-slate-600">
                      <span>{isFr ? 'Zoom (50 % – 300 %)' : 'Zoom (50% – 300%)'}</span>
                      <span className="font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0.5}
                      max={3.0}
                      step={0.02}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="flex justify-between text-[11px] font-medium text-slate-600">
                      <span>{isFr ? 'Inclinaison / Redresser' : 'Straighten / Tilt'}</span>
                      <span className="font-mono tabular-nums">
                        {tiltDeg > 0 ? `+${tiltDeg}°` : `${tiltDeg}°`}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      step={0.5}
                      value={tiltDeg}
                      onChange={(e) => setTiltDeg(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Position X' : 'Pan X'}</span>
                        <span className="font-mono">{offsetX}</span>
                      </span>
                      <input
                        type="range"
                        min={-60}
                        max={60}
                        value={offsetX}
                        onChange={(e) => setOffsetX(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Position Y' : 'Pan Y'}</span>
                        <span className="font-mono">{offsetY}</span>
                      </span>
                      <input
                        type="range"
                        min={-60}
                        max={60}
                        value={offsetY}
                        onChange={(e) => setOffsetY(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* ==================== PANEL 2: BACKGROUND CUTOUT, MANUAL BRUSH & BOKEH ==================== */}
            {activeTool === 'backdrop' && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                      <Eraser className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Détourage automatique du fond' : 'Smart Auto Background Removal'}</span>
                    </span>
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => {
                        pushHistory();
                        setRemoveBg((v) => !v);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all disabled:opacity-50 ${
                        removeBg
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                      }`}
                    >
                      {removeBg
                        ? isFr
                          ? 'Activé ✓'
                          : 'Active ✓'
                        : isFr
                        ? 'Détourer'
                        : 'Remove BG'}
                    </button>
                  </div>

                  {removeBg && (
                    <div className="p-3 rounded-2xl bg-[#F5F8FF] border border-blue-100 space-y-2.5">
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11px] font-medium text-slate-600">
                          <span>{isFr ? 'Sensibilité détourage' : 'Cutout tolerance'}</span>
                          <span className="font-mono">{bgSensitivity}</span>
                        </span>
                        <input
                          type="range"
                          min={10}
                          max={65}
                          value={bgSensitivity}
                          onChange={(e) => setBgSensitivity(Number(e.target.value))}
                          className="w-full accent-blue-600"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="flex justify-between text-[11px] font-medium text-slate-600">
                          <span>{isFr ? 'Douceur des bords' : 'Edge feather'}</span>
                          <span className="font-mono">{bgFeather}px</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={5}
                          value={bgFeather}
                          onChange={(e) => setBgFeather(Number(e.target.value))}
                          className="w-full accent-blue-600"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* Manual Erase / Restore Precision Mask Brush */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#071738]">
                      {isFr ? 'Pinceau Manuel (Affiner le détourage)' : 'Manual Cutout Brush (Erase / Restore)'}
                    </span>
                    {maskStrokes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setMaskStrokes([]);
                        }}
                        className="text-[11px] font-bold text-rose-600 hover:underline"
                      >
                        {isFr ? 'Effacer retouches' : 'Clear mask'}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {isFr
                      ? 'Peignez directement sur l’image pour gommer un coin oublié ou restaurer cheveux et épaules.'
                      : 'Paint directly on the canvas to cleanly erase leftover spots or restore hair, ears & clothes.'}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPointerTool('pan')}
                      className={`py-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 ${
                        pointerTool === 'pan'
                          ? 'border-[#071738] bg-[#071738] text-white'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      <Move className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Déplacer' : 'Move'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => setPointerTool('mask-erase')}
                      className={`py-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-45 ${
                        pointerTool === 'mask-erase'
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 text-slate-700 hover:border-rose-300'
                      }`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Gommer' : 'Erase BG'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => setPointerTool('mask-restore')}
                      className={`py-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-45 ${
                        pointerTool === 'mask-restore'
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      <Brush className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Restaurer' : 'Restore'}</span>
                    </button>
                  </div>

                  <label className="block space-y-1">
                    <span className="flex justify-between text-[11px] font-medium text-slate-600">
                      <span>{isFr ? 'Taille du pinceau' : 'Brush size'}</span>
                      <span className="font-mono">{maskBrushSize}%</span>
                    </span>
                    <input
                      type="range"
                      min={2}
                      max={20}
                      value={maskBrushSize}
                      onChange={(e) => setMaskBrushSize(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </label>
                </div>

                {/* Portrait Depth-of-Field Bokeh Blur */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <label className="block space-y-1">
                    <span className="flex justify-between text-xs font-extrabold text-[#071738]">
                      <span>{isFr ? 'Flou d’arrière-plan (Mode Portrait)' : 'Portrait Background Blur (Bokeh)'}</span>
                      <span className="font-mono text-blue-600">{bgBlur}px</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      value={bgBlur}
                      onChange={(e) => setBgBlur(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </label>
                </div>

                {/* Official, Studio Gradient & Custom Color Backdrop */}
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#071738]">
                      {isFr ? 'Couleur ou dégradé de fond' : 'Backdrop Color & Studio Gradients'}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 cursor-pointer">
                      <Palette className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Libre' : 'Custom'}</span>
                      <input
                        type="color"
                        value={backdropColor.startsWith('#') ? backdropColor : '#FFFFFF'}
                        onChange={(e) => {
                          setBackdropColor(e.target.value);
                          if (!removeBg) setRemoveBg(true);
                        }}
                        className="w-5 h-5 rounded cursor-pointer border-0 p-0"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {BACKDROP_SWATCHES.map((swatch) => {
                      const active = backdropColor === swatch.color;
                      const isTrans = swatch.color === 'transparent';
                      const isGrad = swatch.color.startsWith('grad:');
                      const gradParts = isGrad ? swatch.color.split(':') : [];
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() => {
                            pushHistory();
                            setBackdropColor(swatch.color);
                            if (isTrans || isGrad) {
                              setRemoveBg(true);
                              if (isTrans) setExportFormat('png');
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
                              : isGrad
                              ? { background: `linear-gradient(135deg,${gradParts[1]},${gradParts[2]})` }
                              : { backgroundColor: swatch.color }
                          }
                          className={`w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center transition-transform ${
                            active ? 'ring-2 ring-offset-2 ring-blue-600 scale-110' : 'hover:scale-105'
                          }`}
                        >
                          {active && (
                            <Check
                              className={`w-3.5 h-3.5 stroke-[3] ${
                                ['#FFFFFF', '#F1F4F8', '#DDE4EE', 'transparent'].includes(swatch.color)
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
              </>
            )}

            {/* ==================== PANEL 3: 15 FILTERS & MAGIC AUTO-ENHANCE ==================== */}
            {activeTool === 'filters' && (
              <>
                <button
                  type="button"
                  disabled={!imageReady}
                  onClick={handleAutoEnhance}
                  className="w-full h-11 px-4 rounded-xl bg-gradient-to-r from-[#092D64] to-[#2463EB] hover:opacity-95 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-opacity"
                >
                  <Wand2 className="w-4 h-4 text-sky-200" />
                  <span>{isFr ? 'Auto-Amélioration Magique (1 clic)' : '1-Tap Magic Auto-Enhance'}</span>
                </button>

                <label className="block space-y-1">
                  <span className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>{isFr ? 'Intensité du filtre' : 'Filter Strength'}</span>
                    <span className="font-mono">{filterStrength}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={filterStrength}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setFilterStrength(val);
                      const preset = FILTER_PRESETS.find((p) => p.id === filterId);
                      if (preset) setAdjustments(blendAdjustments(preset.adjustments, val));
                    }}
                    className="w-full accent-blue-600"
                  />
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {FILTER_PRESETS.map((preset) => {
                    const active = filterId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyFilterPreset(preset, filterStrength)}
                        className={`p-2 rounded-xl border text-center space-y-1.5 transition-all ${
                          active
                            ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                            : 'border-slate-200 hover:border-blue-300 bg-white'
                        }`}
                      >
                        <div
                          style={{ background: preset.swatch }}
                          className="h-9 rounded-lg border border-slate-200/80 shadow-inner"
                        />
                        <div className="text-[10.5px] font-bold text-[#071738] truncate">
                          {isFr ? preset.labelFr : preset.labelEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* ==================== PANEL 4: PRO COLOR, LIGHT & RETOUCH SLIDERS ==================== */}
            {activeTool === 'adjust' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#071738]">
                    {isFr ? 'Lumière, Couleur & Retouche Pro' : 'Pro Light, Color & Retouch'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      pushHistory();
                      setAdjustments({ ...NEUTRAL_ADJUSTMENTS });
                      setFilterId('original');
                    }}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    {isFr ? 'Remettre à 0' : 'Reset'}
                  </button>
                </div>

                {(
                  [
                    { key: 'brightness', labelEn: 'Brightness / Exposure', labelFr: 'Luminosité / Exposition', min: 50, max: 160, unit: '%' },
                    { key: 'contrast', labelEn: 'Contrast', labelFr: 'Contraste', min: 50, max: 160, unit: '%' },
                    { key: 'highlights', labelEn: 'Highlights', labelFr: 'Hautes lumières', min: -50, max: 50, unit: '' },
                    { key: 'shadowLift', labelEn: 'Shadows (Lift darks)', labelFr: 'Ombres (Éclaircir)', min: 0, max: 60, unit: '%' },
                    { key: 'saturate', labelEn: 'Saturation', labelFr: 'Saturation', min: 0, max: 180, unit: '%' },
                    { key: 'temperature', labelEn: 'Warmth / Temperature', labelFr: 'Température (Chaud/Froid)', min: -40, max: 40, unit: '' },
                    { key: 'tint', labelEn: 'Tint (Green ↔ Magenta)', labelFr: 'Teinte (Vert ↔ Magenta)', min: -35, max: 35, unit: '' },
                    { key: 'hueRotate', labelEn: 'Hue Shift', labelFr: 'Rotation de teinte', min: -180, max: 180, unit: '°' },
                    { key: 'sharpness', labelEn: 'Sharpness / Clarity', labelFr: 'Netteté / Clarté', min: 0, max: 100, unit: '%' },
                    { key: 'smoothness', labelEn: 'Portrait Skin Smooth', labelFr: 'Lissage peau portrait', min: 0, max: 40, unit: '%' },
                    { key: 'sepia', labelEn: 'Vintage Sepia', labelFr: 'Sépia Vintage', min: 0, max: 100, unit: '%' },
                    { key: 'vignette', labelEn: 'Studio Vignette', labelFr: 'Vignettage studio', min: 0, max: 75, unit: '%' },
                  ] as const
                ).map((slider) => {
                  const val = adjustments[slider.key];
                  return (
                    <label key={slider.key} className="block space-y-1">
                      <span className="flex justify-between text-[11px] font-medium text-slate-600">
                        <span>{isFr ? slider.labelFr : slider.labelEn}</span>
                        <span className="font-mono tabular-nums text-[#071738] font-bold">
                          {val > 0 && slider.min < 0 ? `+${val}` : val}
                          {slider.unit}
                        </span>
                      </span>
                      <input
                        type="range"
                        min={slider.min}
                        max={slider.max}
                        value={val}
                        onChange={(e) => updateAdj({ [slider.key]: Number(e.target.value) })}
                        className="w-full accent-blue-600"
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {/* ==================== PANEL 5: DRAW, HIGHLIGHT & PRIVACY MOSAIC BLUR ==================== */}
            {activeTool === 'draw' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-extrabold text-[#071738]">
                    {isFr ? 'Outils de dessin & floutage' : 'Draw, Annotate & Privacy Blur'}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'pen', icon: PenLine, en: 'Freehand Pen', fr: 'Stylo libre' },
                        { id: 'highlighter', icon: Highlighter, en: 'Highlighter', fr: 'Surligneur' },
                        { id: 'mosaic', icon: EyeOff, en: 'Privacy Blur', fr: 'Floutage / Censure' },
                        { id: 'pan', icon: Move, en: 'Move / Pan', fr: 'Déplacer' },
                      ] as const
                    ).map((t) => {
                      const Icon = t.icon;
                      const active = pointerTool === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setPointerTool(t.id)}
                          className={`p-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-all ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{isFr ? t.fr : t.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {pointerTool !== 'mosaic' && pointerTool !== 'pan' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600">
                        {isFr ? 'Couleur du trait' : 'Brush Color'}
                      </span>
                      <input
                        type="color"
                        value={drawColor}
                        onChange={(e) => setDrawColor(e.target.value)}
                        className="w-6 h-6 rounded border-0 cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {DRAW_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setDrawColor(hex)}
                          style={{ backgroundColor: hex }}
                          aria-label={`Color ${hex}`}
                          className={`w-7 h-7 rounded-full border border-slate-300 ${
                            drawColor === hex ? 'ring-2 ring-offset-2 ring-blue-600 scale-110' : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <label className="block space-y-1">
                  <span className="flex justify-between text-[11px] font-medium text-slate-600">
                    <span>{isFr ? 'Épaisseur' : 'Brush Size'}</span>
                    <span className="font-mono">{drawSize}</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={drawSize}
                    onChange={(e) => setDrawSize(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </label>

                {pointerTool !== 'mosaic' && (
                  <label className="block space-y-1">
                    <span className="flex justify-between text-[11px] font-medium text-slate-600">
                      <span>{isFr ? 'Opacité' : 'Opacity'}</span>
                      <span className="font-mono">{Math.round(drawOpacity * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={drawOpacity}
                      onChange={(e) => setDrawOpacity(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </label>
                )}

                {strokes.length > 0 && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setStrokes((prev) => prev.slice(0, -1));
                      }}
                      className="flex-1 h-9 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {isFr ? 'Retirer dernier trait' : 'Undo Stroke'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setStrokes([]);
                      }}
                      className="flex-1 h-9 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      {isFr ? 'Tout effacer' : 'Clear All'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== PANEL 6: TEXT, SHAPES, STAMPS & PHOTO FRAMES ==================== */}
            {activeTool === 'overlays' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isFr ? 'Ajouter Texte, Formes & Tampons' : 'Add Text, Shapes & Stamps'}</span>
                  </span>

                  <button
                    type="button"
                    disabled={!imageReady}
                    onClick={handleAddText}
                    className="w-full h-10 rounded-xl bg-[#071738] hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                  >
                    <Type className="w-4 h-4" />
                    <span>{isFr ? '+ Ajouter un texte' : '+ Add Text Caption'}</span>
                  </button>

                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => handleAddShape('rect')}
                      className="py-2 rounded-xl border border-slate-200 hover:border-blue-400 text-[10.5px] font-bold flex flex-col items-center gap-1 disabled:opacity-45"
                    >
                      <Square className="w-4 h-4 text-blue-600" />
                      <span>{isFr ? 'Carré' : 'Box'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => handleAddShape('circle')}
                      className="py-2 rounded-xl border border-slate-200 hover:border-blue-400 text-[10.5px] font-bold flex flex-col items-center gap-1 disabled:opacity-45"
                    >
                      <Circle className="w-4 h-4 text-blue-600" />
                      <span>{isFr ? 'Cercle' : 'Circle'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => handleAddShape('arrow')}
                      className="py-2 rounded-xl border border-slate-200 hover:border-blue-400 text-[10.5px] font-bold flex flex-col items-center gap-1 disabled:opacity-45"
                    >
                      <ArrowUpRight className="w-4 h-4 text-blue-600" />
                      <span>{isFr ? 'Flèche' : 'Arrow'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => handleAddShape('badge', isFr ? 'APPROUVÉ' : 'APPROVED')}
                      className="py-2 rounded-xl border border-slate-200 hover:border-emerald-400 text-[10.5px] font-bold flex flex-col items-center gap-1 disabled:opacity-45"
                    >
                      <Stamp className="w-4 h-4 text-emerald-600" />
                      <span>{isFr ? 'Tampon' : 'Badge'}</span>
                    </button>
                  </div>
                </div>

                {/* Selected Text Layer Inspector */}
                {selectedText && (
                  <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#071738]">
                        {isFr ? 'Modifier le texte sélectionné' : 'Edit Selected Text'}
                      </span>
                      <button
                        type="button"
                        onClick={deleteSelectedOverlay}
                        className="text-rose-600 hover:text-rose-800 p-1"
                        aria-label="Delete text"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={selectedText.text}
                      onChange={(e) =>
                        setTexts((prev) =>
                          prev.map((t) => (t.id === selectedText.id ? { ...t, text: e.target.value } : t))
                        )
                      }
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-[#0F244D] text-xs font-bold"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={selectedText.fontFamily}
                        onChange={(e) =>
                          setTexts((prev) =>
                            prev.map((t) =>
                              t.id === selectedText.id
                                ? { ...t, fontFamily: e.target.value as TextOverlayLayer['fontFamily'] }
                                : t
                            )
                          )
                        }
                        className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-[#0F244D] text-xs font-bold"
                      >
                        <option value="sans">Sans Modern</option>
                        <option value="serif">Editorial Serif</option>
                        <option value="display">Bold Display</option>
                        <option value="script">Handwritten</option>
                        <option value="mono">Monospace</option>
                      </select>
                      <div className="flex items-center gap-1.5">
                        <label className="flex items-center gap-1 text-[10.5px] font-bold text-slate-600">
                          <span>Txt</span>
                          <input
                            type="color"
                            value={selectedText.color}
                            onChange={(e) =>
                              setTexts((prev) =>
                                prev.map((t) =>
                                  t.id === selectedText.id ? { ...t, color: e.target.value } : t
                                )
                              )
                            }
                            className="w-6 h-6 rounded border-0"
                          />
                        </label>
                        <label className="flex items-center gap-1 text-[10.5px] font-bold text-slate-600">
                          <span>BG</span>
                          <input
                            type="color"
                            value={selectedText.bgColor || '#092D64'}
                            onChange={(e) =>
                              setTexts((prev) =>
                                prev.map((t) =>
                                  t.id === selectedText.id ? { ...t, bgColor: e.target.value } : t
                                )
                              )
                            }
                            className="w-6 h-6 rounded border-0"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setTexts((prev) =>
                              prev.map((t) =>
                                t.id === selectedText.id
                                  ? { ...t, bgColor: t.bgColor ? '' : '#092D64' }
                                  : t
                              )
                            )
                          }
                          className="text-[10px] px-1.5 py-1 rounded bg-white border border-slate-200 font-bold"
                        >
                          {selectedText.bgColor ? 'No BG' : '+BG'}
                        </button>
                      </div>
                    </div>
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[10.5px] text-slate-600">
                        <span>{isFr ? 'Taille' : 'Font Size'}</span>
                        <span className="font-mono">{selectedText.fontSizePct}%</span>
                      </span>
                      <input
                        type="range"
                        min={2}
                        max={16}
                        step={0.5}
                        value={selectedText.fontSizePct}
                        onChange={(e) =>
                          setTexts((prev) =>
                            prev.map((t) =>
                              t.id === selectedText.id
                                ? { ...t, fontSizePct: Number(e.target.value) }
                                : t
                            )
                          )
                        }
                        className="w-full accent-blue-600"
                      />
                    </label>
                  </div>
                )}

                {/* Selected Shape / Badge Inspector */}
                {selectedShape && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-[#071738]">
                        {isFr ? 'Modifier la forme' : 'Edit Selected Shape'}
                      </span>
                      <button
                        type="button"
                        onClick={deleteSelectedOverlay}
                        className="text-rose-600 hover:text-rose-800 p-1"
                        aria-label="Delete shape"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {selectedShape.shapeType === 'badge' && (
                      <input
                        type="text"
                        value={selectedShape.label || ''}
                        onChange={(e) =>
                          setShapes((prev) =>
                            prev.map((s) =>
                              s.id === selectedShape.id ? { ...s, label: e.target.value } : s
                            )
                          )
                        }
                        placeholder="APPROVED / PAID / VIP"
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[#0F244D] text-xs font-bold"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <span>{isFr ? 'Couleur' : 'Color'}</span>
                        <input
                          type="color"
                          value={selectedShape.color}
                          onChange={(e) =>
                            setShapes((prev) =>
                              prev.map((s) =>
                                s.id === selectedShape.id ? { ...s, color: e.target.value } : s
                              )
                            )
                          }
                          className="w-6 h-6 rounded border-0"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setShapes((prev) =>
                            prev.map((s) =>
                              s.id === selectedShape.id ? { ...s, fill: !s.fill } : s
                            )
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                      >
                        {selectedShape.fill ? (isFr ? 'Rempli' : 'Filled') : isFr ? 'Contour' : 'Outline'}
                      </button>
                    </div>
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[10.5px] text-slate-600">
                        <span>{isFr ? 'Taille' : 'Size'}</span>
                        <span className="font-mono">{selectedShape.wPct}%</span>
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={75}
                        value={selectedShape.wPct}
                        onChange={(e) => {
                          const wPct = Number(e.target.value);
                          setShapes((prev) =>
                            prev.map((s) =>
                              s.id === selectedShape.id
                                ? { ...s, wPct, hPct: Math.max(8, Math.round(wPct * (s.shapeType === 'badge' ? 0.35 : 0.85))) }
                                : s
                            )
                          );
                        }}
                        className="w-full accent-blue-600"
                      />
                    </label>
                  </div>
                )}

                {/* Photo Frame, Border & Polaroid */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                    <Frame className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isFr ? 'Cadre, Bordure & Polaroid' : 'Photo Border, Radius & Polaroid'}</span>
                  </span>

                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={frame.polaroid}
                        onChange={(e) => setFrame((f) => ({ ...f, polaroid: e.target.checked }))}
                        className="rounded border-slate-300 accent-blue-600"
                      />
                      <span>{isFr ? 'Style Polaroid' : 'Polaroid Frame'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                      <span>{isFr ? 'Couleur' : 'Border'}</span>
                      <input
                        type="color"
                        value={frame.color}
                        onChange={(e) => setFrame((f) => ({ ...f, color: e.target.value }))}
                        className="w-6 h-6 rounded border-0"
                      />
                    </label>
                  </div>

                  {frame.polaroid && (
                    <input
                      type="text"
                      value={frame.caption}
                      onChange={(e) => setFrame((f) => ({ ...f, caption: e.target.value }))}
                      placeholder={isFr ? 'Légende Polaroid (ex: Abidjan 2026)' : 'Polaroid caption (e.g. Summer 2026)'}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[#0F244D] text-xs"
                    />
                  )}

                  <label className="block space-y-1">
                    <span className="flex justify-between text-[11px] text-slate-600">
                      <span>{isFr ? 'Épaisseur bordure' : 'Border Width'}</span>
                      <span className="font-mono">{frame.widthPct}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={frame.widthPct}
                      onChange={(e) => setFrame((f) => ({ ...f, widthPct: Number(e.target.value) }))}
                      className="w-full accent-blue-600"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="flex justify-between text-[11px] text-slate-600">
                      <span>{isFr ? 'Coins arrondis' : 'Corner Radius'}</span>
                      <span className="font-mono">{frame.radiusPct}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={25}
                      value={frame.radiusPct}
                      onChange={(e) => setFrame((f) => ({ ...f, radiusPct: Number(e.target.value) }))}
                      className="w-full accent-blue-600"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* ==================== PANEL 7: HD EXPORT, WHATSAPP & PRINTABLE SHEETS ==================== */}
            {activeTool === 'export' && (
              <>
                <div className="p-4 rounded-2xl bg-[#F5F8FF] border border-blue-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#071738]">
                      {isFr ? 'Export Image HD' : 'HD Image Export'}
                    </span>
                    {estimatedKb !== null && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 font-mono text-[10.5px] font-bold text-blue-700">
                        ~{estimatedKb} {isFr ? 'Ko' : 'KB'}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(['jpeg', 'png', 'webp'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setExportFormat(fmt)}
                        className={`py-2 rounded-xl border text-xs font-bold uppercase ${
                          exportFormat === fmt
                            ? 'border-blue-600 bg-white text-blue-700 shadow-2xs'
                            : 'border-slate-200 bg-white/60 text-slate-600'
                        }`}
                      >
                        {fmt === 'jpeg' ? 'JPG' : fmt.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  {exportFormat !== 'png' && (
                    <label className="block space-y-1">
                      <span className="flex justify-between text-[11px] text-slate-600">
                        <span>{isFr ? 'Qualité' : 'Quality'}</span>
                        <span className="font-mono">{jpegQuality}%</span>
                      </span>
                      <input
                        type="range"
                        min={50}
                        max={100}
                        step={2}
                        value={jpegQuality}
                        onChange={(e) => setJpegQuality(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </label>
                  )}

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => handleDownloadSingle()}
                      className="w-full h-10 px-4 rounded-xl bg-[#071738] hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        {isFr
                          ? `Télécharger (${outputDims.pxW}×${outputDims.pxH}px)`
                          : `Download HD (${outputDims.pxW}×${outputDims.pxH}px)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!imageReady}
                      onClick={() => void handleSharePhotoToWhatsApp()}
                      className="w-full h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>{isFr ? 'Partager sur WhatsApp (Image HD)' : 'Share to WhatsApp (HD File)'}</span>
                    </button>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={!imageReady}
                        onClick={() => handleDownloadSingle(240)}
                        className="h-9 px-2.5 rounded-xl bg-white border border-blue-200 hover:bg-blue-50 disabled:opacity-45 text-blue-700 text-[11px] font-bold"
                      >
                        {isFr ? 'Visa < 240 Ko' : 'Visa < 240 KB'}
                      </button>
                      <button
                        type="button"
                        disabled={!imageReady}
                        onClick={() => handleDownloadSingle(500)}
                        className="h-9 px-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-45 text-slate-700 text-[11px] font-bold"
                      >
                        {isFr ? 'Web < 500 Ko' : 'Web < 500 KB'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Printable Photo Sheets (10×15cm, 5×7", A4) */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#071738] inline-flex items-center gap-1.5">
                      <Grid2x2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Planche Photo à Imprimer' : 'Printable Photo Sheet'}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-mono text-[10.5px] font-bold">
                      {sheetLayout.total}×
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: '4x6', title: '10×15 cm', sub: '4×6"' },
                        { id: '5x7', title: '13×18 cm', sub: '5×7"' },
                        { id: 'a4', title: 'A4', sub: '21×29.7' },
                      ] as const
                    ).map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => setPrintSheet(sh.id)}
                        className={`p-2 rounded-xl border text-center ${
                          printSheet === sh.id
                            ? 'border-blue-600 bg-blue-50 text-[#071738]'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold">{sh.title}</div>
                        <div className="text-[10px] text-slate-500">{sh.sub}</div>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={!imageReady || sheetBusy}
                      onClick={() => void handleDownloadPrintSheet('pdf')}
                      className="h-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                    <button
                      type="button"
                      disabled={!imageReady || sheetBusy}
                      onClick={() => void handleDownloadPrintSheet('jpg')}
                      className="h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 text-[#071738] text-[11px] font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      <span>JPG</span>
                    </button>
                    <button
                      type="button"
                      disabled={!imageReady || sheetBusy}
                      onClick={() => void handleDownloadPrintSheet('print')}
                      className="h-9 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-45 text-blue-700 text-[11px] font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Impr.' : 'Print'}</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Persistent Bottom Quick-Action Footer */}
          <div className="shrink-0 p-3.5 border-t border-slate-200 bg-[#F8FAFC] flex items-center gap-2">
            <button
              type="button"
              disabled={!imageReady}
              onClick={() => handleDownloadSingle()}
              className="flex-1 h-10 px-3 rounded-xl bg-[#071738] hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{isFr ? 'Télécharger HD' : 'Download HD'}</span>
            </button>
            <button
              type="button"
              disabled={!imageReady}
              onClick={handleApplyToCv}
              className="h-10 px-3.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-45 text-blue-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {applied ? <Check className="w-4 h-4" /> : null}
              <span>{applied ? (isFr ? 'Appliqué ✓' : 'Applied ✓') : isFr ? 'Mettre sur CV' : 'Use in CV'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
