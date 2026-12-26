import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  FileEdit,
  FileText,
  Fingerprint,
  FolderOpen,
  Globe,
  Layers,
  LayoutGrid,
  LayoutList,
  List,
  Loader2,
  Lock,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  COVER_LETTER_CATEGORIES,
  COVER_LETTER_TEMPLATES,
  CoverLetterCategoryId,
  CoverLetterTemplateMeta,
} from '../data/coverLetterTemplates';
import { STRINGS } from '../data/i18n';
import { getFullName } from '../data/presets';
import {
  ALL_PROFESSION_TEMPLATES,
  PROFESSION_CATEGORIES,
  ProfessionCategoryId,
  ProfessionTemplatePreset,
} from '../data/professionTemplates';
import {
  isCoverLetterTemplateFree,
  isCoverLetterTemplateLocked,
  isExtractedTemplateFreeForUser,
  isExtractedTemplateLocked,
  isProfessionTemplateFree,
  isProfessionTemplateLocked,
  SINGLE_EXPORT_PRICE_FCFA,
  UserPlanTier,
} from '../data/templateAccess';
import {
  CoverLetterDocument,
  CoverLetterTemplateId,
  CVDocument,
  ExtractedTemplateConfig,
  UILocale,
} from '../types/cv';
import {
  exportDocumentAsJSON,
  exportDocumentAsMarkdown,
  exportLetterAsJSON,
  exportLetterAsMarkdown,
  formatRelativeDate,
} from '../utils/cvExport';
import { exportDocumentAsWord, exportLetterAsWord } from '../utils/wordExport';
import { DOCUMENT_UPLOAD_ACCEPT } from '../utils/fileUpload';
import { JobStage, TrackedJobApplication } from '../utils/jobTrackerStorage';
import { CareerSuiteTabId } from './CareerSuiteModal';
import { ConverterToolId } from './DocumentConverterModal';
import { CoverLetterMiniPoster } from './CoverLetterMiniPoster';
import { CoverLetterPreview } from './CoverLetterPreview';
import { CVDocumentPreview } from './CVDocumentPreview';
import { ProfessionMiniPreview } from './ProfessionTemplateBrowserModal';
import { TemplateShelfTab, UnlockModalReason } from './TemplatesHubView';

type LibrarySectionFilter =
  | 'all'
  | 'cv-docs'
  | 'letter-docs'
  | 'tracked-jobs'
  | 'cv-templates'
  | 'letter-templates';

function safeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface LibraryEntry {
  kind: 'cv' | 'letter';
  id: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  cvDoc?: CVDocument;
  letterDoc?: CoverLetterDocument;
}

interface MyLibraryViewProps {
  locale: UILocale;
  planTier?: UserPlanTier;
  proUnlocked: boolean;
  documents: CVDocument[];
  letters: CoverLetterDocument[];
  extractedTemplates: ExtractedTemplateConfig[];
  currentUserId?: string;
  ownedTemplateIds?: Set<string>;
  paidExportIds?: string[];
  onEditCv: (id: string) => void;
  onPreviewCv: (id: string) => void;
  onPrintCv: (doc: CVDocument) => void;
  onDuplicateCv: (id: string) => void;
  onDeleteCv: (id: string) => void;
  onEditLetter: (id: string) => void;
  onPreviewLetter: (id: string) => void;
  onPrintLetter: (letter: CoverLetterDocument) => void;
  onDuplicateLetter: (id: string) => void;
  onDeleteLetter: (id: string) => void;
  onCreateCv: () => void;
  onCreateLetter: () => void;
  onUseCvTemplate: (preset: ProfessionTemplatePreset) => void;
  onUseLetterTemplate: (templateId: CoverLetterTemplateId) => void;
  onApplyExtractedTemplate: (templateId: `extracted_${string}`) => void;
  onOpenTemplatesTab: (tab: TemplateShelfTab) => void;
  onRequestUnlock: (templateName?: string, reason?: UnlockModalReason) => void;
  onPaidExport?: (
    target: { kind: 'cv'; doc: CVDocument } | { kind: 'letter'; letter: CoverLetterDocument },
    format: 'pdf' | 'word' | 'markdown' | 'json'
  ) => void;
  trackedJobs?: TrackedJobApplication[];
  importingDocument?: boolean;
  onImportCVFile?: (file: File) => void;
  onOpenDocEditor?: () => void;
  onOpenConverter?: (tool?: ConverterToolId) => void;
  onOpenCareerSuite?: (tab: CareerSuiteTabId) => void;
  onNotify?: (message: string) => void;
}

