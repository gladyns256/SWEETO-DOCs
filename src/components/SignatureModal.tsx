import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Eraser, Upload, X } from 'lucide-react';
import { STRINGS } from '../data/i18n';
import {
  CVSignature,
  SignatureFontStyle,
  SignatureInkColor,
  UILocale,
} from '../types/cv';
import { CustomSelect } from './CustomSelect';

interface SignatureModalProps {
  signature: CVSignature;
  locale: UILocale;
  onClose: () => void;
  onConfirm: (next: CVSignature) => void;
}

const INK_HEX: Record<SignatureInkColor, string> = {
  ink: '#18181b',
  cobalt: '#1d4ed8',
  crimson: '#dc2626',
};

const INK_TEXT_CLASS: Record<SignatureInkColor, string> = {
  ink: 'text-zinc-900',
  cobalt: 'text-blue-700',
  crimson: 'text-red-600',
};

const INK_SWATCH_CLASS: Record<SignatureInkColor, string> = {
  ink: 'bg-zinc-950',
  cobalt: 'bg-blue-600',
  crimson: 'bg-red-600',
};

const FONT_STYLE_CLASS: Record<SignatureFontStyle, string> = {
  serif: 'sig-font-serif text-3xl',
  script: 'sig-font-script text-4xl',
  editorial: 'sig-font-editorial text-2xl uppercase',
};

