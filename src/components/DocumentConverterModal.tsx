import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Download,
  Eye,
  FileEdit,
  FileImage,
  FileStack,
  FileText,
  ImagePlus,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  Scissors,
  Share2,
  Shrink,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { UILocale } from '../types/cv';
import {
  convertImagesToPdf,
  downloadStructuredDocAsWord,
  downloadTextAsPdf,
  ExtractedDocStructure,
  extractDocumentForWord,
  extractDocxPreviewText,
  extractPdfPages,
  getPdfPageCount,
  mergePdfFiles,
  parsePageSelection,
  RenderedPdfPageImage,
  renderPdfFirstPageThumbnail,
  renderPdfToImages,
  triggerBlobDownload,
  triggerDataUrlDownload,
} from '../utils/documentConverter';
import {
  buildExactLayoutDocxBlob,
  downloadExactLayoutDocx,
  ExactLayoutPage,
  extractExactLayoutPages,
} from '../utils/exactLayoutDocx';
import { ConvertFormat } from '../utils/batchConverter';
import { shareRealFile } from '../utils/shareDocument';
import { UniversalBatchConverterBar } from './UniversalBatchConverterBar';

import { DocumentEditorSeed } from './DocumentEditorModal';

export type ConverterToolId =
  | 'pdf-to-word'
  | 'pdf-to-image'
  | 'image-to-word'
  | 'image-to-pdf'
  | 'word-to-pdf'
  | 'merge-split'
  | 'compress';

interface DocumentConverterModalProps {
  initialTool?: ConverterToolId;
  locale: UILocale;
  onClose: () => void;
  onNotify?: (message: string, tone?: 'neutral' | 'error') => void;
  onOpenInEditor?: (seed: DocumentEditorSeed) => void;
}

interface ImagePdfItem {
  id: string;
  file: File;
  previewUrl: string;
}

interface MergePdfItem {
  id: string;
  file: File;
  thumbUrl: string;
  pageCount: number;
}

interface WordSourcePreview {
  dataUrl: string;
  pageCount?: number;
  isObjectUrl?: boolean;
}

