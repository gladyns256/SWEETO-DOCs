import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  Eye,
  FilePenLine,
  FileText,
  FolderOpen,
  Home,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MoreVertical,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { DOCUMENT_UPLOAD_ACCEPT } from '../utils/fileUpload';
import { STRINGS } from '../data/i18n';
import { getFullName, TEMPLATE_CATALOG } from '../data/presets';
import { COVER_LETTER_TEMPLATES } from '../data/coverLetterTemplates';
import {
  ALL_PROFESSION_TEMPLATES,
  ProfessionTemplatePreset,
} from '../data/professionTemplates';
import {
  BuiltInTemplateId,
  CoverLetterDocument,
  CoverLetterTemplateId,
  CVAccentId,
  CVDocument,
  ExtractedTemplateConfig,
  ProfileDefaults,
  StudioView,
  UILocale,
} from '../types/cv';
import { exportDocumentAsJSON, formatRelativeDate } from '../utils/cvExport';
import { CoverLetterPreview } from './CoverLetterPreview';
import { CVDocumentPreview } from './CVDocumentPreview';
import { MyLibraryView } from './MyLibraryView';
import {
  FREE_UPLOAD_LIMIT,
  PRO_DAILY_UPLOAD_LIMIT,
  PRO_MONTHLY_EXTRACT_LIMIT,
  UserPlanTier,
} from '../data/templateAccess';
import { TrackedJobApplication } from '../utils/jobTrackerStorage';
import { CareerSuiteTabId } from './CareerSuiteModal';
import { ConverterToolId } from './DocumentConverterModal';
import { TemplateShelfTab, TemplatesHubView, UnlockModalReason } from './TemplatesHubView';

interface WorkspaceHubProps {
  activeTab: 'library' | 'templates' | 'documents' | 'letters';
  templatesInitialTab?: TemplateShelfTab;
  locale: UILocale;
  planTier?: UserPlanTier;
  proUnlocked: boolean;
  profileDefaults: ProfileDefaults;
  documents: CVDocument[];
  letters: CoverLetterDocument[];
  extractedTemplates: ExtractedTemplateConfig[];
  currentUserId?: string;
  ownedTemplateIds?: Set<string>;
  uploadCount?: number;
  dailyUploadCount?: number;
  monthlyExtractCount?: number;
  paidExportIds?: string[];
  onNavigateTab: (tab: StudioView) => void;
  onOpenTemplatesTab?: (tab: TemplateShelfTab) => void;
  onOpenDocument: (id: string) => void;
  onPreviewDocument: (id: string) => void;
  onPrintDocument: (doc: CVDocument) => void;
  onCreateDocument: () => void;
  onDuplicateDocument: (id: string) => void;
  onDeleteDocument: (id: string) => void;
  onExportDocumentJson?: (doc: CVDocument) => void;
  importingDocument?: boolean;
  importingLetter?: boolean;
  onImportCVFile: (file: File) => void;
  onImportLetterFile?: (file: File) => void;
  onOpenTemplateExtractor: (mode?: 'cv' | 'letter') => void;
  onOpenAIDraft?: (kind: 'cv' | 'letter') => void;
  onCreateFromProfession: (preset: ProfessionTemplatePreset) => void;
  onApplyProfessionStyle: (preset: ProfessionTemplatePreset) => void;
  onStartWithLayout: (templateId: BuiltInTemplateId, accent: CVAccentId) => void;
  onCreateLetterFromTemplate: (templateId: CoverLetterTemplateId) => void;
  onApplyExtractedTemplate: (templateId: `extracted_${string}`) => void;
  onRequestUnlock: (templateName?: string, reason?: UnlockModalReason) => void;
  onToggleProLock: () => void;
  onOpenLetter: (id: string) => void;
  onPreviewLetter: (id: string) => void;
  onPrintLetter: (letter: CoverLetterDocument) => void;
  onPaidExport?: (
    target: { kind: 'cv'; doc: CVDocument } | { kind: 'letter'; letter: CoverLetterDocument },
    format: 'pdf' | 'word' | 'markdown' | 'json'
  ) => void;
  onCreateLetter: () => void;
  onDuplicateLetter: (id: string) => void;
  onDeleteLetter: (id: string) => void;
  trackedJobs?: TrackedJobApplication[];
  onOpenDocEditor?: () => void;
  onOpenConverter?: (tool?: ConverterToolId) => void;
  onOpenCareerSuite?: (tab: CareerSuiteTabId) => void;
  onNotify?: (message: string) => void;
}

/**
 * Responsive A4 paper thumbnail stage that scales a 794px-wide CV or Cover Letter
 * to fill 100% of its card frame cleanly at any viewport width.
 */