export const MyLibraryView: React.FC<MyLibraryViewProps> = ({
  locale,
  planTier,
  proUnlocked,
  documents,
  letters,
  extractedTemplates,
  currentUserId,
  ownedTemplateIds,
  paidExportIds = [],
  onEditCv,
  onPreviewCv,
  onPrintCv,
  onDuplicateCv,
  onDeleteCv,
  onEditLetter,
  onPreviewLetter,
  onPrintLetter,
  onDuplicateLetter,
  onDeleteLetter,
  onCreateCv,
  onCreateLetter,
  onUseCvTemplate,
  onUseLetterTemplate,
  onApplyExtractedTemplate,
  onOpenTemplatesTab,
  onRequestUnlock,
  onPaidExport,
  trackedJobs = [],
  importingDocument = false,
  onImportCVFile,
  onOpenDocEditor,
  onOpenConverter,
  onOpenCareerSuite,
  onNotify,
}) => {
  const resolvedTier: UserPlanTier = planTier ?? (proUnlocked ? 'pro' : 'free');
  const isFr = locale === 'fr';
  const s = STRINGS[locale];
  const [filter, setFilter] = useState<LibrarySectionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [openMenu, setOpenMenu] = useState<{
    key: string;
    kind: 'download' | 'more';
  } | null>(null);

  const q = searchQuery.trim().toLowerCase();

  const filteredTrackedJobs = useMemo(() => {
    const sorted = [...trackedJobs].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    if (!q) return sorted;
    return sorted.filter((job) =>
      `${job.role} ${job.company} ${job.location} ${job.stage} ${job.notes}`
        .toLowerCase()
        .includes(q)
    );
  }, [trackedJobs, q]);

  const stageLabel = (stage: JobStage) => {
    const map: Record<JobStage, { en: string; fr: string }> = {
      saved: { en: 'Saved', fr: 'Enregistré' },
      applied: { en: 'Applied', fr: 'Postulé' },
      interview: { en: 'Interview', fr: 'Entretien' },
      offer: { en: 'Offer', fr: 'Offre' },
      rejected: { en: 'Closed', fr: 'Clôturé' },
    };
    return isFr ? map[stage].fr : map[stage].en;
  };

  // 1. Classified CV Documents
  const cvEntries = useMemo<LibraryEntry[]>(() => {
    return documents
      .map((doc) => {
        const fullName = getFullName(doc);
        return {
          kind: 'cv' as const,
          id: doc.id,
          title: doc.title || fullName || s.untitledCv,
          subtitle: doc.personal.role || fullName || '',
          updatedAt: doc.updatedAt,
          cvDoc: doc,
        };
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter(
        (item) =>
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q)
      );
  }, [documents, q, s.untitledCv]);

  // 2. Classified Cover Letter Documents
  const letterEntries = useMemo<LibraryEntry[]>(() => {
    return letters
      .map((letter) => {
        const recipient = [letter.recipient.company, letter.recipient.contactName]
          .filter(Boolean)
          .join(' · ');
        return {
          kind: 'letter' as const,
          id: letter.id,
          title: letter.title || s.untitledLetter,
          subtitle: recipient || letter.subject || '',
          updatedAt: letter.updatedAt,
          letterDoc: letter,
        };
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter(
        (item) =>
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q)
      );
  }, [letters, q, s.untitledLetter]);

  // 3. Classified CV Templates (Free first, then rest) + Extracted CV Templates
  const cvTemplates = useMemo(() => {
    const sorted = [...ALL_PROFESSION_TEMPLATES].sort((a, b) => {
      const aFree = isProfessionTemplateFree(a.id) ? 0 : 1;
      const bFree = isProfessionTemplateFree(b.id) ? 0 : 1;
      return aFree - bFree;
    });
    if (!q) return sorted;
    return sorted.filter((tpl) => {
      const hay = `${tpl.name} ${tpl.nameFr} ${tpl.roleTitle} ${tpl.requirementsSummary} ${tpl.requirementsSummaryFr} ${tpl.keywords.join(' ')} ${tpl.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [q]);

  const extractedCvTemplates = useMemo(
    () => extractedTemplates.filter((ext) => ext.kind !== 'letter'),
    [extractedTemplates]
  );

  const extractedLetterTemplates = useMemo(
    () => extractedTemplates.filter((ext) => ext.kind === 'letter'),
    [extractedTemplates]
  );

  const filteredExtractedTemplates = useMemo(() => {
    if (!q) return extractedCvTemplates;
    return extractedCvTemplates.filter((ext) => ext.name.toLowerCase().includes(q));
  }, [extractedCvTemplates, q]);

  const filteredExtractedLetterTemplates = useMemo(() => {
    if (!q) return extractedLetterTemplates;
    return extractedLetterTemplates.filter((ext) => ext.name.toLowerCase().includes(q));
  }, [extractedLetterTemplates, q]);

  // 4. Classified Cover Letter Templates (Free first, then rest)
  const letterTemplates = useMemo(() => {
    const sorted = [...COVER_LETTER_TEMPLATES].sort((a, b) => {
      const aFree = isCoverLetterTemplateFree(a.id) ? 0 : 1;
      const bFree = isCoverLetterTemplateFree(b.id) ? 0 : 1;
      return aFree - bFree;
    });
    if (!q) return sorted;
    return sorted.filter((tpl) => {
      const hay = `${tpl.name} ${tpl.nameFr} ${tpl.summary} ${tpl.summaryFr} ${tpl.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [q]);

  const totalCvTemplatesCount = ALL_PROFESSION_TEMPLATES.length + extractedCvTemplates.length;

  const getProfessionCategoryLabel = (id: ProfessionCategoryId) => {
    const found = PROFESSION_CATEGORIES.find((c) => c.id === id);
    return found ? (isFr ? found.labelFr : found.labelEn) : id;
  };

  const getLetterCategoryLabel = (id: CoverLetterCategoryId) => {
    const found = COVER_LETTER_CATEGORIES.find((c) => c.id === id);
    return found ? (isFr ? found.labelFr : found.labelEn) : id;
  };

  const handleEdit = (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (entry.kind === 'cv') onEditCv(entry.id);
    else onEditLetter(entry.id);
  };

  const handlePreview = (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (entry.kind === 'cv') onPreviewCv(entry.id);
    else onPreviewLetter(entry.id);
  };

  const handlePrint = (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (onPaidExport) {
      if (entry.kind === 'cv' && entry.cvDoc) {
        onPaidExport({ kind: 'cv', doc: entry.cvDoc }, 'pdf');
      } else if (entry.kind === 'letter' && entry.letterDoc) {
        onPaidExport({ kind: 'letter', letter: entry.letterDoc }, 'pdf');
      }
      return;
    }
    if (entry.kind === 'cv' && entry.cvDoc) onPrintCv(entry.cvDoc);
    else if (entry.kind === 'letter' && entry.letterDoc) onPrintLetter(entry.letterDoc);
  };

  const handleDownloadWord = async (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (onPaidExport) {
      if (entry.kind === 'cv' && entry.cvDoc) {
        onPaidExport({ kind: 'cv', doc: entry.cvDoc }, 'word');
      } else if (entry.kind === 'letter' && entry.letterDoc) {
        onPaidExport({ kind: 'letter', letter: entry.letterDoc }, 'word');
      }
      return;
    }
    if (entry.kind === 'cv' && entry.cvDoc) {
      await exportDocumentAsWord(entry.cvDoc, locale);
      onNotify?.(
        isFr ? `« ${entry.title} » téléchargé (.docx)` : `Downloaded "${entry.title}" (.docx)`
      );
    } else if (entry.kind === 'letter' && entry.letterDoc) {
      await exportLetterAsWord(entry.letterDoc, locale);
      onNotify?.(
        isFr ? `« ${entry.title} » téléchargé (.docx)` : `Downloaded "${entry.title}" (.docx)`
      );
    }
  };

  const handleDownloadMarkdown = (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (onPaidExport) {
      if (entry.kind === 'cv' && entry.cvDoc) {
        onPaidExport({ kind: 'cv', doc: entry.cvDoc }, 'markdown');
      } else if (entry.kind === 'letter' && entry.letterDoc) {
        onPaidExport({ kind: 'letter', letter: entry.letterDoc }, 'markdown');
      }
      return;
    }
    if (entry.kind === 'cv' && entry.cvDoc) {
      exportDocumentAsMarkdown(entry.cvDoc, locale);
      onNotify?.(
        isFr ? `« ${entry.title} » téléchargé (.md)` : `Downloaded "${entry.title}" (.md)`
      );
    } else if (entry.kind === 'letter' && entry.letterDoc) {
      exportLetterAsMarkdown(entry.letterDoc);
      onNotify?.(
        isFr ? `« ${entry.title} » téléchargé (.md)` : `Downloaded "${entry.title}" (.md)`
      );
    }
  };

  const handleDownloadJson = (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (onPaidExport) {
      if (entry.kind === 'cv' && entry.cvDoc) {
        onPaidExport({ kind: 'cv', doc: entry.cvDoc }, 'json');
      } else if (entry.kind === 'letter' && entry.letterDoc) {
        onPaidExport({ kind: 'letter', letter: entry.letterDoc }, 'json');
      }
      return;
    }
    if (entry.kind === 'cv' && entry.cvDoc) {
      exportDocumentAsJSON(entry.cvDoc);
      onNotify?.(
        isFr ? 'Sauvegarde JSON téléchargée' : `Downloaded backup for "${entry.title}"`
      );
    } else if (entry.kind === 'letter' && entry.letterDoc) {
      exportLetterAsJSON(entry.letterDoc);
      onNotify?.(
        isFr ? 'Sauvegarde JSON téléchargée' : `Downloaded backup for "${entry.title}"`
      );
    }
  };

  const handleDuplicate = (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (entry.kind === 'cv') onDuplicateCv(entry.id);
    else onDuplicateLetter(entry.id);
  };

  const handleDelete = (entry: LibraryEntry) => {
    setOpenMenu(null);
    if (entry.kind === 'cv') onDeleteCv(entry.id);
    else onDeleteLetter(entry.id);
  };

  const canDelete = (entry: LibraryEntry) =>
    entry.kind === 'letter' || documents.length > 1;

  const isExportPaid = (entry: LibraryEntry) =>
    proUnlocked || paidExportIds.includes(entry.id);

  const renderDownloadButton = (entry: LibraryEntry, compact = false) => {
    const key = `${entry.kind}_${entry.id}`;
    const isOpen = openMenu?.key === key && openMenu.kind === 'download';
    return (
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => setOpenMenu(isOpen ? null : { key, kind: 'download' })}
          aria-expanded={isOpen}
          className={`inline-flex items-center justify-center gap-1 rounded-md border border-blue-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-blue-700 text-xs font-medium transition-colors whitespace-nowrap ${
            compact ? 'px-2.5 py-1.5' : 'w-full px-2.5 py-2'
          }`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{s.download}</span>
          <ChevronDown className="w-3 h-3 text-blue-400 shrink-0" />
        </button>

        {isOpen && (
          <div className="absolute right-0 bottom-full mb-1.5 z-40 w-48 bg-white border border-blue-100 rounded-lg shadow-xl py-1 text-xs">
            <button
              type="button"
              onClick={() => handlePrint(entry)}
              className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center gap-2 font-semibold text-[#0F244D]"
            >
              <Printer className="w-3.5 h-3.5 text-blue-600" />
              <span>{isFr ? 'Télécharger en PDF' : 'Save as PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadWord(entry)}
              className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center gap-2 font-semibold text-[#0F244D]"
            >
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>{isFr ? 'Document Word (.docx)' : 'Word Document (.docx)'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadMarkdown(entry)}
              className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center gap-2 text-slate-700"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>{isFr ? 'Markdown (.md)' : 'Markdown (.md)'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadJson(entry)}
              className="w-full px-3.5 py-2 text-left hover:bg-blue-50 flex items-center gap-2 text-slate-700"
            >
              <FileCode2 className="w-3.5 h-3.5 text-slate-400" />
              <span>{isFr ? 'Sauvegarde (.json)' : 'Backup (.json)'}</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderMoreMenu = (entry: LibraryEntry) => {
    const key = `${entry.kind}_${entry.id}`;
    const isOpen = openMenu?.key === key && openMenu.kind === 'more';
    return (
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => setOpenMenu(isOpen ? null : { key, kind: 'more' })}
          aria-label={isFr ? 'Plus d’actions' : 'More actions'}
          aria-expanded={isOpen}
          className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors shrink-0"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {isOpen && (
          <div className="absolute right-0 top-full mt-1 z-40 w-40 bg-white border border-blue-100 rounded-lg shadow-xl py-1 text-xs">
            <button
              type="button"
              onClick={() => handlePreview(entry)}
              className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center gap-2 text-slate-700"
            >
              <Eye className="w-3.5 h-3.5 text-blue-600" />
              <span>{s.preview}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDuplicate(entry)}
              className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center gap-2 text-slate-700"
            >
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>{s.duplicate}</span>
            </button>
            {canDelete(entry) && (
              <button
                type="button"
                onClick={() => handleDelete(entry)}
                className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-rose-50 text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{s.delete}</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderDocumentCollection = (entries: LibraryEntry[], emptyKind: 'cv' | 'letter') => {
    if (entries.length === 0) {
      return (
        <div className="bg-white border border-blue-100 rounded-xl py-10 px-6 text-center">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            {emptyKind === 'cv' ? <FileText className="w-5 h-5" /> : <Mail className="w-5 h-5" />}
          </div>
          <p className="text-sm font-semibold text-[#0F244D]">
            {q
              ? isFr
                ? 'Aucun document correspondant'
                : 'No matching documents'
              : emptyKind === 'cv'
              ? isFr
                ? 'Aucun CV enregistré'
                : 'No CV documents yet'
              : isFr
              ? 'Aucune lettre de motivation enregistrée'
              : 'No cover letter documents yet'}
          </p>
          <button
            type="button"
            onClick={emptyKind === 'cv' ? onCreateCv : onCreateLetter}
            className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{emptyKind === 'cv' ? s.createNewCv : s.createNewLetter}</span>
          </button>
        </div>
      );
    }

    if (viewMode === 'list') {
      return (
        <div className="bg-white border border-blue-100 rounded-xl divide-y divide-blue-50">
          {entries.map((entry) => (
            <div
              key={`${entry.kind}_${entry.id}`}
              className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFF] transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-lg border border-blue-100 bg-[#EEF4FF] flex items-center justify-center text-blue-600 shrink-0">
                  {entry.kind === 'cv' ? (
                    <FileText className="w-4 h-4" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => handleEdit(entry)}
                    className="text-left text-sm font-semibold text-[#0F244D] hover:text-blue-600 truncate block max-w-full transition-colors"
                  >
                    {entry.title}
                  </button>
                  <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-2 truncate">
                    <span className="font-mono tabular-nums shrink-0">
                      {formatRelativeDate(entry.updatedAt, locale)}
                    </span>
                    {entry.subtitle && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{entry.subtitle}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => handleEdit(entry)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Modifier' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrint(entry)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>
                    {isExportPaid(entry)
                      ? isFr
                        ? 'Imprimer'
                        : 'Print'
                      : `${SINGLE_EXPORT_PRICE_FCFA} FCFA`}
                  </span>
                </button>
                {renderDownloadButton(entry, true)}
                {renderMoreMenu(entry)}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {entries.map((entry) => (
          <article
            key={`${entry.kind}_${entry.id}`}
            className="group bg-white border border-slate-200/85 rounded-3xl overflow-visible flex flex-col shadow-[0_14px_38px_-20px_rgba(7,23,56,0.14)] hover:border-blue-300 hover:shadow-[0_26px_56px_-20px_rgba(18,69,181,0.22)] hover:-translate-y-1 transition-all duration-400 sweeto-ease"
          >
            <div className="bg-gradient-to-b from-[#EFF4FC] to-[#E6EEF9] rounded-t-3xl py-5 px-4 flex justify-center border-b border-slate-200/70 relative">
              <button
                type="button"
                onClick={() => handlePreview(entry)}
                aria-label={`Preview ${entry.title}`}
                className="group/preview relative bg-white rounded-xl shadow-[0_16px_34px_-12px_rgba(7,23,56,0.26)] ring-1 ring-[#071738]/10 mini-paper-frame overflow-hidden text-left transition-transform duration-400 sweeto-ease hover:scale-[1.015]"
              >
                <div className="mini-paper-scale pointer-events-none select-none">
                  {entry.kind === 'cv' && entry.cvDoc ? (
                    <CVDocumentPreview
                      doc={entry.cvDoc}
                      locale={locale}
                      extractedTemplates={extractedTemplates}
                    />
                  ) : entry.letterDoc ? (
                    <CoverLetterPreview
                      letter={entry.letterDoc}
                      locale={locale}
                      extractedTemplates={extractedTemplates}
                    />
                  ) : null}
                </div>
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#06132E]/85 to-transparent transition-opacity flex items-end justify-center pb-3 opacity-0 group-hover/preview:opacity-100">
                  <span className="px-3.5 py-1.5 rounded-full bg-white text-[#071738] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md">
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>{s.preview}</span>
                  </span>
                </div>
              </button>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-blue-600">
                      {entry.kind === 'cv'
                        ? isFr
                          ? 'Document CV'
                          : 'CV Document'
                        : isFr
                        ? 'Lettre'
                        : 'Cover Letter'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatRelativeDate(entry.updatedAt, locale)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEdit(entry)}
                    className="mt-1 block w-full text-left text-sm font-semibold text-[#0F244D] hover:text-blue-600 truncate transition-colors"
                  >
                    {entry.title}
                  </button>

                  {entry.subtitle && (
                    <p className="text-xs text-slate-500 truncate mt-0.5">{entry.subtitle}</p>
                  )}
                </div>

                {renderMoreMenu(entry)}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-blue-50">
                <button
                  type="button"
                  onClick={() => handleEdit(entry)}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                  <span>{isFr ? 'Modifier' : 'Edit'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePrint(entry)}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md border border-blue-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-blue-700 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isExportPaid(entry)
                      ? isFr
                        ? 'Imprimer'
                        : 'Print'
                      : `${SINGLE_EXPORT_PRICE_FCFA} F`}
                  </span>
                </button>

                {renderDownloadButton(entry)}
              </div>
            </div>
          </article>
        ))}
      </div>
    );
  };

  const renderCvTemplateCard = (preset: ProfessionTemplatePreset) => {
    const locked = isProfessionTemplateLocked(preset.id, resolvedTier);
    const isFree = isProfessionTemplateFree(preset.id);
    const title = isFr ? preset.nameFr : preset.name;
    const role = isFr ? preset.requirementsSummaryFr : preset.requirementsSummary;

    return (
      <article
        key={preset.id}
        className="bg-white border border-blue-100 rounded-xl p-3.5 flex items-start gap-3.5 hover:border-blue-300 hover:shadow-[0_10px_24px_-14px_rgba(15,36,77,0.16)] transition-all"
      >
        <button
          type="button"
          onClick={() => {
            if (locked) onRequestUnlock(title);
            else onUseCvTemplate(preset);
          }}
          aria-label={title}
          className="relative shrink-0"
        >
          <div className={locked ? 'opacity-80' : ''}>
            <ProfessionMiniPreview layout={preset.layout} accent={preset.accent} size="sm" />
          </div>
          {locked && (
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-[#0B2351]/25 rounded-[3px] flex items-center justify-center"
            >
              <span className="w-6 h-6 rounded-full bg-[#0B2351]/90 text-white flex items-center justify-center shadow-sm">
                <Lock className="w-3 h-3" />
              </span>
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-500 truncate">
                {getProfessionCategoryLabel(preset.category)}
              </span>
              <span
                className={`font-semibold shrink-0 ${
                  isFree
                    ? 'text-blue-600'
                    : locked
                    ? 'text-slate-400'
                    : 'text-emerald-600'
                }`}
              >
                {isFree
                  ? isFr
                    ? 'Gratuit'
                    : 'Free'
                  : locked
                  ? isFr
                    ? 'Verrouillé'
                    : 'Locked'
                  : isFr
                  ? 'Débloqué'
                  : 'Unlocked'}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[#0F244D] truncate mt-0.5">{title}</h3>
            <p className="text-xs text-slate-500 truncate mt-0.5">{role}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (locked) onRequestUnlock(title);
              else onUseCvTemplate(preset);
            }}
            className={`w-full py-1.5 px-3 rounded-md text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
              locked
                ? 'border border-blue-200 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-50'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {locked ? <Lock className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
            <span>
              {locked
                ? isFr
                  ? 'Déverrouiller'
                  : 'Unlock'
                : isFr
                ? 'Utiliser ce modèle'
                : 'Use CV template'}
            </span>
          </button>
        </div>
      </article>
    );
  };

  const renderLetterTemplateCard = (tpl: CoverLetterTemplateMeta) => {
    const locked = isCoverLetterTemplateLocked(tpl.id, resolvedTier);
    const isFree = isCoverLetterTemplateFree(tpl.id);
    const title = isFr ? tpl.nameFr : tpl.name;
    const summary = isFr ? tpl.summaryFr : tpl.summary;

    return (
      <article
        key={tpl.id}
        className="bg-white border border-blue-100 rounded-xl p-3.5 flex items-start gap-3.5 hover:border-blue-300 hover:shadow-[0_10px_24px_-14px_rgba(15,36,77,0.16)] transition-all"
      >
        <button
          type="button"
          onClick={() => {
            if (locked) onRequestUnlock(title);
            else onUseLetterTemplate(tpl.id);
          }}
          aria-label={title}
          className="relative shrink-0"
        >
          <div className={locked ? 'opacity-80' : ''}>
            <CoverLetterMiniPoster id={tpl.id} accentId={tpl.defaultAccent} />
          </div>
          {locked && (
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-[#0B2351]/25 rounded-[3px] flex items-center justify-center"
            >
              <span className="w-6 h-6 rounded-full bg-[#0B2351]/90 text-white flex items-center justify-center shadow-sm">
                <Lock className="w-3 h-3" />
              </span>
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-500 truncate">
                {getLetterCategoryLabel(tpl.category)}
              </span>
              <span
                className={`font-semibold shrink-0 ${
                  isFree
                    ? 'text-blue-600'
                    : locked
                    ? 'text-slate-400'
                    : 'text-emerald-600'
                }`}
              >
                {isFree
                  ? isFr
                    ? 'Gratuit'
                    : 'Free'
                  : locked
                  ? isFr
                    ? 'Verrouillé'
                    : 'Locked'
                  : isFr
                  ? 'Débloqué'
                  : 'Unlocked'}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[#0F244D] truncate mt-0.5">{title}</h3>
            <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{summary}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (locked) onRequestUnlock(title);
              else onUseLetterTemplate(tpl.id);
            }}
            className={`w-full py-1.5 px-3 rounded-md text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
              locked
                ? 'border border-blue-200 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-50'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {locked ? <Lock className="w-3 h-3" /> : <Mail className="w-3 h-3" />}
            <span>
              {locked
                ? isFr
                  ? 'Déverrouiller'
                  : 'Unlock'
                : isFr
                ? 'Utiliser ce modèle'
                : 'Use letter template'}
            </span>
          </button>
        </div>
      </article>
    );
  };

  const showCvDocs = filter === 'all' || filter === 'cv-docs';
  const showCvTemplates = filter === 'all' || filter === 'cv-templates';
  const showLetterDocs = filter === 'all' || filter === 'letter-docs';
  const showLetterTemplates = filter === 'all' || filter === 'letter-templates';
  const showTrackedJobs =
    filter === 'tracked-jobs' || (filter === 'all' && trackedJobs.length > 0);

  const visibleCvTemplates =
    filter === 'all' && !q ? cvTemplates.slice(0, 6) : cvTemplates;
  const visibleLetterTemplates =
    filter === 'all' && !q ? letterTemplates.slice(0, 6) : letterTemplates;

  const nothingMatchesSearch =
    Boolean(q) &&
    (!showCvDocs || cvEntries.length === 0) &&
    (!showCvTemplates ||
      (cvTemplates.length === 0 && filteredExtractedTemplates.length === 0)) &&
    (!showLetterDocs || letterEntries.length === 0) &&
    (!showLetterTemplates || letterTemplates.length === 0) &&
    (!showTrackedJobs || filteredTrackedJobs.length === 0);

  return (
    <div
      onClick={() => {
        if (openMenu) setOpenMenu(null);
      }}
      className="space-y-6"
    >
      {/* Clean Page Header & Command Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#0F244D]">
            {s.myLibrary}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
            {isFr
              ? `${documents.length} CV · ${letters.length} lettres · ${trackedJobs.length} candidatures · ${totalCvTemplatesCount + COVER_LETTER_TEMPLATES.length} modèles`
              : `${documents.length} CVs · ${letters.length} Cover Letters · ${trackedJobs.length} Tracked Jobs · ${totalCvTemplatesCount + COVER_LETTER_TEMPLATES.length} Templates`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCreateCv}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm shadow-blue-600/20 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? 'Nouveau CV' : 'New CV'}</span>
          </button>

          <button
            type="button"
            onClick={onCreateLetter}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50/60 text-blue-700 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Mail className="w-4 h-4 text-blue-600" />
            <span>{isFr ? 'Nouvelle lettre' : 'New Letter'}</span>
          </button>

          {onImportCVFile && (
            <>
              <input
                id="library-cv-upload"
                type="file"
                accept={DOCUMENT_UPLOAD_ACCEPT}
                disabled={importingDocument}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportCVFile(f);
                  e.target.value = '';
                }}
                className="sr-only"
              />
              <label
                htmlFor="library-cv-upload"
                className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50/60 text-[#0F244D] text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  importingDocument ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                {importingDocument ? (
                  <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 text-blue-600" />
                )}
                <span>
                  {importingDocument
                    ? isFr
                      ? 'Lecture...'
                      : 'Reading...'
                    : isFr
                    ? 'Importer CV'
                    : 'Upload CV'}
                </span>
              </label>
            </>
          )}
        </div>
      </div>

      {/* Connected Document & Career Tools Quick Bar */}
      {(onOpenDocEditor || onOpenConverter || onOpenCareerSuite) && (
        <div className="bg-white border border-blue-100 rounded-xl p-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5 mr-1">
            {isFr ? 'Outils rapides' : 'Quick tools'}
          </span>

          {onOpenDocEditor && (
            <button
              type="button"
              onClick={onOpenDocEditor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EEF4FF] hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FileEdit className="w-3.5 h-3.5" />
              <span>{isFr ? 'Éditeur Word & PDF' : 'Word & PDF Editor'}</span>
            </button>
          )}

          {onOpenConverter && (
            <button
              type="button"
              onClick={() => onOpenConverter('pdf-to-word')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-100 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
              <span>{isFr ? 'Convertisseur PDF / Word' : 'PDF & Word Converter'}</span>
            </button>
          )}

          {onOpenCareerSuite && (
            <>
              <button
                type="button"
                onClick={() => onOpenCareerSuite('job-tracker')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-100 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <LayoutList className="w-3.5 h-3.5 text-blue-600" />
                <span>
                  {isFr
                    ? `Suivi candidatures (${trackedJobs.length})`
                    : `Job Tracker (${trackedJobs.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenCareerSuite('job-search')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-100 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Recherche d’emploi' : 'Job Search'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenCareerSuite('remote-job')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-100 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Remote' : 'Remote Jobs'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenCareerSuite('career-test')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-100 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Fingerprint className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Test de carrière' : 'Career Test'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenCareerSuite('interview-prep')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-100 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Prépa entretien' : 'Interview Prep'}</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Unified Blue & White Classification Tabs + Search Bar */}
      <div className="bg-white border border-blue-100 rounded-xl p-2.5 sm:p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F5FF] border border-blue-100/80 overflow-x-auto max-w-full">
          {(
            [
              {
                id: 'all',
                label: isFr ? 'Tout' : 'All',
              },
              {
                id: 'cv-docs',
                label: isFr
                  ? `Documents CV (${documents.length})`
                  : `CV Documents (${documents.length})`,
              },
              {
                id: 'letter-docs',
                label: isFr
                  ? `Lettres (${letters.length})`
                  : `Cover Letters (${letters.length})`,
              },
              {
                id: 'tracked-jobs',
                label: isFr
                  ? `Candidatures (${trackedJobs.length})`
                  : `Tracked Jobs (${trackedJobs.length})`,
              },
              {
                id: 'cv-templates',
                label: isFr
                  ? `Modèles CV (${totalCvTemplatesCount})`
                  : `CV Templates (${totalCvTemplatesCount})`,
              },
              {
                id: 'letter-templates',
                label: isFr
                  ? `Modèles Lettres (${COVER_LETTER_TEMPLATES.length})`
                  : `Letter Templates (${COVER_LETTER_TEMPLATES.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isFr ? 'Rechercher documents ou modèles...' : 'Search documents or templates...'
              }
              className="w-full bg-[#F8FAFF] border border-blue-100 rounded-lg pl-8 pr-7 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isFr ? 'Effacer la recherche' : 'Clear search'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {(showCvDocs || showLetterDocs) && (
            <div className="inline-flex border border-blue-100 rounded-lg overflow-hidden bg-[#F8FAFF] shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label={isFr ? 'Vue grille' : 'Grid view'}
                className={`w-8 h-8 flex items-center justify-center transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:text-blue-700'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label={isFr ? 'Vue liste' : 'List view'}
                className={`w-8 h-8 flex items-center justify-center transition-colors ${
                  viewMode === 'list'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:text-blue-700'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Global Search Empty State */}
      {nothingMatchesSearch ? (
        <div className="bg-white border border-blue-100 rounded-xl py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3.5">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h2 className="font-serif text-base font-semibold text-[#0F244D]">
            {isFr ? 'Aucun résultat trouvé' : 'No matching items found'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {isFr
              ? 'Essayez un autre mot-clé ou réinitialisez votre recherche.'
              : 'Try a different keyword or clear the search filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilter('all');
            }}
            className="mt-4 px-4 py-2 rounded-md border border-blue-200 bg-white text-xs font-medium text-blue-700 hover:bg-blue-50"
          >
            {isFr ? 'Effacer la recherche' : 'Clear search'}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* ========================================================== */}
          {/* GROUP 1: CV (CV Documents + CV Templates)                   */}
          {/* ========================================================== */}
          {(showCvDocs || showCvTemplates) && (
            <div className="space-y-6">
              {/* 1A. CV DOCUMENTS */}
              {showCvDocs && (!q || cvEntries.length > 0 || filter === 'cv-docs') && (
                <section aria-labelledby="lib-cv-docs-heading" className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-100">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </span>
                      <div>
                        <h2
                          id="lib-cv-docs-heading"
                          className="text-sm sm:text-base font-semibold text-[#0F244D]"
                        >
                          {isFr ? 'Documents CV' : 'CV Documents'}
                          <span className="ml-2 text-xs font-mono font-normal text-slate-400">
                            ({cvEntries.length})
                          </span>
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          {isFr
                            ? 'Vos CV enregistrés, prêts à modifier, imprimer ou exporter.'
                            : 'Your saved CVs, ready to edit, print, or export as PDF & Word.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onCreateCv}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Créer un CV' : 'New CV'}</span>
                    </button>
                  </div>

                  {renderDocumentCollection(cvEntries, 'cv')}
                </section>
              )}

              {/* 1B. CV TEMPLATES */}
              {showCvTemplates &&
                (!q ||
                  cvTemplates.length > 0 ||
                  filteredExtractedTemplates.length > 0 ||
                  filter === 'cv-templates') && (
                  <section aria-labelledby="lib-cv-templates-heading" className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-100">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#EBF2FF] text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
                          <LayoutGrid className="w-4 h-4" />
                        </span>
                        <div>
                          <h2
                            id="lib-cv-templates-heading"
                            className="text-sm sm:text-base font-semibold text-[#0F244D]"
                          >
                            {isFr ? 'Modèles CV' : 'CV Templates'}
                            <span className="ml-2 text-xs font-mono font-normal text-slate-400">
                              ({cvTemplates.length + filteredExtractedTemplates.length})
                            </span>
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            {isFr
                              ? 'Modèles métiers et modèles extraits dédiés aux CV.'
                              : 'Profession CV templates and extracted reusable CV layouts.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {filter === 'all' && !q && cvTemplates.length > 6 && (
                          <button
                            type="button"
                            onClick={() => setFilter('cv-templates')}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap"
                          >
                            <span>
                              {isFr
                                ? `Voir tout (${totalCvTemplatesCount})`
                                : `See all (${totalCvTemplatesCount})`}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenTemplatesTab('professions')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700 whitespace-nowrap"
                        >
                          <span>{isFr ? 'Catalogue CV' : 'Open CV gallery'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Extracted CV Templates (if any) */}
                    {filteredExtractedTemplates.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-blue-600" />
                          <span>
                            {isFr
                              ? `Modèles CV extraits (${filteredExtractedTemplates.length})`
                              : `Extracted CV Templates (${filteredExtractedTemplates.length})`}
                          </span>
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                          {filteredExtractedTemplates.map((ext) => {
                            const isOwner = isExtractedTemplateFreeForUser(
                              ext,
                              currentUserId,
                              ownedTemplateIds
                            );
                            const locked = isExtractedTemplateLocked(
                              ext,
                              resolvedTier,
                              currentUserId,
                              ownedTemplateIds
                            );
                            return (
                              <div
                                key={ext.id}
                                className={`bg-white border rounded-xl p-3.5 flex items-center justify-between gap-3 ${
                                  locked ? 'border-slate-200' : 'border-blue-100'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm font-semibold text-[#0F244D] truncate">
                                      {ext.name}
                                    </span>
                                    {locked && (
                                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    {locked
                                      ? isFr
                                        ? `Verrouillé · ${ext.createdById || 'Partagé'}`
                                        : `Locked · ${ext.createdById || 'Shared'}`
                                      : isOwner
                                      ? isFr
                                        ? 'À vous · Gratuit'
                                        : 'Yours · Free'
                                      : ext.createdById
                                      ? isFr
                                        ? `Déverrouillé · ${ext.createdById}`
                                        : `Unlocked · ${ext.createdById}`
                                      : isFr
                                      ? 'Modèle extrait personnalisé'
                                      : 'Custom extracted CV layout'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    locked
                                      ? onRequestUnlock(ext.name)
                                      : onApplyExtractedTemplate(ext.id)
                                  }
                                  className={`px-3 py-1.5 rounded-md text-xs font-semibold shrink-0 transition-colors inline-flex items-center gap-1 ${
                                    locked
                                      ? 'border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D]'
                                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                                  }`}
                                >
                                  {locked ? (
                                    <>
                                      <Lock className="w-3 h-3" />
                                      <span>{isFr ? 'Déverrouiller' : 'Unlock'}</span>
                                    </>
                                  ) : (
                                    <span>{isFr ? 'Appliquer' : 'Apply'}</span>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Profession CV Templates Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {visibleCvTemplates.map(renderCvTemplateCard)}
                    </div>
                  </section>
                )}
            </div>
          )}

          {/* ========================================================== */}
          {/* GROUP 2: COVER LETTERS (Documents + Templates)              */}
          {/* ========================================================== */}
          {(showLetterDocs || showLetterTemplates) && (
            <div className="space-y-6">
              {/* 2A. COVER LETTER DOCUMENTS */}
              {showLetterDocs && (!q || letterEntries.length > 0 || filter === 'letter-docs') && (
                <section aria-labelledby="lib-letter-docs-heading" className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-100">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[#0B2351] text-white flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </span>
                      <div>
                        <h2
                          id="lib-letter-docs-heading"
                          className="text-sm sm:text-base font-semibold text-[#0F244D]"
                        >
                          {isFr ? 'Documents Lettres de motivation' : 'Cover Letter Documents'}
                          <span className="ml-2 text-xs font-mono font-normal text-slate-400">
                            ({letterEntries.length})
                          </span>
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          {isFr
                            ? 'Vos lettres de motivation enregistrées, prêtes à modifier, imprimer ou exporter.'
                            : 'Your saved cover letters, ready to edit, print, or export as PDF & Word.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onCreateLetter}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Nouvelle lettre' : 'New Cover Letter'}</span>
                    </button>
                  </div>

                  {renderDocumentCollection(letterEntries, 'letter')}
                </section>
              )}

              {/* 2B. COVER LETTER TEMPLATES */}
              {showLetterTemplates &&
                (!q || letterTemplates.length > 0 || filter === 'letter-templates') && (
                  <section aria-labelledby="lib-letter-templates-heading" className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-100">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-[#EBF2FF] text-[#0B2351] border border-blue-200 flex items-center justify-center shrink-0">
                          <Mail className="w-4 h-4" />
                        </span>
                        <div>
                          <h2
                            id="lib-letter-templates-heading"
                            className="text-sm sm:text-base font-semibold text-[#0F244D]"
                          >
                            {isFr ? 'Modèles de lettres de motivation' : 'Cover Letter Templates'}
                            <span className="ml-2 text-xs font-mono font-normal text-slate-400">
                              ({letterTemplates.length})
                            </span>
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            {isFr
                              ? `${COVER_LETTER_TEMPLATES.length} mises en page dédiées aux lettres de motivation.`
                              : `${COVER_LETTER_TEMPLATES.length} dedicated letterhead templates crafted for cover letters.`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {filter === 'all' && !q && letterTemplates.length > 6 && (
                          <button
                            type="button"
                            onClick={() => setFilter('letter-templates')}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap"
                          >
                            <span>
                              {isFr
                                ? `Voir tout (${COVER_LETTER_TEMPLATES.length})`
                                : `See all (${COVER_LETTER_TEMPLATES.length})`}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenTemplatesTab('cover-letters')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700 whitespace-nowrap"
                        >
                          <span>{isFr ? 'Catalogue lettres' : 'Open letter gallery'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Extracted Cover Letter Templates (if any) */}
                    {filteredExtractedLetterTemplates.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-blue-600" />
                          <span>
                            {isFr
                              ? `Modèles de lettre extraits (${filteredExtractedLetterTemplates.length})`
                              : `Extracted Cover Letter Templates (${filteredExtractedLetterTemplates.length})`}
                          </span>
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                          {filteredExtractedLetterTemplates.map((ext) => {
                            const isOwner = isExtractedTemplateFreeForUser(
                              ext,
                              currentUserId,
                              ownedTemplateIds
                            );
                            const locked = isExtractedTemplateLocked(
                              ext,
                              resolvedTier,
                              currentUserId,
                              ownedTemplateIds
                            );
                            return (
                              <div
                                key={ext.id}
                                className={`bg-white border rounded-xl p-3.5 flex items-center justify-between gap-3 ${
                                  locked ? 'border-slate-200' : 'border-blue-100'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm font-semibold text-[#0F244D] truncate">
                                      {ext.name}
                                    </span>
                                    {locked && (
                                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    {locked
                                      ? isFr
                                        ? `Verrouillé · ${ext.createdById || 'Partagé'}`
                                        : `Locked · ${ext.createdById || 'Shared'}`
                                      : isOwner
                                      ? isFr
                                        ? 'À vous · Gratuit'
                                        : 'Yours · Free'
                                      : ext.createdById
                                      ? isFr
                                        ? `Déverrouillé · ${ext.createdById}`
                                        : `Unlocked · ${ext.createdById}`
                                      : isFr
                                      ? 'Modèle de lettre extrait'
                                      : 'Custom extracted letter layout'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    locked
                                      ? onRequestUnlock(ext.name)
                                      : onApplyExtractedTemplate(ext.id)
                                  }
                                  className={`px-3 py-1.5 rounded-md text-xs font-semibold shrink-0 transition-colors inline-flex items-center gap-1 ${
                                    locked
                                      ? 'border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D]'
                                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                                  }`}
                                >
                                  {locked ? (
                                    <>
                                      <Lock className="w-3 h-3" />
                                      <span>{isFr ? 'Déverrouiller' : 'Unlock'}</span>
                                    </>
                                  ) : (
                                    <span>{isFr ? 'Utiliser' : 'Use'}</span>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {visibleLetterTemplates.map(renderLetterTemplateCard)}
                    </div>
                  </section>
                )}
            </div>
          )}
          {/* ========================================================== */}
          {/* GROUP 3: TRACKED JOB APPLICATIONS                          */}
          {/* ========================================================== */}
          {showTrackedJobs && (
            <section aria-labelledby="lib-tracked-jobs-heading" className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-100">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#EEF4FF] text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
                    <LayoutList className="w-4 h-4" />
                  </span>
                  <div>
                    <h2
                      id="lib-tracked-jobs-heading"
                      className="text-sm sm:text-base font-semibold text-[#0F244D]"
                    >
                      {isFr ? 'Candidatures suivies' : 'Tracked Job Applications'}
                      <span className="ml-2 text-xs font-mono font-normal text-slate-400">
                        ({filteredTrackedJobs.length})
                      </span>
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {isFr
                        ? 'Postes enregistrés depuis Recherche d’emploi, Remote ou ajoutés manuellement.'
                        : 'Saved roles from Job Search, Remote Jobs, or added manually to your pipeline.'}
                    </p>
                  </div>
                </div>

                {onOpenCareerSuite && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenCareerSuite('job-search')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap"
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Trouver des offres' : 'Find jobs'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCareerSuite('job-tracker')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F244D] hover:text-blue-700 whitespace-nowrap"
                    >
                      <span>{isFr ? 'Ouvrir le tableau' : 'Open full tracker'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {filteredTrackedJobs.length === 0 ? (
                <div className="bg-white border border-blue-100 rounded-xl py-10 px-6 text-center">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-[#0F244D]">
                    {isFr ? 'Aucune candidature suivie pour le moment' : 'No tracked applications yet'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    {isFr
                      ? 'Explorez des offres en direct ou ajoutez une candidature pour suivre chaque étape ici.'
                      : 'Search live openings or add a role manually to keep all your applications organized.'}
                  </p>
                  {onOpenCareerSuite && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCareerSuite('job-search')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                      >
                        <Briefcase className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Recherche d’emploi' : 'Search jobs'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCareerSuite('job-tracker')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-semibold transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Ajouter un poste' : 'Add role'}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTrackedJobs.map((job) => {
                    const href = safeExternalUrl(job.url);
                    return (
                      <article
                        key={job.id}
                        className="bg-white border border-blue-100 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-blue-300 transition-colors"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-blue-700">
                              {stageLabel(job.stage)}
                            </span>
                            <span className="font-mono text-slate-400">
                              {formatRelativeDate(job.updatedAt, locale)}
                            </span>
                          </div>
                          <h3 className="mt-1 text-sm font-bold text-[#0F244D] truncate">
                            {job.role}
                          </h3>
                          <p className="text-xs font-medium text-slate-600 truncate mt-0.5">
                            {[job.company, job.location].filter(Boolean).join(' · ')}
                          </p>
                          {job.salary && (
                            <p className="text-[11px] font-mono text-slate-500 mt-1 truncate">
                              {job.salary}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-blue-50">
                          {onOpenCareerSuite && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenCareerSuite('job-tracker')}
                                className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                              >
                                {isFr ? 'Gérer' : 'Manage'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenCareerSuite('interview-prep')}
                                className="px-2.5 py-1.5 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-semibold transition-colors"
                              >
                                {isFr ? 'Entretien' : 'Prep interview'}
                              </button>
                            </>
                          )}
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-700"
                            >
                              <span>{isFr ? 'Offre' : 'Listing'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