interface LightboxState {
  src: string;
  title: string;
  subtitle?: string;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function formatPageNumbersToSpec(zeroBasedIndices: number[]): string {
  const sorted = Array.from(new Set(zeroBasedIndices))
    .map((i) => i + 1)
    .sort((a, b) => a - b);
  if (sorted.length === 0) return '';

  const ranges: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    if (current === end + 1) {
      end = current;
    } else {
      ranges.push(start === end ? `${start}` : `${start}-${end}`);
      start = current;
      end = current;
    }
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`);
  return ranges.join(', ');
}

function classifyDocxLine(line: string, index: number): 'title' | 'heading' | 'bullet' | 'body' {
  const trimmed = line.trim();
  if (index === 0 && trimmed.length < 90) return 'title';
  if (/^[-•*]\s+/.test(trimmed)) return 'bullet';
  if (
    trimmed.length < 70 &&
    (trimmed === trimmed.toUpperCase() || /^[A-Z0-9][A-Za-zÀ-ÿ0-9 &/-]{2,55}$/.test(trimmed))
  ) {
    return 'heading';
  }
  return 'body';
}

export const DocumentConverterModal: React.FC<DocumentConverterModalProps> = ({
  initialTool = 'pdf-to-word',
  locale,
  onClose,
  onNotify,
  onOpenInEditor,
}) => {
  const isFr = locale === 'fr';
  const [tool, setTool] = useState<ConverterToolId>(initialTool);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // PDF/Image -> Word state
  const [wordFile, setWordFile] = useState<File | null>(null);
  const [wordSourcePreview, setWordSourcePreview] = useState<WordSourcePreview | null>(null);
  const [extractedDoc, setExtractedDoc] = useState<ExtractedDocStructure | null>(null);
  const [exactPages, setExactPages] = useState<ExactLayoutPage[]>([]);
  const [exactPageIdx, setExactPageIdx] = useState(0);
  const [showExactOutlines, setShowExactOutlines] = useState(false);
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null);
  const [exactFullScreen, setExactFullScreen] = useState(false);
  const [exactFullZoom, setExactFullZoom] = useState(115);
  const [peekOriginalInFull, setPeekOriginalInFull] = useState(false);
  const [pendingBatchFiles, setPendingBatchFiles] = useState<File[]>([]);
  const [wordExportMode, setWordExportMode] = useState<'exact-editable' | 'structured'>(
    'exact-editable'
  );
  const [loadingStructured, setLoadingStructured] = useState(false);

  // PDF -> Image state
  const [pdfImgFile, setPdfImgFile] = useState<File | null>(null);
  const [imgFormat, setImgFormat] = useState<'png' | 'jpeg'>('png');
  const [imgQualityScale, setImgQualityScale] = useState<1.5 | 2.2>(2.2);
  const [renderedPages, setRenderedPages] = useState<RenderedPdfPageImage[]>([]);

  // Image -> PDF state
  const [imagesForPdf, setImagesForPdf] = useState<ImagePdfItem[]>([]);
  const [paperSize, setPaperSize] = useState<'a4' | 'letter'>('a4');

  // Word -> PDF state
  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [docxPreviewText, setDocxPreviewText] = useState<string | null>(null);

  // Merge / Split PDF state
  const [pdfToolMode, setPdfToolMode] = useState<'merge' | 'split'>('merge');
  const [mergeFiles, setMergeFiles] = useState<MergePdfItem[]>([]);
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitTotalPages, setSplitTotalPages] = useState<number>(0);
  const [splitSpec, setSplitSpec] = useState('1-2');
  const [splitPageThumbs, setSplitPageThumbs] = useState<RenderedPdfPageImage[]>([]);

  // Free Compress PDF / Image State (WhatsApp / <200KB / <500KB)
  const [compressFile, setCompressFile] = useState<File | null>(null);
  const [compressLevel, setCompressLevel] = useState<'whatsapp' | 'balanced' | 'high'>('whatsapp');
  const [compressResult, setCompressResult] = useState<{
    blob: Blob;
    filename: string;
    originalBytes: number;
    compressedBytes: number;
    previewUrl?: string;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const trackObjectUrl = (url: string) => {
    objectUrlsRef.current.add(url);
    return url;
  };

  const releaseObjectUrl = (url?: string | null) => {
    if (!url || !url.startsWith('blob:')) return;
    URL.revokeObjectURL(url);
    objectUrlsRef.current.delete(url);
  };

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  useEffect(() => {
    if (!lightbox && !exactFullScreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingBoxId) {
          setEditingBoxId(null);
        } else if (exactFullScreen) {
          setExactFullScreen(false);
        } else if (lightbox) {
          setLightbox(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox, exactFullScreen, editingBoxId]);

  const resetMessages = () => {
    setError(null);
    setSuccessMsg(null);
  };

  const switchTool = (next: ConverterToolId) => {
    if (
      (tool === 'pdf-to-word' && next === 'image-to-word') ||
      (tool === 'image-to-word' && next === 'pdf-to-word')
    ) {
      if (wordSourcePreview?.isObjectUrl) {
        releaseObjectUrl(wordSourcePreview.dataUrl);
      }
      setWordFile(null);
      setWordSourcePreview(null);
      setExtractedDoc(null);
      setExactPages([]);
      setExactPageIdx(0);
      setEditingBoxId(null);
    }
    setTool(next);
    resetMessages();
  };

  const tools: {
    id: ConverterToolId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'pdf-to-word',
      label: isFr ? 'PDF → Word' : 'PDF to Word',
      icon: FileText,
    },
    {
      id: 'pdf-to-image',
      label: isFr ? 'PDF → Image' : 'PDF to Image',
      icon: FileImage,
    },
    {
      id: 'image-to-word',
      label: isFr ? 'Image → Word' : 'Image to Word',
      icon: FileText,
    },
    {
      id: 'image-to-pdf',
      label: isFr ? 'Image → PDF' : 'Image to PDF',
      icon: ImagePlus,
    },
    {
      id: 'word-to-pdf',
      label: isFr ? 'Word → PDF' : 'Word to PDF',
      icon: FileText,
    },
    {
      id: 'merge-split',
      label: isFr ? 'Fusionner / Diviser PDF' : 'Merge & Split PDF',
      icon: FileStack,
    },
    {
      id: 'compress',
      label: isFr ? 'Compresser (Gratuit)' : 'Compress (Free)',
      icon: Shrink,
    },
  ];

  // Derived states for previews
  const selectedSplitIndices = useMemo(() => {
    if (splitTotalPages <= 0) return new Set<number>();
    return new Set(parsePageSelection(splitSpec, splitTotalPages));
  }, [splitSpec, splitTotalPages]);

  const totalMergePages = useMemo(
    () => mergeFiles.reduce((acc, item) => acc + item.pageCount, 0),
    [mergeFiles]
  );

  const docxStats = useMemo(() => {
    if (!docxPreviewText) return { words: 0, lines: [] as string[], estPages: 0 };
    const lines = docxPreviewText.split('\n');
    const words = docxPreviewText.trim() ? docxPreviewText.trim().split(/\s+/).length : 0;
    const estPages = Math.max(1, Math.ceil(words / 420));
    return { words, lines, estPages };
  }, [docxPreviewText]);

  // Handlers
  const handleExtractToWord = async (file: File) => {
    resetMessages();
    if (file.size > MAX_FILE_BYTES) {
      setError(
        isFr ? 'Fichier trop volumineux (max 10 Mo).' : 'File is larger than 10 MB.'
      );
      return;
    }

    if (wordSourcePreview?.isObjectUrl) {
      releaseObjectUrl(wordSourcePreview.dataUrl);
    }

    setWordFile(file);
    setWordSourcePreview(null);
    setExtractedDoc(null);
    setExactPages([]);
    setExactPageIdx(0);
    setEditingBoxId(null);
    setWordExportMode('exact-editable');
    setBusy(true);
    setStatusText(
      isFr
        ? 'Analyse de la mise en page exacte (logos, tableaux, bordures et zones éditables)...'
        : 'Analyzing exact page layout (logos, borders, stamps & editable text boxes)...'
    );

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    // Immediately show quick source preview while exact layout engine processes
    if (!isPdf) {
      const url = trackObjectUrl(URL.createObjectURL(file));
      setWordSourcePreview({ dataUrl: url, isObjectUrl: true, pageCount: 1 });
    } else {
      void renderPdfFirstPageThumbnail(file, 0.8)
        .then((thumb) => {
          if (thumb.dataUrl) {
            setWordSourcePreview((prev) =>
              prev ?? {
                dataUrl: thumb.dataUrl,
                pageCount: thumb.pageCount,
                isObjectUrl: false,
              }
            );
          }
        })
        .catch(() => {});
    }

    try {
      const pages = await extractExactLayoutPages(file, (msg) => setStatusText(msg));
      setExactPages(pages);
      if (pages[0]?.originalDataUrl) {
        setWordSourcePreview({
          dataUrl: pages[0].originalDataUrl,
          pageCount: pages.length,
          isObjectUrl: false,
        });
      }
      const totalBoxes = pages.reduce((acc, p) => acc + p.boxes.length, 0);
      setSuccessMsg(
        isFr
          ? `Mise en page exacte prête (${pages.length} page(s), ${totalBoxes} zones de texte modifiables). Cliquez sur n’importe quel texte ou téléchargez le .docx !`
          : `Exact layout ready (${pages.length} page(s), ${totalBoxes} editable text boxes). Click any text to edit inline or download .docx!`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Conversion impossible pour le moment.'
          : 'Conversion failed right now.'
      );
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const ensureStructuredExtraction = async (): Promise<ExtractedDocStructure | null> => {
    if (extractedDoc) return extractedDoc;
    if (!wordFile) return null;
    setLoadingStructured(true);
    setError(null);
    try {
      const doc = await extractDocumentForWord(wordFile, locale);
      setExtractedDoc(doc);
      return doc;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Extraction structurée impossible.'
          : 'Could not build reflowable tables right now.'
      );
      return null;
    } finally {
      setLoadingStructured(false);
    }
  };

  const handleSwitchWordMode = (nextMode: 'exact-editable' | 'structured') => {
    setWordExportMode(nextMode);
    if (nextMode === 'structured' && !extractedDoc && wordFile && !loadingStructured) {
      void ensureStructuredExtraction();
    }
  };

  const handleUpdateExactBoxText = (pageIndex: number, boxId: string, nextText: string) => {
    setExactPages((prev) =>
      prev.map((pg, idx) =>
        idx !== pageIndex
          ? pg
          : {
              ...pg,
              boxes: pg.boxes.map((b) => (b.id === boxId ? { ...b, text: nextText } : b)),
            }
      )
    );
  };

  const handleDownloadExtractedWord = async () => {
    if (!wordFile) return;
    setBusy(true);
    resetMessages();
    try {
      if (wordExportMode === 'exact-editable') {
        if (exactPages.length === 0) return;
        setStatusText(
          isFr
            ? 'Assemblage du fichier Word (.docx) à mise en page exacte...'
            : 'Building layout-exact editable Word (.docx) file...'
        );
        await downloadExactLayoutDocx(exactPages, wordFile.name);
      } else {
        const doc = extractedDoc || (await ensureStructuredExtraction());
        if (!doc) return;
        await downloadStructuredDocAsWord(doc, wordFile.name);
      }
      const msg = isFr
        ? 'Fichier Word (.docx) téléchargé — ouvrez-le dans Microsoft Word pour éditer chaque texte !'
        : 'Word (.docx) downloaded — open in Microsoft Word to edit any text in place!';
      setSuccessMsg(msg);
      onNotify?.(msg, 'neutral');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleShareExtractedWord = async () => {
    if (!wordFile || exactPages.length === 0) return;
    setBusy(true);
    resetMessages();
    try {
      setStatusText(
        isFr ? 'Préparation du fichier Word (.docx) pour WhatsApp...' : 'Preparing Word (.docx) file to share...'
      );
      const blob = await buildExactLayoutDocxBlob(exactPages);
      const baseName = wordFile.name.replace(/\.[^.]+$/, '') || 'document';
      const res = await shareRealFile(blob, `${baseName}.docx`, {
        title: `${baseName}.docx`,
        locale,
      });
      if (res.message) {
        setSuccessMsg(res.message);
        onNotify?.(res.message, 'neutral');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Share failed.');
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleRenderPdfImages = async (
    file: File,
    formatOverride?: 'png' | 'jpeg',
    scaleOverride?: 1.5 | 2.2
  ) => {
    const activeFormat = formatOverride ?? imgFormat;
    const activeScale = scaleOverride ?? imgQualityScale;
    resetMessages();
    if (file.size > MAX_FILE_BYTES * 2) {
      setError(isFr ? 'PDF trop volumineux (max 20 Mo).' : 'PDF exceeds 20 MB limit.');
      return;
    }
    setPdfImgFile(file);
    setRenderedPages([]);
    setBusy(true);
    try {
      const pages = await renderPdfToImages(
        file,
        activeFormat,
        activeScale,
        (cur, tot) =>
          setStatusText(
            isFr
              ? `Rendu de la page ${cur} sur ${tot}...`
              : `Rendering page ${cur} of ${tot}...`
          )
      );
      setRenderedPages(pages);
      const msg = isFr
        ? `${pages.length} page(s) prête(s) en ${activeFormat === 'jpeg' ? 'JPG' : 'PNG'}`
        : `${pages.length} page(s) ready in ${activeFormat === 'jpeg' ? 'JPG' : 'PNG'}`;
      setSuccessMsg(msg);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de lire ce PDF.'
          : 'Could not render this PDF.'
      );
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleDownloadAllImages = () => {
    if (!pdfImgFile || renderedPages.length === 0) return;
    const base = pdfImgFile.name.replace(/\.pdf$/i, '') || 'page';
    const ext = imgFormat === 'jpeg' ? 'jpg' : 'png';
    renderedPages.forEach((p, idx) => {
      setTimeout(() => {
        triggerDataUrlDownload(p.dataUrl, `${base}-page-${p.pageNumber}.${ext}`);
      }, idx * 140);
    });
    onNotify?.(
      isFr
        ? `Téléchargement de ${renderedPages.length} image(s)...`
        : `Downloading ${renderedPages.length} image(s)...`,
      'neutral'
    );
  };

  const handleAddImagesForPdf = (list: File[]) => {
    resetMessages();
    const additions: ImagePdfItem[] = list.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: trackObjectUrl(URL.createObjectURL(file)),
    }));
    setImagesForPdf((prev) => [...prev, ...additions]);
  };

  const handleRemoveImageForPdf = (idx: number) => {
    setImagesForPdf((prev) => {
      const target = prev[idx];
      if (target) releaseObjectUrl(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleBuildImagesPdf = async () => {
    if (imagesForPdf.length === 0) return;
    resetMessages();
    setBusy(true);
    setStatusText(isFr ? 'Création du PDF...' : 'Building PDF...');
    try {
      await convertImagesToPdf(
        imagesForPdf.map((item) => item.file),
        paperSize
      );
      const msg = isFr
        ? `PDF créé avec ${imagesForPdf.length} page(s)`
        : `Created PDF with ${imagesForPdf.length} page(s)`;
      setSuccessMsg(msg);
      onNotify?.(msg, 'neutral');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build PDF.');
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleSelectDocxForPdf = async (file: File) => {
    resetMessages();
    if (file.size > MAX_FILE_BYTES) {
      setError(
        isFr ? 'Fichier trop volumineux (max 10 Mo).' : 'File is larger than 10 MB.'
      );
      return;
    }
    setDocxFile(file);
    setDocxPreviewText(null);
    setBusy(true);
    setStatusText(
      isFr ? 'Lecture du document Word pour aperçu...' : 'Loading Word document preview...'
    );
    try {
      const text = await extractDocxPreviewText(file, locale);
      setDocxPreviewText(text);
      setSuccessMsg(
        isFr
          ? 'Aperçu prêt ! Vérifiez votre document ci-dessous avant de télécharger en PDF.'
          : 'Preview ready! Inspect your formatted sheet below before downloading PDF.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de lire ce fichier Word (.docx).'
          : 'Could not read this Word (.docx) file.'
      );
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleDownloadDocxPdf = async () => {
    if (!docxFile || !docxPreviewText) return;
    resetMessages();
    setBusy(true);
    setStatusText(isFr ? 'Génération du fichier PDF...' : 'Generating PDF...');
    try {
      const pageCount = await downloadTextAsPdf(docxPreviewText, docxFile.name, paperSize);
      const msg = isFr
        ? `PDF téléchargé (${pageCount} page(s))`
        : `PDF downloaded (${pageCount} page(s))`;
      setSuccessMsg(msg);
      onNotify?.(msg, 'neutral');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Word to PDF conversion failed.');
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleAddMergePdfs = async (list: File[]) => {
    resetMessages();
    setBusy(true);
    setStatusText(
      isFr ? 'Génération des miniatures PDF...' : 'Generating PDF page previews...'
    );
    try {
      const built: MergePdfItem[] = [];
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        try {
          const thumb = await renderPdfFirstPageThumbnail(file, 0.55);
          built.push({
            id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            file,
            thumbUrl: thumb.dataUrl,
            pageCount: thumb.pageCount,
          });
        } catch {
          const fallbackCount = await getPdfPageCount(file).catch(() => 1);
          built.push({
            id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            file,
            thumbUrl: '',
            pageCount: fallbackCount,
          });
        }
      }
      setMergeFiles((prev) => [...prev, ...built]);
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleMergePdfs = async () => {
    if (mergeFiles.length < 2) {
      setError(
        isFr
          ? 'Ajoutez au moins 2 fichiers PDF à fusionner.'
          : 'Please add at least 2 PDF files to merge.'
      );
      return;
    }
    resetMessages();
    setBusy(true);
    setStatusText(isFr ? 'Fusion des PDF...' : 'Merging PDFs...');
    try {
      const total = await mergePdfFiles(mergeFiles.map((m) => m.file));
      const msg = isFr
        ? `PDF fusionné téléchargé (${total} pages)`
        : `Merged PDF downloaded (${total} pages)`;
      setSuccessMsg(msg);
      onNotify?.(msg, 'neutral');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not merge these PDFs.');
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleSelectSplitPdf = async (file: File) => {
    resetMessages();
    setSplitFile(file);
    setSplitPageThumbs([]);
    setSplitTotalPages(0);
    setBusy(true);
    setStatusText(
      isFr ? 'Chargement de l’aperçu des pages...' : 'Rendering page previews...'
    );
    try {
      const pages = await renderPdfToImages(file, 'jpeg', 0.65, (cur, tot) =>
        setStatusText(
          isFr
            ? `Aperçu de la page ${cur} sur ${tot}...`
            : `Loading preview page ${cur} of ${tot}...`
        )
      );
      setSplitTotalPages(pages.length);
      setSplitPageThumbs(pages);
      setSplitSpec(pages.length > 1 ? `1-${Math.min(2, pages.length)}` : '1');
    } catch {
      try {
        const count = await getPdfPageCount(file);
        setSplitTotalPages(count);
        setSplitSpec(count > 1 ? `1-${Math.min(2, count)}` : '1');
      } catch {
        setError(
          isFr ? 'Impossible de lire ce fichier PDF.' : 'Could not inspect this PDF.'
        );
        setSplitTotalPages(0);
      }
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const toggleSplitPage = (zeroBasedIndex: number) => {
    const next = new Set(selectedSplitIndices);
    if (next.has(zeroBasedIndex)) {
      next.delete(zeroBasedIndex);
    } else {
      next.add(zeroBasedIndex);
    }
    setSplitSpec(formatPageNumbersToSpec(Array.from(next)));
  };

  const handleSplitPdf = async () => {
    if (!splitFile) return;
    resetMessages();
    setBusy(true);
    setStatusText(isFr ? 'Extraction des pages...' : 'Extracting selected pages...');
    try {
      const extractedCount = await extractPdfPages(splitFile, splitSpec);
      const msg = isFr
        ? `Nouveau PDF téléchargé (${extractedCount} page(s))`
        : `Extracted PDF downloaded (${extractedCount} page(s))`;
      setSuccessMsg(msg);
      onNotify?.(msg, 'neutral');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Sélectionnez au moins une page (ex. 1-2, 4).'
          : 'Select at least one page (e.g. 1-2, 4).'
      );
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const moveItem = <T,>(list: T[], idx: number, dir: -1 | 1): T[] => {
    const next = idx + dir;
    if (next < 0 || next >= list.length) return list;
    const copy = [...list];
    const [picked] = copy.splice(idx, 1);
    copy.splice(next, 0, picked);
    return copy;
  };

  const handleCompressUpload = async (file: File, level = compressLevel) => {
    resetMessages();
    if (file.size > MAX_FILE_BYTES * 2) {
      setError(isFr ? 'Fichier trop volumineux (max 20 Mo).' : 'File exceeds 20 MB limit.');
      return;
    }
    setCompressFile(file);
    setCompressResult(null);
    setBusy(true);
    setStatusText(
      isFr ? 'Compression optimisée en cours...' : 'Compressing file in browser...'
    );

    try {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);
      if (!isPdf && !isImg) {
        throw new Error(
          isFr
            ? 'Importez un fichier PDF ou une image (JPG, PNG, WebP).'
            : 'Please upload a PDF or image (JPG, PNG, WebP).'
        );
      }

      if (isImg) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('Read error'));
          r.readAsDataURL(file);
        });
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image load error'));
          el.src = dataUrl;
        });

        const maxDim = level === 'whatsapp' ? 1024 : level === 'balanced' ? 1500 : 2048;
        const quality = level === 'whatsapp' ? 0.58 : level === 'balanced' ? 0.75 : 0.88;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas error');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Compression failed'))),
            'image/jpeg',
            quality
          );
        });
        const previewUrl = trackObjectUrl(URL.createObjectURL(blob));
        const base = file.name.replace(/\.[^.]+$/, '') || 'image';
        setCompressResult({
          blob,
          filename: `${base}-compressed.jpg`,
          originalBytes: file.size,
          compressedBytes: blob.size,
          previewUrl,
        });
      } else {
        const scale = level === 'whatsapp' ? 1.05 : level === 'balanced' ? 1.35 : 1.7;
        const pages = await renderPdfToImages(file, 'jpeg', scale, (cur, tot) =>
          setStatusText(
            isFr
              ? `Compression de la page ${cur} sur ${tot}...`
              : `Compressing page ${cur} of ${tot}...`
          )
        );
        const outPdf = await PDFDocument.create();
        for (const p of pages) {
          const res = await fetch(p.dataUrl);
          const jpgBytes = new Uint8Array(await res.arrayBuffer());
          const img = await outPdf.embedJpg(jpgBytes);
          const page = outPdf.addPage([595.28, Math.max(240, (p.height / p.width) * 595.28)]);
          page.drawImage(img, {
            x: 0,
            y: 0,
            width: page.getWidth(),
            height: page.getHeight(),
          });
        }
        const pdfBytes = await outPdf.save({ useObjectStreams: true });
        const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
        const base = file.name.replace(/\.[^.]+$/, '') || 'document';
        setCompressResult({
          blob,
          filename: `${base}-compressed.pdf`,
          originalBytes: file.size,
          compressedBytes: blob.size,
          previewUrl: pages[0]?.dataUrl,
        });
      }

      setSuccessMsg(
        isFr
          ? 'Fichier compressé gratuitement — prêt à envoyer sur WhatsApp ou un portail en ligne !'
          : 'Compressed free — ready to send via WhatsApp or upload to online portals!'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const toolDescriptions: Record<ConverterToolId, string> = {
    'pdf-to-word': isFr
      ? 'Transformez un PDF en .docx structuré et modifiable'
      : 'Turn any PDF into a structured, editable .docx file',
    'pdf-to-image': isFr
      ? 'Exportez chaque page PDF en PNG ou JPG HD (2×)'
      : 'Export every PDF page as crisp PNG or HD JPG images',
    'image-to-word': isFr
      ? 'Extrayez le texte d’une photo ou capture vers Word'
      : 'Extract text from a photo or scan into Word (.docx)',
    'image-to-pdf': isFr
      ? 'Assemblez vos images en PDF A4 ou US Letter propre'
      : 'Combine images into a clean A4 or US Letter PDF',
    'word-to-pdf': isFr
      ? 'Convertissez un fichier .docx en PDF prêt à imprimer'
      : 'Convert a .docx file into a print-ready PDF',
    'merge-split': isFr
      ? 'Fusionnez plusieurs PDF ou extrayez des pages précises'
      : 'Merge multiple PDFs or extract selected pages',
    compress: isFr
      ? 'Réduisez un PDF ou une photo pour WhatsApp / portails (<200 Ko) — 100% gratuit'
      : 'Shrink any PDF or image for WhatsApp / portals (<200KB) — 100% free',
  };

  const renderAllToolsGrid = () => (
    <div className="pt-2">
      <div className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500 mb-3.5">
        {isFr ? 'Tous les outils du convertisseur' : 'All converter tools'}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.id === tool;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTool(item.id)}
              className={`group text-left p-5 rounded-2xl border transition-all duration-200 flex items-start gap-3.5 ${
                isCurrent
                  ? 'bg-blue-50/80 border-blue-400 shadow-xs'
                  : 'bg-white border-slate-200/85 hover:border-blue-300 hover:shadow-md hover:-translate-y-0.5'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isCurrent
                    ? 'bg-[#071738] text-white'
                    : 'bg-[#EEF4FF] text-blue-700 group-hover:bg-blue-600 group-hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#071738]">{item.label}</div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  {toolDescriptions[item.id]}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderEmptyDropzone = (opts: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    subtitle: string;
    buttonLabel: string;
    hint: string;
    htmlFor?: string;
    onClickButton?: () => void;
    onDropFiles: (files: File[]) => void;
    optionsRow?: React.ReactNode;
  }) => {
    const Icon = opts.icon;
    return (
      <>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const dropped = Array.from(e.dataTransfer.files || []);
            if (dropped.length > 0) opts.onDropFiles(dropped);
          }}
          className={`rounded-2xl sm:rounded-3xl border-2 border-dashed p-5 sm:p-14 text-center transition-all duration-300 shadow-[0_18px_48px_-24px_rgba(7,23,56,0.14)] ${
            dragOver
              ? 'border-blue-600 bg-blue-50/80 scale-[1.005]'
              : 'border-blue-200/90 bg-white hover:border-blue-400'
          }`}
        >
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#071738] to-blue-600 text-white mx-auto flex items-center justify-center shadow-lg shadow-blue-900/20 mb-4 sm:mb-5">
            <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <h2 className="font-serif text-xl sm:text-3xl font-extrabold tracking-tight text-[#071738]">
            {opts.title}
          </h2>
          <p className="mt-2 sm:mt-2.5 text-xs sm:text-sm text-slate-600 font-medium max-w-xl mx-auto leading-relaxed">
            {opts.subtitle}
          </p>