const ScaledPaperStage: React.FC<{
  children: React.ReactNode;
  fallbackWidth?: number;
}> = ({ children, fallbackWidth = 320 }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(fallbackWidth);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const measure = () => {
      const next = el.clientWidth;
      if (next > 40) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scale = width / 794;

  return (
    <div
      ref={hostRef}
      className="relative w-full aspect-[794/1123] overflow-hidden bg-white"
    >
      <div
        style={{
          width: 794,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="pointer-events-none select-none"
      >
        {children}
      </div>
    </div>
  );
};

export const WorkspaceHub: React.FC<WorkspaceHubProps> = ({
  activeTab,
  templatesInitialTab = 'professions',
  locale,
  planTier,
  proUnlocked,
  profileDefaults,
  documents,
  letters,
  extractedTemplates,
  currentUserId,
  ownedTemplateIds,
  uploadCount = 0,
  dailyUploadCount = 0,
  monthlyExtractCount = 0,
  paidExportIds = [],
  onNavigateTab,
  onOpenTemplatesTab,
  onOpenDocument,
  onPreviewDocument,
  onPrintDocument,
  onCreateDocument,
  onDuplicateDocument,
  onDeleteDocument,
  onExportDocumentJson,
  importingDocument = false,
  importingLetter = false,
  onImportCVFile,
  onImportLetterFile,
  onOpenTemplateExtractor,
  onOpenAIDraft,
  onCreateFromProfession,
  onApplyProfessionStyle,
  onStartWithLayout,
  onCreateLetterFromTemplate,
  onApplyExtractedTemplate,
  onRequestUnlock,
  onToggleProLock,
  onOpenLetter,
  onPreviewLetter,
  onPrintLetter,
  onPaidExport,
  onCreateLetter,
  onDuplicateLetter,
  onDeleteLetter,
  trackedJobs = [],
  onOpenDocEditor,
  onOpenConverter,
  onOpenCareerSuite,
  onNotify,
}) => {
  const s = STRINGS[locale];
  const isFr = locale === 'fr';
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [openCardMenu, setOpenCardMenu] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const goToTemplatesTab = (tab: TemplateShelfTab) => {
    if (onOpenTemplatesTab) {
      onOpenTemplatesTab(tab);
    } else {
      onNavigateTab('templates');
    }
  };

  const getTemplateLabel = (templateId: string) => {
    const builtIn = TEMPLATE_CATALOG.find((t) => t.id === templateId);
    if (builtIn) return builtIn.name;
    const coverTpl = COVER_LETTER_TEMPLATES.find((t) => t.id === templateId);
    if (coverTpl) return isFr ? coverTpl.nameFr : coverTpl.name;
    if (templateId.startsWith('extracted_')) return isFr ? 'Modèle extrait' : 'Extracted';
    return templateId;
  };

  const renderCvCard = (doc: CVDocument) => {
    const title = doc.title || getFullName(doc) || s.untitledCv;
    const menuKey = `cv_${doc.id}`;
    const tplLabel = getTemplateLabel(doc.templateId);

    return (
      <article
        key={doc.id}
        className="group relative flex flex-col rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_38px_-20px_rgba(7,23,56,0.16)] hover:shadow-[0_28px_60px_-20px_rgba(18,69,181,0.26)] hover:border-blue-300 hover:-translate-y-1.5 transition-all duration-400 sweeto-ease"
      >
        {/* Generous Full-Scale A4 Document Stage */}
        <div className="relative p-3.5 sm:p-4 bg-gradient-to-b from-[#EFF4FC] to-[#E6EEF9] rounded-t-3xl border-b border-slate-200/70">
          <div className="relative rounded-xl overflow-hidden bg-white shadow-[0_14px_30px_-10px_rgba(7,23,56,0.22)] ring-1 ring-[#071738]/10 transition-transform duration-500 sweeto-ease group-hover:scale-[1.015]">
            <button
              type="button"
              onClick={() => onOpenDocument(doc.id)}
              aria-label={`${isFr ? 'Ouvrir' : 'Open'} ${title}`}
              className="block w-full text-left focus:outline-none"
            >
              <ScaledPaperStage>
                <CVDocumentPreview
                  doc={doc}
                  locale={locale}
                  extractedTemplates={extractedTemplates}
                />
              </ScaledPaperStage>

              {/* Silky Hover Action Overlay */}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#06132E]/90 via-[#06132E]/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4 px-3">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#071738] text-xs font-extrabold shadow-lg translate-y-2 group-hover:translate-y-0 transition-transform duration-300 sweeto-ease">
                  <FilePenLine className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isFr ? 'Ouvrir l’éditeur' : 'Open editor'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
                </span>
              </div>
            </button>

            {/* Quick Preview Pill on Hover */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewDocument(doc.id);
              }}
              aria-label={isFr ? 'Aperçu rapide' : 'Quick preview'}
              title={s.preview}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#071738]/80 hover:bg-blue-600 text-white backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Card Footer Metadata + Options */}
        <div className="relative px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenDocument(doc.id)}
            className="min-w-0 flex-1 text-left"
          >
            <div className="text-sm sm:text-[15px] font-extrabold text-[#071738] group-hover:text-blue-700 transition-colors truncate">
              {title}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px] truncate max-w-[120px]">
                {tplLabel}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="truncate font-medium">
                {formatRelativeDate(doc.updatedAt, locale)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenCardMenu(openCardMenu === menuKey ? null : menuKey);
            }}
            aria-label={isFr ? 'Options du document' : 'Document options'}
            className="w-9 h-9 rounded-full border border-slate-200/90 bg-slate-50/70 hover:bg-blue-50 hover:border-blue-300 text-slate-600 hover:text-blue-700 flex items-center justify-center transition-colors shrink-0"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {openCardMenu === menuKey && (
            <div className="animate-sweeto-dropdown absolute right-4 bottom-14 z-30 w-48 bg-white border border-slate-200/90 rounded-2xl shadow-[0_20px_48px_-14px_rgba(7,23,56,0.28)] py-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  onOpenDocument(doc.id);
                  setOpenCardMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
              >
                <FilePenLine className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Modifier' : 'Edit'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onPreviewDocument(doc.id);
                  setOpenCardMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 font-medium text-slate-700"
              >
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                <span>{s.preview}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDuplicateDocument(doc.id);
                  setOpenCardMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 font-medium text-slate-700"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>{s.duplicate}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onExportDocumentJson) onExportDocumentJson(doc);
                  else exportDocumentAsJSON(doc);
                  setOpenCardMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 font-medium text-slate-700"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>JSON</span>
              </button>
              {documents.length > 1 && (
                <div className="my-1 border-t border-slate-100 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteDocument(doc.id);
                      setOpenCardMenu(null);
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-rose-50 flex items-center gap-2.5 font-semibold text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{s.delete}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </article>
    );
  };

  const renderLetterCard = (letter: CoverLetterDocument) => {
    const title = letter.title || s.untitledLetter;
    const menuKey = `ltr_${letter.id}`;
    const tplLabel = getTemplateLabel(letter.templateId);

    return (
      <article
        key={letter.id}
        className="group relative flex flex-col rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_38px_-20px_rgba(7,23,56,0.16)] hover:shadow-[0_28px_60px_-20px_rgba(18,69,181,0.26)] hover:border-blue-300 hover:-translate-y-1.5 transition-all duration-400 sweeto-ease"
      >
        {/* Generous Full-Scale A4 Letter Stage */}
        <div className="relative p-3.5 sm:p-4 bg-gradient-to-b from-[#EFF4FC] to-[#E6EEF9] rounded-t-3xl border-b border-slate-200/70">
          <div className="relative rounded-xl overflow-hidden bg-white shadow-[0_14px_30px_-10px_rgba(7,23,56,0.22)] ring-1 ring-[#071738]/10 transition-transform duration-500 sweeto-ease group-hover:scale-[1.015]">
            <button
              type="button"
              onClick={() => onOpenLetter(letter.id)}
              aria-label={`${isFr ? 'Ouvrir' : 'Open'} ${title}`}
              className="block w-full text-left focus:outline-none"
            >
              <ScaledPaperStage>
                <CoverLetterPreview
                  letter={letter}
                  locale={locale}
                  extractedTemplates={extractedTemplates}
                />
              </ScaledPaperStage>

              {/* Silky Hover Action Overlay */}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#06132E]/90 via-[#06132E]/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4 px-3">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#071738] text-xs font-extrabold shadow-lg translate-y-2 group-hover:translate-y-0 transition-transform duration-300 sweeto-ease">
                  <FilePenLine className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isFr ? 'Ouvrir la lettre' : 'Open letter'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
                </span>
              </div>
            </button>

            {/* Quick Preview Pill on Hover */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewLetter(letter.id);
              }}
              aria-label={isFr ? 'Aperçu rapide' : 'Quick preview'}
              title={s.preview}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#071738]/80 hover:bg-blue-600 text-white backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Card Footer Metadata + Options */}
        <div className="relative px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenLetter(letter.id)}
            className="min-w-0 flex-1 text-left"
          >
            <div className="text-sm sm:text-[15px] font-extrabold text-[#071738] group-hover:text-blue-700 transition-colors truncate">
              {title}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px] truncate max-w-[120px]">
                {tplLabel}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="truncate font-medium">
                {formatRelativeDate(letter.updatedAt, locale)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenCardMenu(openCardMenu === menuKey ? null : menuKey);
            }}
            aria-label={isFr ? 'Options de la lettre' : 'Cover letter options'}
            className="w-9 h-9 rounded-full border border-slate-200/90 bg-slate-50/70 hover:bg-blue-50 hover:border-blue-300 text-slate-600 hover:text-blue-700 flex items-center justify-center transition-colors shrink-0"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {openCardMenu === menuKey && (
            <div className="animate-sweeto-dropdown absolute right-4 bottom-14 z-30 w-48 bg-white border border-slate-200/90 rounded-2xl shadow-[0_20px_48px_-14px_rgba(7,23,56,0.28)] py-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  onOpenLetter(letter.id);
                  setOpenCardMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
              >
                <FilePenLine className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Modifier' : 'Edit'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onPreviewLetter(letter.id);
                  setOpenCardMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 font-medium text-slate-700"
              >
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                <span>{s.preview}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDuplicateLetter(letter.id);
                  setOpenCardMenu(null);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 font-medium text-slate-700"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>{s.duplicate}</span>
              </button>
              <div className="my-1 border-t border-slate-100 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteLetter(letter.id);
                    setOpenCardMenu(null);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-rose-50 flex items-center gap-2.5 font-semibold text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{s.delete}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div
      onClick={() => {
        if (openCardMenu) setOpenCardMenu(null);
        if (quickAddOpen) setQuickAddOpen(false);
      }}
      className="min-h-[calc(100vh-3.5rem)] bg-gradient-to-b from-[#F4F8FF] via-[#F8FAFE] to-[#F3F6FC] pb-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9">
        {/* TAB: MY LIBRARY */}
        {activeTab === 'library' && (
          <MyLibraryView
            locale={locale}
            planTier={planTier}
            proUnlocked={proUnlocked}
            documents={documents}
            letters={letters}
            extractedTemplates={extractedTemplates}
            currentUserId={currentUserId}
            ownedTemplateIds={ownedTemplateIds}
            paidExportIds={paidExportIds}
            onEditCv={onOpenDocument}
            onPreviewCv={onPreviewDocument}
            onPrintCv={onPrintDocument}
            onDuplicateCv={onDuplicateDocument}
            onDeleteCv={onDeleteDocument}
            onEditLetter={onOpenLetter}
            onPreviewLetter={onPreviewLetter}
            onPrintLetter={onPrintLetter}
            onPaidExport={onPaidExport}
            onDuplicateLetter={onDuplicateLetter}
            onDeleteLetter={onDeleteLetter}
            onCreateCv={onCreateDocument}
            onCreateLetter={onCreateLetter}
            onUseCvTemplate={onCreateFromProfession}
            onUseLetterTemplate={onCreateLetterFromTemplate}
            onApplyExtractedTemplate={onApplyExtractedTemplate}
            onOpenTemplatesTab={goToTemplatesTab}
            onRequestUnlock={onRequestUnlock}
            trackedJobs={trackedJobs}
            importingDocument={importingDocument}
            onImportCVFile={onImportCVFile}
            onOpenDocEditor={onOpenDocEditor}
            onOpenConverter={onOpenConverter}
            onOpenCareerSuite={onOpenCareerSuite}
            onNotify={onNotify}
          />
        )}

        {/* TAB: UNIFIED TEMPLATES PAGE */}
        {activeTab === 'templates' && (
          <TemplatesHubView
            key={templatesInitialTab}
            locale={locale}
            planTier={planTier}
            proUnlocked={proUnlocked}
            profileDefaults={profileDefaults}
            extractedTemplates={extractedTemplates}
            currentUserId={currentUserId}
            ownedTemplateIds={ownedTemplateIds}
            hasActiveDocument={documents.length > 0}
            initialTab={templatesInitialTab}
            onCreateFromProfession={onCreateFromProfession}
            onApplyProfessionStyle={onApplyProfessionStyle}
            onStartWithLayout={onStartWithLayout}
            onCreateLetterFromTemplate={onCreateLetterFromTemplate}
            onApplyExtractedTemplate={onApplyExtractedTemplate}
            onOpenTemplateExtractor={onOpenTemplateExtractor}
            onRequestUnlock={onRequestUnlock}
            onToggleProLock={onToggleProLock}
          />
        )}

        {/* TAB 2: CVs PAGE (Bold, Spacious Gallery) */}
        {activeTab === 'documents' && (
          <div className="animate-sweeto-fade-up">
            {/* Editorial Studio Header */}
            <div className="rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_40px_-22px_rgba(7,23,56,0.14)] p-5 sm:p-7 mb-8">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div>
                  <div className="inline-flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-blue-600">
                      {isFr ? 'Atelier CV' : 'CV Studio'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 font-mono text-[11px] font-bold text-blue-700">
                      {documents.length} {documents.length > 1 ? 'CV' : 'CV'}
                    </span>
                  </div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#071738]">
                    {isFr ? 'Mes CV' : 'My CVs'}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 font-medium">
                    {isFr
                      ? 'Cliquez sur un document pour l’éditer, le prévisualiser ou créer une nouvelle version.'
                      : 'Click any resume to edit live, preview in full page, or start a fresh tailored version.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => goToTemplatesTab('professions')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-xs font-bold text-white shadow-md shadow-[#071738]/15 hover:-translate-y-0.5 transition-all duration-200 sweeto-ease whitespace-nowrap"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>
                      {isFr
                        ? `Modèles CV (${ALL_PROFESSION_TEMPLATES.length})`
                        : `CV Templates (${ALL_PROFESSION_TEMPLATES.length})`}
                    </span>
                  </button>

                  {onOpenAIDraft && (
                    <button
                      type="button"
                      onClick={() => onOpenAIDraft('cv')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-blue-50 border border-blue-200/80 hover:bg-blue-100 text-xs font-bold text-blue-700 hover:-translate-y-0.5 transition-all duration-200 sweeto-ease whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Rédiger d’une note' : 'Write from note'}</span>
                    </button>
                  )}

                  <input
                    id="hub-cv-upload"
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
                    htmlFor="hub-cv-upload"
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/50 text-xs font-bold text-[#071738] cursor-pointer transition-all duration-200 whitespace-nowrap ${
                      importingDocument ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    {importingDocument ? (
                      <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    <span>
                      {importingDocument
                        ? isFr
                          ? 'Lecture...'
                          : 'Reading...'
                        : isFr
                        ? 'Importer'
                        : 'Upload CV'}
                      {!importingDocument &&
                        (planTier === 'yearly'
                          ? ' (∞)'
                          : !proUnlocked
                          ? ` (${Math.min(uploadCount, FREE_UPLOAD_LIMIT)}/${FREE_UPLOAD_LIMIT})`
                          : ` (${Math.min(dailyUploadCount, PRO_DAILY_UPLOAD_LIMIT)}/${PRO_DAILY_UPLOAD_LIMIT})`)}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => onOpenTemplateExtractor('cv')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/50 text-xs font-bold text-blue-700 transition-all duration-200 whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{s.extractTemplate}</span>
                    <span className="sm:hidden">{isFr ? 'Extraire' : 'Extract'}</span>
                    {planTier === 'yearly' ? (
                      <span className="text-[10px] font-mono text-blue-600">∞</span>
                    ) : !proUnlocked ? (
                      <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-[9.5px] font-extrabold text-blue-700">
                        PRO
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-500">
                        {Math.min(monthlyExtractCount, PRO_MONTHLY_EXTRACT_LIMIT)}/
                        {PRO_MONTHLY_EXTRACT_LIMIT}
                      </span>
                    )}
                  </button>

                  <div className="inline-flex items-center p-1 rounded-full border border-slate-200/90 bg-slate-100/80">
                    <button
                      type="button"
                      onClick={() => setLayoutMode('grid')}
                      aria-label={isFr ? 'Vue grille' : 'Grid view'}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                        layoutMode === 'grid'
                          ? 'bg-[#071738] text-white shadow-xs'
                          : 'text-slate-500 hover:text-[#071738]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutMode('list')}
                      aria-label={isFr ? 'Vue liste' : 'List view'}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                        layoutMode === 'list'
                          ? 'bg-[#071738] text-white shadow-xs'
                          : 'text-slate-500 hover:text-[#071738]'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {layoutMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-7">
                {/* Elevated Create New CV Card (matches large gallery card height) */}
                <button
                  type="button"
                  onClick={onCreateDocument}
                  className="group relative flex flex-col items-center justify-center text-center rounded-3xl min-h-[420px] sm:min-h-[460px] border-2 border-dashed border-blue-200/90 bg-gradient-to-b from-white via-[#F7FAFF] to-[#EEF4FF]/80 hover:border-blue-500 hover:bg-white hover:shadow-[0_26px_58px_-20px_rgba(37,99,235,0.24)] hover:-translate-y-1.5 transition-all duration-400 sweeto-ease px-7 py-10"
                >
                  <span className="w-16 h-16 rounded-2xl bg-[#071738] group-hover:bg-blue-600 text-white shadow-[0_16px_32px_-10px_rgba(7,23,56,0.4)] group-hover:scale-110 transition-all duration-300 sweeto-ease flex items-center justify-center mb-5">
                    <Plus className="w-7 h-7 stroke-[2.2]" />
                  </span>
                  <span className="font-serif text-xl font-extrabold text-[#071738] group-hover:text-blue-700 transition-colors">
                    {s.createNewCv}
                  </span>
                  <span className="mt-2 text-xs sm:text-sm font-medium text-slate-500 max-w-[220px] leading-relaxed">
                    {isFr
                      ? 'Démarrez sur une mise en page ATS propre avec aperçu en direct.'
                      : 'Start a clean ATS-ready layout with real-time A4 & Letter preview.'}
                  </span>
                  <span className="mt-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-50 group-hover:bg-blue-600 text-blue-700 group-hover:text-white text-xs font-bold transition-colors">
                    <span>{isFr ? 'Commencer' : 'Start blank'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {documents.map(renderCvCard)}
              </div>
            ) : (
              <div className="bg-white border border-slate-200/85 rounded-3xl shadow-[0_14px_40px_-22px_rgba(7,23,56,0.12)] divide-y divide-slate-100 overflow-hidden">
                <button
                  type="button"
                  onClick={onCreateDocument}
                  className="w-full px-6 py-4 text-left text-sm font-bold text-blue-700 hover:bg-blue-50/70 flex items-center gap-3 transition-colors"
                >
                  <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" />
                  </span>
                  <span>{s.createNewCv}</span>
                </button>
                {documents.map((doc) => {
                  const title = doc.title || getFullName(doc) || s.untitledCv;
                  return (
                    <div
                      key={doc.id}
                      className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F7FAFF] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenDocument(doc.id)}
                        className="flex items-center gap-4 text-left min-w-0 flex-1"
                      >
                        <div className="w-14 shrink-0 rounded-lg overflow-hidden border border-slate-200 shadow-xs bg-white">
                          <ScaledPaperStage fallbackWidth={56}>
                            <CVDocumentPreview
                              doc={doc}
                              locale={locale}
                              extractedTemplates={extractedTemplates}
                            />
                          </ScaledPaperStage>
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm sm:text-base font-extrabold text-[#071738] truncate">
                            {title}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px]">
                              {getTemplateLabel(doc.templateId)}
                            </span>
                            <span>{formatRelativeDate(doc.updatedAt, locale)}</span>
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenDocument(doc.id)}
                          className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                        >
                          <FilePenLine className="w-3.5 h-3.5" />
                          <span>{isFr ? 'Ouvrir' : 'Open'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateDocument(doc.id)}
                          className="w-9 h-9 rounded-full border border-slate-200 hover:bg-blue-50 text-slate-600 hover:text-blue-700 flex items-center justify-center transition-colors"
                          title={s.duplicate}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        {documents.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteDocument(doc.id)}
                            className="w-9 h-9 rounded-full border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-700 flex items-center justify-center transition-colors"
                            title={s.delete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: COVER LETTERS PAGE (Bold, Spacious Gallery) */}
        {activeTab === 'letters' && (
          <div className="animate-sweeto-fade-up">
            {/* Editorial Studio Header */}
            <div className="rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_40px_-22px_rgba(7,23,56,0.14)] p-5 sm:p-7 mb-8">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div>
                  <div className="inline-flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-blue-600">
                      {isFr ? 'Atelier Lettres' : 'Cover Letter Studio'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 font-mono text-[11px] font-bold text-blue-700">
                      {letters.length}{' '}
                      {isFr
                        ? letters.length > 1
                          ? 'lettres'
                          : 'lettre'
                        : letters.length > 1
                        ? 'letters'
                        : 'letter'}
                    </span>
                  </div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#071738]">
                    {s.coverLetters}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 font-medium">
                    {isFr
                      ? 'Rédigez des lettres de motivation élégantes et automatiquement assorties à votre CV.'
                      : 'Craft persuasive cover letters automatically styled to match your CV.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => goToTemplatesTab('cover-letters')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-xs font-bold text-white shadow-md shadow-[#071738]/15 hover:-translate-y-0.5 transition-all duration-200 sweeto-ease whitespace-nowrap"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>
                      {isFr
                        ? `Modèles de lettre (${COVER_LETTER_TEMPLATES.length})`
                        : `Letter Templates (${COVER_LETTER_TEMPLATES.length})`}
                    </span>
                  </button>

                  {onOpenAIDraft && (
                    <button
                      type="button"
                      onClick={() => onOpenAIDraft('letter')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-blue-50 border border-blue-200/80 hover:bg-blue-100 text-xs font-bold text-blue-700 hover:-translate-y-0.5 transition-all duration-200 sweeto-ease whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Rédiger d’une note' : 'Write from note'}</span>
                    </button>
                  )}

                  {onImportLetterFile && (
                    <>
                      <input
                        id="hub-letter-upload"
                        type="file"
                        accept={DOCUMENT_UPLOAD_ACCEPT}
                        disabled={importingLetter}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onImportLetterFile(f);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                      <label
                        htmlFor="hub-letter-upload"
                        className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/50 text-xs font-bold text-[#071738] cursor-pointer transition-all duration-200 whitespace-nowrap ${
                          importingLetter ? 'opacity-60 pointer-events-none' : ''
                        }`}
                      >
                        {importingLetter ? (
                          <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        <span>
                          {importingLetter
                            ? isFr
                              ? 'Lecture...'
                              : 'Reading...'
                            : isFr
                            ? 'Importer'
                            : 'Upload Letter'}
                          {!importingLetter &&
                            (planTier === 'yearly'
                              ? ' (∞)'
                              : !proUnlocked
                              ? ` (${Math.min(uploadCount, FREE_UPLOAD_LIMIT)}/${FREE_UPLOAD_LIMIT})`
                              : ` (${Math.min(dailyUploadCount, PRO_DAILY_UPLOAD_LIMIT)}/${PRO_DAILY_UPLOAD_LIMIT})`)}
                        </span>
                      </label>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenTemplateExtractor('letter')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/50 text-xs font-bold text-blue-700 transition-all duration-200 whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{s.extractTemplate}</span>
                    <span className="sm:hidden">{isFr ? 'Extraire' : 'Extract'}</span>
                    {planTier === 'yearly' ? (
                      <span className="text-[10px] font-mono text-blue-600">∞</span>
                    ) : !proUnlocked ? (
                      <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-[9.5px] font-extrabold text-blue-700">
                        PRO
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-500">
                        {Math.min(monthlyExtractCount, PRO_MONTHLY_EXTRACT_LIMIT)}/
                        {PRO_MONTHLY_EXTRACT_LIMIT}
                      </span>
                    )}
                  </button>

                  <div className="inline-flex items-center p-1 rounded-full border border-slate-200/90 bg-slate-100/80">
                    <button
                      type="button"
                      onClick={() => setLayoutMode('grid')}
                      aria-label={isFr ? 'Vue grille' : 'Grid view'}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                        layoutMode === 'grid'
                          ? 'bg-[#071738] text-white shadow-xs'
                          : 'text-slate-500 hover:text-[#071738]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutMode('list')}
                      aria-label={isFr ? 'Vue liste' : 'List view'}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                        layoutMode === 'list'
                          ? 'bg-[#071738] text-white shadow-xs'
                          : 'text-slate-500 hover:text-[#071738]'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {layoutMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-7">
                {/* Elevated Create New Cover Letter Card */}
                <button
                  type="button"
                  onClick={onCreateLetter}
                  className="group relative flex flex-col items-center justify-center text-center rounded-3xl min-h-[420px] sm:min-h-[460px] border-2 border-dashed border-blue-200/90 bg-gradient-to-b from-white via-[#F7FAFF] to-[#EEF4FF]/80 hover:border-blue-500 hover:bg-white hover:shadow-[0_26px_58px_-20px_rgba(37,99,235,0.24)] hover:-translate-y-1.5 transition-all duration-400 sweeto-ease px-7 py-10"
                >
                  <span className="w-16 h-16 rounded-2xl bg-[#071738] group-hover:bg-blue-600 text-white shadow-[0_16px_32px_-10px_rgba(7,23,56,0.4)] group-hover:scale-110 transition-all duration-300 sweeto-ease flex items-center justify-center mb-5">
                    <Plus className="w-7 h-7 stroke-[2.2]" />
                  </span>
                  <span className="font-serif text-xl font-extrabold text-[#071738] group-hover:text-blue-700 transition-colors">
                    {s.createNewLetter}
                  </span>
                  <span className="mt-2 text-xs sm:text-sm font-medium text-slate-500 max-w-[230px] leading-relaxed">
                    {isFr
                      ? 'Harmonie typographique et couleurs synchronisées avec votre CV.'
                      : 'Matching typography and accent styling synced with your CV.'}
                  </span>
                  <span className="mt-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-50 group-hover:bg-blue-600 text-blue-700 group-hover:text-white text-xs font-bold transition-colors">
                    <span>{isFr ? 'Rédiger' : 'Start writing'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {letters.map(renderLetterCard)}
              </div>
            ) : (
              <div className="bg-white border border-slate-200/85 rounded-3xl shadow-[0_14px_40px_-22px_rgba(7,23,56,0.12)] divide-y divide-slate-100 overflow-hidden">
                <button
                  type="button"
                  onClick={onCreateLetter}
                  className="w-full px-6 py-4 text-left text-sm font-bold text-blue-700 hover:bg-blue-50/70 flex items-center gap-3 transition-colors"
                >
                  <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" />
                  </span>
                  <span>{s.createNewLetter}</span>
                </button>
                {letters.map((ltr) => (
                  <div
                    key={ltr.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F7FAFF] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenLetter(ltr.id)}
                      className="flex items-center gap-4 text-left min-w-0 flex-1"
                    >
                      <div className="w-14 shrink-0 rounded-lg overflow-hidden border border-slate-200 shadow-xs bg-white">
                        <ScaledPaperStage fallbackWidth={56}>
                          <CoverLetterPreview
                            letter={ltr}
                            locale={locale}
                            extractedTemplates={extractedTemplates}
                          />
                        </ScaledPaperStage>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-extrabold text-[#071738] truncate">
                          {ltr.title || s.untitledLetter}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px]">
                            {getTemplateLabel(ltr.templateId)}
                          </span>
                          <span>{formatRelativeDate(ltr.updatedAt, locale)}</span>
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenLetter(ltr.id)}
                        className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                      >
                        <FilePenLine className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Ouvrir' : 'Open'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateLetter(ltr.id)}
                        className="w-9 h-9 rounded-full border border-slate-200 hover:bg-blue-50 text-slate-600 hover:text-blue-700 flex items-center justify-center transition-colors"
                        title={s.duplicate}
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLetter(ltr.id)}
                        className="w-9 h-9 rounded-full border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-700 flex items-center justify-center transition-colors"
                        title={s.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Context-Aware Floating Quick Create Button */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed bottom-18 right-5 z-30 flex flex-col items-end gap-2.5"
      >
        {quickAddOpen && (
          <div className="animate-sweeto-dropdown bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-[0_24px_54px_-16px_rgba(7,23,56,0.28)] py-2 w-60 text-xs">
            {/* CV Page: ONLY CV actions */}
            {activeTab === 'documents' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    goToTemplatesTab('professions');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-bold text-blue-700"
                >
                  <LayoutGrid className="w-4 h-4 text-blue-600" />
                  <span>
                    {isFr
                      ? `Modèles CV (${ALL_PROFESSION_TEMPLATES.length})`
                      : `CV Templates (${ALL_PROFESSION_TEMPLATES.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onCreateDocument();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>{s.createNewCv}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onOpenTemplateExtractor();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
                >
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>{s.extractTemplate}</span>
                </button>
              </>
            )}

            {/* Cover Letters Page: ONLY Cover Letter actions */}
            {activeTab === 'letters' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    goToTemplatesTab('cover-letters');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-bold text-blue-700"
                >
                  <LayoutGrid className="w-4 h-4 text-blue-600" />
                  <span>
                    {isFr
                      ? `Modèles de lettre (${COVER_LETTER_TEMPLATES.length})`
                      : `Letter Templates (${COVER_LETTER_TEMPLATES.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onCreateLetter();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
                >
                  <Mail className="w-4 h-4 text-blue-600" />
                  <span>{s.createNewLetter}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onOpenTemplateExtractor('letter');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
                >
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>{s.extractTemplate}</span>
                </button>
              </>
            )}

            {/* Shared Library & Templates Pages */}
            {(activeTab === 'library' || activeTab === 'templates') && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onCreateDocument();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>{s.createNewCv}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onCreateLetter();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
                >
                  <Mail className="w-4 h-4 text-blue-600" />
                  <span>{s.createNewLetter}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onOpenTemplateExtractor();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 font-semibold text-[#071738]"
                >
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>{s.extractTemplate}</span>
                </button>
              </>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => setQuickAddOpen((o) => !o)}
          aria-label={isFr ? 'Création rapide' : 'Quick create'}
          className="w-12 h-12 rounded-full bg-[#071738] hover:bg-blue-600 text-white shadow-[0_14px_32px_-8px_rgba(7,23,56,0.5)] hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-200 sweeto-ease"
        >
          <Plus
            className={`w-5 h-5 transition-transform duration-300 sweeto-ease ${
              quickAddOpen ? 'rotate-45' : ''
            }`}
          />
        </button>
      </div>

      {/* Frosted Bottom Workspace Navigation Bar */}
      <nav
        aria-label={isFr ? 'Navigation de l’espace' : 'Workspace navigation'}
        className="fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/92 backdrop-blur-xl border-t border-slate-200/80 text-slate-500 px-2 sm:px-4 flex items-center justify-around overflow-x-auto shadow-[0_-8px_24px_-12px_rgba(7,23,56,0.1)]"
      >
        {(
          [
            { id: 'documents', label: s.navCvs, icon: FileText },
            { id: 'letters', label: s.navLetters, icon: Mail },
            { id: 'landing', label: s.navHome, icon: Home },
            { id: 'library', label: s.navLibrary, icon: FolderOpen },
            { id: 'templates', label: isFr ? 'Modèles' : 'Templates', icon: LayoutGrid },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = item.id !== 'landing' && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateTab(item.id)}
              className={`h-9 px-3 sm:px-4 rounded-full flex items-center gap-1.5 text-[11px] sm:text-xs font-bold transition-all duration-200 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#071738] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-blue-50/80 hover:text-blue-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
