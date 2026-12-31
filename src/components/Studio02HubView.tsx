import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileEdit,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe,
  HelpCircle,
  Keyboard,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  Mail,
  Menu,
  Moon,
  Pencil,
  Receipt,
  RefreshCw,
  ScanText,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import { AppTheme } from '../utils/theme';
import {
  StudioRecentDraft,
  validateStudioUploadFile,
} from '../utils/studioDrafts';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';

export interface Studio02HubViewProps {
  locale: UILocale;
  theme?: AppTheme;
  busy: boolean;
  statusText: string;
  error: string | null;
  recentDrafts: StudioRecentDraft[];
  onStartAiGenerator: () => void;
  onTriggerWordUpload: () => void;
  onTriggerPdfUpload: () => void;
  onStartBlankDoc: () => void;
  onAutoRouteFile: (file: File, kind: 'word' | 'pdf' | 'image') => void;
  onValidationError: (msg: string) => void;
  onOpenDraft: (draft: StudioRecentDraft) => void;
  onRenameDraft: (id: string, nextTitle: string) => void;
  onDuplicateDraft: (id: string) => void;
  onDeleteDraft: (id: string) => void;
  onClose: () => void;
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

export const Studio02HubView: React.FC<Studio02HubViewProps> = ({
  locale,
  theme = 'light',
  busy,
  statusText,
  error,
  recentDrafts,
  onStartAiGenerator,
  onTriggerWordUpload,
  onTriggerPdfUpload,
  onStartBlankDoc,
  onAutoRouteFile,
  onValidationError,
  onOpenDraft,
  onRenameDraft,
  onDuplicateDraft,
  onDeleteDraft,
  onClose,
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  const [showTipsModal, setShowTipsModal] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{ id: string; value: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudioRecentDraft | null>(null);
  const unifiedFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleIncomingFiles = (files: FileList | File[] | null) => {
    const file = files && files.length > 0 ? files[0] : null;
    if (!file) return;
    const check = validateStudioUploadFile(file, isFr);
    if (!check.ok) {
      onValidationError(check.error);
      return;
    }
    onAutoRouteFile(file, check.kind);
  };

  const filteredDrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = recentDrafts;
    if (q) {
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.type.toLowerCase().includes(q) ||
          d.sourceFilename.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [recentDrafts, searchQuery, sortBy]);

  const formatRelativeDate = (iso: string) => {
    try {
      const d = new Date(iso);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
      if (diffDays <= 0) return isFr ? 'Aujourd’hui' : 'Today';
      if (diffDays === 1) return isFr ? 'Hier' : 'Yesterday';
      return d.toLocaleDateString(isFr ? 'fr-FR' : 'en-US', {
        day: '2-digit',
        month: 'short',
      });
    } catch {
      return '';
    }
  };

  const renderSidebar = (isMobile: boolean) => {
    const mini = !isMobile && sidebarCollapsed;
    return (
      <div className="h-full flex flex-col bg-white dark:bg-[#0B162B] border-r border-blue-100/90 dark:border-slate-800 select-none">
        {/* Brand Top */}
        <div className="h-16 px-3.5 flex items-center justify-between gap-2 border-b border-blue-100/80 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onNavigateDashboard || onClose}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#071738] to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            {!mini && (
              <div className="min-w-0">
                <div className="font-serif text-sm font-extrabold text-[#071738] dark:text-white tracking-tight truncate">
                  SWEETO DOCs
                </div>
                <div className="text-[10px] font-bold text-blue-600 dark:text-sky-400 truncate">
                  {isFr ? 'Espace de travail' : 'Workspace'}
                </div>
              </div>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label={isFr ? 'Fermer le menu' : 'Close menu'}
              className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-7 h-7 rounded-lg text-slate-400 hover:text-[#071738] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Nav Groups */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3 space-y-5">
          {/* Primary Workspace Nav */}
          <div className="space-y-0.5">
            {!mini && (
              <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                {isFr ? 'Navigation' : 'Workspace'}
              </div>
            )}
            {[
              { label: isFr ? 'Tableau de bord' : 'Dashboard', icon: LayoutDashboard, onClick: onNavigateDashboard || onClose },
              { label: isFr ? 'Mes Documents' : 'My Documents', icon: FolderOpen, onClick: onNavigateDocuments || onClose },
              { label: isFr ? 'Récents' : 'Recent', icon: Clock, onClick: onNavigateDocuments || onClose },
              { label: isFr ? 'Favoris' : 'Starred', icon: Star, onClick: onNavigateDocuments || onClose },
              { label: isFr ? 'Partagés' : 'Shared with me', icon: Share2, onClick: onNavigateDocuments || onClose },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  title={mini ? item.label : undefined}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.onClick();
                  }}
                  className={`w-full h-9 rounded-xl px-2.5 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/80 transition-colors ${
                    mini ? 'justify-center' : ''
                  }`}
                >
                  <Icon className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  {!mini && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Document Studios (Word, PDF & Image Editor HIGHLIGHTED) */}
          <div className="space-y-0.5">
            {!mini && (
              <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                {isFr ? 'Studios Documents' : 'Document Studios'}
              </div>
            )}
            {[
              {
                label: isFr ? 'Éditeur Word, PDF & Image' : 'Word, PDF & Image Editor',
                icon: FileEdit,
                active: true,
                onClick: () => setMobileMenuOpen(false),
              },
              {
                label: isFr ? 'Studio PDF & OCR' : 'PDF Studio',
                icon: FileSpreadsheet,
                active: false,
                onClick: () => {
                  setMobileMenuOpen(false);
                  onTriggerPdfUpload();
                },
              },
              {
                label: isFr ? 'Créateur de CV' : 'CV Builder',
                icon: Briefcase,
                active: false,
                onClick: () => {
                  setMobileMenuOpen(false);
                  onOpenCvBuilder?.();
                },
              },
              {
                label: isFr ? 'Studio Courriers' : 'Letter Studio',
                icon: Mail,
                active: false,
                onClick: () => {
                  setMobileMenuOpen(false);
                  onOpenLetterStudio?.();
                },
              },
              {
                label: isFr ? 'Factures & Devis' : 'Business Documents',
                icon: Receipt,
                active: false,
                onClick: () => {
                  setMobileMenuOpen(false);
                  onOpenBusinessDocs?.();
                },
              },
              {
                label: isFr ? 'Photo Passeport' : 'Photo Studio',
                icon: Camera,
                active: false,
                onClick: () => {
                  setMobileMenuOpen(false);
                  onOpenPhotoStudio?.();
                },
              },
              {
                label: isFr ? 'Convertisseur' : 'Converter',
                icon: RefreshCw,
                active: false,
                onClick: () => {
                  setMobileMenuOpen(false);
                  onOpenConverter?.();
                },
              },
              {
                label: isFr ? 'Studio IA' : 'AI Studio',
                icon: Sparkles,
                active: false,
                onClick: () => {
                  setMobileMenuOpen(false);
                  onStartAiGenerator();
                },
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  title={mini ? item.label : undefined}
                  onClick={item.onClick}
                  className={`w-full h-9 rounded-xl px-2.5 flex items-center gap-2.5 text-xs font-bold transition-colors ${
                    mini ? 'justify-center' : ''
                  } ${
                    item.active
                      ? 'bg-[#071738] dark:bg-blue-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/80'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active ? 'text-sky-300 dark:text-white' : 'text-blue-600 dark:text-sky-400'
                    }`}
                  />
                  {!mini && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Other */}
          <div className="space-y-0.5">
            {!mini && (
              <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                {isFr ? 'Autres' : 'Other'}
              </div>
            )}
            {[
              { label: isFr ? 'Modèles' : 'Templates', icon: LayoutGrid, onClick: onNavigateTemplates || onClose },
              { label: isFr ? 'Corbeille' : 'Trash', icon: Trash2, onClick: onNavigateDocuments || onClose },
              { label: isFr ? 'Paramètres' : 'Settings', icon: Settings, onClick: onNavigateSettings || onClose },
              { label: isFr ? 'Aide & Support' : 'Help & Support', icon: HelpCircle, onClick: onOpenHelp || (() => setShowTipsModal(true)) },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  title={mini ? item.label : undefined}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.onClick();
                  }}
                  className={`w-full h-9 rounded-xl px-2.5 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/80 transition-colors ${
                    mini ? 'justify-center' : ''
                  }`}
                >
                  <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!mini && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 w-full flex bg-[#F4F8FF] dark:bg-[#081121] text-[#071738] dark:text-slate-100 overflow-hidden">
      {/* Hidden unified auto-detecting file input */}
      <input
        ref={unifiedFileInputRef}
        type="file"
        accept=".docx,.pdf,image/png,image/jpeg,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={(e) => {
          handleIncomingFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Desktop Application Sidebar (248px / 68px) */}
      <aside
        className={`hidden lg:block shrink-0 h-full transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#06132E]/55 backdrop-blur-[1px]"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[82vw] max-w-[300px] h-full shadow-2xl">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Right Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        {/* Global Application Header (64px desktop / 52px mobile) */}
        <header className="h-13 sm:h-16 px-3 sm:px-6 bg-white/95 dark:bg-[#0B162B]/95 backdrop-blur-md border-b border-blue-100/90 dark:border-slate-800 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={isFr ? 'Ouvrir le menu' : 'Open navigation'}
              className="lg:hidden w-9 h-9 rounded-lg border border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-900 text-[#071738] dark:text-slate-100 flex items-center justify-center shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs min-w-0"
            >
              <button
                type="button"
                onClick={onNavigateDashboard || onClose}
                className="hidden sm:inline font-semibold text-slate-500 hover:text-blue-700 dark:text-slate-400 dark:hover:text-sky-300 whitespace-nowrap"
              >
                {isFr ? 'Tableau de bord' : 'Dashboard'}
              </button>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-600">/</span>
              <span className="hidden md:inline font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {isFr ? 'Studios Documents' : 'Document Studios'}
              </span>
              <span className="hidden md:inline text-slate-300 dark:text-slate-600">/</span>
              <span className="font-extrabold text-[#071738] dark:text-white truncate">
                {isFr ? 'Éditeur IA Word, PDF & Images' : 'AI Word, PDF & Image Editor'}
              </span>
            </nav>
          </div>

          {/* Search Input (Desktop/Tablet) */}
          <div className="hidden md:flex items-center flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isFr ? 'Rechercher documents et outils...' : 'Search documents and tools...'
                }
                className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F4F8FF] dark:bg-slate-900 border border-blue-100 dark:border-slate-700 text-xs font-medium text-[#071738] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle theme"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-900 text-[#071738] dark:text-amber-300 hover:bg-blue-100/70 flex items-center justify-center shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            {onToggleLocale && (
              <button
                type="button"
                onClick={onToggleLocale}
                className="h-8 sm:h-9 px-2.5 rounded-full border border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-900 text-[#071738] dark:text-slate-100 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                <span>{locale.toUpperCase()}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isFr ? 'Fermer le studio' : 'Close studio'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Top-Aligned Scrollable Workspace Content (max-w-1400px, generous 28-36px padding) */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-7 lg:px-9 py-5 sm:py-7 lg:py-8 space-y-7 sm:space-y-8">
            {/* Processing / Validation Banners */}
            {(busy || error) && (
              <div className="space-y-2">
                {busy && (
                  <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-bold text-[#071738] dark:text-sky-200">
                    <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                    <span>{statusText || (isFr ? 'Traitement du fichier...' : 'Processing file...')}</span>
                  </div>
                )}
                {error && (
                  <div className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                    {error}
                  </div>
                )}
              </div>
            )}

            {/* SECTION A — Page Introduction */}
            <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1 border-b border-blue-100/80 dark:border-slate-800/80">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800 text-[11px] font-extrabold text-blue-700 dark:text-sky-300">
                  <span>Studio 02</span>
                  <span>·</span>
                  <span>DOCX · PDF · OCR · AI</span>
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#071738] dark:text-white tracking-tight">
                  {isFr ? 'Éditeur IA Word, PDF & Images' : 'AI Word, PDF & Image Editor'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                  {isFr
                    ? 'Créez, modifiez, annotez, convertissez et gérez vos documents dans un seul espace de travail.'
                    : 'Create, edit, convert, and manage your Word, PDF, and scanned documents in one workspace.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 pb-2 sm:pb-3">
                <button
                  type="button"
                  onClick={() => setShowTipsModal(true)}
                  className="h-9 px-3.5 rounded-xl border border-blue-100 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-xs font-bold text-[#071738] dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                  <span>{isFr ? 'Aide & Tutoriels' : 'Help & Tutorials'}</span>
                </button>
                <div className="h-9 px-3.5 rounded-xl bg-[#EEF4FF] dark:bg-slate-900 border border-blue-100 dark:border-slate-800 text-xs font-bold text-[#071738] dark:text-slate-200 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                  <span>
                    {recentDrafts.length} {isFr ? 'récent(s)' : 'recent'}
                  </span>
                </div>
              </div>
            </section>

            {/* SECTION B — 4 Large Consistent Creation Action Cards */}
            <section className="space-y-3.5">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#071738] dark:text-white">
                  {isFr ? 'Que souhaitez-vous créer ?' : 'What would you like to create?'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isFr
                    ? 'Choisissez un point de départ pour votre document.'
                    : 'Choose a starting point for your document.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
                {/* Card 1: Create with AI */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={onStartAiGenerator}
                  className="group min-h-[200px] sm:min-h-[212px] text-left p-5 sm:p-6 rounded-2xl border-2 border-blue-500 bg-gradient-to-br from-[#071738] via-[#0B2351] to-[#123B8A] text-white hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <span className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 text-sky-200 flex items-center justify-center">
                      <Wand2 className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {isFr ? 'Créer avec l’IA' : 'Create with AI'}
                      </h3>
                      <p className="text-xs text-blue-100/85 mt-1.5 leading-relaxed">
                        {isFr
                          ? 'Générez des lettres Visa, rapports, contrats et demandes officielles complètes — puis modifiez librement.'
                          : 'Generate letters, reports, visa applications, and contracts completely — then refine manually.'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-300 group-hover:gap-2 transition-all">
                    <span>{isFr ? 'Lancer le générateur IA' : 'Launch AI generator'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {/* Card 2: Word Document */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={onTriggerWordUpload}
                  className="group min-h-[200px] sm:min-h-[212px] text-left p-5 sm:p-6 rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <span className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                      <FileText className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#071738] dark:text-white">
                        {isFr ? 'Document Word' : 'Word document'}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {isFr
                          ? 'Modifiez des fichiers DOCX ou mettez en page un document structuré avec Copilote IA. Export DOCX ou PDF.'
                          : 'Edit DOCX files or build a professionally formatted document with AI Copilot. Export DOCX or PDF.'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700 dark:text-sky-400 group-hover:gap-2 transition-all">
                    <span>{isFr ? 'Ouvrir l’éditeur Word' : 'Open Word editor'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {/* Card 3: PDF & Image Editor */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={onTriggerPdfUpload}
                  className="group min-h-[200px] sm:min-h-[212px] text-left p-5 sm:p-6 rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <span className="w-11 h-11 rounded-xl bg-[#071738] dark:bg-sky-600 text-sky-200 dark:text-white flex items-center justify-center shadow-xs">
                      <ScanText className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#071738] dark:text-white">
                        {isFr ? 'Éditeur PDF & Image' : 'PDF & Image editor'}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {isFr
                          ? 'Éditez, signez, masquez, organisez les pages ou cliquez directement sur les mots scannés (OCR).'
                          : 'Edit, annotate, sign, organize pages, or click scanned words directly with browser OCR.'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700 dark:text-sky-400 group-hover:gap-2 transition-all">
                    <span>{isFr ? 'Ouvrir le Studio PDF' : 'Open PDF Studio'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                {/* Card 4: Blank Document */}
                <button
                  type="button"
                  disabled={busy}
                  onClick={onStartBlankDoc}
                  className="group min-h-[200px] sm:min-h-[212px] text-left p-5 sm:p-6 rounded-2xl border border-blue-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <span className="w-11 h-11 rounded-xl bg-[#EEF4FF] dark:bg-slate-800 text-blue-700 dark:text-sky-400 flex items-center justify-center">
                      <FilePlus2 className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#071738] dark:text-white">
                        {isFr ? 'Document vierge' : 'Blank document'}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {isFr
                          ? 'Commencez à rédiger de zéro sur une feuille A4 ou US Letter propre avec sauvegarde automatique.'
                          : 'Start writing from scratch on a crisp A4 or US Letter page with automatic draft recovery.'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700 dark:text-sky-400 group-hover:gap-2 transition-all">
                    <span>{isFr ? 'Commencer à écrire' : 'Start writing'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            </section>

            {/* SECTION C — Smart Drag-and-Drop Upload Documents Zone */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#071738] dark:text-white">
                  {isFr ? 'Importer un document existant' : 'Upload documents'}
                </h2>
                <span className="text-[11px] font-mono font-bold text-slate-500">
                  {isFr ? 'Routage automatique DOCX / PDF / Image' : 'Auto-routes DOCX / PDF / Image'}
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleIncomingFiles(e.dataTransfer.files);
                }}
                className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all ${
                  dragOver
                    ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 scale-[1.005]'
                    : 'border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
                  <span className="w-13 h-13 rounded-2xl bg-[#EEF4FF] dark:bg-slate-800 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Upload className="w-6 h-6" />
                  </span>
                  <div className="text-center sm:text-left">
                    <h3 className="text-sm sm:text-base font-extrabold text-[#071738] dark:text-white">
                      {isFr ? 'Déposez vos fichiers ici' : 'Drop your files here'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {isFr
                        ? 'Importez des fichiers Word (.docx), PDF ou photos/scans — l’éditeur adapté s’ouvre automatiquement.'
                        : 'Upload Word documents (.docx), PDFs, or images — SWEETO DOCs automatically routes to the right editor.'}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1.5">
                      DOCX · PDF · PNG · JPG · WebP · Max 15 MB
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => unifiedFileInputRef.current?.click()}
                    className="h-10 px-5 rounded-full bg-[#071738] dark:bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-2 shrink-0 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Parcourir les fichiers' : 'Browse files'}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION D — Recent Documents Table & Management */}
            <section className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#071738] dark:text-white">
                    {isFr ? 'Documents récents du studio' : 'Recent studio documents'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isFr
                      ? 'Reprenez rapidement vos brouillons Word enregistrés automatiquement.'
                      : 'Resume saved Word drafts or manage your recent files.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative md:hidden">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={isFr ? 'Filtrer...' : 'Filter...'}
                      className="h-8 pl-8 pr-2.5 w-36 rounded-lg bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
                    aria-label={isFr ? 'Trier' : 'Sort'}
                    className="h-8 px-2.5 rounded-lg border border-blue-100 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#071738] dark:text-slate-200"
                  >
                    <option value="updated">{isFr ? 'Modifié récemment' : 'Recently modified'}</option>
                    <option value="name">{isFr ? 'Nom (A–Z)' : 'Name (A–Z)'}</option>
                  </select>
                  {onNavigateDocuments && (
                    <button
                      type="button"
                      onClick={onNavigateDocuments}
                      className="h-8 px-3 rounded-lg border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 text-xs font-bold text-blue-700 dark:text-sky-400"
                    >
                      {isFr ? 'Tout voir' : 'View all'}
                    </button>
                  )}
                </div>
              </div>

              {filteredDrafts.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title={isFr ? 'Aucun document récent' : 'No recent documents yet'}
                  description={
                    isFr
                      ? 'Créez un document Word, lancez le générateur IA ou déposez un fichier ci-dessus — votre historique apparaîtra ici pour reprendre en un clic.'
                      : 'Start a blank Word document, launch the AI generator, or drop a file above — your drafts will appear here for 1-click resume.'
                  }
                  actionLabel={isFr ? 'Nouveau document vierge' : 'New blank document'}
                  onAction={onStartBlankDoc}
                  secondaryLabel={isFr ? 'Créer avec l’IA' : 'Create with AI'}
                  onSecondary={onStartAiGenerator}
                />
              ) : (
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 overflow-hidden shadow-xs">
                  {/* Table Header (Desktop) */}
                  <div className="hidden sm:grid grid-cols-[1fr_90px_120px_170px] gap-3 px-4 py-2.5 bg-[#F8FAFF] dark:bg-slate-950/60 border-b border-blue-100/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <span>{isFr ? 'Document' : 'Document'}</span>
                    <span>{isFr ? 'Type' : 'Type'}</span>
                    <span>{isFr ? 'Modifié' : 'Modified'}</span>
                    <span className="text-right">{isFr ? 'Actions' : 'Actions'}</span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredDrafts.map((draft) => (
                      <div
                        key={draft.id}
                        className="px-4 py-3 flex flex-col sm:grid sm:grid-cols-[1fr_90px_120px_170px] sm:items-center gap-2 sm:gap-3 hover:bg-[#F8FAFF] dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenDraft(draft)}
                          className="flex items-center gap-2.5 min-w-0 text-left"
                        >
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              draft.type === 'DOCX'
                                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                                : draft.type === 'PDF'
                                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            <FileText className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-[#071738] dark:text-white truncate">
                              {draft.title}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {draft.sourceFilename}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-2 sm:block">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-extrabold text-slate-700 dark:text-slate-300">
                            {draft.type}
                          </span>
                          <span className="sm:hidden text-[11px] text-slate-500">
                            {formatRelativeDate(draft.updatedAt)}
                          </span>
                        </div>

                        <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
                          {formatRelativeDate(draft.updatedAt)}
                        </div>

                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenDraft(draft)}
                            className="h-7 px-2.5 rounded-lg bg-[#EEF4FF] dark:bg-slate-800 text-blue-700 dark:text-sky-300 hover:bg-blue-100 text-[11px] font-bold"
                          >
                            {isFr ? 'Ouvrir' : 'Open'}
                          </button>
                          <button
                            type="button"
                            title={isFr ? 'Renommer' : 'Rename'}
                            onClick={() => setRenameTarget({ id: draft.id, value: draft.title })}
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title={isFr ? 'Dupliquer' : 'Duplicate'}
                            onClick={() => onDuplicateDraft(draft.id)}
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title={isFr ? 'Supprimer' : 'Delete'}
                            onClick={() => setDeleteTarget(draft)}
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* SECTION E — Helpful Resources Strip */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] dark:bg-slate-800 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Keyboard className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-[#071738] dark:text-white">
                    {isFr ? 'Raccourcis rapides' : 'Keyboard shortcuts'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {isFr
                      ? 'Annuler / Rétablir dans Word, Rechercher & Remplacer en 1 clic, Échap pour fermer les panneaux.'
                      : 'Undo/Redo history in Word mode, 1-click Find & Replace, and Esc to close dialogs or panels.'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] dark:bg-slate-800 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <ScanText className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-[#071738] dark:text-white">
                    {isFr ? 'Édition directe de scans (OCR)' : 'Direct scanned PDF editing (OCR)'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {isFr
                      ? 'Importez une photo ou un PDF scanné puis cliquez sur « OCR » pour modifier les mots avec fusion de la couleur du papier.'
                      : 'Upload any scanned PDF or photo, click "OCR", and tap detected words to edit with automatic paper-color matching.'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] dark:bg-slate-800 text-blue-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-[#071738] dark:text-white">
                    {isFr ? 'Sauvegarde locale automatique' : 'Automatic draft recovery'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {isFr
                      ? 'Vos brouillons Word sont enregistrés automatiquement sur cet appareil — rien n’est perdu si vous actualisez.'
                      : 'Word drafts autosave on your device so you never lose work on accidental refresh.'}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Help & Tutorials Modal */}
      {showTipsModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowTipsModal(false)}
          className="fixed inset-0 z-[70] bg-[#06132E]/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#071738] dark:text-white">
                {isFr ? 'Guide rapide · Studio 02' : 'Quick Guide · Studio 02'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTipsModal(false)}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-4">
              <li>
                {isFr
                  ? 'Glissez-déposez un fichier .docx pour l’ouvrir en mode Word, ou un .pdf / image pour le Studio PDF & OCR.'
                  : 'Drag & drop a .docx file to open Word mode, or a .pdf / image to open Visual PDF & OCR mode.'}
              </li>
              <li>
                {isFr
                  ? 'Dans le Studio PDF, utilisez la barre inférieure sur mobile pour ajouter du texte, masquer, signer ou insérer un tampon.'
                  : 'In PDF Studio, use the bottom tool dock to add text, whiteout, highlight, sign, or insert a photo/stamp.'}
              </li>
              <li>
                {isFr
                  ? 'Dans l’éditeur Word, ouvrez « Copilote IA » pour rédiger ou traduire complètement votre document.'
                  : 'In Word Editor, open "AI Copilot" to draft, polish, or translate your entire document.'}
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Rename Draft Modal */}
      {renameTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setRenameTarget(null)}
          className="fixed inset-0 z-[70] bg-[#06132E]/55 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (renameTarget.value.trim()) {
                onRenameDraft(renameTarget.id, renameTarget.value.trim());
              }
              setRenameTarget(null);
            }}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <h3 className="text-sm font-extrabold text-[#071738] dark:text-white">
              {isFr ? 'Renommer le document' : 'Rename document'}
            </h3>
            <input
              type="text"
              autoFocus
              value={renameTarget.value}
              onChange={(e) =>
                setRenameTarget((prev) => (prev ? { ...prev, value: e.target.value } : null))
              }
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-[#071738] dark:text-white focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
              >
                {isFr ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                {isFr ? 'Enregistrer' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Draft Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isFr ? 'Supprimer ce brouillon ?' : 'Delete this recent draft?'}
        description={
          isFr
            ? `« ${deleteTarget?.title || ''} » sera retiré de vos documents récents du studio.`
            : `"${deleteTarget?.title || ''}" will be removed from your recent studio documents.`
        }
        confirmLabel={isFr ? 'Supprimer' : 'Delete'}
        cancelLabel={isFr ? 'Annuler' : 'Cancel'}
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteDraft(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
