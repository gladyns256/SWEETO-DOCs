import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Check,
  Download,
  Eraser,
  FileEdit,
  FilePlus2,
  FileText,
  Highlighter,
  ImagePlus,
  Italic,
  Layers,
  List,
  Loader2,
  Minus,
  MousePointer2,
  PenTool,
  Plus,
  Redo2,
  RotateCw,
  ScanText,
  Search,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  ExtractedDocStructure,
  extractDocumentForWord,
  extractDocxPreviewText,
  RenderedPdfPageImage,
  renderPdfToImages,
  triggerDataUrlDownload,
} from '../utils/documentConverter';
import {
  createBlockId,
  createEditableBlocksFromStructure,
  createEditableBlocksFromText,
  createPdfFromImageFile,
  EditableAlign,
  EditableBlockType,
  EditableDocBlock,
  EditableDocument,
  EditorFontStyle,
  exportAnnotatedPdf,
  exportEditableDocToPdf,
  exportEditableDocToWord,
  PdfPageOverlay,
  removeWhiteBackgroundFromFile,
} from '../utils/documentEditor';
import {
  detectScannedWords,
  extractNativePdfTextBoxes,
  OcrWordBox,
  sampleInkColorInsideBox,
  samplePaperColorAroundBox,
} from '../utils/scannedOcr';
import { DocumentAICopilotPanel } from './DocumentAICopilotPanel';
import { Studio02HubView } from './Studio02HubView';
import { AppTheme } from '../utils/theme';
import {
  deleteStudioDraft,
  duplicateStudioDraft,
  loadStudioDrafts,
  renameStudioDraft,
  saveStudioDrafts,
  StudioRecentDraft,
  upsertStudioDraft,
} from '../utils/studioDrafts';

export type EditorStartMode = 'hub' | 'word' | 'pdf';

export interface DocumentEditorSeed {
  mode?: EditorStartMode;
  file?: File | null;
  structure?: ExtractedDocStructure | null;
  sourceFilename?: string;
  initialWordDocument?: EditableDocument | null;
}

interface DocumentEditorModalProps {
  locale: UILocale;
  theme?: AppTheme;
  seed?: DocumentEditorSeed | null;
  onRequestPaidExport?: (
    docId: string,
    title: string,
    actionLabel: string,
    isPrint: boolean,
    execute: () => void | Promise<void>
  ) => void;
  onClose: () => void;
  onNotify?: (message: string, tone?: 'neutral' | 'error') => void;
  onToggleLocale?: () => void;
  onToggleTheme?: () => void;
  onNavigateDashboard?: () => void;
  onNavigateDocuments?: () => void;
  onNavigateTemplates?: () => void;
  onNavigateSettings?: () => void;
  onOpenCvBuilder?: () => void;
  onOpenLetterStudio?: () => void;
  onOpenBusinessDocs?: () => void;
  onOpenPhotoStudio?: () => void;
  onOpenConverter?: () => void;
  onOpenHelp?: () => void;
}

type PdfDrawTool = 'select' | 'text' | 'whiteout' | 'highlight';

interface DragState {
  overlayId: string;
  mode: 'move' | 'resize';
  startNormX: number;
  startNormY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
}

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const ACCENT_PRESETS = [
  { hex: '#1D4ED8', label: 'Royal Blue', textClass: 'text-blue-700', dotClass: 'bg-blue-700' },
  { hex: '#0F244D', label: 'Deep Navy', textClass: 'text-[#0F244D]', dotClass: 'bg-[#0F244D]' },
  { hex: '#1E293B', label: 'Charcoal', textClass: 'text-slate-800', dotClass: 'bg-slate-800' },
  { hex: '#047857', label: 'Emerald', textClass: 'text-emerald-700', dotClass: 'bg-emerald-700' },
] as const;

const PDF_TEXT_COLORS = [
  { hex: '#0F172A', label: 'Black', swatchClass: 'bg-slate-900' },
  { hex: '#0F244D', label: 'Navy', swatchClass: 'bg-[#0F244D]' },
  { hex: '#1D4ED8', label: 'Blue', swatchClass: 'bg-blue-700' },
  { hex: '#DC2626', label: 'Red', swatchClass: 'bg-red-600' },
] as const;

const HIGHLIGHT_COLORS = [
  { hex: '#FDE047', label: 'Yellow', swatchClass: 'bg-yellow-300' },
  { hex: '#7DD3FC', label: 'Blue', swatchClass: 'bg-sky-300' },
  { hex: '#86EFAC', label: 'Green', swatchClass: 'bg-green-300' },
] as const;

function createBlankDocument(isFr: boolean): EditableDocument {
  return {
    title: isFr ? 'Nouveau document' : 'Untitled Document',
    sourceFilename: isFr ? 'nouveau-document.docx' : 'untitled-document.docx',
    paperSize: 'a4',
    fontStyle: 'sans',
    accentHex: '#1D4ED8',
    blocks: [
      {
        id: createBlockId(),
        type: 'heading',
        text: isFr ? 'Présentation' : 'Overview',
        bold: true,
        align: 'left',
      },
      {
        id: createBlockId(),
        type: 'paragraph',
        text: isFr
          ? 'Commencez à rédiger votre document ici. Vous pouvez ajouter des titres, des paragraphes, des puces ou importer un fichier Word (.docx) ou PDF existant.'
          : 'Start writing your document here. Add headings, paragraphs, or bullet lists, or upload any Word (.docx) or PDF file to edit it directly.',
        align: 'left',
      },
      {
        id: createBlockId(),
        type: 'bullet',
        text: isFr
          ? 'Exportez en Word (.docx) ou en PDF prêt à imprimer en un clic.'
          : 'Export as an editable Word (.docx) file or print-ready PDF in one click.',
        align: 'left',
      },
    ],
  };
}

function getAccentTextClass(hex: string): string {
  const found = ACCENT_PRESETS.find((p) => p.hex.toLowerCase() === hex.toLowerCase());
  return found ? found.textClass : 'text-blue-700';
}

