import React, { useEffect, useRef, useState } from 'react';
import {
  AlignJustify,
  Check,
  ChevronDown,
  ChevronUp,
  Columns2,
  Download,
  FileText,
  Layers,
  LayoutGrid,
  Lock,
  Maximize2,
  PaintBucket,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { STRINGS } from '../data/i18n';
import {
  ACCENT_TOKENS,
  BACKGROUND_PATTERNS,
  EXTENDED_ACCENT_IDS,
  FONT_FAMILY_OPTIONS,
  LINE_HEIGHT_META,
  LINE_HEIGHT_STEPS,
  PRIMARY_ACCENT_IDS,
  SCALE_LABELS,
  SCALE_STEPS,
  TEMPLATE_CATALOG,
} from '../data/presets';
import {
  COVER_LETTER_TEMPLATES,
  getCoverLetterTemplateMeta,
  resolveCoverLetterTemplateId,
} from '../data/coverLetterTemplates';
import { ALL_PROFESSION_TEMPLATES } from '../data/professionTemplates';
import {
  isCoverLetterTemplateLocked,
  isExtractedTemplateLocked,
  isLayoutTemplateLocked,
} from '../data/templateAccess';
import { EXTRACTED_SURFACES } from '../data/templateSurfaces';
import {
  BuiltInTemplateId,
  CoverLetterTemplateId,
  CVAccentId,
  CVBackgroundPatternId,
  CVColumnLayout,
  CVDesignSettings,
  CVFontFamilyId,
  CVPaperSize,
  CVPhotoShape,
  CVTemplateId,
  ExtractedTemplateConfig,
  UILocale,
} from '../types/cv';
import { CoverLetterMiniPoster } from './CoverLetterMiniPoster';

type ZoomStep = 38 | 42 | 46 | 50 | 58 | 66 | 74 | 82 | 90 | 100;
type PopoverKey = 'templates' | 'font' | 'spacing' | 'layout' | 'color' | null;

const ZOOM_STEPS: ZoomStep[] = [38, 42, 46, 50, 58, 66, 74, 82, 90, 100];

interface ScaleSpec {
  scale: string;
  a4Width: string;
  a4Height: string;
  letterWidth: string;
  letterHeight: string;
  a4Px: number;
  letterPx: number;
}

const ZOOM_SPECS: Record<ZoomStep, ScaleSpec> = {
  38: {
    scale: 'scale-[0.38]',
    a4Width: 'w-[302px]',
    a4Height: 'min-h-[427px]',
    letterWidth: 'w-[310px]',
    letterHeight: 'min-h-[401px]',
    a4Px: 302,
    letterPx: 310,
  },
  42: {
    scale: 'scale-[0.42]',
    a4Width: 'w-[333px]',
    a4Height: 'min-h-[472px]',
    letterWidth: 'w-[343px]',
    letterHeight: 'min-h-[444px]',
    a4Px: 333,
    letterPx: 343,
  },
  46: {
    scale: 'scale-[0.46]',
    a4Width: 'w-[365px]',
    a4Height: 'min-h-[517px]',
    letterWidth: 'w-[375px]',
    letterHeight: 'min-h-[486px]',
    a4Px: 365,
    letterPx: 375,
  },
  50: {
    scale: 'scale-[0.50]',
    a4Width: 'w-[397px]',
    a4Height: 'min-h-[562px]',
    letterWidth: 'w-[408px]',
    letterHeight: 'min-h-[528px]',
    a4Px: 397,
    letterPx: 408,
  },
  58: {
    scale: 'scale-[0.58]',
    a4Width: 'w-[461px]',
    a4Height: 'min-h-[651px]',
    letterWidth: 'w-[473px]',
    letterHeight: 'min-h-[612px]',
    a4Px: 461,
    letterPx: 473,
  },
  66: {
    scale: 'scale-[0.66]',
    a4Width: 'w-[524px]',
    a4Height: 'min-h-[741px]',
    letterWidth: 'w-[539px]',
    letterHeight: 'min-h-[697px]',
    a4Px: 524,
    letterPx: 539,
  },
  74: {
    scale: 'scale-[0.74]',
    a4Width: 'w-[588px]',
    a4Height: 'min-h-[831px]',
    letterWidth: 'w-[604px]',
    letterHeight: 'min-h-[781px]',
    a4Px: 588,
    letterPx: 604,
  },
  82: {
    scale: 'scale-[0.82]',
    a4Width: 'w-[651px]',
    a4Height: 'min-h-[921px]',
    letterWidth: 'w-[669px]',
    letterHeight: 'min-h-[866px]',
    a4Px: 651,
    letterPx: 669,
  },
  90: {
    scale: 'scale-[0.90]',
    a4Width: 'w-[715px]',
    a4Height: 'min-h-[1011px]',
    letterWidth: 'w-[734px]',
    letterHeight: 'min-h-[950px]',
    a4Px: 715,
    letterPx: 734,
  },
  100: {
    scale: 'scale-100',
    a4Width: 'w-[794px]',
    a4Height: 'min-h-[1123px]',
    letterWidth: 'w-[816px]',
    letterHeight: 'min-h-[1056px]',
    a4Px: 794,
    letterPx: 816,
  },
};

function computeBestFitZoom(containerWidth: number, paperSize: CVPaperSize): ZoomStep {
  const padding = containerWidth < 640 ? 28 : 56;
  const available = Math.max(280, containerWidth - padding);
  let best: ZoomStep = 38;
  for (const step of ZOOM_STEPS) {
    const px = paperSize === 'letter' ? ZOOM_SPECS[step].letterPx : ZOOM_SPECS[step].a4Px;
    if (px <= available) best = step;
  }
  return best;
}

function TemplateMiniPoster({
  id,
  accentId,
}: {
  id: BuiltInTemplateId;
  accentId: CVAccentId;
}) {
  const accent = ACCENT_TOKENS[accentId] || ACCENT_TOKENS.cobalt;

  if (id === 'circulaire') {
    return (
      <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden grid grid-cols-[26px_1fr] shadow-2xs">
        <div className={`${accent.tintBgClass} flex flex-col justify-between overflow-hidden`}>
          <div>
            <div className={`${accent.solidBgClass} h-4 rounded-b-[50%] -mx-1 mb-1.5`} />
            <div className="w-4 h-4 rounded-full bg-zinc-300 mx-auto mb-1.5" />
            <div className="px-1.5 space-y-1">
              <div className="h-0.5 bg-zinc-400 rounded-full" />
              <div className="h-0.5 bg-zinc-300 rounded-full w-3/4" />
              <div className="h-0.5 bg-zinc-300 rounded-full w-4/5" />
            </div>
          </div>
          <div className={`${accent.solidBgClass} h-2 rounded-t-[50%] -mx-1`} />
        </div>
        <div className="p-2 space-y-1.5">
          <div className={`h-1.5 w-8 rounded-xs ${accent.solidBgClass}`} />
          <div className="h-0.5 w-6 bg-zinc-300 rounded-full" />
          <div className="pt-1 space-y-1">
            <div className="h-0.5 bg-zinc-200 rounded-full" />
            <div className="h-0.5 bg-zinc-200 rounded-full w-5/6" />
            <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
          </div>
          <div className="pt-1 space-y-1">
            <div className="h-0.5 bg-zinc-400 rounded-full w-5" />
            <div className="h-0.5 bg-zinc-200 rounded-full" />
            <div className="h-0.5 bg-zinc-200 rounded-full w-3/4" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'elegant') {
    return (
      <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden grid grid-cols-[26px_1fr] shadow-2xs">
        <div className="bg-[#23262E] p-1.5 space-y-1.5">
          <div className="w-4 h-4 rounded-full bg-white/25 mx-auto" />
          <div className="h-0.5 bg-white/40 rounded-full" />
          <div className="h-0.5 bg-white/25 rounded-full w-3/4" />
          <div className="h-0.5 bg-white/25 rounded-full w-4/5" />
        </div>
        <div className="flex flex-col">
          <div className={`${accent.softBannerBgClass} px-2 py-2.5 space-y-1`}>
            <div className={`h-1.5 w-8 rounded-xs ${accent.solidBgClass}`} />
            <div className="h-0.5 w-5 bg-zinc-400 rounded-full" />
          </div>
          <div className="p-2 space-y-1">
            <div className="h-0.5 bg-zinc-300 rounded-full w-5" />
            <div className="h-0.5 bg-zinc-200 rounded-full" />
            <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'moderne') {
    return (
      <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden grid grid-cols-[27px_1fr] shadow-2xs">
        <div className={`${accent.solidBgClass} p-1.5 space-y-1.5`}>
          <div className="w-4 h-4 rounded-full bg-white/30 mx-auto" />
          <div className="h-1 bg-white/90 rounded-xs w-4/5" />
          <div className="h-0.5 bg-white/45 rounded-full" />
          <div className="h-0.5 bg-white/35 rounded-full w-3/4" />
        </div>
        <div className="p-2 space-y-1.5">
          <div className={`h-0.5 w-5 rounded-full ${accent.solidBgClass}`} />
          <div className="h-0.5 bg-zinc-200 rounded-full" />
          <div className="h-0.5 bg-zinc-200 rounded-full w-5/6" />
          <div className={`h-0.5 w-6 rounded-full ${accent.solidBgClass} mt-1.5`} />
          <div className="h-0.5 bg-zinc-200 rounded-full" />
          <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
        </div>
      </div>
    );
  }

  if (id === 'swiss') {
    return (
      <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden grid grid-cols-[25px_1fr] shadow-2xs">
        <div className={`${accent.tintBgClass} border-r border-zinc-200 p-1.5 space-y-1.5`}>
          <div className="w-4 h-4 rounded-xs bg-zinc-300" />
          <div className="h-0.5 bg-zinc-400 rounded-full" />
          <div className="h-0.5 bg-zinc-300 rounded-full w-3/4" />
        </div>
        <div className="p-2 space-y-1.5">
          <div className={`h-1.5 w-8 rounded-xs ${accent.solidBgClass}`} />
          <div className="h-0.5 bg-zinc-200 rounded-full" />
          <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
        </div>
      </div>
    );
  }

  if (id === 'executive') {
    return (
      <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden p-2 space-y-2 shadow-2xs">
        <div className={`flex flex-col items-center gap-1 pb-1.5 border-b ${accent.borderClass}`}>
          <div className={`h-1.5 w-9 rounded-xs ${accent.solidBgClass}`} />
          <div className="h-0.5 w-7 bg-zinc-300 rounded-full" />
        </div>
        <div className="space-y-1">
          <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
          <div className="h-0.5 bg-zinc-200 rounded-full" />
          <div className="h-0.5 bg-zinc-200 rounded-full w-5/6" />
        </div>
        <div className="space-y-1">
          <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
          <div className="h-0.5 bg-zinc-200 rounded-full" />
          <div className="h-0.5 bg-zinc-200 rounded-full w-3/4" />
        </div>
      </div>
    );
  }

  if (id === 'technical') {
    return (
      <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden p-2 space-y-2 shadow-2xs">
        <div className="pb-1.5 border-b border-zinc-200 space-y-1">
          <div className="h-1.5 w-9 bg-zinc-900 rounded-xs" />
          <div className={`h-0.5 w-7 rounded-full ${accent.solidBgClass}`} />
        </div>
        <div className="grid grid-cols-[14px_1fr] gap-1.5">
          <div className="h-0.5 bg-zinc-400 rounded-full mt-0.5" />
          <div className="space-y-0.5">
            <div className="h-0.5 bg-zinc-700 rounded-full w-4/5" />
            <div className="h-0.5 bg-zinc-200 rounded-full" />
          </div>
          <div className="h-0.5 bg-zinc-400 rounded-full mt-0.5" />
          <div className="space-y-0.5">
            <div className="h-0.5 bg-zinc-700 rounded-full w-3/4" />
            <div className="h-0.5 bg-zinc-200 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden p-2 space-y-2 shadow-2xs">
      <div className="flex items-start justify-between pb-1.5 border-b border-zinc-200">
        <div className="space-y-1 flex-1">
          <div className={`h-1.5 w-9 rounded-xs ${accent.solidBgClass}`} />
          <div className="h-0.5 w-6 bg-zinc-300 rounded-full" />
        </div>
        <div className="w-3.5 h-3.5 rounded-xs bg-zinc-200 shrink-0" />
      </div>
      <div className="space-y-1">
        <div className="h-0.5 w-6 bg-zinc-400 rounded-full" />
        <div className="h-0.5 bg-zinc-200 rounded-full" />
        <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
      </div>
    </div>
  );
}

interface PreviewDeskProps {
  locale: UILocale;
  templateMode?: 'cv' | 'letter';
  templateId: CVTemplateId | CoverLetterTemplateId;
  design: CVDesignSettings;
  wordCount: number;
  planTier?: 'free' | 'pro' | 'yearly';
  proUnlocked?: boolean;
  extractedTemplates?: ExtractedTemplateConfig[];
  currentUserId?: string;
  ownedTemplateIds?: Set<string>;
  allowExtractedTemplates?: boolean;
  interactiveHint?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onChangeTemplate: (templateId: CVTemplateId | CoverLetterTemplateId) => void;
  onChangeDesign: (updater: (prev: CVDesignSettings) => CVDesignSettings) => void;
  onOpenTemplateExtractor?: () => void;
  onOpenProfessionBrowser?: () => void;
  onRequestUnlock?: (templateName?: string) => void;
  onDownloadPdf?: () => void;
  onDownloadWord?: () => void;
  renderPaper: (blankMode: boolean) => React.ReactNode;
}

export const PreviewDesk: React.FC<PreviewDeskProps> = ({
  locale,
  templateMode = 'cv',
  templateId,
  design,
  wordCount,
  planTier,
  proUnlocked = false,
  extractedTemplates = [],
  currentUserId,
  ownedTemplateIds,
  allowExtractedTemplates = true,
  interactiveHint = false,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onChangeTemplate,
  onChangeDesign,
  onOpenTemplateExtractor,
  onOpenProfessionBrowser,
  onRequestUnlock,
  onDownloadPdf,
  onDownloadWord,
  renderPaper,
}) => {
  const s = STRINGS[locale];
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [fitMode, setFitMode] = useState(true);
  const [zoom, setZoom] = useState<ZoomStep>(66);
  const [openPopover, setOpenPopover] = useState<PopoverKey>(null);
  const [blankPreview, setBlankPreview] = useState(false);
  const [showExtendedColors, setShowExtendedColors] = useState(false);

  const isExtracted = templateId.startsWith('extracted_');
  const paperSize = design.paperSize;
  const spec = ZOOM_SPECS[zoom];
  const frameWidthClass = paperSize === 'letter' ? spec.letterWidth : spec.a4Width;
  const frameHeightClass = paperSize === 'letter' ? spec.letterHeight : spec.a4Height;

  const currentFontSize = design.fontSize || 'md';
  const currentFontFamily = design.fontFamily || 'arial';
  const currentLineHeight = design.lineHeight || 'normal';
  const currentParagraphGap = design.paragraphGap || 'md';
  const currentSectionGap = design.sectionGap || 'md';
  const currentPageMargin = design.pageMargin || 'md';
  const currentColumnLayout = design.columnLayout || 'left';
  const currentPattern = design.backgroundPattern || 'none';

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !fitMode) return;

    const updateFit = () => {
      setZoom(computeBestFitZoom(el.clientWidth, paperSize));
    };

    updateFit();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => updateFit());
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitMode, paperSize]);

  const stepZoom = (delta: -1 | 1) => {
    setFitMode(false);
    const idx = ZOOM_STEPS.indexOf(zoom);
    const next = ZOOM_STEPS[idx + delta];
    if (next) setZoom(next);
  };

  const resetToFit = () => {
    setFitMode(true);
    if (canvasRef.current) {
      setZoom(computeBestFitZoom(canvasRef.current.clientWidth, paperSize));
    }
  };

  const togglePopover = (key: Exclude<PopoverKey, null>) => {
    setOpenPopover((prev) => (prev === key ? null : key));
  };

  const resolvedLetterTpl =
    templateMode === 'letter' ? resolveCoverLetterTemplateId(templateId) : null;

  const activeTemplateName =
    templateMode === 'letter'
      ? locale === 'fr'
        ? getCoverLetterTemplateMeta(templateId).nameFr
        : getCoverLetterTemplateMeta(templateId).name
      : TEMPLATE_CATALOG.find((t) => t.id === templateId)?.name ||
        extractedTemplates.find((t) => t.id === templateId)?.name ||
        'Template';

  return (
    <div className="flex flex-col h-full bg-[#E8EEF8] min-h-0 relative">
      {/* Crisp Studio Top Utility Strip (Template Pill + Zoom Capsule + Undo/Redo) */}
      <div className="shrink-0 h-11 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-3 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3FA] border border-blue-200/70 text-[11px] font-extrabold text-[#092D64] truncate">
            {activeTemplateName}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 hidden sm:inline whitespace-nowrap">
            {paperSize === 'a4' ? 'A4' : 'Letter'} · {wordCount}{' '}
            {locale === 'fr' ? 'mots' : 'words'}
          </span>
          {isExtracted && (
            <button
              type="button"
              onClick={() => setBlankPreview((b) => !b)}
              className={`h-6 px-2 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                blankPreview
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {blankPreview
                ? locale === 'fr'
                  ? 'Texte'
                  : 'Filled'
                : locale === 'fr'
                ? 'Vide'
                : 'Blank'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onUndo && onRedo && (
            <div className="flex items-center gap-0.5 mr-1">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title={locale === 'fr' ? 'Annuler' : 'Undo'}
                aria-label={locale === 'fr' ? 'Annuler' : 'Undo'}
                className="w-7 h-7 flex items-center justify-center rounded text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 disabled:opacity-30 transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                title={locale === 'fr' ? 'Rétablir' : 'Redo'}
                aria-label={locale === 'fr' ? 'Rétablir' : 'Redo'}
                className="w-7 h-7 flex items-center justify-center rounded text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 disabled:opacity-30 transition-colors"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <div className="h-3.5 w-px bg-zinc-200 mx-0.5" aria-hidden="true" />
            </div>
          )}

          <button
            type="button"
            onClick={() => stepZoom(-1)}
            disabled={zoom === ZOOM_STEPS[0]}
            aria-label={locale === 'fr' ? 'Zoom arrière' : 'Zoom out'}
            className="w-7 h-7 flex items-center justify-center rounded text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 disabled:opacity-30 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetToFit}
            title={locale === 'fr' ? 'Ajuster à la largeur' : 'Fit to width'}
            className={`px-1.5 h-6 rounded text-[11px] font-mono tabular-nums transition-colors ${
              fitMode ? 'text-blue-700 font-medium' : 'text-zinc-700 hover:bg-zinc-200/60'
            }`}
          >
            {zoom}%
          </button>
          <button
            type="button"
            onClick={() => stepZoom(1)}
            disabled={zoom === ZOOM_STEPS[ZOOM_STEPS.length - 1]}
            aria-label={locale === 'fr' ? 'Zoom avant' : 'Zoom in'}
            className="w-7 h-7 flex items-center justify-center rounded text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 disabled:opacity-30 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {!fitMode && (
            <button
              type="button"
              onClick={resetToFit}
              title={locale === 'fr' ? 'Ajuster' : 'Fit'}
              aria-label={locale === 'fr' ? 'Ajuster à l’écran' : 'Fit to screen'}
              className="w-7 h-7 flex items-center justify-center rounded text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Auto-Fit Paper Sheet Stage */}
      <div
        ref={canvasRef}
        onClick={() => {
          if (openPopover) setOpenPopover(null);
        }}
        className="flex-1 overflow-auto min-h-0 preview-drafting-mat"
      >
        <div className="min-w-full w-max px-3.5 sm:px-7 pt-4 sm:pt-6 pb-28 flex flex-col items-center">
          {/* Paper Container + Aligned Download CTA below right edge */}
          <div className={`flex flex-col ${frameWidthClass} shrink-0`}>
            <div className={`relative ${frameWidthClass} ${frameHeightClass}`}>
              <div
                className={`origin-top-left ${spec.scale} shadow-[0_22px_50px_-14px_rgba(9,45,100,0.22),0_4px_12px_rgba(9,45,100,0.08)] ring-1 ring-slate-900/[0.08] bg-white inline-block rounded-[2px]`}
              >
                {renderPaper(isExtracted && blankPreview)}
              </div>
            </div>

            {/* Bottom-right Download Button & quiet hint right under the sheet */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-[11px] font-medium text-slate-600">
                {interactiveHint
                  ? locale === 'fr'
                    ? 'Touchez une rubrique sur la feuille pour modifier'
                    : 'Click any section on the sheet to edit'
                  : `${
                      paperSize === 'a4'
                        ? 'A4'
                        : locale === 'fr'
                        ? 'Lettre US'
                        : 'Letter'
                    } · ${wordCount} ${locale === 'fr' ? 'mots' : 'words'}`}
              </span>

              {(onDownloadPdf || onDownloadWord) && (
                <div className="flex items-center gap-2 shrink-0">
                  {onDownloadWord && (
                    <button
                      type="button"
                      onClick={onDownloadWord}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-blue-50 hover:border-[#2463EB] text-[#092D64] text-xs font-bold shadow-xs transition-all whitespace-nowrap shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#2463EB]" />
                      <span>Word (.docx)</span>
                    </button>
                  )}
                  {onDownloadPdf && (
                    <button
                      type="button"
                      onClick={onDownloadPdf}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#092D64] hover:bg-[#2463EB] text-white text-xs font-extrabold shadow-md shadow-[#092D64]/20 transition-all whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{locale === 'fr' ? 'Télécharger PDF' : 'Download PDF'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Floating 5-Tool Studio Dock + Upward Popovers */}
      <div className="shrink-0 relative px-3 pb-3 pt-2 bg-[#E8EEF8]/95 border-t border-slate-200/80 z-20">
        {/* POPOVER 1: TEMPLATES CAROUSEL */}
        {openPopover === 'templates' && (
          <div className="absolute bottom-full left-3 right-3 mb-2 bg-white border border-zinc-200 rounded-lg shadow-xl p-3 z-30">
            {templateMode === 'letter' && (
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-blue-100">
                <span className="text-[11px] font-semibold text-[#0F244D]">
                  {locale === 'fr'
                    ? `Modèles de lettre de motivation (${COVER_LETTER_TEMPLATES.length})`
                    : `Cover Letter Templates (${COVER_LETTER_TEMPLATES.length})`}
                </span>
                <span className="text-[10.5px] text-slate-500">
                  {planTier === 'yearly'
                    ? locale === 'fr'
                      ? 'Tous déverrouillés'
                      : 'All unlocked'
                    : planTier === 'pro' || proUnlocked
                    ? locale === 'fr'
                      ? '10 Pro déverrouillés'
                      : '10 Pro unlocked'
                    : locale === 'fr'
                    ? '2 gratuits · 18 verrouillés'
                    : '2 free · 18 locked'}
                </span>
              </div>
            )}
            <div className="flex gap-3 overflow-x-auto pb-1">
              {templateMode === 'letter'
                ? COVER_LETTER_TEMPLATES.map((tpl) => {
                    const selected = resolvedLetterTpl === tpl.id;
                    const locked = isCoverLetterTemplateLocked(
                      tpl.id,
                      planTier ?? (proUnlocked ? 'pro' : 'free')
                    );
                    const displayName = locale === 'fr' ? tpl.nameFr : tpl.name;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          if (locked) {
                            setOpenPopover(null);
                            onRequestUnlock?.(displayName);
                            return;
                          }
                          setBlankPreview(false);
                          onChangeTemplate(tpl.id);
                        }}
                        className="flex flex-col items-center gap-1.5 shrink-0 group"
                      >
                        <div
                          className={`relative p-0.5 rounded transition-all ${
                            selected
                              ? 'ring-2 ring-blue-600'
                              : 'ring-1 ring-transparent group-hover:ring-blue-300'
                          }`}
                        >
                          <div className={locked ? 'opacity-75' : ''}>
                            <CoverLetterMiniPoster id={tpl.id} accentId={design.accent} />
                          </div>
                          {locked && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-0.5 bg-zinc-950/20 rounded-xs flex items-center justify-center"
                            >
                              <span className="w-6 h-6 rounded-full bg-zinc-900/90 text-white flex items-center justify-center shadow-sm">
                                <Lock className="w-3 h-3" />
                              </span>
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[11px] max-w-[92px] truncate inline-flex items-center gap-1 ${
                            selected
                              ? 'font-semibold text-blue-700'
                              : locked
                              ? 'text-zinc-500'
                              : 'text-zinc-700'
                          }`}
                        >
                          {locked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                          <span className="truncate">{displayName}</span>
                        </span>
                      </button>
                    );
                  })
                : TEMPLATE_CATALOG.map((tpl) => {
                    const selected = templateId === tpl.id;
                    const locked = isLayoutTemplateLocked(
                      tpl.id,
                      planTier ?? (proUnlocked ? 'pro' : 'free')
                    );
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          if (locked) {
                            setOpenPopover(null);
                            onRequestUnlock?.(tpl.name);
                            return;
                          }
                          setBlankPreview(false);
                          onChangeTemplate(tpl.id);
                        }}
                        className="flex flex-col items-center gap-1.5 shrink-0 group"
                      >
                        <div
                          className={`relative p-0.5 rounded transition-all ${
                            selected
                              ? 'ring-2 ring-blue-600'
                              : 'ring-1 ring-transparent group-hover:ring-zinc-300'
                          }`}
                        >
                          <div className={locked ? 'opacity-75' : ''}>
                            <TemplateMiniPoster id={tpl.id} accentId={design.accent} />
                          </div>
                          {locked && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-0.5 bg-zinc-950/20 rounded-xs flex items-center justify-center"
                            >
                              <span className="w-6 h-6 rounded-full bg-zinc-900/90 text-white flex items-center justify-center shadow-sm">
                                <Lock className="w-3 h-3" />
                              </span>
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[11px] whitespace-nowrap inline-flex items-center gap-1 ${
                            selected
                              ? 'font-semibold text-zinc-900'
                              : locked
                              ? 'text-zinc-500'
                              : 'text-zinc-700'
                          }`}
                        >
                          {locked && <Lock className="w-2.5 h-2.5" />}
                          <span>{tpl.name}</span>
                        </span>
                      </button>
                    );
                  })}

              {allowExtractedTemplates &&
                extractedTemplates.map((tpl) => {
                  const selected = templateId === tpl.id;
                  const locked = isExtractedTemplateLocked(
                    tpl,
                    planTier ?? (proUnlocked ? 'pro' : 'free'),
                    currentUserId,
                    ownedTemplateIds
                  );
                  const surf =
                    EXTRACTED_SURFACES[tpl.sidebarSurface] ||
                    EXTRACTED_SURFACES.offwhite;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        if (locked) {
                          onRequestUnlock?.(tpl.name);
                          return;
                        }
                        setBlankPreview(false);
                        onChangeTemplate(tpl.id);
                      }}
                      className="flex flex-col items-center gap-1.5 shrink-0 group"
                    >
                      <div
                        className={`relative p-0.5 rounded transition-all ${
                          selected
                            ? 'ring-2 ring-blue-600'
                            : 'ring-1 ring-transparent group-hover:ring-zinc-300'
                        }`}
                      >
                        <div className="w-[82px] h-[112px] bg-white border border-zinc-200 rounded-xs overflow-hidden grid grid-cols-[26px_1fr]">
                          <div className={`${surf.bgClass}`} />
                          <div className="p-2 space-y-1">
                            <div className="h-1.5 bg-zinc-700 rounded-xs w-8" />
                            <div className="h-0.5 bg-zinc-200 rounded-full" />
                            <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
                          </div>
                        </div>
                        {locked && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#0B2351]/90 text-white flex items-center justify-center shadow-sm">
                            <Lock className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] max-w-[84px] truncate inline-flex items-center gap-1 ${
                          selected ? 'font-semibold text-blue-700' : 'text-zinc-600'
                        }`}
                      >
                        {locked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                        <span className="truncate">{tpl.name}</span>
                      </span>
                    </button>
                  );
                })}

              {allowExtractedTemplates && onOpenProfessionBrowser && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover(null);
                    onOpenProfessionBrowser();
                  }}
                  className="flex flex-col items-center gap-1.5 shrink-0"
                >
                  <div className="w-[84px] h-[114px] rounded border border-blue-200 bg-blue-50/50 hover:border-blue-500 hover:bg-blue-50 flex flex-col items-center justify-center gap-1.5 px-2 text-center transition-colors">
                    <LayoutGrid className="w-4 h-4 text-blue-600" />
                    <span className="text-[10.5px] font-semibold text-blue-800 leading-tight">
                      {locale === 'fr'
                        ? `Tous les modèles (${ALL_PROFESSION_TEMPLATES.length})`
                        : `All Templates (${ALL_PROFESSION_TEMPLATES.length})`}
                    </span>
                  </div>
                  <span className="text-[11px] text-blue-700 font-medium whitespace-nowrap">
                    {locale === 'fr' ? '2 gratuits' : '2 free'}
                  </span>
                </button>
              )}

              {allowExtractedTemplates && onOpenTemplateExtractor && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover(null);
                    onOpenTemplateExtractor();
                  }}
                  className="flex flex-col items-center gap-1.5 shrink-0"
                >
                  <div className="w-[84px] h-[114px] rounded border border-dashed border-zinc-300 bg-[#FAFAF8] hover:border-blue-500 hover:bg-blue-50/30 flex flex-col items-center justify-center gap-1.5 px-2 text-center transition-colors">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span className="text-[10.5px] font-medium text-zinc-700 leading-tight">
                      {locale === 'fr' ? 'Extraire un modèle' : 'Extract template'}
                    </span>
                  </div>
                  <span className="text-[11px] text-blue-600 font-medium whitespace-nowrap">
                    + {locale === 'fr' ? 'Importer' : 'Upload'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* POPOVER 2: TYPOGRAPHY (Font Size Slider + Font Family List) */}
        {openPopover === 'font' && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-28 mb-2 w-60 bg-white border border-zinc-200 rounded-lg shadow-xl p-3.5 z-30">
            <div className="pb-3 border-b border-zinc-100">
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-500 mb-2">
                {locale === 'fr' ? 'Taille de police' : 'Font size'}
              </span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={SCALE_STEPS.length - 1}
                  step={1}
                  value={SCALE_STEPS.indexOf(currentFontSize)}
                  onChange={(e) => {
                    const next = SCALE_STEPS[Number(e.target.value)] || 'md';
                    onChangeDesign((prev) => ({ ...prev, fontSize: next }));
                  }}
                  aria-label={locale === 'fr' ? 'Taille de police' : 'Font size'}
                  className="flex-1 accent-blue-600 cursor-pointer h-1.5"
                />
                <span className="text-xs font-mono font-medium text-zinc-700 w-6 text-right">
                  {SCALE_LABELS[currentFontSize]}
                </span>
              </div>
            </div>

            <div className="pt-3">
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-500 mb-1.5">
                {locale === 'fr' ? 'Police de caractères' : 'Font family'}
              </span>
              <div className="max-h-52 overflow-y-auto space-y-0.5">
                {FONT_FAMILY_OPTIONS.map((font) => {
                  const active = currentFontFamily === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() =>
                        onChangeDesign((prev) => ({
                          ...prev,
                          fontFamily: font.id as CVFontFamilyId,
                        }))
                      }
                      className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs transition-colors ${
                        active
                          ? 'bg-blue-50/70 text-zinc-900 font-medium'
                          : 'text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <span className="w-3.5 flex items-center justify-center shrink-0">
                        {active && <Check className="w-3.5 h-3.5 text-blue-600" />}
                      </span>
                      <span className={font.cssClass}>{font.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* POPOVER 3: SPACING & MARGINS (4 Sliders) */}
        {openPopover === 'spacing' && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-20 mb-2 w-68 bg-white border border-zinc-200 rounded-lg shadow-xl p-4 space-y-3.5 z-30">
            <div>
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-600 mb-1.5">
                {locale === 'fr' ? 'Hauteur de ligne' : 'Line height'}
              </span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={LINE_HEIGHT_STEPS.length - 1}
                  step={1}
                  value={LINE_HEIGHT_STEPS.indexOf(currentLineHeight)}
                  onChange={(e) => {
                    const next = LINE_HEIGHT_STEPS[Number(e.target.value)] || 'normal';
                    onChangeDesign((prev) => ({ ...prev, lineHeight: next }));
                  }}
                  aria-label={locale === 'fr' ? 'Hauteur de ligne' : 'Line height'}
                  className="flex-1 accent-blue-600 cursor-pointer h-1.5"
                />
                <span className="text-xs font-mono tabular-nums text-zinc-700 w-8 text-right">
                  {LINE_HEIGHT_META[currentLineHeight].label}
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-600 mb-1.5">
                {locale === 'fr' ? 'Espacement paragraphes' : 'Paragraph spacing'}
              </span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={SCALE_STEPS.length - 1}
                  step={1}
                  value={SCALE_STEPS.indexOf(currentParagraphGap)}
                  onChange={(e) => {
                    const next = SCALE_STEPS[Number(e.target.value)] || 'md';
                    onChangeDesign((prev) => ({ ...prev, paragraphGap: next }));
                  }}
                  aria-label={locale === 'fr' ? 'Espacement paragraphes' : 'Paragraph spacing'}
                  className="flex-1 accent-blue-600 cursor-pointer h-1.5"
                />
                <span className="text-xs font-mono text-zinc-700 w-8 text-right">
                  {SCALE_LABELS[currentParagraphGap]}
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-600 mb-1.5">
                {locale === 'fr' ? 'Espacement sections' : 'Section spacing'}
              </span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={SCALE_STEPS.length - 1}
                  step={1}
                  value={SCALE_STEPS.indexOf(currentSectionGap)}
                  onChange={(e) => {
                    const next = SCALE_STEPS[Number(e.target.value)] || 'md';
                    onChangeDesign((prev) => ({ ...prev, sectionGap: next }));
                  }}
                  aria-label={locale === 'fr' ? 'Espacement sections' : 'Section spacing'}
                  className="flex-1 accent-blue-600 cursor-pointer h-1.5"
                />
                <span className="text-xs font-mono text-zinc-700 w-8 text-right">
                  {SCALE_LABELS[currentSectionGap]}
                </span>
              </div>
            </div>

            <div>
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-600 mb-1.5">
                {locale === 'fr' ? 'Marges de page' : 'Page margins'}
              </span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={SCALE_STEPS.length - 1}
                  step={1}
                  value={SCALE_STEPS.indexOf(currentPageMargin)}
                  onChange={(e) => {
                    const next = SCALE_STEPS[Number(e.target.value)] || 'md';
                    onChangeDesign((prev) => ({ ...prev, pageMargin: next }));
                  }}
                  aria-label={locale === 'fr' ? 'Marges de page' : 'Page margins'}
                  className="flex-1 accent-blue-600 cursor-pointer h-1.5"
                />
                <span className="text-xs font-mono text-zinc-700 w-8 text-right">
                  {SCALE_LABELS[currentPageMargin]}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* POPOVER 4: COLUMN LAYOUT, PAPER, PHOTO & BACKGROUND PATTERNS */}
        {openPopover === 'layout' && (
          <div className="absolute bottom-full right-3 mb-2 w-72 bg-white border border-zinc-200 rounded-lg shadow-xl p-4 space-y-4 z-30">
            <div>
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-600 mb-2">
                {locale === 'fr' ? 'Disposition des colonnes' : 'Column layout'}
              </span>
              <div className="flex items-center gap-2.5">
                {(['left', 'right'] as CVColumnLayout[]).map((side) => {
                  const active = currentColumnLayout === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() =>
                        onChangeDesign((prev) => ({ ...prev, columnLayout: side }))
                      }
                      aria-label={
                        side === 'left'
                          ? locale === 'fr'
                            ? 'Colonne gauche'
                            : 'Left sidebar'
                          : locale === 'fr'
                          ? 'Colonne droite'
                          : 'Right sidebar'
                      }
                      className={`w-14 h-16 p-1.5 rounded-md border bg-white grid gap-1 transition-colors ${
                        side === 'left' ? 'grid-cols-[12px_1fr]' : 'grid-cols-[1fr_12px]'
                      } ${
                        active
                          ? 'border-blue-600 ring-1 ring-blue-600/25'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {side === 'left' ? (
                        <>
                          <div className="bg-zinc-300 rounded-[2px]" />
                          <div className="bg-zinc-200 rounded-[2px]" />
                        </>
                      ) : (
                        <>
                          <div className="bg-zinc-200 rounded-[2px]" />
                          <div className="bg-zinc-300 rounded-[2px]" />
                        </>
                      )}
                    </button>
                  );
                })}

                <div className="flex-1 space-y-1.5 pl-1">
                  <div className="grid grid-cols-2 p-0.5 bg-zinc-100 rounded text-[11px]">
                    {(['a4', 'letter'] as CVPaperSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          onChangeDesign((prev) => ({ ...prev, paperSize: sz }))
                        }
                        className={`py-1 rounded font-medium ${
                          paperSize === sz ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-600'
                        }`}
                      >
                        {sz === 'a4' ? 'A4' : locale === 'fr' ? 'Lettre' : 'Letter'}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 p-0.5 bg-zinc-100 rounded text-[10px]">
                    {(['circle', 'rounded', 'hidden'] as CVPhotoShape[]).map((sh) => (
                      <button
                        key={sh}
                        type="button"
                        onClick={() =>
                          onChangeDesign((prev) => ({ ...prev, photoShape: sh }))
                        }
                        className={`py-1 rounded font-medium capitalize ${
                          design.photoShape === sh
                            ? 'bg-white text-zinc-900 shadow-2xs'
                            : 'text-zinc-600'
                        }`}
                      >
                        {sh === 'hidden' ? (locale === 'fr' ? 'Sans' : 'Off') : sh === 'circle' ? '○' : '▢'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <span className="block text-[10.5px] font-semibold tracking-wide text-zinc-600 mb-2">
                {locale === 'fr' ? 'Arrière-plan' : 'Background pattern'}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {BACKGROUND_PATTERNS.map((pat) => {
                  const active = currentPattern === pat.id;
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      title={locale === 'fr' ? pat.labelFr : pat.label}
                      aria-label={locale === 'fr' ? pat.labelFr : pat.label}
                      onClick={() =>
                        onChangeDesign((prev) => ({
                          ...prev,
                          backgroundPattern: pat.id as CVBackgroundPatternId,
                        }))
                      }
                      className={`h-14 rounded-md border bg-white ${pat.cssClass} transition-colors ${
                        active
                          ? 'border-blue-600 ring-1 ring-blue-600/30'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* POPOVER 5: ACCENT COLOR SWATCHES (7 primary + rainbow wheel for 9 extended tones) */}
        {openPopover === 'color' && (
          <div className="absolute bottom-full right-3 mb-2 bg-white border border-zinc-200 rounded-lg shadow-xl p-2.5 z-30">
            <div className="flex items-center gap-2">
              {PRIMARY_ACCENT_IDS.map((id) => {
                const token = ACCENT_TOKENS[id];
                const active = design.accent === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={locale === 'fr' ? token.nameFr : token.name}
                    aria-label={locale === 'fr' ? token.nameFr : token.name}
                    onClick={() =>
                      onChangeDesign((prev) => ({ ...prev, accent: id }))
                    }
                    className={`w-7 h-7 rounded-full ${token.swatchClass} transition-transform flex items-center justify-center ${
                      active
                        ? 'ring-2 ring-offset-2 ring-blue-600 scale-105'
                        : 'hover:scale-105'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />}
                  </button>
                );
              })}

              <button
                type="button"
                title={locale === 'fr' ? 'Plus de couleurs' : 'More colors'}
                aria-label={locale === 'fr' ? 'Plus de couleurs' : 'More colors'}
                aria-expanded={showExtendedColors}
                onClick={() => setShowExtendedColors((v) => !v)}
                className={`w-7 h-7 rounded-full cv-color-wheel transition-transform flex items-center justify-center ${
                  showExtendedColors || EXTENDED_ACCENT_IDS.includes(design.accent)
                    ? 'ring-2 ring-offset-2 ring-blue-600 scale-105'
                    : 'hover:scale-105'
                }`}
              >
                {EXTENDED_ACCENT_IDS.includes(design.accent) && (
                  <Check className="w-3.5 h-3.5 text-white drop-shadow stroke-[2.5]" />
                )}
              </button>
            </div>

            {showExtendedColors && (
              <div className="mt-2.5 pt-2.5 border-t border-zinc-100 grid grid-cols-9 gap-1.5">
                {EXTENDED_ACCENT_IDS.map((id) => {
                  const token = ACCENT_TOKENS[id];
                  const active = design.accent === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      title={locale === 'fr' ? token.nameFr : token.name}
                      aria-label={locale === 'fr' ? token.nameFr : token.name}
                      onClick={() =>
                        onChangeDesign((prev) => ({ ...prev, accent: id }))
                      }
                      className={`w-6 h-6 rounded-full ${token.swatchClass} transition-transform flex items-center justify-center ${
                        active
                          ? 'ring-2 ring-offset-1 ring-blue-600 scale-110'
                          : 'hover:scale-110'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 text-white stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* The 5-Button Floating White Control Dock */}
        <div className="max-w-md mx-auto bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-lg shadow-[#092D64]/10 px-2 py-1.5 flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => togglePopover('templates')}
            aria-label={s.templates}
            aria-expanded={openPopover === 'templates'}
            className={`h-8 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold transition-all whitespace-nowrap ${
              openPopover === 'templates'
                ? 'bg-[#092D64] text-white shadow-xs'
                : 'text-[#092D64] hover:bg-[#EEF3FA]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{s.templates}</span>
            {openPopover === 'templates' ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          <div className="flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => togglePopover('font')}
              aria-label={locale === 'fr' ? 'Typographie' : 'Typography'}
              aria-expanded={openPopover === 'font'}
              className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 text-xs font-bold transition-all whitespace-nowrap ${
                openPopover === 'font'
                  ? 'bg-[#092D64] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-[#EEF3FA] hover:text-[#092D64]'
              }`}
            >
              <span>Aa</span>
              {openPopover === 'font' ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>

            <button
              type="button"
              onClick={() => togglePopover('spacing')}
              aria-label={locale === 'fr' ? 'Espacement' : 'Spacing'}
              aria-expanded={openPopover === 'spacing'}
              className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 text-xs font-bold transition-all whitespace-nowrap ${
                openPopover === 'spacing'
                  ? 'bg-[#092D64] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-[#EEF3FA] hover:text-[#092D64]'
              }`}
            >
              <AlignJustify className="w-3.5 h-3.5" />
              {openPopover === 'spacing' ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>

            <button
              type="button"
              onClick={() => togglePopover('layout')}
              aria-label={locale === 'fr' ? 'Disposition et arrière-plan' : 'Layout and background'}
              aria-expanded={openPopover === 'layout'}
              className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 text-xs font-bold transition-all whitespace-nowrap ${
                openPopover === 'layout'
                  ? 'bg-[#092D64] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-[#EEF3FA] hover:text-[#092D64]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              {openPopover === 'layout' ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>

            <button
              type="button"
              onClick={() => togglePopover('color')}
              aria-label={locale === 'fr' ? 'Couleur d’accentuation' : 'Accent color'}
              aria-expanded={openPopover === 'color'}
              className={`h-8 px-2.5 rounded-xl inline-flex items-center gap-1 text-xs font-bold transition-all whitespace-nowrap ${
                openPopover === 'color'
                  ? 'bg-[#092D64] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-[#EEF3FA] hover:text-[#092D64]'
              }`}
            >
              <PaintBucket className="w-3.5 h-3.5" />
              {openPopover === 'color' ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
