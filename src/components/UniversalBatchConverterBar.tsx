import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileArchive,
  FileText,
  FolderOpen,
  HardDrive,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  BatchQueueItem,
  convertBatchItem,
  ConvertFormat,
  detectConvertFormatFromFile,
  downloadBatchAsZip,
  fetchRemoteFileByUrl,
  formatFileBytes,
  getAllowedTargetsForFormat,
  getDefaultTargetFormat,
  swapConversionPair,
} from '../utils/batchConverter';
import { ExactLayoutPage } from '../utils/exactLayoutDocx';
import { triggerBlobDownload } from '../utils/documentConverter';
import { shareRealFile } from '../utils/shareDocument';
import { loadStudioDrafts, StudioRecentDraft } from '../utils/studioDrafts';
import { exportEditableDocToWord } from '../utils/documentEditor';
import { Document, Packer, Paragraph, TextRun } from 'docx';

export interface UniversalBatchConverterBarProps {
  locale: UILocale;
  fromFormat: ConvertFormat;
  toFormat: ConvertFormat;
  externalFiles?: File[];
  onExternalFilesConsumed?: () => void;
  onChangePair: (from: ConvertFormat, to: ConvertFormat) => void;
  onInspectExactItem?: (file: File, pages: ExactLayoutPage[], openFullScreen?: boolean) => void;
  onNotify?: (message: string, tone?: 'neutral' | 'error') => void;
}

const ALL_FROM_FORMATS: ConvertFormat[] = ['pdf', 'docx', 'jpg', 'png'];

function formatBadgeLabel(fmt: ConvertFormat): string {
  return fmt.toUpperCase();
}