export const DocumentEditorModal: React.FC<DocumentEditorModalProps> = ({
  locale,
  theme = 'light',
  seed,
  onRequestPaidExport,
  onClose,
  onNotify,
  onToggleLocale,
  onToggleTheme,
  onNavigateDashboard,
  onNavigateDocuments,
  onNavigateTemplates,
  onNavigateSettings,
  onOpenCvBuilder,
  onOpenLetterStudio,
  onOpenBusinessDocs,
  onOpenPhotoStudio,
  onOpenConverter,
  onOpenHelp,
}) => {
  const isFr = locale === 'fr';

  const [viewMode, setViewMode] = useState<'hub' | 'word' | 'pdf'>('hub');
  const [activeDraftId, setActiveDraftId] = useState<string>(() => `st_${Date.now()}`);
  const [recentDrafts, setRecentDrafts] = useState<StudioRecentDraft[]>(() =>
    loadStudioDrafts()
  );
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Word / Full-text Editor State
  const [doc, setDoc] = useState<EditableDocument>(() => createBlankDocument(isFr));
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [historyPast, setHistoryPast] = useState<EditableDocument[]>([]);
  const [historyFuture, setHistoryFuture] = useState<EditableDocument[]>([]);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');

  // AI Copilot & Generator Sidebar State
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiPanelInitialTab, setAiPanelInitialTab] = useState<'copilot' | 'generate'>('copilot');

  // Visual PDF / Image Editor State
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfPages, setPdfPages] = useState<RenderedPdfPageImage[]>([]);
  const [pdfPageOrder, setPdfPageOrder] = useState<number[]>([]);
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [activeOrderPos, setActiveOrderPos] = useState<number>(0);
  const [pdfTool, setPdfTool] = useState<PdfDrawTool>('select');
  const [pdfZoom, setPdfZoom] = useState<number>(1);
  const [pagesDrawerOpen, setPagesDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [overlays, setOverlays] = useState<PdfPageOverlay[]>([]);
  const [pdfOverlayHistory, setPdfOverlayHistory] = useState<PdfPageOverlay[][]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [editingOverlayId, setEditingOverlayId] = useState<string | null>(null);
  const [hoveredWordId, setHoveredWordId] = useState<string | null>(null);
  const [activeTextColor, setActiveTextColor] = useState<string>('#0F172A');
  const [activeHighlightColor, setActiveHighlightColor] = useState<string>('#FDE047');

  // Direct Scanned PDF/Image OCR State
  const [ocrWordsByPage, setOcrWordsByPage] = useState<Record<number, OcrWordBox[]>>({});
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);

  // Persist Studio 02 recent drafts list
  useEffect(() => {
    saveStudioDrafts(recentDrafts);
  }, [recentDrafts]);

  // Auto-save active Word document draft so users can resume from Studio 02 Recent Documents
  useEffect(() => {
    if (viewMode !== 'word') return;
    const timer = window.setTimeout(() => {
      const words = doc.blocks
        .map((b) => b.text)
        .join(' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
      setRecentDrafts((prev) =>
        upsertStudioDraft(prev, {
          id: activeDraftId,
          title: doc.title || (isFr ? 'Document sans titre' : 'Untitled Document'),
          type: 'DOCX',
          sourceFilename: doc.sourceFilename || 'document.docx',
          updatedAt: new Date().toISOString(),
          wordCount: words,
          doc,
        })
      );
    }, 500);
    return () => window.clearTimeout(timer);
  }, [viewMode, doc, activeDraftId, isFr]);

  // Signature Pad Modal State
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [sigTab, setSigTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState('');
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);

  // Interactive PDF Canvas Refs
  const pdfScrollRef = useRef<HTMLDivElement | null>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfPageImgRef = useRef<HTMLImageElement | null>(null);
  const sigImageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    startScrollLeft: number;
    startScrollTop: number;
  } | null>(null);
  const [isPanningPdf, setIsPanningPdf] = useState(false);
  const textInspectorInputRef = useRef<HTMLTextAreaElement | null>(null);
  const inlineInputRef = useRef<HTMLTextAreaElement | null>(null);

  const pushPdfOverlayHistory = useCallback((snapshot: PdfPageOverlay[]) => {
    setPdfOverlayHistory((prev) => [...prev.slice(-24), snapshot.map((o) => ({ ...o }))]);
  }, []);

  const handlePdfUndo = useCallback(() => {
    setPdfOverlayHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setOverlays(last);
      setEditingOverlayId(null);
      setSelectedOverlayId(null);
      return prev.slice(0, -1);
    });
  }, []);

  const wordUploadRef = useRef<HTMLInputElement | null>(null);
  const pdfUploadRef = useRef<HTMLInputElement | null>(null);
  const imageOverlayInputRef = useRef<HTMLInputElement | null>(null);

  const resetMessages = () => {
    setError(null);
    setSuccessMsg(null);
  };

  // Word Editor history helpers
  const commitDocChange = useCallback(
    (updater: (prev: EditableDocument) => EditableDocument, recordHistory = true) => {
      setDoc((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          setHistoryPast((past) => [...past.slice(-29), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((past) => past.slice(0, -1));
    setHistoryFuture((future) => [doc, ...future.slice(0, 29)]);
    setDoc(previous);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((future) => future.slice(1));
    setHistoryPast((past) => [...past.slice(-29), doc]);
    setDoc(next);
  };

  // Load uploaded Word (.docx) or TXT file into Word Editor
  const handleLoadWordFile = useCallback(
    async (file: File) => {
      resetMessages();
      if (file.size > MAX_UPLOAD_BYTES) {
        setError(isFr ? 'Fichier trop volumineux (max 15 Mo).' : 'File exceeds 15 MB limit.');
        return;
      }

      const lower = file.name.toLowerCase();
      setBusy(true);
      setStatusText(
        isFr ? 'Ouverture du document dans l’éditeur...' : 'Opening document in editor...'
      );
      try {
        let parsed: { title: string; blocks: EditableDocBlock[] };
        if (lower.endsWith('.docx')) {
          const text = await extractDocxPreviewText(file, locale);
          parsed = createEditableBlocksFromText(
            text,
            file.name.replace(/\.docx$/i, '')
          );
        } else if (lower.endsWith('.txt')) {
          const text = await file.text();
          parsed = createEditableBlocksFromText(
            text,
            file.name.replace(/\.txt$/i, '')
          );
        } else if (lower.endsWith('.pdf')) {
          const structure = await extractDocumentForWord(file, locale);
          parsed = createEditableBlocksFromStructure(
            structure,
            file.name.replace(/\.pdf$/i, '')
          );
        } else {
          throw new Error(
            isFr
              ? 'Format non pris en charge. Importez un fichier .docx, .pdf ou .txt.'
              : 'Unsupported file format. Please upload a .docx, .pdf, or .txt file.'
          );
        }

        const loaded: EditableDocument = {
          title: parsed.title,
          sourceFilename: file.name,
          paperSize: 'a4',
          fontStyle: 'sans',
          accentHex: '#1D4ED8',
          blocks: parsed.blocks,
        };
        setDoc(loaded);
        setHistoryPast([]);
        setHistoryFuture([]);
        setSelectedBlockId(loaded.blocks[0]?.id ?? null);
        setViewMode('word');
        setSuccessMsg(
          isFr
            ? `${file.name} ouvert — modifiez le texte puis téléchargez en Word ou PDF.`
            : `Opened ${file.name} — edit freely and download as Word (.docx) or PDF.`
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : isFr
            ? 'Impossible d’ouvrir ce fichier.'
            : 'Could not open this file.'
        );
      } finally {
        setBusy(false);
        setStatusText('');
      }
    },
    [isFr, locale]
  );

  // Load uploaded PDF or Image (PNG/JPG/WebP) into Direct Visual Canvas Editor
  const handleLoadPdfForVisualEdit = useCallback(
    async (file: File) => {
      resetMessages();
      if (file.size > MAX_UPLOAD_BYTES) {
        setError(isFr ? 'Fichier trop volumineux (max 15 Mo).' : 'File exceeds 15 MB limit.');
        return;
      }
      const isImageFile =
        file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(file.name);
      setBusy(true);
      setStatusText(
        isImageFile
          ? isFr
            ? 'Préparation de l’image dans l’éditeur...'
            : 'Opening image in visual editor...'
          : isFr
          ? 'Chargement des pages PDF...'
          : 'Loading PDF pages...'
      );
      try {
        let bytes: Uint8Array;
        let rendered: RenderedPdfPageImage[];
        if (isImageFile) {
          const converted = await createPdfFromImageFile(file);
          bytes = converted.pdfBytes;
          rendered = [converted.rendered];
        } else {
          bytes = new Uint8Array(await file.arrayBuffer());
          rendered = await renderPdfToImages(file, 'jpeg', 1.75, (cur, tot) =>
            setStatusText(
              isFr
                ? `Préparation de la page ${cur} sur ${tot}...`
                : `Preparing page ${cur} of ${tot}...`
            )
          );
        }
        if (rendered.length === 0) {
          throw new Error(isFr ? 'Aucune page détectée.' : 'No pages found in this file.');
        }
        // Extract embedded native PDF text boxes immediately (<150ms) so every text line is directly click-to-edit!
        let initialTextBoxes: Record<number, OcrWordBox[]> = {};
        if (!isImageFile) {
          initialTextBoxes = await extractNativePdfTextBoxes(bytes);
        }
        const totalNativeCount = Object.values(initialTextBoxes).reduce(
          (sum, list) => sum + list.length,
          0
        );

        setPdfFile(file);
        setPdfBytes(bytes);
        setPdfPages(rendered);
        setPdfPageOrder(rendered.map((_, i) => i));
        setPageRotations({});
        setOcrWordsByPage(initialTextBoxes);
        setPdfOverlayHistory([]);
        setPdfZoom(1);
        setActiveOrderPos(0);
        setOverlays([]);
        setSelectedOverlayId(null);
        setEditingOverlayId(null);
        setHoveredWordId(null);
        setPdfTool('select');
        setViewMode('pdf');

        if (totalNativeCount > 0) {
          setSuccessMsg(
            isFr
              ? `${file.name} prêt (${totalNativeCount} zones de texte détectées) ! Cliquez directement sur n’importe quel texte pour le modifier sur place.`
              : `${file.name} ready (${totalNativeCount} editable text lines detected)! Click directly on any text on the page to edit it in place.`
          );
        } else {
          // Flattened / scanned PDF or image -> auto-run fast browser OCR on page 1 in background so text becomes click-to-edit automatically!
          const firstPage = rendered[0];
          setSuccessMsg(
            isFr
              ? `${file.name} ouvert — analyse automatique du texte scanné (OCR) en cours pour le rendre modifiable...`
              : `${file.name} opened — automatically scanning text (OCR) so you can click any word to edit it...`
          );
          if (firstPage) {
            setOcrRunning(true);
            setOcrProgress(8);
            void detectScannedWords(
              firstPage.dataUrl,
              firstPage.width,
              firstPage.height,
              (pct) => setOcrProgress(pct)
            )
              .then((words) => {
                setOcrWordsByPage((prev) => ({ ...prev, 0: words }));
                if (words.length > 0) {
                  setSuccessMsg(
                    isFr
                      ? `${words.length} zones de texte détectées ! Cliquez directement sur n’importe quel texte pour le modifier sur place.`
                      : `${words.length} text areas ready! Click directly on any word or number on the page to edit it.`
                  );
                }
              })
              .catch(() => {
                // User can still use Whiteout / Add Text or retry OCR
              })
              .finally(() => {
                setOcrRunning(false);
              });
          }
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : isFr
            ? 'Impossible d’ouvrir ce fichier.'
            : 'Could not open this file.'
        );
      } finally {
        setBusy(false);
        setStatusText('');
      }
    },
    [isFr]
  );

  // Process optional initial seed from converter or menu
  useEffect(() => {
    if (!seed) return;
    if (seed.structure) {
      const parsed = createEditableBlocksFromStructure(
        seed.structure,
        (seed.sourceFilename || 'document').replace(/\.[^.]+$/, '')
      );
      setDoc({
        title: parsed.title,
        sourceFilename: seed.sourceFilename || 'document.docx',
        paperSize: 'a4',
        fontStyle: 'sans',
        accentHex: '#1D4ED8',
        blocks: parsed.blocks,
      });
      setSelectedBlockId(parsed.blocks[0]?.id ?? null);
      setViewMode('word');
      return;
    }
    if (seed.file) {
      const lower = seed.file.name.toLowerCase();
      if (lower.endsWith('.pdf') && seed.mode !== 'word') {
        void handleLoadPdfForVisualEdit(seed.file);
      } else {
        void handleLoadWordFile(seed.file);
      }
      return;
    }
    if (seed.initialWordDocument) {
      setActiveDraftId(`st_${Date.now()}`);
      setDoc(seed.initialWordDocument);
      setHistoryPast([]);
      setHistoryFuture([]);
      setSelectedBlockId(seed.initialWordDocument.blocks[0]?.id ?? null);
      setViewMode('word');
      return;
    }
    if (seed.mode === 'word') {
      const blank = createBlankDocument(isFr);
      setActiveDraftId(`st_${Date.now()}`);
      setDoc(blank);
      setSelectedBlockId(blank.blocks[0]?.id ?? null);
      setViewMode('word');
    }
  }, [seed, isFr, handleLoadPdfForVisualEdit, handleLoadWordFile]);

  // Derived stats for Word Editor
  const wordStats = useMemo(() => {
    const allText = [doc.title, ...doc.blocks.map((b) => b.text)].join(' ').trim();
    const words = allText ? allText.split(/\s+/).length : 0;
    const estPages = Math.max(1, Math.ceil(words / 420));
    return { words, blockCount: doc.blocks.length, estPages };
  }, [doc]);

  const findMatchCount = useMemo(() => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return 0;
    const haystack = [doc.title, ...doc.blocks.map((b) => b.text)].join('\n').toLowerCase();
    let count = 0;
    let idx = haystack.indexOf(q);
    while (idx !== -1) {
      count++;
      idx = haystack.indexOf(q, idx + q.length);
    }
    return count;
  }, [doc, findQuery]);

  const handleReplaceAll = () => {
    const q = findQuery.trim();
    if (!q) return;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    commitDocChange((prev) => ({
      ...prev,
      title: prev.title.replace(regex, replaceQuery),
      blocks: prev.blocks.map((b) =>
        b.type === 'divider' ? b : { ...b, text: b.text.replace(regex, replaceQuery) }
      ),
    }));
    setSuccessMsg(
      isFr
        ? `${findMatchCount} occurrence(s) remplacée(s).`
        : `Replaced ${findMatchCount} match(es).`
    );
  };

  // Word block operations
  const updateBlock = (id: string, patch: Partial<EditableDocBlock>) => {
    commitDocChange(
      (prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      }),
      false
    );
  };

  const insertBlock = (type: EditableBlockType, afterId?: string | null) => {
    const newBlock: EditableDocBlock = {
      id: createBlockId(),
      type,
      text:
        type === 'divider'
          ? ''
          : type === 'heading'
          ? isFr
            ? 'Nouveau titre'
            : 'New Section Heading'
          : type === 'subheading'
          ? isFr
            ? 'Sous-titre'
            : 'Subheading'
          : '',
      bold: type === 'heading' || type === 'subheading',
      align: 'left',
    };
    commitDocChange((prev) => {
      if (!afterId) {
        return { ...prev, blocks: [...prev.blocks, newBlock] };
      }
      const idx = prev.blocks.findIndex((b) => b.id === afterId);
      if (idx === -1) {
        return { ...prev, blocks: [...prev.blocks, newBlock] };
      }
      const copy = [...prev.blocks];
      copy.splice(idx + 1, 0, newBlock);
      return { ...prev, blocks: copy };
    });
    setSelectedBlockId(newBlock.id);
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    commitDocChange((prev) => {
      const idx = prev.blocks.findIndex((b) => b.id === id);
      const next = idx + dir;
      if (idx === -1 || next < 0 || next >= prev.blocks.length) return prev;
      const copy = [...prev.blocks];
      const [picked] = copy.splice(idx, 1);
      copy.splice(next, 0, picked);
      return { ...prev, blocks: copy };
    });
  };

  const deleteBlock = (id: string) => {
    commitDocChange((prev) => {
      if (prev.blocks.length <= 1) {
        return {
          ...prev,
          blocks: [{ id: createBlockId(), type: 'paragraph', text: '', align: 'left' }],
        };
      }
      return { ...prev, blocks: prev.blocks.filter((b) => b.id !== id) };
    });
    if (selectedBlockId === id) setSelectedBlockId(null);
  };

  const handleExportWord = async () => {
    const exec = async () => {
      resetMessages();
      setBusy(true);
      setStatusText(isFr ? 'Génération du fichier Word (.docx)...' : 'Building Word (.docx)...');
      try {
        await exportEditableDocToWord(doc);
        const msg = isFr ? 'Fichier Word (.docx) téléchargé' : 'Edited Word (.docx) downloaded';
        setSuccessMsg(msg);
        onNotify?.(msg, 'neutral');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Word export failed.');
      } finally {
        setBusy(false);
        setStatusText('');
      }
    };
    if (onRequestPaidExport) {
      onRequestPaidExport(`editor_word_${doc.sourceFilename}`, doc.title || doc.sourceFilename, 'Word (.docx)', false, exec);
    } else {
      await exec();
    }
  };

  const handleExportWordToPdf = async () => {
    const exec = async () => {
      resetMessages();
      setBusy(true);
      setStatusText(isFr ? 'Génération du PDF...' : 'Building PDF...');
      try {
        const pages = await exportEditableDocToPdf(doc);
        const msg = isFr
          ? `PDF téléchargé (${pages} page(s))`
          : `Edited PDF downloaded (${pages} page(s))`;
        setSuccessMsg(msg);
        onNotify?.(msg, 'neutral');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'PDF export failed.');
      } finally {
        setBusy(false);
        setStatusText('');
      }
    };
    if (onRequestPaidExport) {
      onRequestPaidExport(`editor_pdf_${doc.sourceFilename}`, doc.title || doc.sourceFilename, 'PDF', false, exec);
    } else {
      await exec();
    }
  };

  // Visual PDF Editor active page & rendering
  const activeOriginalPageIndex = pdfPageOrder[activeOrderPos] ?? 0;
  const activePdfPageImage = pdfPages[activeOriginalPageIndex] ?? null;

  const activePageOverlays = useMemo(
    () => overlays.filter((o) => o.pageIndex === activeOriginalPageIndex),
    [overlays, activeOriginalPageIndex]
  );

  const selectedOverlay = useMemo(
    () => overlays.find((o) => o.id === selectedOverlayId) ?? null,
    [overlays, selectedOverlayId]
  );

  const updateOverlay = (id: string, patch: Partial<PdfPageOverlay>) => {
    setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  };

  const deleteOverlay = (id: string) => {
    setOverlays((prev) => prev.filter((o) => o.id !== id));
    if (selectedOverlayId === id) setSelectedOverlayId(null);
  };

  const drawPdfCanvas = useCallback(() => {
    const canvas = pdfCanvasRef.current;
    const pageImg = pdfPageImgRef.current;
    if (!canvas || !pageImg || !pageImg.complete || pageImg.naturalWidth === 0) return;

    const w = pageImg.naturalWidth;
    const h = pageImg.naturalHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(pageImg, 0, 0, w, h);

    // Draw subtle clickable PDF/OCR text outlines (crisp highlight on hover so users see text is directly editable!)
    const ocrWords = ocrWordsByPage[activeOriginalPageIndex] || [];
    if (ocrWords.length > 0) {
      ctx.save();
      for (const word of ocrWords) {
        const isHovered = word.id === hoveredWordId;
        ctx.strokeStyle = isHovered
          ? 'rgba(37, 99, 235, 0.9)'
          : 'rgba(37, 99, 235, 0.18)';
        ctx.fillStyle = isHovered
          ? 'rgba(37, 99, 235, 0.13)'
          : 'rgba(37, 99, 235, 0.03)';
        ctx.lineWidth = isHovered ? Math.max(1.8, w / 550) : Math.max(1, w / 1000);
        ctx.fillRect(word.x * w, word.y * h, word.width * w, word.height * h);
        ctx.strokeRect(word.x * w, word.y * h, word.width * w, word.height * h);
      }
      ctx.restore();
    }

    // Draw layer order matching export: whiteout -> highlight -> image -> signature -> text
    const ordered = [
      ...activePageOverlays.filter((o) => o.kind === 'whiteout'),
      ...activePageOverlays.filter((o) => o.kind === 'highlight'),
      ...activePageOverlays.filter((o) => o.kind === 'image'),
      ...activePageOverlays.filter((o) => o.kind === 'signature'),
      ...activePageOverlays.filter((o) => o.kind === 'text'),
    ];

    for (const item of ordered) {
      const bx = item.x * w;
      const by = item.y * h;
      const bw = Math.max(16, item.width * w);
      const bh = Math.max(16, item.height * h);

      if (item.kind === 'whiteout') {
        ctx.save();
        ctx.fillStyle = item.bgColorHex || '#FFFFFF';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.restore();
      } else if (item.kind === 'highlight') {
        ctx.save();
        ctx.globalAlpha = 0.36;
        ctx.fillStyle = item.colorHex || '#FDE047';
        ctx.fillRect(bx, by, bw, bh);
        ctx.restore();
      } else if ((item.kind === 'signature' || item.kind === 'image') && item.imageDataUrl) {
        let sigImg = sigImageCacheRef.current.get(item.imageDataUrl);
        if (!sigImg) {
          sigImg = new Image();
          sigImg.onload = () => drawPdfCanvas();
          sigImg.src = item.imageDataUrl;
          sigImageCacheRef.current.set(item.imageDataUrl, sigImg);
        }
        if (sigImg.complete && sigImg.naturalWidth > 0) {
          ctx.drawImage(sigImg, bx, by, bw, bh);
        }
      } else if (item.kind === 'text') {
        ctx.save();
        if (item.bgColorHex) {
          ctx.fillStyle = item.bgColorHex;
          ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        }
        // When actively editing inline on the page, skip drawing duplicate canvas text
        if (item.id === editingOverlayId) {
          ctx.restore();
          continue;
        }
        // Scale font proportionally to canvas width vs standard 595pt page
        const ptScale = w / 595;
        const fontPx = Math.round((item.fontSize ?? 13) * ptScale);
        const lineH = fontPx * 1.24;
        ctx.font = `${item.bold ? '700 ' : '500 '}${fontPx}px "Plus Jakarta Sans", Helvetica, Arial, sans-serif`;
        ctx.fillStyle = item.colorHex || '#0F172A';
        ctx.textBaseline = 'top';

        const displayText = item.text || (isFr ? 'Votre texte...' : 'Type text...');
        if (!item.text) ctx.globalAlpha = 0.45;

        let cursorY = by + 4;
        const paragraphs = displayText.split('\n');
        for (const para of paragraphs) {
          const words = para.split(/\s+/).filter(Boolean);
          if (words.length === 0) {
            cursorY += lineH * 0.7;
            continue;
          }
          let line = '';
          for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;
            if (ctx.measureText(candidate).width <= Math.max(bw - 8, 40)) {
              line = candidate;
            } else {
              if (line) {
                ctx.fillText(line, bx + 4, cursorY);
                cursorY += lineH;
              }
              line = word;
            }
          }
          if (line) {
            ctx.fillText(line, bx + 4, cursorY);
            cursorY += lineH;
          }
        }
        ctx.restore();
      }

      // Draw crisp selection chrome + bottom-right resize handle
      if (item.id === selectedOverlayId) {
        ctx.save();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = Math.max(2, w / 420);
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
        ctx.setLineDash([]);
        const handleSize = Math.max(12, Math.round(w / 75));
        ctx.fillStyle = '#2563EB';
        ctx.fillRect(bx + bw - handleSize / 2, by + bh - handleSize / 2, handleSize, handleSize);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + bw - handleSize / 2, by + bh - handleSize / 2, handleSize, handleSize);
        ctx.restore();
      }
    }
  }, [
    activePageOverlays,
    selectedOverlayId,
    editingOverlayId,
    hoveredWordId,
    isFr,
    ocrWordsByPage,
    activeOriginalPageIndex,
  ]);

  // Reload HTMLImageElement when active PDF page changes
  useEffect(() => {
    if (viewMode !== 'pdf' || !activePdfPageImage) return;
    const img = new Image();
    img.onload = () => {
      pdfPageImgRef.current = img;
      drawPdfCanvas();
    };
    img.src = activePdfPageImage.dataUrl;
  }, [viewMode, activePdfPageImage, drawPdfCanvas]);

  useEffect(() => {
    if (viewMode === 'pdf') {
      drawPdfCanvas();
    }
  }, [viewMode, drawPdfCanvas]);

  const getNormalizedCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = pdfCanvasRef.current;
    if (!canvas) return { nx: 0, ny: 0 };
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { nx, ny };
  };

  const handlePdfCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = pdfCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const { nx, ny } = getNormalizedCanvasPoint(e);

    // First check if clicking the resize handle of the currently selected overlay
    if (selectedOverlay && selectedOverlay.pageIndex === activeOriginalPageIndex) {
      const handleX = selectedOverlay.x + selectedOverlay.width;
      const handleY = selectedOverlay.y + selectedOverlay.height;
      if (Math.abs(nx - handleX) <= 0.025 && Math.abs(ny - handleY) <= 0.025) {
        dragRef.current = {
          overlayId: selectedOverlay.id,
          mode: 'resize',
          startNormX: nx,
          startNormY: ny,
          origX: selectedOverlay.x,
          origY: selectedOverlay.y,
          origW: selectedOverlay.width,
          origH: selectedOverlay.height,
        };
        return;
      }
    }

    // Check hit on existing overlays (topmost first)
    const hit = [...activePageOverlays]
      .reverse()
      .find(
        (o) =>
          nx >= o.x && nx <= o.x + o.width && ny >= o.y && ny <= o.y + o.height
      );

    if (hit) {
      const wasAlreadySelected = hit.id === selectedOverlayId;
      setSelectedOverlayId(hit.id);
      if (hit.kind === 'text' && wasAlreadySelected) {
        setEditingOverlayId(hit.id);
        setTimeout(() => inlineInputRef.current?.focus(), 20);
        return;
      }
      setEditingOverlayId(null);
      pushPdfOverlayHistory(overlays);
      dragRef.current = {
        overlayId: hit.id,
        mode: 'move',
        startNormX: nx,
        startNormY: ny,
        origX: hit.x,
        origY: hit.y,
        origW: hit.width,
        origH: hit.height,
      };
      return;
    }

    // Check hit on a native PDF text line or OCR-detected word -> seamlessly match paper + ink color & edit inline on the page!
    const ocrWords = ocrWordsByPage[activeOriginalPageIndex] || [];
    const hitWord = ocrWords.find(
      (word) =>
        nx >= word.x - 0.004 &&
        nx <= word.x + word.width + 0.004 &&
        ny >= word.y - 0.004 &&
        ny <= word.y + word.height + 0.004
    );
    if (hitWord && (pdfTool === 'select' || pdfTool === 'text')) {
      const pageImg = pdfPageImgRef.current;
      const sampledPaper = pageImg
        ? samplePaperColorAroundBox(pageImg, hitWord.x, hitWord.y, hitWord.width, hitWord.height)
        : '#FFFFFF';
      const sampledInk = pageImg
        ? sampleInkColorInsideBox(pageImg, hitWord.x, hitWord.y, hitWord.width, hitWord.height)
        : activeTextColor;
      const pagePixelH = pageImg?.naturalHeight || 1120;
      const pagePixelW = pageImg?.naturalWidth || 794;
      const wordPxH = hitWord.height * pagePixelH;
      const matchedPt = hitWord.fontSizePt
        ? Math.max(8, Math.min(36, hitWord.fontSizePt))
        : Math.max(8, Math.min(32, Math.round((wordPxH / (pagePixelW / 595)) * 0.78)));
      const id = createBlockId();
      const ocrOverlay: PdfPageOverlay = {
        id,
        pageIndex: activeOriginalPageIndex,
        kind: 'text',
        x: hitWord.x,
        y: hitWord.y,
        width: Math.max(hitWord.width + 0.02, 0.14),
        height: Math.max(hitWord.height + 0.004, 0.024),
        text: hitWord.text,
        fontSize: matchedPt,
        bold: Boolean(hitWord.bold),
        colorHex: sampledInk,
        bgColorHex: sampledPaper,
      };
      pushPdfOverlayHistory(overlays);
      setOverlays((prev) => [...prev, ocrOverlay]);
      setSelectedOverlayId(id);
      setEditingOverlayId(id);
      setPdfTool('select');
      setTimeout(() => {
        inlineInputRef.current?.focus();
        inlineInputRef.current?.select();
      }, 25);
      return;
    }

    // If Select tool and clicked empty canvas, close inline edit & allow drag-to-pan scrolling of the document!
    if (pdfTool === 'select') {
      setEditingOverlayId(null);
      setSelectedOverlayId(null);
      const scroller = pdfScrollRef.current;
      if (scroller) {
        panRef.current = {
          startClientX: e.clientX,
          startClientY: e.clientY,
          startScrollLeft: scroller.scrollLeft,
          startScrollTop: scroller.scrollTop,
        };
        setIsPanningPdf(true);
      }
      return;
    }

    // Create a new element at the clicked point (for Add Text: open EMPTY inline editor & switch back to Select so it never spams "New text"!)
    const id = createBlockId();
    let newOverlay: PdfPageOverlay;
    if (pdfTool === 'text') {
      newOverlay = {
        id,
        pageIndex: activeOriginalPageIndex,
        kind: 'text',
        x: Math.min(0.68, nx),
        y: Math.min(0.92, ny),
        width: 0.28,
        height: 0.045,
        text: '',
        fontSize: 13,
        bold: false,
        colorHex: activeTextColor,
      };
    } else if (pdfTool === 'whiteout') {
      newOverlay = {
        id,
        pageIndex: activeOriginalPageIndex,
        kind: 'whiteout',
        x: Math.min(0.75, nx),
        y: Math.min(0.94, ny),
        width: 0.24,
        height: 0.04,
      };
    } else {
      newOverlay = {
        id,
        pageIndex: activeOriginalPageIndex,
        kind: 'highlight',
        x: Math.min(0.7, nx),
        y: Math.min(0.95, ny),
        width: 0.28,
        height: 0.028,
        colorHex: activeHighlightColor,
      };
    }

    pushPdfOverlayHistory(overlays);
    setOverlays((prev) => [...prev, newOverlay]);
    setSelectedOverlayId(id);

    // Allow immediate drag-resize when placing whiteout/highlight
    if (pdfTool === 'whiteout' || pdfTool === 'highlight') {
      dragRef.current = {
        overlayId: id,
        mode: 'resize',
        startNormX: nx,
        startNormY: ny,
        origX: newOverlay.x,
        origY: newOverlay.y,
        origW: newOverlay.width,
        origH: newOverlay.height,
      };
    } else if (pdfTool === 'text') {
      setEditingOverlayId(id);
      setPdfTool('select');
      setTimeout(() => {
        inlineInputRef.current?.focus();
      }, 25);
    }
  };

  const handlePdfCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pan = panRef.current;
    if (pan) {
      const scroller = pdfScrollRef.current;
      if (scroller) {
        scroller.scrollLeft = pan.startScrollLeft - (e.clientX - pan.startClientX);
        scroller.scrollTop = pan.startScrollTop - (e.clientY - pan.startClientY);
      }
      return;
    }
    const drag = dragRef.current;
    const { nx, ny } = getNormalizedCanvasPoint(e);
    if (!drag) {
      // Hover detection over clickable PDF / OCR text lines
      if (pdfTool === 'select' || pdfTool === 'text') {
        const ocrWords = ocrWordsByPage[activeOriginalPageIndex] || [];
        const hovered = ocrWords.find(
          (w) =>
            nx >= w.x - 0.004 &&
            nx <= w.x + w.width + 0.004 &&
            ny >= w.y - 0.004 &&
            ny <= w.y + w.height + 0.004
        );
        const nextId = hovered?.id || null;
        if (nextId !== hoveredWordId) setHoveredWordId(nextId);
      } else if (hoveredWordId !== null) {
        setHoveredWordId(null);
      }
      return;
    }
    const dx = nx - drag.startNormX;
    const dy = ny - drag.startNormY;

    setOverlays((prev) =>
      prev.map((item) => {
        if (item.id !== drag.overlayId) return item;
        if (drag.mode === 'move') {
          const nextX = Math.max(0, Math.min(1 - item.width, drag.origX + dx));
          const nextY = Math.max(0, Math.min(1 - item.height, drag.origY + dy));
          return { ...item, x: nextX, y: nextY };
        }
        const nextW = Math.max(0.05, Math.min(1 - drag.origX, drag.origW + dx));
        const nextH = Math.max(0.02, Math.min(1 - drag.origY, drag.origH + dy));
        return { ...item, width: nextW, height: nextH };
      })
    );
  };

  const handlePdfCanvasPointerUp = () => {
    dragRef.current = null;
    if (panRef.current) {
      panRef.current = null;
      setIsPanningPdf(false);
    }
  };

  // Signature Pad drawing handlers
  const clearSigCanvas = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
  };

  const handleSigPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sigCanvasRef.current;
    if (!c) return;
    c.setPointerCapture(e.pointerId);
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    sigDrawingRef.current = true;
    ctx.strokeStyle = '#0F244D';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleSigPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current) return;
    const c = sigCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleSigPointerUp = () => {
    sigDrawingRef.current = false;
  };

  const handlePlaceSignature = () => {
    let dataUrl = '';
    if (sigTab === 'draw') {
      const c = sigCanvasRef.current;
      if (!c) return;
      dataUrl = c.toDataURL('image/png');
    } else {
      const clean = typedSig.trim();
      if (!clean) return;
      const temp = document.createElement('canvas');
      temp.width = 480;
      temp.height = 140;
      const ctx = temp.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#0F244D';
      ctx.font = 'italic 54px Georgia, "Times New Roman", serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(clean, 18, 76);
      dataUrl = temp.toDataURL('image/png');
    }

    // Place signature inside the currently visible area of the page so it's immediately visible & draggable
    let targetY = 0.52;
    const scroller = pdfScrollRef.current;
    const canvasEl = pdfCanvasRef.current;
    if (scroller && canvasEl && canvasEl.offsetHeight > 0) {
      const visibleCenterPx = scroller.scrollTop + scroller.clientHeight * 0.5 - canvasEl.offsetTop;
      targetY = Math.max(0.08, Math.min(0.86, visibleCenterPx / canvasEl.offsetHeight - 0.04));
    }

    const id = createBlockId();
    const sigOverlay: PdfPageOverlay = {
      id,
      pageIndex: activeOriginalPageIndex,
      kind: 'signature',
      x: 0.36,
      y: targetY,
      width: 0.28,
      height: 0.085,
      imageDataUrl: dataUrl,
    };
    setOverlays((prev) => [...prev, sigOverlay]);
    setSelectedOverlayId(id);
    setPdfTool('select');
    setSigModalOpen(false);
    setSuccessMsg(
      isFr
        ? 'Signature ajoutée — faites-la glisser pour la positionner sur la page.'
        : 'Signature placed — drag it anywhere on the page or resize from the corner.'
    );
  };

  const handleRunOcrOnCurrentPage = async () => {
    if (!activePdfPageImage || ocrRunning) return;
    resetMessages();
    setOcrRunning(true);
    setOcrProgress(5);
    try {
      const words = await detectScannedWords(
        activePdfPageImage.dataUrl,
        activePdfPageImage.width,
        activePdfPageImage.height,
        (pct) => setOcrProgress(pct)
      );
      setOcrWordsByPage((prev) => ({ ...prev, [activeOriginalPageIndex]: words }));
      setPdfTool('select');
      setSuccessMsg(
        words.length > 0
          ? isFr
            ? `${words.length} mots détectés (OCR) ! Cliquez sur n’importe quel mot encadré en bleu pour le modifier directement avec raccord de fond automatique.`
            : `${words.length} scanned words detected! Click any blue-outlined word to edit it directly with automatic paper-color matching.`
          : isFr
          ? 'Aucun texte imprimé détecté sur cette page. Utilisez « Masquer » + « Ajouter texte ».'
          : 'No printed text detected on this page. Use Whiteout + Add Text instead.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'L’analyse OCR a échoué.'
          : 'OCR text detection failed.'
      );
    } finally {
      setOcrRunning(false);
    }
  };

  const handleInsertImageOverlay = async (file: File) => {
    resetMessages();
    try {
      const dataUrl = await removeWhiteBackgroundFromFile(file, false);
      const id = createBlockId();
      const imgOverlay: PdfPageOverlay = {
        id,
        pageIndex: activeOriginalPageIndex,
        kind: 'image',
        x: 0.68,
        y: 0.08,
        width: 0.22,
        height: 0.22,
        imageDataUrl: dataUrl,
      };
      setOverlays((prev) => [...prev, imgOverlay]);
      setSelectedOverlayId(id);
      setPdfTool('select');
      setSuccessMsg(
        isFr
          ? 'Photo / tampon inséré — déplacez ou redimensionnez depuis le coin bleu.'
          : 'Photo / stamp placed — drag to move or resize from the blue corner handle.'
      );
    } catch {
      setError(isFr ? 'Impossible d’insérer cette image.' : 'Could not insert image.');
    }
  };

  const handleUploadSignatureFile = async (file: File) => {
    try {
      const cleaned = await removeWhiteBackgroundFromFile(file, true);
      const id = createBlockId();
      setOverlays((prev) => [
        ...prev,
        {
          id,
          pageIndex: activeOriginalPageIndex,
          kind: 'signature',
          x: 0.56,
          y: 0.78,
          width: 0.28,
          height: 0.085,
          imageDataUrl: cleaned,
        },
      ]);
      setSelectedOverlayId(id);
      setPdfTool('select');
      setSigModalOpen(false);
      setSuccessMsg(
        isFr
          ? 'Signature manuscrite importée (fond blanc supprimé) !'
          : 'Handwritten signature imported with transparent background!'
      );
    } catch {
      setError(isFr ? 'Impossible d’importer la signature.' : 'Could not import signature image.');
    }
  };

  const handleRotatePdfPage = (origIdx: number) => {
    setPageRotations((prev) => ({
      ...prev,
      [origIdx]: ((prev[origIdx] || 0) + 90) % 360,
    }));
  };

  const handleExportCurrentPagePng = () => {
    const canvas = pdfCanvasRef.current;
    if (!canvas || !pdfFile) return;
    const prevSel = selectedOverlayId;
    setSelectedOverlayId(null);
    setTimeout(() => {
      try {
        const pngUrl = canvas.toDataURL('image/png');
        const base = pdfFile.name.replace(/\.[^.]+$/, '') || 'document';
        triggerDataUrlDownload(pngUrl, `${base}-page-${activeOrderPos + 1}-edited.png`);
        onNotify?.(isFr ? 'Image PNG téléchargée' : 'PNG image downloaded', 'neutral');
      } finally {
        setSelectedOverlayId(prevSel);
      }
    }, 40);
  };

  const handleSaveAnnotatedPdf = async () => {
    if (!pdfBytes || !pdfFile) return;
    const exec = async () => {
      resetMessages();
      setBusy(true);
      setStatusText(isFr ? 'Enregistrement du PDF modifié...' : 'Saving edited PDF...');
      try {
        const count = await exportAnnotatedPdf(
          pdfBytes,
          pdfPageOrder,
          overlays,
          pdfFile.name,
          pageRotations
        );
        const msg = isFr
          ? `PDF modifié téléchargé (${count} page(s))`
          : `Edited PDF downloaded (${count} page(s))`;
        setSuccessMsg(msg);
        onNotify?.(msg, 'neutral');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not save edited PDF.');
      } finally {
        setBusy(false);
        setStatusText('');
      }
    };
    if (onRequestPaidExport) {
      onRequestPaidExport(`editor_pdf_canvas_${pdfFile.name}`, pdfFile.name, 'PDF', false, exec);
    } else {
      await exec();
    }
  };

  const movePdfPage = (pos: number, dir: -1 | 1) => {
    const next = pos + dir;
    if (next < 0 || next >= pdfPageOrder.length) return;
    setPdfPageOrder((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(pos, 1);
      copy.splice(next, 0, picked);
      return copy;
    });
    setActiveOrderPos(next);
  };

  const deletePdfPage = (pos: number) => {
    if (pdfPageOrder.length <= 1) return;
    setPdfPageOrder((prev) => prev.filter((_, i) => i !== pos));
    setActiveOrderPos((cur) => Math.max(0, Math.min(cur, pdfPageOrder.length - 2)));
  };

  const paperFontClass =
    doc.fontStyle === 'serif'
      ? 'font-serif'
      : doc.fontStyle === 'mono'
      ? 'font-mono'
      : 'font-sans';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Éditeur Word & PDF' : 'Word & PDF Editor'}
      className="fixed inset-0 z-50 bg-[#F4F8FF] flex flex-col overflow-hidden"
    >
      {/* Hidden file inputs */}
      <input
        ref={wordUploadRef}
        type="file"
        accept=".docx,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,application/pdf,.pdf"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleLoadWordFile(f);
        }}
        className="hidden"
      />
      <input
        ref={pdfUploadRef}
        type="file"
        accept="application/pdf,.pdf,image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleLoadPdfForVisualEdit(f);
        }}
        className="hidden"
      />
      <input
        ref={imageOverlayInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleInsertImageOverlay(f);
        }}
        className="hidden"
      />

      <div className="w-full h-full bg-white dark:bg-[#081121] flex flex-col overflow-hidden">
        {/* Full-Width Deep Midnight Studio Top Bar (Active Editor Modes only — Hub renders full App Header + Sidebar) */}
        {viewMode !== 'hub' && (
        <div className="px-2.5 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 border-b border-white/10 bg-gradient-to-r from-[#071738] via-[#0B2351] to-[#123B8A] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setViewMode('hub');
              }}
              aria-label={isFr ? 'Retour au studio' : 'Back to studio'}
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isFr ? 'Retour' : 'Back'}</span>
            </button>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 border border-white/20 text-sky-200 flex items-center justify-center shrink-0">
              <FileEdit className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-[14px] sm:text-lg font-extrabold tracking-tight truncate">
                <span className="sm:hidden">{isFr ? 'Éditeur IA' : 'AI Editor'}</span>
                <span className="hidden sm:inline">
                  {isFr ? 'Studio 02 · Éditeur IA (Word, PDF & Images)' : 'Studio 02 · AI Word, PDF & Image Editor'}
                </span>
              </h1>
              <p className="text-[11.5px] font-medium text-blue-100/80 truncate hidden sm:block">
                {viewMode === 'word'
                  ? doc.sourceFilename
                  : viewMode === 'pdf' && pdfFile
                  ? `${pdfFile.name} · ${pdfPageOrder.length} ${isFr ? 'page(s)' : 'page(s)'}`
                  : isFr
                  ? 'Importez un fichier Word (.docx) ou PDF pour le modifier directement et le télécharger.'
                  : 'Upload any Word (.docx) or PDF file to edit directly, sign, and download.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setViewMode('hub');
              }}
              className="h-8 sm:h-9 px-2.5 sm:px-4 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-[11px] sm:text-xs font-extrabold whitespace-nowrap transition-colors"
            >
              <span className="sm:hidden">{isFr ? 'Fichier' : 'Open'}</span>
              <span className="hidden sm:inline">
                {isFr ? 'Ouvrir un autre fichier' : 'Open another file'}
              </span>
            </button>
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
        )}

        {/* Status / Feedback Strip (Editor modes only — Hub renders inline banners) */}
        {viewMode !== 'hub' && (busy || error || successMsg) && (
          <div className="px-4 sm:px-5 pt-3 shrink-0 space-y-2">
            {busy && (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#EEF4FF] border border-blue-200 text-xs font-semibold text-[#0F244D]">
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                <span>{statusText || (isFr ? 'Chargement...' : 'Working...')}</span>
              </div>
            )}
            {error && (
              <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}
            {successMsg && !busy && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                <span className="inline-flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSuccessMsg(null)}
                  className="text-emerald-700 hover:text-emerald-900"
                  aria-label="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== HUB / COMPLETE STUDIO 02 LANDING PAGE ==================== */}
        {viewMode === 'hub' && (
          <Studio02HubView
            locale={locale}
            theme={theme}
            busy={busy}
            statusText={statusText}
            error={error}
            recentDrafts={recentDrafts}
            onStartAiGenerator={() => {
              resetMessages();
              const blank = createBlankDocument(isFr);
              setActiveDraftId(`st_${Date.now()}`);
              setDoc(blank);
              setHistoryPast([]);
              setHistoryFuture([]);
              setSelectedBlockId(blank.blocks[0]?.id ?? null);
              setAiPanelInitialTab('generate');
              setAiPanelOpen(true);
              setViewMode('word');
            }}
            onTriggerWordUpload={() => wordUploadRef.current?.click()}
            onTriggerPdfUpload={() => pdfUploadRef.current?.click()}
            onStartBlankDoc={() => {
              resetMessages();
              const blank = createBlankDocument(isFr);
              setActiveDraftId(`st_${Date.now()}`);
              setDoc(blank);
              setHistoryPast([]);
              setHistoryFuture([]);
              setSelectedBlockId(blank.blocks[0]?.id ?? null);
              setAiPanelOpen(false);
              setViewMode('word');
            }}
            onAutoRouteFile={(file, kind) => {
              resetMessages();
              if (kind === 'word') {
                setActiveDraftId(`st_${Date.now()}`);
                void handleLoadWordFile(file);
              } else {
                setRecentDrafts((prev) =>
                  upsertStudioDraft(prev, {
                    id: `st_${Date.now()}`,
                    title: file.name.replace(/\.[^.]+$/, '') || file.name,
                    type: kind === 'pdf' ? 'PDF' : 'IMG',
                    sourceFilename: file.name,
                    updatedAt: new Date().toISOString(),
                  })
                );
                void handleLoadPdfForVisualEdit(file);
              }
            }}
            onValidationError={(msg) => setError(msg)}
            onOpenDraft={(draft) => {
              resetMessages();
              if (draft.doc) {
                setActiveDraftId(draft.id);
                setDoc(draft.doc);
                setHistoryPast([]);
                setHistoryFuture([]);
                setSelectedBlockId(draft.doc.blocks[0]?.id ?? null);
                setAiPanelOpen(false);
                setViewMode('word');
              } else {
                pdfUploadRef.current?.click();
              }
            }}
            onRenameDraft={(id, nextTitle) => {
              setRecentDrafts((prev) => renameStudioDraft(prev, id, nextTitle));
              onNotify?.(isFr ? 'Document renommé' : 'Document renamed', 'neutral');
            }}
            onDuplicateDraft={(id) => {
              setRecentDrafts((prev) =>
                duplicateStudioDraft(prev, id, `st_${Date.now()}`, isFr)
              );
              onNotify?.(isFr ? 'Document dupliqué' : 'Document duplicated', 'neutral');
            }}
            onDeleteDraft={(id) => {
              setRecentDrafts((prev) => deleteStudioDraft(prev, id));
              onNotify?.(isFr ? 'Brouillon supprimé' : 'Draft removed', 'neutral');
            }}
            onClose={onClose}
            onToggleLocale={onToggleLocale}
            onToggleTheme={onToggleTheme}
            onNavigateDashboard={onNavigateDashboard}
            onNavigateDocuments={onNavigateDocuments}
            onNavigateTemplates={onNavigateTemplates}
            onNavigateSettings={onNavigateSettings}
            onOpenCvBuilder={onOpenCvBuilder}
            onOpenLetterStudio={onOpenLetterStudio}
            onOpenBusinessDocs={onOpenBusinessDocs}
            onOpenPhotoStudio={onOpenPhotoStudio}
            onOpenConverter={onOpenConverter}
            onOpenHelp={onOpenHelp}
          />
        )}

        {/* ==================== MODE 1: WORD / FULL-TEXT DOCUMENT EDITOR ==================== */}
        {viewMode === 'word' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Formatting & Export Ribbon (single neat horizontal bar on mobile) */}
            <div className="px-2.5 sm:px-5 py-2 border-b border-blue-100 bg-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap w-full lg:w-auto">
                {/* Undo / Redo */}
                <div className="flex items-center gap-0.5 border border-blue-100 rounded-md p-0.5 bg-[#F5F8FF] shrink-0">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={historyPast.length === 0}
                    title={isFr ? 'Annuler' : 'Undo'}
                    className="w-7 h-7 rounded flex items-center justify-center text-[#0F244D] hover:bg-white disabled:opacity-35"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={historyFuture.length === 0}
                    title={isFr ? 'Rétablir' : 'Redo'}
                    className="w-7 h-7 rounded flex items-center justify-center text-[#0F244D] hover:bg-white disabled:opacity-35"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Paper Size */}
                <div className="flex items-center gap-0.5 border border-blue-100 rounded-md p-0.5 bg-[#F5F8FF] shrink-0">
                  {(['a4', 'letter'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        commitDocChange((prev) => ({ ...prev, paperSize: sz }), false)
                      }
                      className={`px-2 sm:px-2.5 py-1 rounded text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                        doc.paperSize === sz
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-[#0F244D]'
                      }`}
                    >
                      {sz === 'a4' ? 'A4' : 'Letter'}
                    </button>
                  ))}
                </div>

                {/* Font Style */}
                <div className="flex items-center gap-0.5 border border-blue-100 rounded-md p-0.5 bg-[#F5F8FF] shrink-0">
                  {(
                    [
                      { id: 'sans', label: 'Sans' },
                      { id: 'serif', label: 'Serif' },
                      { id: 'mono', label: 'Mono' },
                    ] as { id: EditorFontStyle; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        commitDocChange((prev) => ({ ...prev, fontStyle: f.id }), false)
                      }
                      className={`px-2 sm:px-2.5 py-1 rounded text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                        doc.fontStyle === f.id
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-[#0F244D]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Accent Swatches */}
                <div className="flex items-center gap-1.5 px-2 py-1.5 border border-blue-100 rounded-md bg-[#F5F8FF] shrink-0">
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      title={preset.label}
                      onClick={() =>
                        commitDocChange((prev) => ({ ...prev, accentHex: preset.hex }), false)
                      }
                      className={`w-4 h-4 rounded-full ${preset.dotClass} transition-transform ${
                        doc.accentHex === preset.hex
                          ? 'ring-2 ring-offset-1 ring-blue-500 scale-110'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>

                {/* Find & Replace toggle */}
                <button
                  type="button"
                  onClick={() => setFindOpen((o) => !o)}
                  className={`h-8 px-2.5 rounded-md border text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                    findOpen
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-blue-100 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-50'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{isFr ? 'Rechercher' : 'Find & Replace'}</span>
                  <span className="sm:hidden">{isFr ? 'Chercher' : 'Find'}</span>
                </button>
              </div>

              {/* Desktop AI Toggle & Dual Export Buttons (shown in sticky bottom bar on mobile/tablet) */}
              <div className="hidden lg:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAiPanelInitialTab('copilot');
                    setAiPanelOpen((v) => !v);
                  }}
                  className={`h-8 px-3 rounded-md text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    aiPanelOpen
                      ? 'bg-gradient-to-r from-[#071738] to-blue-700 text-white shadow-xs'
                      : 'border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Copilote IA' : 'AI Copilot'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleExportWord}
                  className="h-8 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word (.docx)</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleExportWordToPdf}
                  className="h-8 px-3.5 rounded-md bg-[#0F244D] hover:bg-blue-950 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
              </div>
            </div>

            {/* Optional Find & Replace Strip */}
            {findOpen && (
              <div className="px-2.5 sm:px-5 py-2 border-b border-blue-100 bg-[#F5F8FF] grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
                <input
                  type="text"
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                  placeholder={isFr ? 'Rechercher...' : 'Find text...'}
                  className="h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-900 w-full sm:w-44 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  placeholder={isFr ? 'Remplacer par...' : 'Replace with...'}
                  className="h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-900 w-full sm:w-44 focus:outline-none focus:border-blue-500"
                />
                <div className="col-span-2 sm:col-auto flex items-center justify-between sm:justify-start gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                    {findQuery.trim()
                      ? `${findMatchCount} ${isFr ? 'trouvé(s)' : 'found'}`
                      : ''}
                  </span>
                  <button
                    type="button"
                    disabled={!findQuery.trim() || findMatchCount === 0}
                    onClick={handleReplaceAll}
                    className="h-8 px-3 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold whitespace-nowrap"
                  >
                    {isFr ? 'Tout remplacer' : 'Replace all'}
                  </button>
                </div>
              </div>
            )}

            {/* Quick Insert Bar */}
            <div className="px-2.5 sm:px-5 py-1.5 sm:py-2 border-b border-blue-100 bg-white flex items-center justify-between gap-2 overflow-x-auto shrink-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-bold text-slate-500 mr-0.5 whitespace-nowrap hidden sm:inline">
                  {isFr ? 'Insérer :' : 'Insert:'}
                </span>
                <button
                  type="button"
                  onClick={() => insertBlock('heading', selectedBlockId)}
                  className="h-7 px-2 sm:px-2.5 rounded border border-blue-100 bg-[#F5F8FF] hover:bg-blue-100/70 text-[#0F244D] text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3 text-blue-600" />
                  <span>{isFr ? 'Titre' : 'Heading'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertBlock('subheading', selectedBlockId)}
                  className="h-7 px-2 sm:px-2.5 rounded border border-blue-100 bg-[#F5F8FF] hover:bg-blue-100/70 text-[#0F244D] text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3 text-blue-600" />
                  <span>{isFr ? 'Sous-titre' : 'Subheading'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertBlock('paragraph', selectedBlockId)}
                  className="h-7 px-2 sm:px-2.5 rounded border border-blue-100 bg-[#F5F8FF] hover:bg-blue-100/70 text-[#0F244D] text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3 text-blue-600" />
                  <span>{isFr ? 'Paragraphe' : 'Paragraph'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertBlock('bullet', selectedBlockId)}
                  className="h-7 px-2 sm:px-2.5 rounded border border-blue-100 bg-[#F5F8FF] hover:bg-blue-100/70 text-[#0F244D] text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <List className="w-3 h-3 text-blue-600" />
                  <span>{isFr ? 'Puce' : 'Bullet'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertBlock('divider', selectedBlockId)}
                  className="h-7 px-2 sm:px-2.5 rounded border border-blue-100 bg-[#F5F8FF] hover:bg-blue-100/70 text-[#0F244D] text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Minus className="w-3 h-3 text-blue-600" />
                  <span>{isFr ? 'Ligne' : 'Divider'}</span>
                </button>
              </div>

              <div className="text-[11px] sm:text-xs font-mono text-slate-500 font-semibold tabular-nums whitespace-nowrap shrink-0">
                {wordStats.words} {isFr ? 'mots' : 'words'} · ~{wordStats.estPages}{' '}
                {isFr ? 'p.' : 'pg'}
              </div>
            </div>

            {/* Live Paper Sheet Canvas + Optional Side-by-Side (desktop) / Overlay (mobile) AI Copilot */}
            <div className="flex-1 min-h-0 flex overflow-hidden relative">
              <div className="flex-1 min-w-0 overflow-y-auto bg-[#EEF4FF]/75 p-2.5 sm:p-8 flex justify-center">
              <div
                className={`w-full ${
                  doc.paperSize === 'a4' ? 'max-w-[740px]' : 'max-w-[770px]'
                } min-h-[560px] sm:min-h-[720px] h-fit bg-white border border-slate-200 shadow-lg rounded-sm px-4 sm:px-12 py-5 sm:py-11 space-y-3 ${paperFontClass}`}
              >
                {/* Editable Document Title */}
                <input
                  type="text"
                  value={doc.title}
                  onChange={(e) =>
                    commitDocChange((prev) => ({ ...prev, title: e.target.value }), false)
                  }
                  placeholder={isFr ? 'Titre du document...' : 'Document title...'}
                  className="w-full text-xl sm:text-2xl font-extrabold text-[#0F244D] tracking-tight bg-transparent border-b border-transparent focus:border-blue-300 focus:outline-none pb-1.5"
                />

                {/* Editable Blocks */}
                <div className="space-y-2.5 pt-1">
                  {doc.blocks.map((block, idx) => {
                    const isSelected = selectedBlockId === block.id;
                    const alignClass =
                      block.align === 'center'
                        ? 'text-center'
                        : block.align === 'right'
                        ? 'text-right'
                        : 'text-left';

                    const textStyleClass =
                      block.type === 'heading'
                        ? `text-base font-bold ${getAccentTextClass(doc.accentHex)} border-b border-blue-100 pb-1`
                        : block.type === 'subheading'
                        ? 'text-sm font-bold text-[#0F244D]'
                        : 'text-sm leading-relaxed text-slate-800';

                    const weightClass = `${block.bold ? 'font-bold' : ''} ${
                      block.italic ? 'italic' : ''
                    }`;

                    const rowCount = Math.max(
                      1,
                      Math.min(
                        14,
                        block.text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 82)), 0)
                      )
                    );

                    return (
                      <div
                        key={block.id}
                        onClick={() => setSelectedBlockId(block.id)}
                        className={`rounded-md transition-colors ${
                          isSelected
                            ? 'bg-blue-50/45 ring-1 ring-blue-300 p-2 -mx-2'
                            : 'hover:bg-slate-50/70 p-1 -mx-1'
                        }`}
                      >
                        {/* Active Block Inline Controls */}
                        {isSelected && (
                          <div className="flex items-center justify-between gap-2 pb-2 mb-1.5 border-b border-blue-100 font-sans overflow-x-auto">
                            <div className="flex items-center gap-1 shrink-0">
                              {(
                                [
                                  { t: 'heading', label: 'H1' },
                                  { t: 'subheading', label: 'H2' },
                                  { t: 'paragraph', label: isFr ? 'Texte' : 'Text' },
                                  { t: 'bullet', label: isFr ? 'Puce' : 'Bullet' },
                                ] as { t: EditableBlockType; label: string }[]
                              ).map((opt) => (
                                <button
                                  key={opt.t}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateBlock(block.id, {
                                      type: opt.t,
                                      bold:
                                        opt.t === 'heading' || opt.t === 'subheading'
                                          ? true
                                          : block.bold,
                                    });
                                  }}
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                    block.type === opt.t
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-white border border-slate-200 text-slate-700 hover:text-blue-700'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}

                              {block.type !== 'divider' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateBlock(block.id, { bold: !block.bold });
                                    }}
                                    aria-label="Bold"
                                    className={`w-6 h-6 rounded flex items-center justify-center ${
                                      block.bold
                                        ? 'bg-[#0F244D] text-white'
                                        : 'bg-white border border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    <Bold className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateBlock(block.id, { italic: !block.italic });
                                    }}
                                    aria-label="Italic"
                                    className={`w-6 h-6 rounded flex items-center justify-center ${
                                      block.italic
                                        ? 'bg-[#0F244D] text-white'
                                        : 'bg-white border border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    <Italic className="w-3 h-3" />
                                  </button>

                                  {(
                                    [
                                      { a: 'left', Icon: AlignLeft },
                                      { a: 'center', Icon: AlignCenter },
                                      { a: 'right', Icon: AlignRight },
                                    ] as {
                                      a: EditableAlign;
                                      Icon: React.ComponentType<{ className?: string }>;
                                    }[]
                                  ).map(({ a, Icon }) => (
                                    <button
                                      key={a}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateBlock(block.id, { align: a });
                                      }}
                                      aria-label={`Align ${a}`}
                                      className={`w-6 h-6 rounded flex items-center justify-center ${
                                        (block.align ?? 'left') === a
                                          ? 'bg-blue-600 text-white'
                                          : 'bg-white border border-slate-200 text-slate-600'
                                      }`}
                                    >
                                      <Icon className="w-3 h-3" />
                                    </button>
                                  ))}
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveBlock(block.id, -1);
                                }}
                                disabled={idx === 0}
                                aria-label="Move up"
                                className="w-6 h-6 rounded bg-white border border-slate-200 text-slate-600 hover:text-blue-700 disabled:opacity-30 flex items-center justify-center"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveBlock(block.id, 1);
                                }}
                                disabled={idx === doc.blocks.length - 1}
                                aria-label="Move down"
                                className="w-6 h-6 rounded bg-white border border-slate-200 text-slate-600 hover:text-blue-700 disabled:opacity-30 flex items-center justify-center"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteBlock(block.id);
                                }}
                                aria-label="Delete block"
                                className="w-6 h-6 rounded bg-white border border-slate-200 text-slate-500 hover:text-rose-600 flex items-center justify-center"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        )}

                        {block.type === 'divider' ? (
                          <hr className="border-slate-300 my-2" />
                        ) : (
                          <div className="flex items-start gap-2">
                            {block.type === 'bullet' && (
                              <span
                                className={`font-bold text-base leading-snug select-none pt-0.5 ${getAccentTextClass(
                                  doc.accentHex
                                )}`}
                              >
                                •
                              </span>
                            )}
                            <textarea
                              value={block.text}
                              rows={rowCount}
                              onFocus={() => setSelectedBlockId(block.id)}
                              onChange={(e) =>
                                updateBlock(block.id, { text: e.target.value })
                              }
                              placeholder={
                                block.type === 'heading'
                                  ? isFr
                                    ? 'Titre de section...'
                                    : 'Section heading...'
                                  : isFr
                                  ? 'Écrivez ici...'
                                  : 'Write here...'
                              }
                              className={`w-full resize-none bg-transparent focus:outline-none ${textStyleClass} ${alignClass} ${weightClass}`}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              </div>

              {aiPanelOpen && (
                <div className="fixed inset-0 z-50 bg-white lg:static lg:inset-auto lg:z-auto lg:w-[360px] xl:w-[390px] lg:shrink-0 h-full overflow-hidden shadow-2xl lg:shadow-none">
                  <DocumentAICopilotPanel
                    locale={locale}
                    doc={doc}
                    initialTab={aiPanelInitialTab}
                    onApplyDocument={(nextTitle, nextBlocks) => {
                      commitDocChange((prev) => ({
                        ...prev,
                        title: nextTitle,
                        blocks: nextBlocks,
                      }));
                      setSelectedBlockId(nextBlocks[0]?.id ?? null);
                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                        setAiPanelOpen(false);
                      }
                    }}
                    onClose={() => setAiPanelOpen(false)}
                  />
                </div>
              )}
            </div>

            {/* Mobile / Tablet Sticky Bottom Action Bar for Word Mode */}
            <div className="lg:hidden px-2.5 py-2 border-t border-blue-100 bg-white/95 backdrop-blur-sm grid grid-cols-3 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAiPanelInitialTab('copilot');
                  setAiPanelOpen((v) => !v);
                }}
                className={`h-9 px-2 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  aiPanelOpen
                    ? 'bg-gradient-to-r from-[#071738] to-blue-700 text-white shadow-xs'
                    : 'border border-blue-200 bg-blue-50 text-blue-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isFr ? 'IA' : 'AI'}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleExportWord}
                className="h-9 px-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Word</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleExportWordToPdf}
                className="h-9 px-2 rounded-lg bg-[#0F244D] hover:bg-blue-950 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>PDF</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================== MODE 2: DIRECT VISUAL PDF EDITOR ==================== */}
        {viewMode === 'pdf' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Compact Top Utility Bar (Pages, Zoom, OCR, Save PDF) */}
            <div className="px-2.5 sm:px-5 py-2 border-b border-blue-100 bg-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setPagesDrawerOpen((o) => !o)}
                  className={`h-8 px-2 sm:px-2.5 rounded-md border text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                    pagesDrawerOpen
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-[#0F244D]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>
                    <span className="hidden sm:inline">Pages </span>({pdfPageOrder.length})
                  </span>
                </button>

                <div className="flex items-center border border-slate-200 rounded-md bg-white overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => setPdfZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                    aria-label="Zoom out"
                    className="w-7 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfZoom(1)}
                    title={isFr ? 'Réinitialiser le zoom à 100 %' : 'Reset zoom to 100%'}
                    className="px-1 sm:px-1.5 h-8 text-[11px] font-mono font-bold text-slate-700 hover:bg-slate-50 tabular-nums"
                  >
                    {Math.round(pdfZoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                    aria-label="Zoom in"
                    className="w-7 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                {pdfOverlayHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePdfUndo}
                    title={isFr ? 'Annuler la dernière modification' : 'Undo last edit'}
                    className="h-8 px-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[#0F244D] text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Undo2 className="w-3.5 h-3.5 text-blue-600" />
                    <span className="hidden md:inline">{isFr ? 'Annuler' : 'Undo'}</span>
                  </button>
                )}

                {overlays.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      pushPdfOverlayHistory(overlays);
                      setOverlays([]);
                      setSelectedOverlayId(null);
                      setEditingOverlayId(null);
                    }}
                    title={isFr ? 'Effacer toutes les retouches' : 'Clear all edits'}
                    className="h-8 px-2 rounded-md border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{isFr ? 'Effacer' : 'Clear'}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={ocrRunning}
                  onClick={() => void handleRunOcrOnCurrentPage()}
                  className="h-8 px-2.5 sm:px-3 rounded-md bg-gradient-to-r from-[#071738] to-blue-700 hover:opacity-95 disabled:opacity-60 text-white text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                >
                  {ocrRunning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <ScanText className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  )}
                  <span className="sm:hidden">{ocrRunning ? `${ocrProgress}%` : 'OCR'}</span>
                  <span className="hidden sm:inline">
                    {ocrRunning
                      ? `OCR ${ocrProgress}%`
                      : isFr
                      ? 'Éditer texte scanné (OCR)'
                      : 'Edit Scanned Text (OCR)'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busy || !pdfBytes}
                  onClick={handleSaveAnnotatedPdf}
                  className="h-8 px-2.5 sm:px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">PDF</span>
                  <span className="hidden sm:inline">{isFr ? 'Enregistrer PDF' : 'Save PDF'}</span>
                </button>
              </div>
            </div>

            {/* Selected Overlay Inspector Bar */}
            {selectedOverlay && selectedOverlay.pageIndex === activeOriginalPageIndex && (
              <div className="px-2.5 sm:px-5 py-2 border-b border-blue-100 bg-[#F5F8FF] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shrink-0">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 flex-1 min-w-0">
                  {selectedOverlay.kind === 'text' && (
                    <>
                      <textarea
                        ref={textInspectorInputRef}
                        rows={1}
                        value={selectedOverlay.text || ''}
                        onChange={(e) =>
                          updateOverlay(selectedOverlay.id, { text: e.target.value })
                        }
                        placeholder={isFr ? 'Tapez votre texte...' : 'Type your text...'}
                        className="w-full sm:flex-1 sm:min-w-[200px] sm:max-w-md px-2.5 py-1.5 rounded-md border border-blue-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500 resize-none"
                      />

                      <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-0.5 bg-white border border-blue-100 rounded-md px-1 py-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateOverlay(selectedOverlay.id, {
                                  fontSize: Math.max(9, (selectedOverlay.fontSize ?? 13) - 1),
                                })
                              }
                              className="w-6 h-6 rounded hover:bg-blue-50 text-xs font-bold text-[#0F244D]"
                            >
                              −
                            </button>
                            <span className="text-xs font-mono font-bold text-[#0F244D] px-1 tabular-nums">
                              {selectedOverlay.fontSize ?? 13}pt
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateOverlay(selectedOverlay.id, {
                                  fontSize: Math.min(32, (selectedOverlay.fontSize ?? 13) + 1),
                                })
                              }
                              className="w-6 h-6 rounded hover:bg-blue-50 text-xs font-bold text-[#0F244D]"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              updateOverlay(selectedOverlay.id, { bold: !selectedOverlay.bold })
                            }
                            className={`h-7 px-2 rounded border text-xs font-bold inline-flex items-center ${
                              selectedOverlay.bold
                                ? 'bg-[#0F244D] border-[#0F244D] text-white'
                                : 'bg-white border-blue-100 text-[#0F244D]'
                            }`}
                          >
                            <Bold className="w-3.5 h-3.5" />
                          </button>

                          <div className="flex items-center gap-1.5">
                            {PDF_TEXT_COLORS.map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                title={c.label}
                                onClick={() => {
                                  setActiveTextColor(c.hex);
                                  updateOverlay(selectedOverlay.id, { colorHex: c.hex });
                                }}
                                className={`w-4 h-4 rounded-full ${c.swatchClass} ${
                                  (selectedOverlay.colorHex || '#0F172A') === c.hex
                                    ? 'ring-2 ring-offset-1 ring-blue-500'
                                    : 'opacity-75 hover:opacity-100'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteOverlay(selectedOverlay.id)}
                          className="sm:hidden h-7 px-2.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isFr ? 'Suppr.' : 'Del'}</span>
                        </button>
                      </div>
                    </>
                  )}

                  {selectedOverlay.kind === 'highlight' && (
                    <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#0F244D]">
                          {isFr ? 'Couleur :' : 'Color:'}
                        </span>
                        {HIGHLIGHT_COLORS.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            title={c.label}
                            onClick={() => {
                              setActiveHighlightColor(c.hex);
                              updateOverlay(selectedOverlay.id, { colorHex: c.hex });
                            }}
                            className={`w-5 h-5 rounded-full border border-slate-300 ${c.swatchClass} ${
                              (selectedOverlay.colorHex || '#FDE047') === c.hex
                                ? 'ring-2 ring-offset-1 ring-blue-500'
                                : ''
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteOverlay(selectedOverlay.id)}
                        className="sm:hidden h-7 px-2.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Suppr.' : 'Del'}</span>
                      </button>
                    </div>
                  )}

                  {(selectedOverlay.kind === 'whiteout' ||
                    selectedOverlay.kind === 'signature' ||
                    selectedOverlay.kind === 'image') && (
                    <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
                      <span className="text-xs font-semibold text-[#0F244D] leading-snug">
                        {selectedOverlay.kind === 'whiteout'
                          ? isFr
                            ? 'Masque sélectionné · Glissez pour déplacer ou redimensionner.'
                            : 'Whiteout box selected · Drag to move or resize.'
                          : selectedOverlay.kind === 'image'
                          ? isFr
                            ? 'Photo / tampon sélectionné · Glissez pour déplacer ou redimensionner.'
                            : 'Photo / stamp selected · Drag to move or resize.'
                          : isFr
                          ? 'Signature sélectionnée · Glissez pour placer ou redimensionner.'
                          : 'Signature selected · Drag to position or resize.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteOverlay(selectedOverlay.id)}
                        className="sm:hidden h-7 px-2.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Suppr.' : 'Del'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => deleteOverlay(selectedOverlay.id)}
                  className="hidden sm:inline-flex h-7 px-2.5 rounded border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Supprimer' : 'Delete'}</span>
                </button>
              </div>
            )}

            {/* 2-Column Visual PDF Workspace (Overlay Drawer on Mobile, Side Rail on Desktop) */}
            <div className="flex-1 min-h-0 flex overflow-hidden relative">
              {pagesDrawerOpen && (
                <>
                  {/* Mobile backdrop behind pages drawer */}
                  <div
                    onClick={() => setPagesDrawerOpen(false)}
                    className="fixed inset-0 z-30 bg-[#06132E]/45 lg:hidden"
                    aria-hidden="true"
                  />
                  <aside className="fixed inset-y-0 left-0 z-40 w-60 max-w-[82vw] shadow-2xl lg:static lg:z-auto lg:w-44 lg:shadow-none border-r border-blue-100 bg-[#F5F8FF] overflow-y-auto p-3 space-y-3 shrink-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] font-bold text-slate-600 tabular-nums">
                        {pdfPageOrder.length} {isFr ? 'page(s)' : 'page(s)'}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPagesDrawerOpen(false)}
                        aria-label={isFr ? 'Fermer les pages' : 'Close pages'}
                        className="lg:hidden w-7 h-7 rounded-md bg-white border border-blue-100 text-slate-600 flex items-center justify-center"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {pdfPageOrder.map((origIdx, orderPos) => {
                      const thumb = pdfPages[origIdx];
                      if (!thumb) return null;
                      const active = orderPos === activeOrderPos;
                      const countOnPage = overlays.filter((o) => o.pageIndex === origIdx).length;
                      const rot = pageRotations[origIdx] || 0;
                      return (
                        <div
                          key={`${origIdx}-${orderPos}`}
                          className={`rounded-lg border p-1.5 bg-white transition-all ${
                            active
                              ? 'border-blue-600 ring-2 ring-blue-600/20'
                              : 'border-blue-100 hover:border-blue-300'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveOrderPos(orderPos);
                              setSelectedOverlayId(null);
                              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                setPagesDrawerOpen(false);
                              }
                            }}
                            className="w-full block focus:outline-none overflow-hidden"
                          >
                            <img
                              src={thumb.dataUrl}
                              alt={`Page ${orderPos + 1}`}
                              style={{ transform: rot ? `rotate(${rot}deg)` : undefined }}
                              className="w-full h-28 object-contain bg-slate-50 rounded-xs border border-slate-100 transition-transform"
                            />
                          </button>
                          <div className="pt-1.5 flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-[#0F244D] tabular-nums">
                              {orderPos + 1}
                              {countOnPage > 0 ? ` (${countOnPage})` : ''}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleRotatePdfPage(origIdx)}
                                title={isFr ? 'Pivoter 90°' : 'Rotate 90°'}
                                className="w-5 h-5 rounded hover:bg-blue-50 text-slate-500 hover:text-blue-700 flex items-center justify-center"
                              >
                                <RotateCw className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={orderPos === 0}
                                onClick={() => movePdfPage(orderPos, -1)}
                                aria-label="Move page up"
                                className="w-5 h-5 rounded hover:bg-blue-50 text-slate-500 hover:text-blue-700 disabled:opacity-25 flex items-center justify-center"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={orderPos === pdfPageOrder.length - 1}
                                onClick={() => movePdfPage(orderPos, 1)}
                                aria-label="Move page down"
                                className="w-5 h-5 rounded hover:bg-blue-50 text-slate-500 hover:text-blue-700 disabled:opacity-25 flex items-center justify-center"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={pdfPageOrder.length <= 1}
                                onClick={() => deletePdfPage(orderPos)}
                                aria-label="Delete page"
                                className="w-5 h-5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 disabled:opacity-25 flex items-center justify-center"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </aside>
                </>
              )}

              {/* Center Interactive PDF / Image Canvas (Full-Height Scrollable & Drag-to-Pan) */}
              <div
                ref={pdfScrollRef}
                className="flex-1 min-w-0 min-h-0 overflow-auto bg-[#EEF4FF]/80 p-2 sm:p-6 pb-16 flex flex-col items-center"
              >
                <div className="mb-2 text-[11px] sm:text-xs font-semibold text-slate-600 text-center max-w-xl px-1 shrink-0">
                  {(ocrWordsByPage[activeOriginalPageIndex] || []).length > 0
                    ? isFr
                      ? 'OCR actif : touchez un mot encadré en bleu pour le modifier, ou faites glisser le fond pour déplacer la page.'
                      : 'OCR active: tap any blue-outlined word to edit, or drag empty space to pan the page.'
                    : pdfTool === 'text'
                    ? isFr
                      ? 'Touchez n’importe où sur la page pour ajouter du texte.'
                      : 'Tap anywhere on the page to place text, or drag an existing item.'
                    : pdfTool === 'whiteout'
                    ? isFr
                      ? 'Glissez sur le texte à masquer, puis ajoutez votre nouveau texte.'
                      : 'Drag over old text to cover it cleanly, then place new text on top.'
                    : pdfTool === 'highlight'
                    ? isFr
                      ? 'Glissez sur une ligne pour la surligner.'
                      : 'Drag over any line to highlight it.'
                    : isFr
                    ? 'Faites glisser la page pour la déplacer, ou touchez un élément pour le bouger / redimensionner.'
                    : 'Drag empty space to move/scroll the page, or tap any item to drag & resize it.'}
                </div>

                <div
                  style={{
                    width: `${Math.round(pdfZoom * 100)}%`,
                    maxWidth: pdfZoom > 1 ? 'none' : '820px',
                    transform: pageRotations[activeOriginalPageIndex]
                      ? `rotate(${pageRotations[activeOriginalPageIndex]}deg)`
                      : undefined,
                  }}
                  className="relative shrink-0 bg-white shadow-xl border border-slate-200 rounded-xs transition-[width]"
                >
                  <canvas
                    ref={pdfCanvasRef}
                    onPointerDown={handlePdfCanvasPointerDown}
                    onPointerMove={handlePdfCanvasPointerMove}
                    onPointerUp={handlePdfCanvasPointerUp}
                    onPointerCancel={handlePdfCanvasPointerUp}
                    onPointerLeave={() => {
                      if (hoveredWordId !== null) setHoveredWordId(null);
                    }}
                    className={`block w-full h-auto touch-none ${
                      hoveredWordId
                        ? 'cursor-text'
                        : pdfTool === 'select'
                        ? isPanningPdf
                          ? 'cursor-grabbing'
                          : 'cursor-grab'
                        : 'cursor-crosshair'
                    }`}
                  />

                  {/* Live Inline On-Canvas Text Editor (type directly on top of any PDF word!) */}
                  {editingOverlayId &&
                    (() => {
                      const activeEdit = activePageOverlays.find(
                        (o) => o.id === editingOverlayId && o.kind === 'text'
                      );
                      if (!activeEdit) return null;
                      const canvasW = pdfCanvasRef.current?.clientWidth || 780;
                      const fontPx = Math.max(10, Math.round(((activeEdit.fontSize ?? 13) * canvasW) / 595));
                      return (
                        <textarea
                          ref={inlineInputRef}
                          value={activeEdit.text || ''}
                          placeholder={isFr ? 'Tapez ici...' : 'Type here...'}
                          onChange={(e) =>
                            updateOverlay(activeEdit.id, { text: e.target.value })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              if (!(activeEdit.text || '').trim() && !activeEdit.bgColorHex) {
                                deleteOverlay(activeEdit.id);
                              }
                              setEditingOverlayId(null);
                            } else if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              if (!(activeEdit.text || '').trim() && !activeEdit.bgColorHex) {
                                deleteOverlay(activeEdit.id);
                              }
                              setEditingOverlayId(null);
                            }
                          }}
                          onBlur={() => {
                            if (!(activeEdit.text || '').trim() && !activeEdit.bgColorHex) {
                              deleteOverlay(activeEdit.id);
                            }
                            setEditingOverlayId(null);
                          }}
                          style={{
                            left: `${activeEdit.x * 100}%`,
                            top: `${activeEdit.y * 100}%`,
                            width: `${Math.max(activeEdit.width * 100, 14)}%`,
                            minHeight: `${Math.max(activeEdit.height * 100, 3)}%`,
                            fontSize: `${fontPx}px`,
                            lineHeight: 1.2,
                            fontWeight: activeEdit.bold ? 700 : 500,
                            color: activeEdit.colorHex || '#0F172A',
                            backgroundColor: activeEdit.bgColorHex || 'rgba(255,255,255,0.95)',
                          }}
                          className="absolute z-20 px-1 py-0.5 rounded-xs border-2 border-blue-600 shadow-lg focus:outline-none resize-none overflow-hidden font-sans"
                        />
                      );
                    })()}
                </div>
              </div>
            </div>

            {/* Bottom Thumb-Reachable PDF Tool Dock (neat single row on mobile & desktop) */}
            <div className="border-t border-blue-100 bg-white/95 backdrop-blur-sm px-2 sm:px-4 py-1.5 sm:py-2 shrink-0">
              <div className="flex items-center lg:justify-center gap-1.5 overflow-x-auto">
                {(
                  [
                    {
                      id: 'select',
                      shortLabel: isFr ? 'Déplacer' : 'Select',
                      fullLabel: isFr ? 'Déplacer' : 'Select',
                      Icon: MousePointer2,
                    },
                    {
                      id: 'text',
                      shortLabel: isFr ? 'Texte' : 'Text',
                      fullLabel: isFr ? 'Ajouter texte' : 'Add text',
                      Icon: Type,
                    },
                    {
                      id: 'whiteout',
                      shortLabel: isFr ? 'Masquer' : 'Whiteout',
                      fullLabel: isFr ? 'Masquer (Blanc)' : 'Whiteout',
                      Icon: Eraser,
                    },
                    {
                      id: 'highlight',
                      shortLabel: isFr ? 'Surligner' : 'Highlight',
                      fullLabel: isFr ? 'Surligner' : 'Highlight',
                      Icon: Highlighter,
                    },
                  ] as {
                    id: PdfDrawTool;
                    shortLabel: string;
                    fullLabel: string;
                    Icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map(({ id, shortLabel, fullLabel, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPdfTool(id)}
                    className={`rounded-lg font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[60px] sm:min-w-0 px-2 sm:px-3 py-1.5 sm:h-9 text-[10px] sm:text-xs transition-colors whitespace-nowrap shrink-0 ${
                      pdfTool === id
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-100/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{fullLabel}</span>
                  </button>
                ))}

                <div className="w-px h-7 bg-blue-100 shrink-0 mx-0.5" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => {
                    setSigModalOpen(true);
                    setTimeout(clearSigCanvas, 30);
                  }}
                  className="rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D] font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[58px] sm:min-w-0 px-2 sm:px-3 py-1.5 sm:h-9 text-[10px] sm:text-xs whitespace-nowrap shrink-0"
                >
                  <PenTool className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                  <span>{isFr ? 'Signer' : 'Sign'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => imageOverlayInputRef.current?.click()}
                  className="rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D] font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[58px] sm:min-w-0 px-2 sm:px-3 py-1.5 sm:h-9 text-[10px] sm:text-xs whitespace-nowrap shrink-0"
                >
                  <ImagePlus className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                  <span className="sm:hidden">{isFr ? 'Photo' : 'Photo'}</span>
                  <span className="hidden sm:inline">{isFr ? 'Photo / Tampon' : 'Photo / Stamp'}</span>
                </button>

                {pdfFile && pdfFile.name.toLowerCase().endsWith('.pdf') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleLoadWordFile(pdfFile)}
                    className="rounded-lg border border-blue-200 bg-[#F5F8FF] hover:bg-blue-100/70 text-[#0F244D] font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[58px] sm:min-w-0 px-2 sm:px-3 py-1.5 sm:h-9 text-[10px] sm:text-xs whitespace-nowrap shrink-0"
                  >
                    <FileText className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                    <span className="sm:hidden">Word</span>
                    <span className="hidden sm:inline">
                      {isFr ? 'Mode Texte Word' : 'Edit Full Text (Word)'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleExportCurrentPagePng}
                  className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#0F244D] font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[54px] sm:min-w-0 px-2 sm:px-3 py-1.5 sm:h-9 text-[10px] sm:text-xs whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                  <span>PNG</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Signature Pad Sub-Modal */}
      {sigModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isFr ? 'Ajouter une signature' : 'Add Signature'}
          className="fixed inset-0 z-[60] bg-[#0B2351]/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-xl border border-blue-100 shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-blue-100 bg-[#F5F8FF] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F244D]">
                {isFr ? 'Ajouter votre signature' : 'Add your signature'}
              </h3>
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                className="w-8 h-8 rounded-md bg-white border border-blue-100 text-slate-600 hover:text-blue-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#EEF4FF] w-full">
                <button
                  type="button"
                  onClick={() => setSigTab('draw')}
                  className={`px-2 py-1.5 rounded-md text-xs font-bold text-center ${
                    sigTab === 'draw' ? 'bg-white text-[#0F244D] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {isFr ? 'Dessiner' : 'Draw'}
                </button>
                <button
                  type="button"
                  onClick={() => setSigTab('type')}
                  className={`px-2 py-1.5 rounded-md text-xs font-bold text-center ${
                    sigTab === 'type' ? 'bg-white text-[#0F244D] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {isFr ? 'Taper' : 'Type'}
                </button>
                <button
                  type="button"
                  onClick={() => setSigTab('upload')}
                  className={`px-2 py-1.5 rounded-md text-xs font-bold text-center ${
                    sigTab === 'upload' ? 'bg-white text-[#0F244D] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {isFr ? 'Importer' : 'Upload'}
                </button>
              </div>

              {sigTab === 'draw' ? (
                <div className="space-y-2">
                  <canvas
                    ref={sigCanvasRef}
                    width={460}
                    height={160}
                    onPointerDown={handleSigPointerDown}
                    onPointerMove={handleSigPointerMove}
                    onPointerUp={handleSigPointerUp}
                    className="w-full h-40 rounded-lg border border-dashed border-blue-300 bg-[#F5F8FF] cursor-crosshair touch-none"
                  />
                  <button
                    type="button"
                    onClick={clearSigCanvas}
                    className="text-xs font-bold text-slate-600 hover:text-blue-700"
                  >
                    {isFr ? 'Effacer le tracé' : 'Clear drawing'}
                  </button>
                </div>
              ) : sigTab === 'type' ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={typedSig}
                    onChange={(e) => setTypedSig(e.target.value)}
                    placeholder={isFr ? 'Votre nom complet' : 'Your full name'}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <div className="h-24 rounded-lg border border-blue-100 bg-[#F5F8FF] flex items-center justify-center px-4">
                    <span className="font-serif italic text-3xl text-[#0F244D] truncate">
                      {typedSig || (isFr ? 'Votre Signature' : 'Your Signature')}
                    </span>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 h-36 rounded-xl border-2 border-dashed border-blue-300 bg-[#F5F8FF] hover:bg-blue-50 cursor-pointer text-center px-4">
                  <Upload className="w-6 h-6 text-blue-600" />
                  <span className="text-xs font-bold text-[#0F244D]">
                    {isFr
                      ? 'Importer une photo de signature (le fond blanc est retiré automatiquement)'
                      : 'Upload a handwritten signature photo (white background removed automatically)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadSignatureFile(f);
                    }}
                  />
                </label>
              )}

              {sigTab !== 'upload' && (
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-blue-100">
                  <button
                    type="button"
                    onClick={() => setSigModalOpen(false)}
                    className="h-9 px-3.5 rounded-md border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {isFr ? 'Annuler' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={handlePlaceSignature}
                    className="h-9 px-4 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                  >
                    {isFr ? 'Placer sur le document' : 'Place on document'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