          {opts.optionsRow && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {opts.optionsRow}
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {opts.htmlFor ? (
              <label
                htmlFor={opts.htmlFor}
                className={`h-12 px-7 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-[#071738]/20 hover:-translate-y-0.5 transition-all cursor-pointer ${
                  busy ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>{opts.buttonLabel}</span>
              </label>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={opts.onClickButton}
                className="h-12 px-7 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-[#071738]/20 hover:-translate-y-0.5 transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>{opts.buttonLabel}</span>
              </button>
            )}
          </div>
          <p className="mt-4 text-xs text-slate-400 font-medium">{opts.hint}</p>
        </div>
        {renderAllToolsGrid()}
      </>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Convertisseur PDF, Word & Images' : 'PDF, Word & Image Converter'}
      className="fixed inset-0 z-50 bg-gradient-to-b from-[#F4F8FF] via-[#F8FAFE] to-[#EEF3FB] text-[#0F244D] [color-scheme:light] flex flex-col overflow-hidden"
    >
      <div className="w-full h-full flex flex-col overflow-hidden">
        {/* Full-Width Deep Midnight Studio Top Bar */}
        <header className="px-2.5 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 bg-gradient-to-r from-[#071738] via-[#0B2351] to-[#123B8A] text-white border-b border-white/10 shrink-0">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isFr ? 'Retour' : 'Back'}</span>
              </button>
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 border border-white/20 hidden sm:flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4 text-sky-200" />
              </span>
              <div className="min-w-0">
                <h1 className="font-serif text-sm sm:text-lg font-extrabold tracking-tight truncate">
                  <span className="sm:hidden">{isFr ? 'Convertisseur' : 'Converter'}</span>
                  <span className="hidden sm:inline">
                    {isFr ? 'Convertisseur PDF, Word & Images' : 'PDF, Word & Image Converter'}
                  </span>
                </h1>
                <p className="text-[11.5px] text-blue-100/80 truncate hidden sm:block">
                  {isFr
                    ? 'Prévisualisez chaque fichier, page et mise en forme en plein écran avant de convertir ou télécharger.'
                    : 'Preview every file, page, and layout in full screen before converting or downloading.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {onOpenInEditor && (
                <button
                  type="button"
                  onClick={() => onOpenInEditor({ mode: 'hub' })}
                  className="h-8 sm:h-9 px-2.5 sm:px-4 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                >
                  <FileEdit className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="sm:hidden">{isFr ? 'Éditeur' : 'Editor'}</span>
                  <span className="hidden sm:inline">
                    {isFr ? 'Éditeur Word & PDF' : 'Word & PDF Editor'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={isFr ? 'Fermer' : 'Close'}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Full-Width Pill Tool Switcher Bar */}
        <div className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 shrink-0">
          <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-2 sm:py-3 flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            {tools.map((item) => {
              const Icon = item.icon;
              const active = tool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTool(item.id)}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 sm:gap-2 transition-all duration-200 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#071738] text-white shadow-sm'
                      : 'bg-[#F4F8FF] border border-slate-200/80 text-[#071738] hover:border-blue-300 hover:bg-blue-50/70'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-300' : 'text-blue-600'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Full-Page Scrollable Workspace */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-9 space-y-5 sm:space-y-6">
          {/* Universal CloudConvert-Style Format Swapper, URL Import & Batch Queue */}
          <UniversalBatchConverterBar
            locale={locale}
            fromFormat={
              tool === 'word-to-pdf'
                ? 'docx'
                : tool === 'image-to-word' || tool === 'image-to-pdf'
                ? 'jpg'
                : 'pdf'
            }
            toFormat={
              tool === 'word-to-pdf' || tool === 'image-to-pdf'
                ? 'pdf'
                : tool === 'pdf-to-image'
                ? imgFormat === 'jpeg'
                  ? 'jpg'
                  : 'png'
                : 'docx'
            }
            onChangePair={(nextFrom: ConvertFormat, nextTo: ConvertFormat) => {
              if (nextFrom === 'pdf' && nextTo === 'docx') {
                switchTool('pdf-to-word');
              } else if (nextFrom === 'docx' && nextTo === 'pdf') {
                switchTool('word-to-pdf');
              } else if (nextFrom === 'pdf' && (nextTo === 'png' || nextTo === 'jpg')) {
                setImgFormat(nextTo === 'jpg' ? 'jpeg' : 'png');
                switchTool('pdf-to-image');
              } else if ((nextFrom === 'jpg' || nextFrom === 'png') && nextTo === 'pdf') {
                switchTool('image-to-pdf');
              } else if ((nextFrom === 'jpg' || nextFrom === 'png') && nextTo === 'docx') {
                switchTool('image-to-word');
              }
            }}
            externalFiles={pendingBatchFiles}
            onExternalFilesConsumed={() => setPendingBatchFiles([])}
            onInspectExactItem={(file, pages, openFullScreen) => {
              setWordFile(file);
              setExactPages(pages);
              setExactPageIdx(0);
              setEditingBoxId(null);
              setWordExportMode('exact-editable');
              if (pages[0]?.originalDataUrl) {
                setWordSourcePreview({
                  dataUrl: pages[0].originalDataUrl,
                  pageCount: pages.length,
                  isObjectUrl: false,
                });
              }
              if (tool !== 'pdf-to-word' && tool !== 'image-to-word') {
                setTool(
                  file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
                    ? 'pdf-to-word'
                    : 'image-to-word'
                );
              }
              if (openFullScreen) {
                setPeekOriginalInFull(false);
                setExactFullScreen(true);
              }
            }}
            onNotify={onNotify}
          />

          {/* Status / Error Banners */}
          {busy && (
            <div className="flex items-center gap-2.5 px-4 py-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#071738] shadow-xs">
              <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
              <span>{statusText || (isFr ? 'Traitement en cours...' : 'Working...')}</span>
            </div>
          )}

          {error && (
            <div className="px-4 py-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {successMsg && !busy && (
            <div className="flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1 & TAB 3: PDF -> Word OR Image -> Word */}
          {(tool === 'pdf-to-word' || tool === 'image-to-word') && (
            <div className="space-y-6">
              <input
                ref={inputRef}
                type="file"
                multiple
                accept={
                  tool === 'pdf-to-word'
                    ? 'application/pdf,.pdf'
                    : 'image/jpeg,image/png,image/webp'
                }
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (picked.length === 1) {
                    void handleExtractToWord(picked[0]);
                  } else if (picked.length > 1) {
                    setPendingBatchFiles(picked);
                  }
                }}
                className="hidden"
              />

              {!(wordSourcePreview || extractedDoc) ? (
                renderEmptyDropzone({
                  icon: Upload,
                  title:
                    tool === 'pdf-to-word'
                      ? isFr
                        ? 'Convertir un PDF en document Word (.docx)'
                        : 'Convert a PDF into an editable Word (.docx) document'
                      : isFr
                      ? 'Convertir une image / photo en Word (.docx)'
                      : 'Convert a document photo or screenshot into Word (.docx)',
                  subtitle:
                    tool === 'pdf-to-word'
                      ? isFr
                        ? 'Glissez-déposez votre fichier PDF ici ou sélectionnez-le. Comparez le PDF original et l’aperçu Word modifiable côte à côte avant de télécharger.'
                        : 'Drag and drop your PDF file here or browse from your device. Compare the original PDF and formatted Word preview side by side before downloading.'
                      : isFr
                      ? 'Glissez-déposez une image JPG, PNG ou WebP ici. Le texte et la mise en forme sont extraits en un document Word (.docx) propre.'
                      : 'Drag and drop a JPG, PNG, or WebP photo here. Text and structure are extracted into a clean, editable Word (.docx) document.',
                  buttonLabel:
                    tool === 'pdf-to-word'
                      ? isFr
                        ? 'Choisir un PDF'
                        : 'Select PDF file'
                      : isFr
                      ? 'Choisir une image'
                      : 'Select image file',
                  hint:
                    tool === 'pdf-to-word'
                      ? isFr
                        ? '1 à 10 fichiers PDF (max 10 Mo chacun) · Édition plein écran & export .zip'
                        : '1 to 10 PDF files at once (max 10 MB each) · Full-screen editing & .zip export'
                      : isFr
                      ? '1 à 10 images JPG, PNG, WebP · Reconnaissance OCR exacte'
                      : '1 to 10 JPG, PNG, WebP files at once · High-accuracy exact OCR',
                  onClickButton: () => inputRef.current?.click(),
                  onDropFiles: (files) => {
                    if (files.length === 1) {
                      void handleExtractToWord(files[0]);
                    } else if (files.length > 1) {
                      setPendingBatchFiles(files);
                    }
                  },
                })
              ) : (
                <div className="rounded-2xl border border-slate-200/85 bg-white p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-center gap-3.5 text-center sm:text-left">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#071738]">
                        {wordFile?.name ||
                          (tool === 'pdf-to-word' ? 'PDF → Word (.docx)' : 'Image → Word (.docx)')}
                      </h3>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        {wordFile ? `${(wordFile.size / 1024).toFixed(0)} KB` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => inputRef.current?.click()}
                    className="h-10 px-5 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isFr ? 'Changer de fichier' : 'Choose another file'}</span>
                  </button>
                </div>
              )}

              {(wordSourcePreview || extractedDoc || exactPages.length > 0) && (() => {
                const activeExactPage = exactPages[exactPageIdx] || exactPages[0] || null;
                const activeSourceImg =
                  activeExactPage?.originalDataUrl || wordSourcePreview?.dataUrl || '';
                const totalWordPages =
                  exactPages.length || wordSourcePreview?.pageCount || 1;
                return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                  {/* Left: Original Source File Preview */}
                  <div className="rounded-3xl border border-slate-200/85 bg-white shadow-sm overflow-hidden flex flex-col">
                    <div className="px-5 py-3.5 bg-[#F5F8FF] border-b border-slate-200/70 flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-xs font-bold text-[#071738] inline-flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>
                          {tool === 'pdf-to-word'
                            ? isFr
                              ? 'Aperçu PDF original'
                              : 'Original PDF preview'
                            : isFr
                            ? 'Image originale'
                            : 'Original image preview'}
                        </span>
                        <span className="font-mono text-slate-500 font-semibold tabular-nums">
                          · {isFr ? 'Page' : 'Page'} {exactPageIdx + 1} / {totalWordPages}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {exactPages.length > 1 && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={exactPageIdx <= 0}
                              onClick={() => setExactPageIdx((i) => Math.max(0, i - 1))}
                              className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-blue-50 disabled:opacity-40 flex items-center justify-center"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={exactPageIdx >= exactPages.length - 1}
                              onClick={() =>
                                setExactPageIdx((i) => Math.min(exactPages.length - 1, i + 1))
                              }
                              className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-blue-50 disabled:opacity-40 flex items-center justify-center"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        {activeSourceImg && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: activeSourceImg,
                                title: wordFile?.name || (isFr ? 'Document original' : 'Original file'),
                                subtitle: `${isFr ? 'Page' : 'Page'} ${exactPageIdx + 1} / ${totalWordPages}`,
                              })
                            }
                            className="h-8 px-3 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <ZoomIn className="w-3 h-3 text-blue-600" />
                            <span>{isFr ? 'Agrandir' : 'Zoom'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex-1 bg-[#EEF4FF]/60 p-4 sm:p-5 flex items-center justify-center min-h-[420px] lg:min-h-[540px] max-h-[68vh] overflow-auto">
                      {activeSourceImg ? (
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({
                              src: activeSourceImg,
                              title: wordFile?.name || (isFr ? 'Aperçu' : 'Preview'),
                            })
                          }
                          className="group relative max-h-full max-w-full focus:outline-none"
                        >
                          <img
                            src={activeSourceImg}
                            alt={wordFile?.name || 'Source preview'}
                            className="max-h-[520px] max-w-full object-contain rounded-lg border border-slate-200 bg-white shadow-md transition-transform group-hover:scale-[1.01]"
                          />
                        </button>
                      ) : (
                        <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                          <span>{isFr ? 'Rendu de l’aperçu...' : 'Rendering preview...'}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Exact-Coordinate Editable Word Preview */}
                  <div className="rounded-3xl border border-slate-200/85 bg-white shadow-sm overflow-hidden flex flex-col">
                    <div className="px-4 sm:px-5 py-3 bg-[#F5F8FF] border-b border-slate-200/70 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="text-xs font-bold text-[#071738]">
                          {isFr ? 'Aperçu Word (.docx)' : 'Word (.docx) output'}
                          {wordExportMode === 'exact-editable' && activeExactPage && (
                            <span className="font-mono text-blue-700 font-semibold tabular-nums ml-1.5">
                              · {activeExactPage.boxes.length}{' '}
                              {isFr ? 'zones éditables' : 'editable boxes'}
                            </span>
                          )}
                          {wordExportMode === 'structured' && extractedDoc && (
                            <span className="font-mono text-blue-700 font-semibold tabular-nums ml-1.5">
                              · {extractedDoc.blocks.length} {isFr ? 'blocs' : 'blocks'}
                            </span>
                          )}
                        </div>
                        {(exactPages.length > 0 || extractedDoc || wordFile) && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {wordExportMode === 'exact-editable' && activeExactPage && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPeekOriginalInFull(false);
                                    setExactFullScreen(true);
                                  }}
                                  className="h-8 px-3 rounded-full border border-blue-300 bg-blue-50 hover:bg-blue-100 text-[#092D64] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                                >
                                  <Maximize2 className="w-3 h-3 text-blue-600" />
                                  <span>{isFr ? 'Plein écran' : 'Full Screen'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setShowExactOutlines((v) => !v)}
                                  className={`h-8 px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                                    showExactOutlines
                                      ? 'border-blue-300 bg-blue-50 text-[#092D64]'
                                      : 'border-slate-200 bg-white text-slate-600'
                                  }`}
                                >
                                  <FileEdit className="w-3 h-3 text-blue-600" />
                                  <span>
                                    {showExactOutlines
                                      ? isFr
                                        ? 'Cadres ON'
                                        : 'Boxes ON'
                                      : isFr
                                      ? 'Cadres OFF'
                                      : 'Boxes OFF'}
                                  </span>
                                </button>
                              </>
                            )}
                            {onOpenInEditor && wordFile && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  onOpenInEditor({
                                    mode: 'pdf',
                                    file: wordFile,
                                    sourceFilename: wordFile.name,
                                  })
                                }
                                className="h-8 px-2.5 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3 text-blue-600" />
                                <span>{isFr ? 'Studio PDF' : 'PDF Studio'}</span>
                              </button>
                            )}
                            {exactPages.length > 0 && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleShareExtractedWord()}
                                className="h-8 px-3 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Share2 className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={
                                busy ||
                                (wordExportMode === 'exact-editable' && exactPages.length === 0) ||
                                (wordExportMode === 'structured' && !extractedDoc && loadingStructured)
                              }
                              onClick={handleDownloadExtractedWord}
                              className="h-8 px-3.5 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{isFr ? 'Télécharger .docx' : 'Download .docx'}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Mode Switcher: Exact Editable Layout vs Reflowable Word */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-blue-100/80">
                        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleSwitchWordMode('exact-editable')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                              wordExportMode === 'exact-editable'
                                ? 'bg-[#092D64] text-white'
                                : 'text-slate-600 hover:text-[#092D64]'
                            }`}
                          >
                            {isFr ? 'Mise en page exacte (Éditable)' : 'Exact Editable Layout (.docx)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSwitchWordMode('structured')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                              wordExportMode === 'structured'
                                ? 'bg-[#092D64] text-white'
                                : 'text-slate-600 hover:text-[#092D64]'
                            }`}
                          >
                            {isFr ? 'Texte & Tableaux fluides' : 'Reflowable Tables & Text'}
                          </button>
                        </div>
                        <span className="text-[10.5px] text-slate-500">
                          {wordExportMode === 'exact-editable'
                            ? isFr
                              ? 'Cliquez sur n’importe quel texte ci-dessous pour le modifier avant export Word'
                              : 'Click any text below to edit in place — logos, borders & stamps stay identical'
                            : isFr
                            ? 'Tableaux et paragraphes Word classiques (idéal CV / lettres)'
                            : 'Standard flowing Word tables & paragraphs (best for letters/CVs)'}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 bg-slate-100/70 p-4 sm:p-5 overflow-auto min-h-[420px] lg:min-h-[540px] max-h-[68vh]">
                      {wordExportMode === 'exact-editable' ? (
                        activeExactPage ? (
                          <div className="flex flex-col items-center gap-3">
                            {/* Interactive Exact-Coordinate Word Page Canvas (tap background to open Full Screen!) */}
                            <div
                              onClick={() => {
                                if (!editingBoxId) {
                                  setPeekOriginalInFull(false);
                                  setExactFullScreen(true);
                                }
                              }}
                              title={
                                isFr
                                  ? 'Cliquez sur un texte pour l’éditer, ou cliquez sur la feuille pour ouvrir en plein écran'
                                  : 'Click any text to edit inline, or tap the sheet to expand full screen'
                              }
                              style={{
                                aspectRatio: `${activeExactPage.pageWidthPt} / ${activeExactPage.pageHeightPt}`,
                                containerType: 'inline-size',
                              }}
                              className="relative w-full max-w-[660px] bg-white border border-slate-300 hover:border-blue-400 shadow-md overflow-hidden select-none cursor-zoom-in transition-colors"
                            >
                              {/* Layer 1: Clean Graphics Background (Logos, Borders, Stamps, Signatures) */}
                              <img
                                src={activeExactPage.cleanBgDataUrl}
                                alt="Word background graphics layer"
                                draggable={false}
                                className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                              />

                              {/* Layer 2: Exact-Coordinate Editable Text Boxes */}
                              {activeExactPage.boxes.map((box) => {
                                const leftPct = (box.xPt / activeExactPage.pageWidthPt) * 100;
                                const topPct = (box.yPt / activeExactPage.pageHeightPt) * 100;
                                const widthPct = Math.min(
                                  100 - leftPct,
                                  ((box.widthPt + Math.max(8, box.fontSizePt)) /
                                    activeExactPage.pageWidthPt) *
                                    100
                                );
                                const heightPct =
                                  ((box.heightPt + 2) / activeExactPage.pageHeightPt) * 100;
                                const fontSizeCqw =
                                  (box.fontSizePt / activeExactPage.pageWidthPt) * 100;
                                const isEditing = editingBoxId === box.id;

                                return (
                                  <div
                                    key={box.id}
                                    style={{
                                      left: `${leftPct}%`,
                                      top: `${topPct}%`,
                                      width: `${Math.max(widthPct, 4)}%`,
                                      minHeight: `${Math.max(heightPct, 1.4)}%`,
                                      fontSize: `${fontSizeCqw.toFixed(3)}cqw`,
                                      lineHeight: 1.08,
                                      fontFamily: box.fontFamily,
                                      fontWeight: box.bold ? 700 : 400,
                                      fontStyle: box.italic ? 'italic' : 'normal',
                                      color: box.colorHex,
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingBoxId(box.id);
                                    }}
                                    title={
                                      isFr
                                        ? 'Cliquez pour modifier ce texte'
                                        : 'Click to edit this text'
                                    }
                                    className={`absolute z-10 cursor-text transition-colors ${
                                      isEditing
                                        ? 'z-30 bg-white/95 ring-2 ring-blue-600 rounded-[2px]'
                                        : showExactOutlines
                                        ? 'hover:bg-blue-500/10 hover:ring-1 hover:ring-blue-500/70 border border-dashed border-blue-400/45 rounded-[1px]'
                                        : 'hover:bg-blue-500/10 hover:ring-1 hover:ring-blue-500/60'
                                    }`}
                                  >
                                    {isEditing ? (
                                      <input
                                        type="text"
                                        autoFocus
                                        value={box.text}
                                        onChange={(e) =>
                                          handleUpdateExactBoxText(
                                            exactPageIdx,
                                            box.id,
                                            e.target.value
                                          )
                                        }
                                        onBlur={() => setEditingBoxId(null)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === 'Escape') {
                                            setEditingBoxId(null);
                                          }
                                        }}
                                        style={{
                                          fontSize: 'inherit',
                                          fontFamily: 'inherit',
                                          fontWeight: 'inherit',
                                          fontStyle: 'inherit',
                                          color: 'inherit',
                                        }}
                                        className="w-full min-w-[40px] bg-transparent outline-none p-0 m-0 leading-none"
                                      />
                                    ) : (
                                      <span className="block whitespace-nowrap overflow-visible">
                                        {box.text}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-2 text-[10.5px] text-slate-500">
                              <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-semibold text-[#092D64]">
                                {activeExactPage.sourceMode === 'pdf-text'
                                  ? isFr
                                    ? 'Texte vectoriel PDF exact'
                                    : 'Exact PDF Vector Text'
                                  : isFr
                                  ? 'OCR haute précision (Scan/Image)'
                                  : 'High-Precision OCR (Scan/Image)'}
                              </span>
                              <span>·</span>
                              <span>
                                {Math.round(activeExactPage.pageWidthPt)}×
                                {Math.round(activeExactPage.pageHeightPt)} pt (
                                {activeExactPage.pageWidthPt > activeExactPage.pageHeightPt
                                  ? isFr
                                    ? 'Paysage'
                                    : 'Landscape'
                                  : 'Portrait'}
                                )
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center gap-2 text-xs font-semibold text-slate-500 py-14">
                            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                            <span>
                              {statusText ||
                                (isFr
                                  ? 'Reconstruction exacte de la page Word...'
                                  : 'Reconstructing exact Word page layout...')}
                            </span>
                          </div>
                        )
                      ) : extractedDoc ? (
                        <div className="bg-white border border-slate-200 shadow-sm rounded-sm p-4 sm:p-6 space-y-3 text-[11px] text-slate-800">
                          {extractedDoc.title && (
                            <div className="text-center border-b border-slate-200 pb-2">
                              <h4
                                style={{ color: extractedDoc.accentHex || '#0F244D' }}
                                className="text-sm sm:text-base font-extrabold tracking-tight"
                              >
                                {extractedDoc.title}
                              </h4>
                              {extractedDoc.subtitle && (
                                <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                                  {extractedDoc.subtitle}
                                </p>
                              )}
                            </div>
                          )}

                          {extractedDoc.blocks.map((block, idx) => {
                            const alignCls =
                              block.align === 'center'
                                ? 'text-center'
                                : block.align === 'right'
                                ? 'text-right'
                                : 'text-left';

                            if (block.type === 'divider') {
                              return <hr key={idx} className="border-slate-300 my-2" />;
                            }

                            if (block.type === 'columns') {
                              return (
                                <div
                                  key={idx}
                                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-1"
                                >
                                  <div className="space-y-0.5">
                                    {(block.leftLines || []).map((line, i) => (
                                      <p
                                        key={i}
                                        className={
                                          i === 0
                                            ? 'font-extrabold text-[#0F244D] text-[11.5px]'
                                            : 'text-[10.5px] text-slate-700 leading-snug'
                                        }
                                      >
                                        {line}
                                      </p>
                                    ))}
                                  </div>
                                  <div
                                    className={`space-y-0.5 ${
                                      block.rightBoxed
                                        ? 'rounded-md border border-slate-300 bg-slate-50/90 p-2.5 text-left'
                                        : 'sm:text-right'
                                    }`}
                                  >
                                    {(block.rightLines || []).map((line, i) => (
                                      <p
                                        key={i}
                                        className={
                                          i === 0
                                            ? 'font-extrabold text-[#0F244D] text-[11.5px]'
                                            : 'text-[10.5px] text-slate-700 leading-snug'
                                        }
                                      >
                                        {line}
                                      </p>
                                    ))}
                                  </div>
                                </div>
                              );
                            }

                            if (block.type === 'table') {
                              const headers = block.headers || [];
                              const rows = block.rows || [];
                              const colCount = Math.max(
                                headers.length,
                                ...rows.map((r) => r.length),
                                1
                              );
                              return (
                                <div key={idx} className="overflow-x-auto rounded border border-slate-300">
                                  <table className="w-full border-collapse text-[10px]">
                                    {headers.length > 0 && (
                                      <thead>
                                        <tr className="bg-[#EEF3FA] border-b border-slate-300">
                                          {Array.from({ length: colCount }, (_, cIdx) => (
                                            <th
                                              key={cIdx}
                                              className={`px-2 py-1.5 font-extrabold text-[#0F244D] border-r last:border-r-0 border-slate-200 whitespace-nowrap ${
                                                block.alignments?.[cIdx] === 'right'
                                                  ? 'text-right'
                                                  : block.alignments?.[cIdx] === 'center'
                                                  ? 'text-center'
                                                  : 'text-left'
                                              }`}
                                            >
                                              {headers[cIdx] || ''}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                    )}
                                    <tbody>
                                      {rows.map((row, rIdx) => {
                                        const isLastHighlighted = Boolean(
                                          block.highlightLastRow && rIdx === rows.length - 1
                                        );
                                        return (
                                          <tr
                                            key={rIdx}
                                            className={`border-b last:border-b-0 border-slate-200 ${
                                              isLastHighlighted
                                                ? 'bg-slate-200/80 font-extrabold text-[#0F244D]'
                                                : rIdx % 2 === 1
                                                ? 'bg-slate-50/60'
                                                : 'bg-white'
                                            }`}
                                          >
                                            {Array.from({ length: colCount }, (_, cIdx) => (
                                              <td
                                                key={cIdx}
                                                className={`px-2 py-1 border-r last:border-r-0 border-slate-200 tabular-nums ${
                                                  block.alignments?.[cIdx] === 'right'
                                                    ? 'text-right font-mono'
                                                    : block.alignments?.[cIdx] === 'center'
                                                    ? 'text-center'
                                                    : 'text-left'
                                                }`}
                                              >
                                                {row[cIdx] || ''}
                                              </td>
                                            ))}
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              );
                            }

                            if (block.type === 'callout') {
                              return (
                                <div
                                  key={idx}
                                  className="rounded-md bg-[#EEF3FA] border border-[#0F244D]/30 border-l-4 border-l-[#0F244D] px-3 py-2 flex items-center justify-between gap-2"
                                >
                                  <span className="text-xs font-extrabold text-[#0F244D]">
                                    {block.text}
                                  </span>
                                  {block.rightText && (
                                    <span className="text-xs font-mono font-extrabold text-blue-700">
                                      {block.rightText}
                                    </span>
                                  )}
                                </div>
                              );
                            }

                            return (
                              <p
                                key={idx}
                                className={`${alignCls} ${
                                  block.type === 'heading'
                                    ? 'text-[12px] font-bold text-[#0F244D] pt-2 border-b border-slate-200 pb-0.5'
                                    : block.type === 'subheading'
                                    ? 'text-[11.5px] font-bold text-[#0F244D] pt-1'
                                    : block.type === 'bullet'
                                    ? 'pl-4 text-[11px] leading-relaxed text-slate-700'
                                    : `text-[11px] leading-relaxed text-slate-700 ${
                                        block.bold ? 'font-bold text-[#0F244D]' : ''
                                      }`
                                }`}
                              >
                                {block.type === 'bullet'
                                  ? `• ${block.text.replace(/^[-•*]\s*/, '')}`
                                  : block.text}
                              </p>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center gap-2 text-xs font-semibold text-slate-500 py-14">
                          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                          <span>
                            {isFr
                              ? 'Extraction des tableaux et de la mise en forme Word...'
                              : 'Extracting tables & Word layout structure...'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                );
              })()}
            </div>
          )}

          {/* TAB 2: PDF -> Images (PNG / JPG) */}
          {tool === 'pdf-to-image' && (
            <div className="space-y-6">
              <input
                id="pdf-to-image-input"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleRenderPdfImages(f);
                }}
                className="sr-only"
              />

              {renderedPages.length === 0 ? (
                renderEmptyDropzone({
                  icon: FileImage,
                  title: isFr
                    ? 'Convertir un PDF en images PNG ou JPG'
                    : 'Convert PDF pages into crisp PNG or JPG images',
                  subtitle: isFr
                    ? 'Glissez-déposez un PDF pour prévisualiser chaque page en haute définition et enregistrer les pages voulues en un clic.'
                    : 'Drag and drop any PDF to render every page in high definition and save individual pages or all at once.',
                  buttonLabel: isFr ? 'Importer un PDF' : 'Select PDF',
                  hint: isFr
                    ? 'PDF jusqu’à 10 Mo · Export PNG sans perte ou JPG HD (2×)'
                    : 'PDF up to 10 MB · Lossless PNG or HD (2×) JPG export',
                  htmlFor: 'pdf-to-image-input',
                  onDropFiles: (files) => {
                    if (files[0]) void handleRenderPdfImages(files[0]);
                  },
                  optionsRow: (
                    <>
                      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                        {(['png', 'jpeg'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setImgFormat(fmt)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase transition-colors ${
                              imgFormat === fmt
                                ? 'bg-[#071738] text-white shadow-xs'
                                : 'text-slate-600 hover:text-[#071738]'
                            }`}
                          >
                            {fmt === 'jpeg' ? 'JPG' : 'PNG'}
                          </button>
                        ))}
                      </div>
                      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                        <button
                          type="button"
                          onClick={() => setImgQualityScale(1.5)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                            imgQualityScale === 1.5
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-[#071738]'
                          }`}
                        >
                          Standard
                        </button>
                        <button
                          type="button"
                          onClick={() => setImgQualityScale(2.2)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                            imgQualityScale === 2.2
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-[#071738]'
                          }`}
                        >
                          HD (2×)
                        </button>
                      </div>
                    </>
                  ),
                })
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/85 bg-white shadow-xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                        {(['png', 'jpeg'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setImgFormat(fmt)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase ${
                              imgFormat === fmt
                                ? 'bg-[#071738] text-white'
                                : 'text-slate-700 hover:text-blue-700'
                            }`}
                          >
                            {fmt === 'jpeg' ? 'JPG' : 'PNG'}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                        <button
                          type="button"
                          onClick={() => setImgQualityScale(1.5)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                            imgQualityScale === 1.5
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-700 hover:text-blue-700'
                          }`}
                        >
                          Standard
                        </button>
                        <button
                          type="button"
                          onClick={() => setImgQualityScale(2.2)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                            imgQualityScale === 2.2
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-700 hover:text-blue-700'
                          }`}
                        >
                          HD (2×)
                        </button>
                      </div>

                      {pdfImgFile && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRenderPdfImages(pdfImgFile)}
                          className="h-9 px-3.5 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                          <span>{isFr ? 'Actualiser' : 'Refresh preview'}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="pdf-to-image-input"
                        className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Changer de PDF' : 'Change PDF'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleDownloadAllImages}
                        className="h-9 px-4 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {isFr
                            ? `Tout télécharger (${renderedPages.length})`
                            : `Download all (${renderedPages.length})`}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {renderedPages.map((p) => {
                      const ext = p.mimeType === 'image/jpeg' ? 'jpg' : 'png';
                      const base = pdfImgFile?.name.replace(/\.pdf$/i, '') || 'page';
                      return (
                        <div
                          key={p.pageNumber}
                          className="rounded-2xl border border-slate-200/85 bg-white shadow-xs overflow-hidden flex flex-col"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: p.dataUrl,
                                title: `${base} — Page ${p.pageNumber}`,
                                subtitle: `${p.width} × ${p.height} px · ${ext.toUpperCase()}`,
                              })
                            }
                            className="group relative bg-[#EEF4FF]/70 p-4 flex items-center justify-center h-72 overflow-hidden focus:outline-none"
                          >
                            <img
                              src={p.dataUrl}
                              alt={`Page ${p.pageNumber}`}
                              className="max-h-full max-w-full object-contain shadow-sm bg-white border border-slate-200 transition-transform group-hover:scale-[1.02]"
                            />
                            <span className="absolute bottom-3 right-3 h-7 px-2.5 rounded-full bg-[#071738]/85 text-white text-[11px] font-bold inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <ZoomIn className="w-3 h-3" />
                              <span>{isFr ? 'Aperçu' : 'Inspect'}</span>
                            </span>
                          </button>
                          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#071738] tabular-nums">
                                Page {p.pageNumber} · {ext.toUpperCase()}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                                {p.width} × {p.height} px
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                triggerDataUrlDownload(
                                  p.dataUrl,
                                  `${base}-page-${p.pageNumber}.${ext}`
                                )
                              }
                              className="h-8 px-3 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                            >
                              <Download className="w-3 h-3" />
                              <span>{isFr ? 'Enregistrer' : 'Save'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: Images -> PDF (Live A4 / Letter Paper Sheet Preview) */}
          {tool === 'image-to-pdf' && (
            <div className="space-y-6">
              <input
                id="images-to-pdf-input"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const list = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (list.length > 0) handleAddImagesForPdf(list);
                }}
                className="sr-only"
              />

              {imagesForPdf.length === 0 ? (
                renderEmptyDropzone({
                  icon: ImagePlus,
                  title: isFr
                    ? 'Assembler vos images en un fichier PDF'
                    : 'Combine your images into a clean PDF document',
                  subtitle: isFr
                    ? 'Glissez-déposez une ou plusieurs photos (JPG, PNG, WebP) pour les ordonner sur feuille A4 ou US Letter avant de créer votre PDF.'
                    : 'Drag and drop one or more images (JPG, PNG, WebP) to arrange them on A4 or US Letter pages before generating your PDF.',
                  buttonLabel: isFr ? 'Ajouter des images' : 'Add images',
                  hint: isFr
                    ? 'Sélection multiple prise en charge · Réordonnez chaque page visuellement'
                    : 'Multi-select supported · Reorder every page visually',
                  htmlFor: 'images-to-pdf-input',
                  onDropFiles: (files) => handleAddImagesForPdf(files),
                  optionsRow: (
                    <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                      {(['a4', 'letter'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setPaperSize(sz)}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                            paperSize === sz
                              ? 'bg-[#071738] text-white shadow-xs'
                              : 'text-slate-600 hover:text-[#071738]'
                          }`}
                        >
                          {sz === 'a4' ? 'A4' : 'US Letter'}
                        </button>
                      ))}
                    </div>
                  ),
                })
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/85 bg-white shadow-xs">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                        {(['a4', 'letter'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setPaperSize(sz)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                              paperSize === sz
                                ? 'bg-[#071738] text-white'
                                : 'text-slate-700 hover:text-blue-700'
                            }`}
                          >
                            {sz === 'a4' ? 'A4' : 'US Letter'}
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-bold text-[#071738] tabular-nums">
                        {imagesForPdf.length}{' '}
                        {isFr
                          ? imagesForPdf.length > 1
                            ? 'pages PDF prévues'
                            : 'page PDF prévue'
                          : imagesForPdf.length > 1
                          ? 'PDF pages queued'
                          : 'PDF page queued'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="images-to-pdf-input"
                        className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Ajouter des images' : 'Add images'}</span>
                      </label>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleBuildImagesPdf}
                        className="h-9 px-5 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Créer le PDF' : 'Create PDF'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {imagesForPdf.map((item, idx) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200/85 bg-white shadow-xs overflow-hidden flex flex-col"
                      >
                        <div className="bg-[#EEF4FF]/70 p-4 flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: item.previewUrl,
                                title: `Page ${idx + 1} — ${item.file.name}`,
                                subtitle: paperSize === 'a4' ? 'A4' : 'US Letter',
                              })
                            }
                            className={`group relative w-44 ${
                              paperSize === 'a4' ? 'aspect-[210/297]' : 'aspect-[8.5/11]'
                            } bg-white border border-slate-200 shadow-md p-2.5 flex items-center justify-center focus:outline-none`}
                          >
                            <img
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="max-h-full max-w-full object-contain"
                            />
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#071738] text-white text-[10px] font-bold tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded bg-[#071738]/85 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <ZoomIn className="w-3 h-3" />
                            </span>
                          </button>
                        </div>

                        <div className="px-3.5 py-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span
                            title={item.file.name}
                            className="text-xs font-bold text-[#071738] truncate"
                          >
                            {item.file.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setImagesForPdf((prev) => moveItem(prev, idx, -1))
                              }
                              disabled={idx === 0}
                              aria-label={isFr ? 'Déplacer avant' : 'Move earlier'}
                              className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:text-blue-700 disabled:opacity-30"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setImagesForPdf((prev) => moveItem(prev, idx, 1))
                              }
                              disabled={idx === imagesForPdf.length - 1}
                              aria-label={isFr ? 'Déplacer après' : 'Move later'}
                              className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:text-blue-700 disabled:opacity-30"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveImageForPdf(idx)}
                              aria-label={isFr ? 'Supprimer' : 'Remove'}
                              className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 5: Word (.docx) -> PDF with Live Paper Sheet Preview */}
          {tool === 'word-to-pdf' && (
            <div className="space-y-6">
              <input
                id="docx-to-pdf-input"
                type="file"
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleSelectDocxForPdf(f);
                }}
                className="sr-only"
              />

              {!docxPreviewText ? (
                renderEmptyDropzone({
                  icon: FileText,
                  title: isFr
                    ? 'Convertir un document Word (.docx) en PDF'
                    : 'Convert a Word (.docx) document into a print-ready PDF',
                  subtitle: isFr
                    ? 'Glissez-déposez votre fichier .docx ici ou sélectionnez-le pour inspecter la mise en page sur feuille A4 ou US Letter avant de télécharger le PDF.'
                    : 'Drag and drop your .docx file here or browse from your device to inspect the formatted A4 or US Letter preview before downloading.',
                  buttonLabel: isFr ? 'Choisir un .docx' : 'Choose .docx file',
                  hint: isFr
                    ? 'Format Microsoft Word (.docx) jusqu’à 10 Mo · Aperçu feuille instantané'
                    : 'Microsoft Word (.docx) up to 10 MB · Instant paper preview',
                  htmlFor: 'docx-to-pdf-input',
                  onDropFiles: (files) => {
                    if (files[0]) void handleSelectDocxForPdf(files[0]);
                  },
                  optionsRow: (
                    <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                      {(['a4', 'letter'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setPaperSize(sz)}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                            paperSize === sz
                              ? 'bg-[#071738] text-white shadow-xs'
                              : 'text-slate-600 hover:text-[#071738]'
                          }`}
                        >
                          {sz === 'a4' ? 'A4' : 'US Letter'}
                        </button>
                      ))}
                    </div>
                  ),
                })
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/85 bg-white shadow-xs">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                        {(['a4', 'letter'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setPaperSize(sz)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                              paperSize === sz
                                ? 'bg-[#071738] text-white'
                                : 'text-slate-700 hover:text-blue-700'
                            }`}
                          >
                            {sz === 'a4' ? 'A4' : 'US Letter'}
                          </button>
                        ))}
                      </div>
                      {docxFile && (
                        <span className="text-xs font-bold text-[#071738] truncate max-w-[260px]">
                          {docxFile.name}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <label
                        htmlFor="docx-to-pdf-input"
                        className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Autre .docx' : 'Change .docx'}</span>
                      </label>

                      {onOpenInEditor && docxFile && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onOpenInEditor({
                              mode: 'word',
                              file: docxFile,
                            })
                          }
                          className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <FileEdit className="w-3.5 h-3.5 text-blue-600" />
                          <span>{isFr ? 'Modifier ce Word' : 'Edit this Word file'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!docxFile || !docxPreviewText || busy}
                        onClick={handleDownloadDocxPdf}
                        className="h-9 px-5 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Télécharger en PDF' : 'Download PDF'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-slate-200/85 bg-[#EEF4FF]/60 shadow-sm overflow-hidden">
                    <div className="px-5 py-3 bg-white border-b border-slate-200/70 flex items-center justify-between gap-3 flex-wrap text-xs">
                      <div className="font-bold text-[#071738] inline-flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>
                          {isFr ? 'Aperçu du rendu PDF' : 'PDF sheet preview'} ·{' '}
                          {paperSize === 'a4' ? 'A4' : 'US Letter'}
                        </span>
                      </div>
                      <span className="font-mono text-slate-600 font-semibold tabular-nums">
                        {docxStats.words} {isFr ? 'mots' : 'words'} · ~{docxStats.estPages}{' '}
                        {docxStats.estPages > 1 ? 'pages' : 'page'}
                      </span>
                    </div>

                    <div className="p-6 sm:p-8 max-h-[68vh] overflow-y-auto flex justify-center">
                      <div
                        className={`w-full ${
                          paperSize === 'a4' ? 'max-w-[640px]' : 'max-w-[660px]'
                        } min-h-[560px] bg-white border border-slate-200 shadow-lg rounded-sm px-9 py-10 space-y-2`}
                      >
                        {docxStats.lines.map((rawLine, idx) => {
                          const trimmed = rawLine.trim();
                          if (!trimmed) {
                            return <div key={idx} className="h-2" />;
                          }
                          const kind = classifyDocxLine(trimmed, idx);
                          if (kind === 'title') {
                            return (
                              <h4
                                key={idx}
                                className="text-lg font-extrabold text-[#071738] pb-1.5 tracking-tight"
                              >
                                {trimmed}
                              </h4>
                            );
                          }
                          if (kind === 'heading') {
                            return (
                              <h5
                                key={idx}
                                className="text-[13px] font-bold text-blue-700 pt-2.5 pb-0.5 border-b border-blue-100"
                              >
                                {trimmed}
                              </h5>
                            );
                          }
                          if (kind === 'bullet') {
                            return (
                              <p
                                key={idx}
                                className="pl-4 text-xs leading-relaxed text-slate-800"
                              >
                                • {trimmed.replace(/^[-•*]\s*/, '')}
                              </p>
                            );
                          }
                          return (
                            <p key={idx} className="text-xs leading-relaxed text-slate-800">
                              {trimmed}
                            </p>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 6: Merge & Split PDF with Visual Thumbnails */}
          {tool === 'merge-split' && (
            <div className="space-y-6">
              <input
                id="merge-pdfs-input"
                type="file"
                multiple
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const list = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (list.length > 0) void handleAddMergePdfs(list);
                }}
                className="sr-only"
              />
              <input
                id="split-pdf-input"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleSelectSplitPdf(f);
                }}
                className="sr-only"
              />

              {pdfToolMode === 'merge' && mergeFiles.length === 0 ? (
                renderEmptyDropzone({
                  icon: FileStack,
                  title: isFr
                    ? 'Fusionner plusieurs PDF en un seul fichier'
                    : 'Merge multiple PDF files into one document',
                  subtitle: isFr
                    ? 'Combinez votre CV, votre lettre de motivation et vos diplômes. Glissez-déposez vos PDF pour choisir leur ordre exact.'
                    : 'Combine your CV, cover letter, and certificates. Drag and drop your PDFs to arrange their exact page order.',
                  buttonLabel: isFr ? 'Ajouter des PDF' : 'Add PDFs',
                  hint: isFr
                    ? 'Ajoutez au moins 2 fichiers PDF · Aperçu des couvertures inclus'
                    : 'Add 2 or more PDF files · Cover thumbnails included',
                  htmlFor: 'merge-pdfs-input',
                  onDropFiles: (files) => void handleAddMergePdfs(files),
                  optionsRow: (
                    <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => {
                          setPdfToolMode('merge');
                          resetMessages();
                        }}
                        className="px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 bg-[#071738] text-white shadow-xs"
                      >
                        <FileStack className="w-3.5 h-3.5 text-sky-300" />
                        <span>{isFr ? 'Fusionner des PDF' : 'Merge PDFs'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPdfToolMode('split');
                          resetMessages();
                        }}
                        className="px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 text-slate-600 hover:text-[#071738]"
                      >
                        <Scissors className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Extraire des pages' : 'Split / Extract pages'}</span>
                      </button>
                    </div>
                  ),
                })
              ) : pdfToolMode === 'split' && !splitFile ? (
                renderEmptyDropzone({
                  icon: Scissors,
                  title: isFr
                    ? 'Diviser un PDF ou extraire des pages précises'
                    : 'Split a PDF or extract specific pages',
                  subtitle: isFr
                    ? 'Glissez-déposez un PDF pour voir toutes ses pages en miniature et cliquer simplement sur celles que vous souhaitez conserver.'
                    : 'Drag and drop a PDF to inspect every page visually and click the exact pages you want to keep.',
                  buttonLabel: isFr ? 'Choisir un PDF' : 'Choose PDF',
                  hint: isFr
                    ? 'PDF jusqu’à 10 Mo · Sélection visuelle ou par intervalle (ex: 1-2, 4)'
                    : 'PDF up to 10 MB · Visual selection or custom ranges (e.g., 1-2, 4)',
                  htmlFor: 'split-pdf-input',
                  onDropFiles: (files) => {
                    if (files[0]) void handleSelectSplitPdf(files[0]);
                  },
                  optionsRow: (
                    <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => {
                          setPdfToolMode('merge');
                          resetMessages();
                        }}
                        className="px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 text-slate-600 hover:text-[#071738]"
                      >
                        <FileStack className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Fusionner des PDF' : 'Merge PDFs'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPdfToolMode('split');
                          resetMessages();
                        }}
                        className="px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 bg-[#071738] text-white shadow-xs"
                      >
                        <Scissors className="w-3.5 h-3.5 text-sky-300" />
                        <span>{isFr ? 'Extraire des pages' : 'Split / Extract pages'}</span>
                      </button>
                    </div>
                  ),
                })
              ) : (
                <>
                  <div className="flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200/85 w-fit shadow-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setPdfToolMode('merge');
                        resetMessages();
                      }}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
                        pdfToolMode === 'merge'
                          ? 'bg-[#071738] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#071738]'
                      }`}
                    >
                      <FileStack className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Fusionner des PDF' : 'Merge PDFs'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPdfToolMode('split');
                        resetMessages();
                      }}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
                        pdfToolMode === 'split'
                          ? 'bg-[#071738] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#071738]'
                      }`}
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Extraire des pages' : 'Split / Extract pages'}</span>
                    </button>
                  </div>

                  {pdfToolMode === 'merge' ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 flex-wrap p-4 rounded-2xl border border-slate-200/85 bg-white shadow-xs">
                        <div>
                          <p className="text-xs font-bold text-[#071738]">
                            {isFr
                              ? 'Combinez votre CV, votre lettre et vos diplômes en un seul PDF.'
                              : 'Combine your CV, cover letter, and certificates into one single PDF.'}
                          </p>
                          <p className="text-xs font-semibold text-blue-700 mt-0.5 tabular-nums">
                            {mergeFiles.length} {isFr ? 'fichiers' : 'files'} · {totalMergePages}{' '}
                            {isFr ? 'pages au total' : 'total pages'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="merge-pdfs-input"
                            className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5 text-blue-600" />
                            <span>{isFr ? 'Ajouter des PDF' : 'Add PDFs'}</span>
                          </label>
                          <button
                            type="button"
                            disabled={mergeFiles.length < 2 || busy}
                            onClick={handleMergePdfs}
                            className="h-9 px-5 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isFr ? 'Fusionner' : 'Merge PDF'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/85 bg-white shadow-xs overflow-hidden">
                        {mergeFiles.map((item, idx) => (
                          <div
                            key={item.id}
                            className="px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {item.thumbUrl ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightbox({
                                      src: item.thumbUrl,
                                      title: item.file.name,
                                      subtitle: isFr
                                        ? `Page 1 sur ${item.pageCount}`
                                        : `Page 1 of ${item.pageCount}`,
                                    })
                                  }
                                  className="w-12 h-16 rounded-lg border border-slate-200 bg-white shadow-xs overflow-hidden shrink-0 hover:border-blue-500 transition-colors"
                                >
                                  <img
                                    src={item.thumbUrl}
                                    alt={item.file.name}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ) : (
                                <div className="w-12 h-16 rounded-lg border border-blue-100 bg-[#F5F8FF] flex items-center justify-center shrink-0 text-blue-600">
                                  <FileText className="w-5 h-5" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#071738] truncate">
                                  {idx + 1}. {item.file.name}
                                </div>
                                <div className="text-[11px] font-semibold text-slate-500 tabular-nums mt-0.5">
                                  {item.pageCount} {item.pageCount > 1 ? 'pages' : 'page'} ·{' '}
                                  {(item.file.size / 1024).toFixed(0)} KB
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setMergeFiles((prev) => moveItem(prev, idx, -1))
                                }
                                disabled={idx === 0}
                                aria-label="Move up"
                                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:text-blue-700 disabled:opacity-30"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setMergeFiles((prev) => moveItem(prev, idx, 1))
                                }
                                disabled={idx === mergeFiles.length - 1}
                                aria-label="Move down"
                                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:text-blue-700 disabled:opacity-30"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setMergeFiles((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label="Remove"
                                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-slate-200/85 bg-white shadow-xs p-4 space-y-3.5">
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div>
                            <p className="text-xs font-bold text-[#071738]">
                              {isFr
                                ? 'Cliquez sur les pages à conserver ou saisissez un intervalle'
                                : 'Click pages below to select them, or type a page range'}
                            </p>
                            <p className="text-xs font-medium text-slate-600 mt-0.5">
                              {`${splitFile?.name || ''} · ${splitTotalPages} pages`}
                            </p>
                          </div>
                          <label
                            htmlFor="split-pdf-input"
                            className="h-9 px-4 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#071738] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5 text-blue-600" />
                            <span>{isFr ? 'Changer de PDF' : 'Change PDF'}</span>
                          </label>
                        </div>

                        {splitFile && splitTotalPages > 0 && (
                          <div className="flex items-end gap-3 flex-wrap pt-3 border-t border-slate-100">
                            <div className="flex-1 min-w-[200px]">
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-xs font-bold text-[#071738]">
                                  {isFr
                                    ? `Pages sélectionnées (${selectedSplitIndices.size}/${splitTotalPages})`
                                    : `Selected pages (${selectedSplitIndices.size} of ${splitTotalPages})`}
                                </label>
                                <div className="flex items-center gap-2 text-[11px] font-bold">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSplitSpec(
                                        splitTotalPages > 1 ? `1-${splitTotalPages}` : '1'
                                      )
                                    }
                                    className="text-blue-700 hover:underline"
                                  >
                                    {isFr ? 'Tout' : 'Select all'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSplitSpec('')}
                                    className="text-slate-500 hover:text-slate-800 hover:underline"
                                  >
                                    {isFr ? 'Effacer' : 'Clear'}
                                  </button>
                                </div>
                              </div>
                              <input
                                type="text"
                                value={splitSpec}
                                onChange={(e) => setSplitSpec(e.target.value)}
                                placeholder="1-2, 4"
                                className="w-full h-9 px-3.5 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={busy || selectedSplitIndices.size === 0}
                              onClick={handleSplitPdf}
                              className="h-9 px-5 rounded-full bg-[#071738] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <Scissors className="w-3.5 h-3.5" />
                              <span>
                                {isFr
                                  ? `Extraire (${selectedSplitIndices.size})`
                                  : `Extract (${selectedSplitIndices.size})`}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>

                      {splitPageThumbs.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                          {splitPageThumbs.map((p) => {
                            const idx = p.pageNumber - 1;
                            const isSelected = selectedSplitIndices.has(idx);
                            return (
                              <div
                                key={p.pageNumber}
                                className={`rounded-2xl border overflow-hidden transition-all bg-white ${
                                  isSelected
                                    ? 'border-blue-600 ring-2 ring-blue-600/25'
                                    : 'border-slate-200 opacity-75 hover:opacity-100'
                                }`}
                              >
                                <div className="relative bg-[#EEF4FF]/60 p-3 h-48 flex items-center justify-center">
                                  <button
                                    type="button"
                                    onClick={() => toggleSplitPage(idx)}
                                    className="w-full h-full flex items-center justify-center focus:outline-none"
                                  >
                                    <img
                                      src={p.dataUrl}
                                      alt={`Page ${p.pageNumber}`}
                                      className="max-h-full max-w-full object-contain bg-white border border-slate-200 shadow-xs"
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => toggleSplitPage(idx)}
                                    aria-label={
                                      isSelected
                                        ? `Deselect page ${p.pageNumber}`
                                        : `Select page ${p.pageNumber}`
                                    }
                                    className={`absolute top-2.5 left-2.5 w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                                      isSelected
                                        ? 'bg-blue-600 border-blue-600 text-white'
                                        : 'bg-white/95 border-slate-300 text-transparent hover:border-blue-500'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setLightbox({
                                        src: p.dataUrl,
                                        title: `${splitFile?.name || 'PDF'} — Page ${p.pageNumber}`,
                                      })
                                    }
                                    aria-label={isFr ? 'Agrandir' : 'Zoom'}
                                    className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-[#071738]/80 hover:bg-[#071738] text-white flex items-center justify-center"
                                  >
                                    <ZoomIn className="w-3 h-3" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleSplitPage(idx)}
                                  className="w-full px-3 py-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#071738]"
                                >
                                  <span className="tabular-nums">Page {p.pageNumber}</span>
                                  <span
                                    className={
                                      isSelected ? 'text-blue-600' : 'text-slate-400 font-semibold'
                                    }
                                  >
                                    {isSelected
                                      ? isFr
                                        ? 'Incluse'
                                        : 'Selected'
                                      : isFr
                                      ? 'Exclue'
                                      : 'Skipped'}
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TOOL 7: FREE COMPRESS PDF / IMAGE (WhatsApp & Online Portals) */}
          {tool === 'compress' && (
            <div className="space-y-5">
              <input
                id="conv-compress-input"
                type="file"
                accept="application/pdf,.pdf,image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleCompressUpload(f);
                }}
              />

              {!compressFile ? (
                renderEmptyDropzone({
                  icon: Shrink,
                  title: isFr
                    ? 'Compresser un PDF ou une Image (100% Gratuit)'
                    : 'Compress PDF or Image (100% Free)',
                  subtitle: isFr
                    ? 'Réduisez instantanément le poids de vos PDF et photos pour WhatsApp, e-mails et portails de visa/inscription.'
                    : 'Instantly shrink PDFs and photos for WhatsApp, email, and strict visa/school upload limits.',
                  buttonLabel: isFr ? 'Choisir un PDF ou une image' : 'Choose PDF or Image',
                  hint: isFr
                    ? 'PDF, JPG, PNG, WebP · Traitement local sécurisé dans votre navigateur'
                    : 'PDF, JPG, PNG, WebP · Processed securely right in your browser',
                  htmlFor: 'conv-compress-input',
                  onDropFiles: (files) => {
                    if (files[0]) void handleCompressUpload(files[0]);
                  },
                  optionsRow: (
                    <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl sm:rounded-full bg-slate-100 p-1 text-xs font-bold">
                      {(
                        [
                          ['whatsapp', isFr ? 'WhatsApp (<200 Ko)' : 'WhatsApp (<200KB)'],
                          ['balanced', isFr ? 'Recommandé' : 'Recommended'],
                          ['high', isFr ? 'Haute qualité' : 'High Quality'],
                        ] as const
                      ).map(([lvl, label]) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setCompressLevel(lvl)}
                          className={`px-3 py-1.5 rounded-full transition-colors ${
                            compressLevel === lvl
                              ? 'bg-[#071738] text-white'
                              : 'text-slate-600 hover:text-[#071738]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  ),
                })
              ) : (
                <div className="rounded-3xl bg-white border border-slate-200/85 p-6 shadow-md space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-extrabold text-[#071738]">{compressFile.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {isFr ? 'Taille originale :' : 'Original size:'}{' '}
                        <span className="font-mono font-bold">
                          {(compressFile.size / 1024).toFixed(0)} Ko
                        </span>
                        {compressResult && (
                          <>
                            {' → '}
                            <span className="font-mono font-extrabold text-emerald-700">
                              {(compressResult.compressedBytes / 1024).toFixed(0)} Ko
                            </span>
                            {' ('}
                            {Math.max(
                              0,
                              Math.round(
                                (1 - compressResult.compressedBytes / Math.max(1, compressResult.originalBytes)) *
                                  100
                              )
                            )}
                            % {isFr ? 'réduit' : 'smaller'})
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          ['whatsapp', 'WhatsApp'],
                          ['balanced', isFr ? 'Équilibré' : 'Balanced'],
                          ['high', 'HD'],
                        ] as const
                      ).map(([lvl, label]) => (
                        <button
                          key={lvl}
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setCompressLevel(lvl);
                            void handleCompressUpload(compressFile, lvl);
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                            compressLevel === lvl
                              ? 'bg-[#071738] border-[#071738] text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                      <label
                        htmlFor="conv-compress-input"
                        className="px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        {isFr ? 'Autre fichier' : 'Another file'}
                      </label>
                    </div>
                  </div>

                  {compressResult?.previewUrl && (
                    <div className="flex justify-center bg-[#F4F8FF] rounded-2xl p-4 border border-blue-100">
                      <img
                        src={compressResult.previewUrl}
                        alt="Compressed preview"
                        className="max-h-72 object-contain rounded-lg shadow-sm bg-white"
                      />
                    </div>
                  )}

                  {compressResult && (
                    <div className="flex flex-wrap justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await shareRealFile(
                            compressResult.blob,
                            compressResult.filename,
                            { title: compressResult.filename, locale }
                          );
                          if (res.message) {
                            setSuccessMsg(res.message);
                            onNotify?.(res.message, 'neutral');
                          }
                        }}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-md"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>{isFr ? 'Envoyer sur WhatsApp (Fichier)' : 'Share to WhatsApp (File)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerBlobDownload(compressResult.blob, compressResult.filename)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#092D64] hover:bg-[#2463EB] text-white text-sm font-extrabold shadow-md"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {isFr ? 'Télécharger gratuitement' : 'Download Free'} (
                          {(compressResult.compressedBytes / 1024).toFixed(0)} KB)
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Full-Screen Interactive Editable Converted Word Page */}
      {exactFullScreen && exactPages[exactPageIdx] && (() => {
        const pg = exactPages[exactPageIdx];
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isFr ? 'Édition Word plein écran' : 'Full-Screen Editable Word Preview'}
            className="fixed inset-0 z-[70] bg-[#071738] flex flex-col overflow-hidden"
          >
            {/* Sticky Full-Screen Top Toolbar */}
            <div className="px-3 sm:px-5 py-2.5 bg-[#092D64] border-b border-white/15 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setExactFullScreen(false)}
                  className="h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Fermer' : 'Back'}</span>
                </button>
                <span className="text-xs sm:text-sm font-extrabold truncate max-w-[180px] sm:max-w-[300px]">
                  {wordFile?.name || 'document.docx'}
                </span>
                {exactPages.length > 1 && (
                  <div className="inline-flex items-center gap-1 bg-white/10 rounded-full px-2 py-0.5 text-[11px] font-mono">
                    <button
                      type="button"
                      disabled={exactPageIdx <= 0}
                      onClick={() => setExactPageIdx((i) => Math.max(0, i - 1))}
                      className="disabled:opacity-40 hover:text-sky-300"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <span>
                      {exactPageIdx + 1}/{exactPages.length}
                    </span>
                    <button
                      type="button"
                      disabled={exactPageIdx >= exactPages.length - 1}
                      onClick={() => setExactPageIdx((i) => Math.min(exactPages.length - 1, i + 1))}
                      className="disabled:opacity-40 hover:text-sky-300"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                {/* Zoom Controls */}
                <div className="inline-flex items-center gap-1 bg-white/10 border border-white/15 rounded-full px-1.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => setExactFullZoom((z) => Math.max(70, z - 15))}
                    className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center"
                    aria-label="Zoom out"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono font-bold px-1 min-w-[40px] text-center">
                    {exactFullZoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setExactFullZoom((z) => Math.min(200, z + 15))}
                    className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center"
                    aria-label="Zoom in"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Toggle Boxes */}
                <button
                  type="button"
                  onClick={() => setShowExactOutlines((v) => !v)}
                  className={`h-8 px-3 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                    showExactOutlines
                      ? 'bg-sky-400 text-[#071738]'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>{showExactOutlines ? (isFr ? 'Cadres ON' : 'Boxes ON') : isFr ? 'Cadres OFF' : 'Boxes OFF'}</span>
                </button>

                {/* Compare Original Toggle */}
                <button
                  type="button"
                  onClick={() => setPeekOriginalInFull((v) => !v)}
                  className={`h-8 px-3 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                    peekOriginalInFull
                      ? 'bg-amber-300 text-[#071738]'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{peekOriginalInFull ? (isFr ? 'Original' : 'Original') : isFr ? 'Comparer' : 'Compare'}</span>
                </button>

                {/* Share Real File to WhatsApp */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleShareExtractedWord()}
                  className="h-8 px-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>

                {/* Direct Download .docx */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDownloadExtractedWord}
                  className="h-8 px-4 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isFr ? 'Télécharger .docx' : 'Download .docx'}</span>
                </button>
              </div>
            </div>

            {/* Full-Screen Scrollable Interactive Page Canvas */}
            <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-8 flex flex-col items-center">
              <div className="text-[11px] text-blue-200/90 mb-3 text-center">
                {peekOriginalInFull
                  ? isFr
                    ? 'Aperçu du PDF original (cliquez sur « Original » pour revenir à l’édition)'
                    : 'Viewing original PDF page (click "Original" to return to live editing)'
                  : isFr
                  ? 'Cliquez sur n’importe quel mot ou case pour modifier directement — puis cliquez sur « Télécharger .docx ».'
                  : 'Tap any word or box directly on the full page to edit inline — then click "Download .docx".'}
              </div>

              <div
                style={{
                  width: `min(100%, ${Math.round((900 * exactFullZoom) / 100)}px)`,
                  aspectRatio: `${pg.pageWidthPt} / ${pg.pageHeightPt}`,
                  containerType: 'inline-size',
                }}
                className="relative bg-white shadow-2xl border border-slate-300 overflow-hidden shrink-0 select-none"
              >
                {peekOriginalInFull ? (
                  <img
                    src={pg.originalDataUrl}
                    alt="Original PDF page"
                    className="absolute inset-0 w-full h-full object-fill"
                  />
                ) : (
                  <>
                    <img
                      src={pg.cleanBgDataUrl}
                      alt="Full-screen Word graphics background"
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                    />
                    {pg.boxes.map((box) => {
                      const leftPct = (box.xPt / pg.pageWidthPt) * 100;
                      const topPct = (box.yPt / pg.pageHeightPt) * 100;
                      const widthPct = Math.min(
                        100 - leftPct,
                        ((box.widthPt + Math.max(8, box.fontSizePt)) / pg.pageWidthPt) * 100
                      );
                      const heightPct = ((box.heightPt + 2) / pg.pageHeightPt) * 100;
                      const fontSizeCqw = (box.fontSizePt / pg.pageWidthPt) * 100;
                      const isEditing = editingBoxId === box.id;

                      return (
                        <div
                          key={box.id}
                          style={{
                            left: `${leftPct}%`,
                            top: `${topPct}%`,
                            width: `${Math.max(widthPct, 2.2)}%`,
                            minHeight: `${Math.max(heightPct, 1.3)}%`,
                            fontSize: `${fontSizeCqw.toFixed(3)}cqw`,
                            lineHeight: 1.08,
                            fontFamily: box.fontFamily,
                            fontWeight: box.bold ? 700 : 400,
                            fontStyle: box.italic ? 'italic' : 'normal',
                            color: box.colorHex,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingBoxId(box.id);
                          }}
                          className={`absolute z-10 cursor-text transition-colors ${
                            isEditing
                              ? 'z-30 bg-white/95 ring-2 ring-blue-600 rounded-[2px]'
                              : showExactOutlines
                              ? 'hover:bg-blue-500/15 hover:ring-1 hover:ring-blue-500/80 border border-dashed border-blue-400/55 rounded-[1px]'
                              : 'hover:bg-blue-500/15 hover:ring-1 hover:ring-blue-500/70'
                          }`}
                        >
                          {isEditing ? (
                            <input
                              type="text"
                              autoFocus
                              value={box.text}
                              onChange={(e) =>
                                handleUpdateExactBoxText(exactPageIdx, box.id, e.target.value)
                              }
                              onBlur={() => setEditingBoxId(null)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === 'Escape') {
                                  setEditingBoxId(null);
                                }
                              }}
                              style={{
                                fontSize: 'inherit',
                                fontFamily: 'inherit',
                                fontWeight: 'inherit',
                                fontStyle: 'inherit',
                                color: 'inherit',
                              }}
                              className="w-full min-w-[28px] bg-transparent outline-none p-0 m-0 leading-none"
                            />
                          ) : (
                            <span className="block whitespace-nowrap overflow-visible">
                              {box.text}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Click-to-Zoom Lightbox Overlay */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[60] bg-[#0B2351]/85 backdrop-blur-xs flex flex-col p-4 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3 pb-3 text-white shrink-0"
          >
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">{lightbox.title}</h3>
              {lightbox.subtitle && (
                <p className="text-xs text-blue-100 font-medium">{lightbox.subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label={isFr ? 'Fermer l’aperçu' : 'Close preview'}
              className="w-9 h-9 rounded-md bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto">
            <img
              src={lightbox.src}
              alt={lightbox.title}
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full object-contain rounded bg-white shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