export const UniversalBatchConverterBar: React.FC<UniversalBatchConverterBarProps> = ({
  locale,
  fromFormat,
  toFormat,
  externalFiles,
  onExternalFilesConsumed,
  onChangePair,
  onInspectExactItem,
  onNotify,
}) => {
  const isFr = locale === 'fr';
  const [queue, setQueue] = useState<BatchQueueItem[]>([]);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(null);
  const [sourceMenuSlot, setSourceMenuSlot] = useState<'top' | 'footer' | null>(null);
  const [urlBarOpen, setUrlBarOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [libraryPickerOpen, setLibraryPickerOpen] = useState(false);
  const [libraryDrafts, setLibraryDrafts] = useState<StudioRecentDraft[]>([]);
  const [runningBatch, setRunningBatch] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const topMenuRef = useRef<HTMLDivElement | null>(null);
  const footerMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sourceMenuSlot) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideTop = topMenuRef.current?.contains(target);
      const insideFooter = footerMenuRef.current?.contains(target);
      if (!insideTop && !insideFooter) {
        setSourceMenuSlot(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [sourceMenuSlot]);

  useEffect(() => {
    if (externalFiles && externalFiles.length > 0) {
      enqueueFiles(externalFiles, true);
      onExternalFilesConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalFiles]);

  const allowedTargets = getAllowedTargetsForFormat(fromFormat);

  const MAX_BATCH_FILES = 10;

  const enqueueFiles = (files: File[], autoConvert = false) => {
    if (files.length === 0) return;
    setLocalError(null);
    const availableSlots = Math.max(0, MAX_BATCH_FILES - queue.length);
    if (availableSlots === 0) {
      setLocalError(
        isFr
          ? `Limite de ${MAX_BATCH_FILES} fichiers par lot atteinte. Videz la liste pour en ajouter d’autres.`
          : `Batch limit of ${MAX_BATCH_FILES} files reached. Clear finished items to add more.`
      );
      return;
    }
    const slice = files.slice(0, availableSlots);
    if (files.length > availableSlots) {
      setLocalError(
        isFr
          ? `Jusqu’à ${MAX_BATCH_FILES} fichiers à la fois (${slice.length} ajoutés sur ${files.length}).`
          : `Up to ${MAX_BATCH_FILES} files per batch (added ${slice.length} of ${files.length}).`
      );
    }
    const created: BatchQueueItem[] = [];
    for (const file of slice) {
      if (file.size > 10 * 1024 * 1024) {
        setLocalError(
          isFr
            ? `${file.name} dépasse la limite de 10 Mo.`
            : `${file.name} exceeds the 10 MB limit.`
        );
        continue;
      }
      const detectedFrom = detectConvertFormatFromFile(file);
      const validTargets = getAllowedTargetsForFormat(detectedFrom);
      const chosenTarget = validTargets.includes(toFormat)
        ? toFormat
        : getDefaultTargetFormat(detectedFrom);
      created.push({
        id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        fromFormat: detectedFrom,
        toFormat: chosenTarget,
        status: 'ready',
      });
    }
    if (created.length === 0) return;
    setQueue((prev) => [...prev, ...created]);
    if (autoConvert) {
      void runItemsConversion(created);
    }
  };

  const runItemsConversion = async (itemsToRun: BatchQueueItem[]) => {
    if (itemsToRun.length === 0) return;
    setRunningBatch(true);
    setBatchProgress({ current: 0, total: itemsToRun.length });
    setLocalError(null);

    let lastExact: { file: File; pages: ExactLayoutPage[] } | null = null;

    for (let idx = 0; idx < itemsToRun.length; idx++) {
      const item = itemsToRun[idx];
      setBatchProgress({ current: idx + 1, total: itemsToRun.length });
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? {
                ...q,
                status: 'converting',
                statusDetail: isFr ? 'Conversion...' : 'Converting...',
                error: undefined,
              }
            : q
        )
      );

      try {
        const res = await convertBatchItem(item, locale, (detail) => {
          setQueue((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, statusDetail: detail } : q))
          );
        });

        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: 'finished',
                  statusDetail: undefined,
                  outputBlob: res.blob,
                  outputFileName: res.fileName,
                  outputSizeBytes: res.sizeBytes,
                  engineLabel: res.engineLabel,
                  exactPages: res.exactPages,
                }
              : q
          )
        );

        if (res.exactPages && res.exactPages.length > 0) {
          lastExact = { file: item.file, pages: res.exactPages };
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : isFr
            ? 'Échec de la conversion.'
            : 'Conversion failed.';
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'error', statusDetail: undefined, error: msg } : q
          )
        );
      }
    }

    setRunningBatch(false);
    setBatchProgress(null);
    if (lastExact && onInspectExactItem) {
      onInspectExactItem(lastExact.file, lastExact.pages, false);
    }
  };

  const handleConvertAllPending = () => {
    const pending = queue.filter((q) => q.status === 'ready' || q.status === 'error');
    if (pending.length === 0) return;
    void runItemsConversion(pending);
  };

  const handleFetchUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || fetchingUrl) return;
    setFetchingUrl(true);
    setLocalError(null);
    try {
      const file = await fetchRemoteFileByUrl(urlInput.trim(), locale);
      enqueueFiles([file], true);
      setUrlInput('');
      setUrlBarOpen(false);
      onNotify?.(
        isFr ? `Importé depuis le lien : ${file.name}` : `Imported from URL: ${file.name}`,
        'neutral'
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de télécharger ce lien.'
          : 'Could not fetch file from URL.'
      );
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleOpenLibraryPicker = () => {
    setSourceMenuSlot(null);
    setUrlBarOpen(false);
    const drafts = loadStudioDrafts();
    setLibraryDrafts(drafts);
    setLibraryPickerOpen(true);
  };

  const handleImportFromLibrary = async (draft: StudioRecentDraft) => {
    setLocalError(null);
    try {
      let blob: Blob;
      if (draft.doc) {
        // Build real .docx blob from saved Word draft
        const paragraphs: Paragraph[] = [];
        if (draft.doc.title) {
          paragraphs.push(
            new Paragraph({
              children: [new TextRun({ text: draft.doc.title, bold: true, size: 32 })],
            })
          );
        }
        for (const blk of draft.doc.blocks || []) {
          if (blk.text?.trim()) {
            paragraphs.push(
              new Paragraph({
                children: [new TextRun({ text: blk.text.trim(), bold: Boolean(blk.bold), size: 22 })],
              })
            );
          }
        }
        const doc = new Document({ sections: [{ children: paragraphs.length ? paragraphs : [new Paragraph(' ')] }] });
        blob = await Packer.toBlob(doc);
      } else {
        const doc = new Document({
          sections: [
            {
              children: [
                new Paragraph({
                  children: [new TextRun({ text: draft.title || 'SWEETO Document', bold: true, size: 28 })],
                }),
              ],
            },
          ],
        });
        blob = await Packer.toBlob(doc);
      }
      // Keep unused import warning away while keeping helper available
      void exportEditableDocToWord;
      const safeName = `${(draft.title || 'document').replace(/[^a-zA-Z0-9À-ÿ._ -]/g, '_')}.docx`;
      const file = new File([blob], safeName, {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      setLibraryPickerOpen(false);
      enqueueFiles([file], true);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Could not load draft.');
    }
  };

  const finishedItems = queue.filter((q) => q.status === 'finished' && q.outputBlob && q.outputFileName);
  const pendingCount = queue.filter((q) => q.status === 'ready' || q.status === 'error').length;

  const renderAddSplitButton = (slot: 'top' | 'footer') => {
    const compact = slot === 'footer';
    const isOpen = sourceMenuSlot === slot;
    return (
    <div ref={slot === 'top' ? topMenuRef : footerMenuRef} className="relative inline-flex items-stretch">
      <button
        type="button"
        disabled={runningBatch}
        onClick={() => {
          setSourceMenuSlot(null);
          fileInputRef.current?.click();
        }}
        className={`${
          compact ? 'h-9 px-3.5 text-xs' : 'h-10 px-4 text-xs sm:text-sm'
        } rounded-l-xl bg-[#092D64] hover:bg-[#2463EB] disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 transition-colors`}
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{queue.length > 0 ? (isFr ? 'Ajouter des fichiers' : 'Add more files') : isFr ? 'Ajouter fichiers (Lot)' : 'Batch add files'}</span>
      </button>
      <button
        type="button"
        disabled={runningBatch}
        onClick={() => setSourceMenuSlot((cur) => (cur === slot ? null : slot))}
        aria-label={isFr ? 'Choisir la source' : 'Choose import source'}
        className={`${
          compact ? 'h-9 px-2.5' : 'h-10 px-3'
        } rounded-r-xl bg-[#071F46] hover:bg-[#2463EB] disabled:opacity-50 border-l border-white/15 text-white inline-flex items-center justify-center transition-colors`}
      >
        <ChevronDown className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="absolute right-0 sm:left-0 top-full mt-1.5 w-60 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-40 text-left">
          <button
            type="button"
            onClick={() => {
              setSourceMenuSlot(null);
              setUrlBarOpen(false);
              setLibraryPickerOpen(false);
              fileInputRef.current?.click();
            }}
            className="w-full px-3.5 py-2.5 text-xs font-bold text-[#14233B] hover:bg-blue-50 flex items-center gap-2.5"
          >
            <HardDrive className="w-4 h-4 text-[#2463EB]" />
            <span>{isFr ? 'Depuis mon appareil' : 'From my computer / device'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceMenuSlot(null);
              setLibraryPickerOpen(false);
              setUrlBarOpen((v) => !v);
            }}
            className="w-full px-3.5 py-2.5 text-xs font-bold text-[#14233B] hover:bg-blue-50 flex items-center gap-2.5"
          >
            <Link2 className="w-4 h-4 text-[#2463EB]" />
            <span>{isFr ? 'Par lien URL (https://)' : 'By URL (https://)'}</span>
          </button>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            onClick={handleOpenLibraryPicker}
            className="w-full px-3.5 py-2.5 text-xs font-bold text-[#14233B] hover:bg-blue-50 flex items-center gap-2.5"
          >
            <FolderOpen className="w-4 h-4 text-emerald-600" />
            <span>{isFr ? 'Depuis Ma Bibliothèque SWEETO' : 'From My SWEETO Library'}</span>
          </button>
        </div>
      )}
    </div>
    );
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="application/pdf,.pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          e.target.value = '';
          if (picked.length > 0) enqueueFiles(picked, true);
        }}
        className="hidden"
      />

      {/* CloudConvert-Inspired Universal Format Swapper + Multi-Source Bar */}
      <div className="rounded-2xl bg-gradient-to-r from-[#092D64] via-[#0F387A] to-[#174BA6] text-white p-4 sm:p-5 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* From Format Card */}
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-200">
              {isFr ? 'De' : 'From'}
            </span>
            <select
              aria-label={isFr ? 'Format source' : 'Source format'}
              value={fromFormat}
              onChange={(e) => {
                const nextFrom = e.target.value as ConvertFormat;
                const nextTargets = getAllowedTargetsForFormat(nextFrom);
                onChangePair(
                  nextFrom,
                  nextTargets.includes(toFormat) ? toFormat : getDefaultTargetFormat(nextFrom)
                );
              }}
              className="bg-transparent text-white text-xs sm:text-sm font-extrabold focus:outline-none cursor-pointer"
            >
              {ALL_FROM_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt} className="text-[#092D64]">
                  {formatBadgeLabel(fmt)}
                </option>
              ))}
            </select>
          </div>

          {/* Swap Direction Button */}
          <button
            type="button"
            onClick={() => {
              const swapped = swapConversionPair(fromFormat, toFormat);
              onChangePair(swapped.from, swapped.to);
            }}
            title={isFr ? 'Inverser le sens' : 'Swap direction'}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-sky-200 transition-transform active:scale-95"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          {/* To Format Card */}
          <div className="flex items-center gap-2 bg-white/15 border border-sky-300/40 rounded-xl px-3 py-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-200">
              {isFr ? 'Vers' : 'To'}
            </span>
            <select
              aria-label={isFr ? 'Format cible' : 'Target format'}
              value={toFormat}
              onChange={(e) => onChangePair(fromFormat, e.target.value as ConvertFormat)}
              className="bg-transparent text-white text-xs sm:text-sm font-extrabold focus:outline-none cursor-pointer"
            >
              {allowedTargets.map((fmt) => (
                <option key={fmt} value={fmt} className="text-[#092D64]">
                  {formatBadgeLabel(fmt)}
                </option>
              ))}
            </select>
          </div>

          <span className="hidden xl:inline text-xs text-blue-100/80 pl-1">
            {isFr
              ? 'Jusqu’à 10 fichiers à la fois · Appareil, Lien URL ou Bibliothèque'
              : 'Convert up to 10 files at once · Device, URL, or Library'}
          </span>
        </div>

        {/* Right: Multi-Source Split Button */}
        <div className="flex flex-wrap items-center gap-2">{renderAddSplitButton('top')}</div>
      </div>

      {/* Inline "Import by URL" Bar */}
      {urlBarOpen && (
        <form
          onSubmit={handleFetchUrl}
          className="rounded-xl bg-white border border-blue-200 p-3 sm:p-3.5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-blue-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={
                isFr
                  ? 'Collez un lien direct vers un PDF, .docx ou image (https://...)'
                  : 'Paste a direct link to a PDF, .docx, or image (https://...)'
              }
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F5F7FB] border border-slate-200 text-xs font-medium text-[#14233B] focus:outline-none focus:border-[#2463EB]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={fetchingUrl || !urlInput.trim()}
              className="h-10 px-4 rounded-lg bg-[#2463EB] hover:bg-[#092D64] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              {fetchingUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isFr ? 'Importer & Convertir' : 'Fetch & Convert'}</span>
            </button>
            <button
              type="button"
              onClick={() => setUrlBarOpen(false)}
              aria-label={isFr ? 'Fermer' : 'Close'}
              className="h-10 w-10 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Inline "From My SWEETO Library" Picker */}
      {libraryPickerOpen && (
        <div className="rounded-xl bg-white border border-blue-200 p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-extrabold text-[#092D64] inline-flex items-center gap-1.5">
              <FolderOpen className="w-4 h-4 text-emerald-600" />
              <span>{isFr ? 'Choisir depuis Ma Bibliothèque SWEETO' : 'Pick from My SWEETO Library'}</span>
            </div>
            <button
              type="button"
              onClick={() => setLibraryPickerOpen(false)}
              aria-label={isFr ? 'Fermer' : 'Close'}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {libraryDrafts.length === 0 ? (
            <p className="text-xs text-slate-500">
              {isFr
                ? 'Aucun brouillon sauvegardé dans votre bibliothèque pour le moment.'
                : 'No saved Studio drafts found in your library yet.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {libraryDrafts.slice(0, 9).map((draft) => (
                <button
                  key={draft.id}
                  type="button"
                  onClick={() => void handleImportFromLibrary(draft)}
                  className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#2463EB] hover:bg-blue-50/50 flex items-center gap-2.5 transition-colors"
                >
                  <FileText className="w-4 h-4 text-[#2463EB] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#14233B] truncate">{draft.title}</div>
                    <div className="text-[10px] font-mono text-slate-500">{draft.type}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {batchProgress && runningBatch && (
        <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#092D64] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-[#2463EB] animate-spin" />
            <span>
              {isFr
                ? `Conversion du lot : fichier ${batchProgress.current} sur ${batchProgress.total}...`
                : `Batch converting: file ${batchProgress.current} of ${batchProgress.total}...`}
            </span>
          </span>
          <span className="font-mono text-[#2463EB]">
            {Math.round((batchProgress.current / Math.max(1, batchProgress.total)) * 100)}%
          </span>
        </div>
      )}

      {localError && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
          {localError}
        </div>
      )}

      {/* Batch Queue List (CloudConvert-Style Clean Rows) */}
      {queue.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="divide-y divide-slate-100">
            {queue.map((item) => {
              const rowTargets = getAllowedTargetsForFormat(item.fromFormat);
              return (
                <div
                  key={item.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  {/* Left: File Info + Status */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#EEF3FA] text-[#092D64] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-extrabold text-[#14233B] truncate max-w-[260px] sm:max-w-[360px]">
                          {item.status === 'finished' && item.outputFileName
                            ? item.outputFileName
                            : item.file.name}
                        </span>
                        {item.status === 'finished' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{isFr ? 'TERMINÉ' : 'FINISHED'}</span>
                          </span>
                        )}
                        {item.status === 'converting' && (
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-extrabold uppercase inline-flex items-center gap-1">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>{item.statusDetail || (isFr ? 'EN COURS' : 'CONVERTING')}</span>
                          </span>
                        )}
                        {item.status === 'ready' && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-extrabold uppercase">
                            {isFr ? 'PRÊT' : 'READY'}
                          </span>
                        )}
                        {item.status === 'error' && (
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-extrabold uppercase">
                            {isFr ? 'ERREUR' : 'ERROR'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span className="font-mono">
                          {item.status === 'finished' && item.outputSizeBytes
                            ? formatFileBytes(item.outputSizeBytes)
                            : formatFileBytes(item.file.size)}
                        </span>
                        {item.engineLabel && (
                          <span className="px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 font-bold text-[10px]">
                            {item.engineLabel}
                          </span>
                        )}
                        {item.error && <span className="text-rose-600 font-semibold">{item.error}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Right: Format Selector + Row Actions */}
                  <div className="flex items-center gap-2 flex-wrap justify-end shrink-0">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F7FB] border border-slate-200 text-[11px] font-bold text-[#092D64]">
                      <span>{formatBadgeLabel(item.fromFormat)}</span>
                      <span className="text-slate-400">→</span>
                      <select
                        disabled={item.status === 'converting'}
                        value={item.toFormat}
                        onChange={(e) => {
                          const nextTo = e.target.value as ConvertFormat;
                          setQueue((prev) =>
                            prev.map((q) =>
                              q.id === item.id
                                ? {
                                    ...q,
                                    toFormat: nextTo,
                                    status: 'ready',
                                    outputBlob: undefined,
                                    outputFileName: undefined,
                                  }
                                : q
                            )
                          );
                        }}
                        className="bg-transparent font-extrabold focus:outline-none cursor-pointer"
                      >
                        {rowTargets.map((t) => (
                          <option key={t} value={t}>
                            {formatBadgeLabel(t)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {item.status === 'finished' && item.exactPages && onInspectExactItem && (
                      <button
                        type="button"
                        onClick={() => onInspectExactItem(item.file, item.exactPages!, true)}
                        className="h-8 px-2.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#092D64] text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Plein écran / Éditer' : 'Full Screen / Edit'}</span>
                      </button>
                    )}

                    {item.status === 'finished' && item.outputBlob && item.outputFileName ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await shareRealFile(
                              item.outputBlob!,
                              item.outputFileName!,
                              { title: item.outputFileName!, locale }
                            );
                            if (res.message) onNotify?.(res.message, 'neutral');
                          }}
                          title={isFr ? 'Partager le fichier sur WhatsApp' : 'Share real file to WhatsApp'}
                          className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerBlobDownload(item.outputBlob!, item.outputFileName!)}
                          className="h-8 px-3.5 rounded-lg bg-[#092D64] hover:bg-[#2463EB] text-white text-[11px] font-bold inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{isFr ? 'Télécharger' : 'Download'}</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={item.status === 'converting' || runningBatch}
                        onClick={() => void runItemsConversion([item])}
                        className="h-8 px-3 rounded-lg bg-[#2463EB] hover:bg-[#092D64] disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{isFr ? 'Convertir' : 'Convert'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={item.status === 'converting'}
                      onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                      aria-label={isFr ? 'Retirer' : 'Remove'}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Queue Footer Action Bar */}
          <div className="px-4 py-3 bg-[#F5F7FB] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {renderAddSplitButton('footer')}
              <button
                type="button"
                disabled={runningBatch}
                onClick={() => setQueue([])}
                className="h-9 px-3 rounded-lg text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50"
              >
                {isFr ? 'Vider la liste' : 'Clear all'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              {pendingCount > 0 && (
                <button
                  type="button"
                  disabled={runningBatch}
                  onClick={handleConvertAllPending}
                  className="h-9 px-4 rounded-xl bg-[#2463EB] hover:bg-[#092D64] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  {runningBatch ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isFr ? `Tout convertir (${pendingCount})` : `Convert All (${pendingCount})`}
                  </span>
                </button>
              )}
              {finishedItems.length >= 2 && (
                <button
                  type="button"
                  onClick={() =>
                    void downloadBatchAsZip(
                      finishedItems.map((i) => ({
                        fileName: i.outputFileName!,
                        blob: i.outputBlob!,
                      }))
                    )
                  }
                  className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
                >
                  <FileArchive className="w-3.5 h-3.5" />
                  <span>
                    {isFr
                      ? `Tout télécharger (.zip · ${finishedItems.length})`
                      : `Download All (.zip · ${finishedItems.length})`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