export const SignatureModal: React.FC<SignatureModalProps> = ({
  signature,
  locale,
  onClose,
  onConfirm,
}) => {
  const s = STRINGS[locale];
  const [tab, setTab] = useState<'draw' | 'type' | 'upload'>(
    signature.mode ||
      (signature.uploadedDataUrl
        ? 'upload'
        : signature.drawnDataUrl
        ? 'draw'
        : 'draw')
  );
  const [inkColor, setInkColor] = useState<SignatureInkColor>(
    signature.inkColor || 'ink'
  );
  const [fontStyle, setFontStyle] = useState<SignatureFontStyle>(
    signature.fontStyle || 'serif'
  );
  const [typedName, setTypedName] = useState(signature.typedName || '');
  const [drawnDataUrl, setDrawnDataUrl] = useState(signature.drawnDataUrl || '');
  const [hasStrokes, setHasStrokes] = useState(Boolean(signature.drawnDataUrl));
  const [uploadedDataUrl, setUploadedDataUrl] = useState(
    signature.uploadedDataUrl || ''
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const drawnDataUrlRef = useRef(drawnDataUrl);
  drawnDataUrlRef.current = drawnDataUrl;

  // Restore saved drawing ONLY when entering the 'draw' tab (never wipe mid-drawing)
  useEffect(() => {
    if (tab !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const saved = drawnDataUrlRef.current;
    if (saved) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = saved;
    }
  }, [tab]);

  // Block native touch scroll/pan inside the canvas on mobile browsers
  useEffect(() => {
    if (tab !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const preventTouchScroll = (ev: TouchEvent) => {
      ev.preventDefault();
    };

    canvas.addEventListener('touchstart', preventTouchScroll, { passive: false });
    canvas.addEventListener('touchmove', preventTouchScroll, { passive: false });
    return () => {
      canvas.removeEventListener('touchstart', preventTouchScroll);
      canvas.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [tab]);

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Some mobile WebViews/iframes may reject pointer capture; drawing still works.
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCanvasPoint(e.clientX, e.clientY);
    drawingRef.current = true;
    lastPointRef.current = pt;
    setHasStrokes(true);

    // Draw an initial dot so taps (e.g. dotting an "i") are visible immediately
    ctx.fillStyle = INK_HEX[inkColor];
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK_HEX[inkColor];
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCanvasPoint(e.clientX, e.clientY);
    const prev = lastPointRef.current || pt;
    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK_HEX[inkColor];
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(midX, midY);
    lastPointRef.current = pt;
  };

  const finishStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;

    const canvas = canvasRef.current;
    if (canvas) {
      if (e) {
        try {
          if (canvas.hasPointerCapture(e.pointerId)) {
            canvas.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release errors
        }
      }
      const nextUrl = canvas.toDataURL('image/png');
      drawnDataUrlRef.current = nextUrl;
      setDrawnDataUrl(nextUrl);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    drawnDataUrlRef.current = '';
    setDrawnDataUrl('');
    setHasStrokes(false);
  };

  const handleUploadFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    let finalDrawn = drawnDataUrl;
    if (tab === 'draw' && hasStrokes && canvasRef.current) {
      finalDrawn = canvasRef.current.toDataURL('image/png');
    }

    onConfirm({
      ...signature,
      mode: tab,
      inkColor,
      fontStyle,
      typedName: tab === 'type' ? typedName : '',
      drawnDataUrl: tab === 'draw' ? finalDrawn : '',
      uploadedDataUrl: tab === 'upload' ? uploadedDataUrl : '',
    });
    onClose();
  };

  const hasValue =
    (tab === 'draw' && (hasStrokes || Boolean(drawnDataUrl))) ||
    (tab === 'type' && Boolean(typedName.trim())) ||
    (tab === 'upload' && Boolean(uploadedDataUrl));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signature-modal-title"
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0B2351]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl border border-blue-100 shadow-2xl w-full max-w-md my-auto overflow-visible"
      >
        {/* Header */}
        <div className="px-5 py-4 flex items-center justify-between">
          <h2 id="signature-modal-title" className="text-base font-semibold text-[#0F244D]">
            Signature
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'fr' ? 'Fermer' : 'Close'}
            className="w-7 h-7 flex items-center justify-center rounded border border-blue-100 text-slate-500 hover:text-[#0F244D] hover:border-blue-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Tab Switcher: Draw / Type / Upload */}
        <div className="px-5">
          <div className="grid grid-cols-3 border border-blue-100 rounded-md overflow-hidden text-xs font-medium">
            {(['draw', 'type', 'upload'] as const).map((t) => {
              const active = tab === t;
              const label =
                t === 'draw'
                  ? s.signatureDraw
                  : t === 'type'
                  ? s.signatureType
                  : s.signatureUpload;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`py-2.5 text-center transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-slate-700 hover:bg-blue-50/70'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Stage */}
        <div className="px-5 pt-4">
          {tab === 'draw' && (
            <div className="relative bg-[#F5F8FF] rounded-md border border-blue-200/80 overflow-hidden select-none">
              <canvas
                ref={canvasRef}
                width={640}
                height={220}
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                className="w-full h-44 touch-none select-none cursor-crosshair block"
              />
              {!hasStrokes && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 px-4 text-center">
                  {locale === 'fr'
                    ? 'Signez ici avec le doigt ou la souris'
                    : 'Sign here with finger or mouse'}
                </span>
              )}
              {hasStrokes && (
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded bg-white/95 border border-blue-200 text-[11px] font-medium text-slate-700 hover:text-blue-700 hover:border-blue-400"
                >
                  <Eraser className="w-3 h-3" />
                  <span>{s.signatureClear}</span>
                </button>
              )}
            </div>
          )}

          {tab === 'type' && (
            <div className="bg-[#F5F8FF] rounded-md border border-blue-200/80 h-44 flex flex-col items-center justify-center px-4">
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder={locale === 'fr' ? 'Tapez votre nom...' : 'Type your signature...'}
                aria-label={s.signatureTyped}
                className={`w-full bg-transparent text-center focus:outline-none placeholder:text-slate-400 placeholder:font-sans placeholder:not-italic placeholder:text-sm ${FONT_STYLE_CLASS[fontStyle]} ${INK_TEXT_CLASS[inkColor]}`}
              />
            </div>
          )}

          {tab === 'upload' && (
            <div className="bg-[#F5F8FF] rounded-md border border-dashed border-blue-300 h-44 flex flex-col items-center justify-center p-4 text-center">
              <input
                id="signature-image-upload"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadFile(file);
                  e.target.value = '';
                }}
                className="sr-only"
              />
              {uploadedDataUrl ? (
                <div className="flex flex-col items-center gap-2">
                  <img
                    src={uploadedDataUrl}
                    alt={locale === 'fr' ? 'Signature importée' : 'Uploaded signature'}
                    className="max-h-24 object-contain"
                  />
                  <div className="flex items-center gap-3 text-xs">
                    <label
                      htmlFor="signature-image-upload"
                      className="text-blue-600 font-medium cursor-pointer hover:underline"
                    >
                      {s.changePhoto}
                    </label>
                    <button
                      type="button"
                      onClick={() => setUploadedDataUrl('')}
                      className="text-rose-700 hover:underline"
                    >
                      {s.removePhoto}
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="signature-image-upload"
                  className="flex flex-col items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-5 h-5 text-blue-600" />
                  <span className="text-xs font-medium text-[#0F244D]">
                    {locale === 'fr'
                      ? 'Importer une image de signature'
                      : 'Upload signature image'}
                  </span>
                  <span className="text-[11px] text-slate-500">PNG, JPG, WebP</span>
                </label>
              )}
            </div>
          )}
        </div>

        {/* Footer Controls: Ink Colors + Font Picker + Confirm */}
        <div className="px-5 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {tab !== 'upload' && (
              <div className="flex items-center gap-1.5">
                {(['ink', 'cobalt', 'crimson'] as SignatureInkColor[]).map((c) => {
                  const active = inkColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setInkColor(c)}
                      aria-label={c}
                      className={`w-6 h-6 rounded-full ${INK_SWATCH_CLASS[c]} flex items-center justify-center transition-transform ${
                        active ? 'ring-2 ring-offset-1 ring-blue-500 scale-105' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'type' && (
              <div className="w-36">
                <CustomSelect
                  ariaLabel={locale === 'fr' ? 'Police de signature' : 'Signature font'}
                  value={fontStyle}
                  placement="up"
                  onChange={(val) => setFontStyle(val as SignatureFontStyle)}
                  triggerClassName="w-full min-h-[34px] bg-[#F5F8FF] border border-blue-100 hover:border-blue-300 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#0F244D] flex items-center justify-between gap-1.5 transition-colors"
                  options={[
                    {
                      value: 'serif',
                      label: `Aa ${locale === 'fr' ? 'Classique' : 'Classic'}`,
                      className: 'sig-font-serif',
                    },
                    {
                      value: 'script',
                      label: `Aa ${locale === 'fr' ? 'Manuscrit' : 'Script'}`,
                      className: 'sig-font-script text-sm',
                    },
                    {
                      value: 'editorial',
                      label: `Aa ${locale === 'fr' ? 'Éditorial' : 'Editorial'}`,
                      className: 'sig-font-editorial',
                    },
                  ]}
                />
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!hasValue}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            {s.signatureConfirm}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
