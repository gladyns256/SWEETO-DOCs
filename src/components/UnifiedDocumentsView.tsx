import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckSquare,
  ChevronDown,
  Clock,
  Copy,
  FileEdit,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderInput,
  FolderPlus,
  Info,
  LayoutGrid,
  List,
  Mail,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Share2,
  Square,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  formatBytesCompact,
  LibraryDocKind,
  LibraryFolder,
  UnifiedLibraryItem,
} from '../utils/documentLibrary';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';

export type DocumentsFilterView = 'all' | 'recent' | 'starred' | 'cv' | 'letter' | 'shared' | 'trash';

export interface UnifiedDocumentsViewProps {
  locale: UILocale;
  initialFilter?: DocumentsFilterView;
  items: UnifiedLibraryItem[];
  folders: LibraryFolder[];
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  onCreateCv: () => void;
  onCreateLetter: () => void;
  onOpenWordEditor: () => void;
  onOpenPdfStudio?: () => void;
  onOpenInvoiceStudio?: () => void;
  onOpenTemplates?: () => void;
  onUploadFile: () => void;
  onOpenItem: (id: string, kind: LibraryDocKind) => void;
  onDuplicateItem: (id: string, kind: LibraryDocKind) => void;
  onRenameItem: (id: string, kind: LibraryDocKind, nextTitle: string) => void;
  onToggleStar: (id: string) => void;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onMoveDocsToFolder: (docIds: string[], folderId: string | null) => void;
  onMoveDocsToTrash: (docIds: string[]) => void;
  onRestoreDocsFromTrash: (docIds: string[]) => void;
  onDeleteDocsPermanently: (items: Array<{ id: string; kind: LibraryDocKind }>) => void;
}

export const UnifiedDocumentsView: React.FC<UnifiedDocumentsViewProps> = ({
  locale,
  initialFilter = 'all',
  items,
  folders,
  searchQuery,
  onChangeSearchQuery,
  onCreateCv,
  onCreateLetter,
  onOpenWordEditor,
  onOpenPdfStudio,
  onOpenInvoiceStudio,
  onOpenTemplates,
  onUploadFile,
  onOpenItem,
  onDuplicateItem,
  onRenameItem,
  onToggleStar,
  onCreateFolder,
  onDeleteFolder,
  onMoveDocsToFolder,
  onMoveDocsToTrash,
  onRestoreDocsFromTrash,
  onDeleteDocsPermanently,
}) => {
  const isFr = locale === 'fr';
  const [filterView, setFilterView] = useState<DocumentsFilterView>(initialFilter);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Dialogs
  const [newDocMenuOpen, setNewDocMenuOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState<UnifiedLibraryItem | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [moveModalIds, setMoveModalIds] = useState<string[] | null>(null);
  const [renameTarget, setRenameTarget] = useState<{
    id: string;
    kind: LibraryDocKind;
    value: string;
  } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Keep filter synced when sidebar tab changes
  React.useEffect(() => {
    setFilterView(initialFilter);
    setActiveFolderId(null);
    setSelectedIds([]);
  }, [initialFilter]);

  // Close dropdown menu with Escape
  React.useEffect(() => {
    if (!newDocMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNewDocMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [newDocMenuOpen]);

  const trashItems = useMemo(() => items.filter((it) => Boolean(it.trashedAt)), [items]);
  const liveItems = useMemo(() => items.filter((it) => !it.trashedAt), [items]);

  const visibleItems = useMemo(() => {
    let base = filterView === 'trash' ? trashItems : liveItems;
    if (filterView === 'starred') {
      base = base.filter((it) => it.starred);
    } else if (filterView === 'cv') {
      base = base.filter((it) => it.kind === 'cv');
    } else if (filterView === 'letter') {
      base = base.filter((it) => it.kind === 'letter');
    } else if (filterView === 'shared') {
      base = [];
    }

    if (activeFolderId && filterView !== 'trash') {
      base = base.filter((it) => it.folderId === activeFolderId);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (it) =>
          it.title.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q)
      );
    }

    const sorted = [...base].sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return filterView === 'recent' ? sorted.slice(0, 12) : sorted;
  }, [filterView, trashItems, liveItems, activeFolderId, searchQuery, sortBy]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedItems = useMemo(
    () => visibleItems.filter((it) => selectedIds.includes(it.id)),
    [visibleItems, selectedIds]
  );

  const categories: Array<{
    id: DocumentsFilterView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'all', label: isFr ? 'Tous les documents' : 'All documents', icon: FileText, count: liveItems.length },
    { id: 'recent', label: isFr ? 'Récents' : 'Recent', icon: Clock },
    { id: 'starred', label: isFr ? 'Favoris' : 'Starred', icon: Star, count: liveItems.filter((i) => i.starred).length },
    { id: 'cv', label: isFr ? 'CV' : 'CVs', icon: Briefcase, count: liveItems.filter((i) => i.kind === 'cv').length },
    { id: 'letter', label: isFr ? 'Lettres' : 'Letters', icon: Mail, count: liveItems.filter((i) => i.kind === 'letter').length },
    { id: 'shared', label: isFr ? 'Partagés' : 'Shared', icon: Share2, count: 0 },
    { id: 'trash', label: isFr ? 'Corbeille' : 'Trash', icon: Trash2, count: trashItems.length },
  ];

  const folderNameById = useMemo(
    () => new Map(folders.map((f) => [f.id, f.name])),
    [folders]
  );

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-serif text-xl sm:text-2xl font-extrabold text-[#071738] dark:text-white">
            {filterView === 'trash'
              ? isFr
                ? 'Corbeille'
                : 'Trash'
              : activeFolderId
              ? folderNameById.get(activeFolderId) || (isFr ? 'Dossier' : 'Folder')
              : isFr
              ? 'Mes Documents'
              : 'My Documents'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {filterView === 'trash'
              ? isFr
                ? 'Restaurez vos documents supprimés ou videz la corbeille définitivement.'
                : 'Restore soft-deleted documents or empty Trash permanently.'
              : isFr
              ? 'Organisez vos CV, lettres et dossiers avec sélection multiple et recherche rapide.'
              : 'Organize your CVs, letters, and folders with multi-select bulk actions and fast search.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filterView === 'trash' ? (
            trashItems.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    title: isFr ? 'Vider la corbeille ?' : 'Empty Trash permanently?',
                    description: isFr
                      ? `${trashItems.length} document(s) seront supprimés définitivement. Cette action est irréversible.`
                      : `${trashItems.length} document(s) will be permanently deleted. This action cannot be undone.`,
                    confirmLabel: isFr ? 'Supprimer définitivement' : 'Empty Trash',
                    onConfirm: () => {
                      onDeleteDocsPermanently(
                        trashItems.map((i) => ({ id: i.id, kind: i.kind }))
                      );
                      setSelectedIds([]);
                    },
                  })
                }
                className="h-9 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isFr ? 'Vider la corbeille' : 'Empty Trash'}</span>
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={() => setNewFolderOpen(true)}
                className="h-9 px-3.5 rounded-full border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-[#071738] dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <FolderPlus className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Dossier' : 'New folder'}</span>
              </button>
              <button
                type="button"
                onClick={onUploadFile}
                className="h-9 px-3.5 rounded-full border border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-[#071738] dark:text-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Importer' : 'Upload'}</span>
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNewDocMenuOpen((o) => !o)}
                  className="h-9 px-4 rounded-full bg-[#092D64] dark:bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Nouveau document' : 'New document'}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {newDocMenuOpen && (
                  <>
                    <div
                      onClick={() => setNewDocMenuOpen(false)}
                      className="fixed inset-0 z-30"
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 z-40 space-y-0.5">
                      {[
                        {
                          label: isFr ? 'Document Word vierge' : 'Blank Word document',
                          icon: FileEdit,
                          action: onOpenWordEditor,
                        },
                        {
                          label: isFr ? 'Projet PDF / OCR' : 'PDF / OCR project',
                          icon: FileSpreadsheet,
                          action: onOpenPdfStudio || onOpenWordEditor,
                        },
                        {
                          label: isFr ? 'Créer un CV' : 'Create CV',
                          icon: Briefcase,
                          action: onCreateCv,
                        },
                        {
                          label: isFr ? 'Créer une lettre' : 'Create letter',
                          icon: Mail,
                          action: onCreateLetter,
                        },
                        {
                          label: isFr ? 'Créer une facture' : 'Create invoice',
                          icon: Receipt,
                          action: onOpenInvoiceStudio || onOpenWordEditor,
                        },
                        {
                          label: isFr ? 'Partir d’un modèle' : 'Start from template',
                          icon: LayoutGrid,
                          action: onOpenTemplates || onCreateCv,
                        },
                      ].map((entry) => {
                        const Icon = entry.icon;
                        return (
                          <button
                            key={entry.label}
                            type="button"
                            onClick={() => {
                              setNewDocMenuOpen(false);
                              entry.action();
                            }}
                            className="w-full px-3 py-2 rounded-lg text-xs font-bold text-[#14233B] dark:text-slate-100 hover:bg-[#EEF3FA] dark:hover:bg-slate-800 flex items-center gap-2.5 text-left"
                          >
                            <Icon className="w-4 h-4 text-[#2463EB] shrink-0" />
                            <span>{entry.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 4 KPI Summary Cards (All Documents · Starred · Folders · Trash) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: isFr ? 'Tous les documents' : 'All documents',
            count: liveItems.length,
            icon: FileText,
            onClick: () => {
              setFilterView('all');
              setActiveFolderId(null);
            },
          },
          {
            label: isFr ? 'Favoris' : 'Starred',
            count: liveItems.filter((i) => i.starred).length,
            icon: Star,
            onClick: () => {
              setFilterView('starred');
              setActiveFolderId(null);
            },
          },
          {
            label: isFr ? 'Dossiers' : 'Folders',
            count: folders.length,
            icon: Folder,
            onClick: () => {
              setFilterView('all');
              setActiveFolderId(null);
            },
          },
          {
            label: isFr ? 'Corbeille' : 'Trash',
            count: trashItems.length,
            icon: Trash2,
            onClick: () => {
              setFilterView('trash');
              setActiveFolderId(null);
            },
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-[#2463EB] px-4 py-3 text-left flex items-center justify-between gap-2 transition-colors"
            >
              <div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </div>
                <div className="font-mono text-xl font-extrabold text-[#092D64] dark:text-white mt-0.5">
                  {kpi.count}
                </div>
              </div>
              <span className="w-9 h-9 rounded-lg bg-[#EEF3FA] dark:bg-slate-800 text-[#2463EB] dark:text-sky-400 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </div>

      {/* Toolbar: Search, View Toggle, Sort, Multi-Select */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder={isFr ? 'Filtrer par nom...' : 'Filter by name...'}
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#F4F8FF] dark:bg-slate-950 border border-blue-100 dark:border-slate-700 text-xs font-medium text-[#071738] dark:text-slate-100 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
            aria-label={isFr ? 'Trier par' : 'Sort by'}
            className="h-8 px-2.5 rounded-lg border border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-950 text-xs font-bold text-[#071738] dark:text-slate-100 focus:outline-none"
          >
            <option value="updated">{isFr ? 'Plus récents' : 'Date modified'}</option>
            <option value="name">{isFr ? 'Nom (A–Z)' : 'Name (A–Z)'}</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSelectMode((v) => !v);
              setSelectedIds([]);
            }}
            aria-label={isFr ? 'Sélectionner plusieurs documents' : 'Select multiple documents'}
            className={`h-8 px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 ${
              selectMode
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                : 'border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-950 text-[#071738] dark:text-slate-200'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isFr ? 'Sélectionner' : 'Select'}</span>
          </button>

          <div className="flex items-center border border-blue-100 dark:border-slate-700 rounded-lg p-0.5 bg-[#F4F8FF] dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              aria-label="Grid view"
              className={`w-7 h-7 rounded-md flex items-center justify-center ${
                displayMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-sky-300 shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('list')}
              aria-label="List view"
              className={`w-7 h-7 rounded-md flex items-center justify-center ${
                displayMode === 'list'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-sky-300 shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar when items selected */}
      {selectedItems.length > 0 && (
        <div className="rounded-2xl bg-[#071738] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg">
          <span className="text-xs font-extrabold">
            {selectedItems.length} {isFr ? 'sélectionné(s)' : 'selected'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {filterView === 'trash' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onRestoreDocsFromTrash(selectedItems.map((i) => i.id));
                    setSelectedIds([]);
                  }}
                  className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Restaurer' : 'Restore'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: isFr ? 'Supprimer définitivement ?' : 'Delete permanently?',
                      description: isFr
                        ? `${selectedItems.length} document(s) seront supprimés de façon irréversible.`
                        : `${selectedItems.length} document(s) will be permanently removed.`,
                      confirmLabel: isFr ? 'Supprimer' : 'Delete forever',
                      onConfirm: () => {
                        onDeleteDocsPermanently(
                          selectedItems.map((i) => ({ id: i.id, kind: i.kind }))
                        );
                        setSelectedIds([]);
                      },
                    })
                  }
                  className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Supprimer définitivement' : 'Delete forever'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setMoveModalIds(selectedItems.map((i) => i.id))}
                  className="h-8 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <FolderInput className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Déplacer' : 'Move to folder'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: isFr ? 'Mettre à la corbeille ?' : 'Move selected to Trash?',
                      description: isFr
                        ? `${selectedItems.length} document(s) seront déplacés vers la corbeille.`
                        : `${selectedItems.length} selected document(s) will be moved to Trash.`,
                      confirmLabel: isFr ? 'Mettre à la corbeille' : 'Move to Trash',
                      onConfirm: () => {
                        onMoveDocsToTrash(selectedItems.map((i) => i.id));
                        setSelectedIds([]);
                      },
                    })
                  }
                  className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Corbeille' : 'Move to Trash'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* File Browser Split: Left Filter Rail + Main Area */}
      <div className="grid grid-cols-1 lg:grid-cols-[210px_1fr] gap-5 items-start">
        {/* Internal Left Category Rail (horizontal pills on mobile) */}
        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const active = filterView === cat.id && !activeFolderId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setFilterView(cat.id);
                  setActiveFolderId(null);
                  setSelectedIds([]);
                }}
                className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#071738] dark:bg-blue-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border border-blue-100/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-300'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      active
                        ? 'text-sky-300 dark:text-white'
                        : cat.id === 'trash'
                        ? 'text-rose-500'
                        : 'text-blue-600 dark:text-sky-400'
                    }`}
                  />
                  <span>{cat.label}</span>
                </span>
                {typeof cat.count === 'number' && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {cat.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Main Content: Folders + Documents */}
        <div className="space-y-5 min-w-0">
          {/* Folders Section (when not in Trash/Shared) */}
          {filterView !== 'trash' && filterView !== 'shared' && folders.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                  {isFr ? 'Dossiers' : 'Folders'}
                </span>
                {activeFolderId && (
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(null)}
                    className="text-xs font-bold text-blue-600 hover:underline"
                  >
                    {isFr ? '← Tous les dossiers' : '← All folders'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {folders.map((folder) => {
                  const count = liveItems.filter((i) => i.folderId === folder.id).length;
                  const isOpen = activeFolderId === folder.id;
                  return (
                    <div
                      key={folder.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2 transition-colors ${
                        isOpen
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400'
                          : 'bg-white dark:bg-slate-900 border-blue-100 dark:border-slate-800 hover:border-blue-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveFolderId(isOpen ? null : folder.id)}
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                      >
                        <Folder className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#071738] dark:text-white truncate">
                            {folder.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {count} {isFr ? 'fichier(s)' : 'file(s)'}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label="Delete folder"
                        onClick={() =>
                          setConfirmState({
                            title: isFr ? 'Supprimer ce dossier ?' : 'Delete folder?',
                            description: isFr
                              ? `Le dossier « ${folder.name} » sera supprimé. Vos documents resteront dans « Tous les documents ».`
                              : `Folder "${folder.name}" will be removed. Your documents will stay safely in "All documents".`,
                            confirmLabel: isFr ? 'Supprimer le dossier' : 'Delete folder',
                            onConfirm: () => {
                              if (activeFolderId === folder.id) setActiveFolderId(null);
                              onDeleteFolder(folder.id);
                            },
                          })
                        }
                        className="w-6 h-6 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Documents Grid / List / Empty State */}
          {visibleItems.length === 0 ? (
            <EmptyState
              icon={filterView === 'trash' ? Trash2 : filterView === 'shared' ? Share2 : FileText}
              title={
                filterView === 'trash'
                  ? isFr
                    ? 'La corbeille est vide'
                    : 'Trash is empty'
                  : filterView === 'shared'
                  ? isFr
                    ? 'Aucun document partagé'
                    : 'No shared documents yet'
                  : isFr
                  ? 'Aucun document ici'
                  : 'No documents found here'
              }
              description={
                filterView === 'trash'
                  ? isFr
                    ? 'Les documents que vous supprimez apparaîtront ici avant suppression définitive.'
                    : 'Documents you move to Trash will appear here so you can restore them safely.'
                  : filterView === 'shared'
                  ? isFr
                    ? 'Les liens de partage et collaborations d’équipe apparaîtront ici.'
                    : 'Shared links and team collaboration files will appear here.'
                  : isFr
                  ? 'Créez un nouveau CV, une lettre ou ouvrez l’éditeur Word/PDF.'
                  : 'Create a new CV, draft a letter, or launch the Word & PDF Editor.'
              }
              actionLabel={
                filterView === 'trash' || filterView === 'shared'
                  ? undefined
                  : isFr
                  ? 'Créer un CV'
                  : 'Create CV'
              }
              onAction={onCreateCv}
              secondaryLabel={
                filterView === 'trash' || filterView === 'shared'
                  ? undefined
                  : isFr
                  ? 'Éditeur Word & PDF'
                  : 'Word & PDF Editor'
              }
              onSecondary={onOpenWordEditor}
            />
          ) : displayMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {visibleItems.map((item) => {
                const checked = selectedIds.includes(item.id);
                const folderName = item.folderId ? folderNameById.get(item.folderId) : null;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border p-4 transition-all flex flex-col justify-between gap-3 ${
                      checked
                        ? 'border-blue-600 ring-2 ring-blue-500/20'
                        : 'border-blue-100/90 dark:border-slate-800 hover:border-blue-400 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        {selectMode && (
                          <button
                            type="button"
                            onClick={() => toggleSelect(item.id)}
                            aria-label="Select item"
                            className="mt-1 text-blue-600 shrink-0"
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            filterView === 'trash'
                              ? toggleSelect(item.id)
                              : onOpenItem(item.id, item.kind)
                          }
                          className="flex items-start gap-2.5 min-w-0 text-left flex-1"
                        >
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              item.kind === 'cv'
                                ? 'bg-[#EEF4FF] dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {item.kind === 'cv' ? (
                              <Briefcase className="w-4 h-4" />
                            ) : (
                              <Mail className="w-4 h-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold text-[#071738] dark:text-white truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {item.subtitle}
                            </div>
                          </div>
                        </button>
                      </div>

                      {filterView !== 'trash' && (
                        <button
                          type="button"
                          onClick={() => onToggleStar(item.id)}
                          aria-label="Star"
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            item.starred
                              ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                              : 'text-slate-300 hover:text-amber-500'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${item.starred ? 'fill-current' : ''}`} />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold uppercase">
                        {item.kind === 'cv' ? 'CV' : isFr ? 'Lettre' : 'Letter'}
                      </span>
                      {folderName && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300 font-bold inline-flex items-center gap-1">
                          <Folder className="w-3 h-3" />
                          <span>{folderName}</span>
                        </span>
                      )}
                      <span className="ml-auto font-mono">
                        {formatBytesCompact(item.sizeBytes)}
                      </span>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5">
                      {filterView === 'trash' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onRestoreDocsFromTrash([item.id])}
                            className="h-7 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{isFr ? 'Restaurer' : 'Restore'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: isFr ? 'Supprimer définitivement ?' : 'Delete permanently?',
                                description: isFr
                                  ? `« ${item.title} » sera effacé définitivement.`
                                  : `"${item.title}" will be permanently deleted.`,
                                confirmLabel: isFr ? 'Supprimer' : 'Delete forever',
                                onConfirm: () =>
                                  onDeleteDocsPermanently([{ id: item.id, kind: item.kind }]),
                              })
                            }
                            className="h-7 px-2.5 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>{isFr ? 'Effacer' : 'Delete'}</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenItem(item.id, item.kind)}
                            className="h-7 px-2.5 rounded-lg bg-[#EEF4FF] dark:bg-slate-800 text-blue-700 dark:text-sky-300 hover:bg-blue-100 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <FileEdit className="w-3 h-3" />
                            <span>{isFr ? 'Ouvrir' : 'Open'}</span>
                          </button>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              title={isFr ? 'Détails du document' : 'View details'}
                              onClick={() => setDetailsItem(item)}
                              className="w-7 h-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center"
                            >
                              <Info className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={isFr ? 'Renommer' : 'Rename'}
                              onClick={() =>
                                setRenameTarget({
                                  id: item.id,
                                  kind: item.kind,
                                  value: item.title,
                                })
                              }
                              className="w-7 h-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={isFr ? 'Dupliquer' : 'Duplicate'}
                              onClick={() => onDuplicateItem(item.id, item.kind)}
                              className="w-7 h-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={isFr ? 'Déplacer dans un dossier' : 'Move to folder'}
                              onClick={() => setMoveModalIds([item.id])}
                              className="w-7 h-7 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center"
                            >
                              <FolderInput className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={isFr ? 'Corbeille' : 'Move to Trash'}
                              onClick={() =>
                                setConfirmState({
                                  title: isFr ? 'Déplacer vers la corbeille ?' : 'Move to Trash?',
                                  description: isFr
                                    ? `« ${item.title} » sera déplacé vers la corbeille (récupérable).`
                                    : `"${item.title}" will be moved to Trash (reversible).`,
                                  confirmLabel: isFr ? 'Corbeille' : 'Move to Trash',
                                  onConfirm: () => onMoveDocsToTrash([item.id]),
                                })
                              }
                              className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Compact List View */
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              {visibleItems.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFF] dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {selectMode && (
                        <button
                          type="button"
                          onClick={() => toggleSelect(item.id)}
                          aria-label="Select row"
                          className="text-blue-600 shrink-0"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          filterView === 'trash'
                            ? toggleSelect(item.id)
                            : onOpenItem(item.id, item.kind)
                        }
                        className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                      >
                        {item.kind === 'cv' ? (
                          <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
                        ) : (
                          <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <span className="text-xs sm:text-sm font-bold text-[#071738] dark:text-white truncate">
                          {item.title}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline text-[11px] font-mono text-slate-400">
                        {new Date(item.updatedAt).toLocaleDateString(isFr ? 'fr-FR' : 'en-US')}
                      </span>
                      {filterView === 'trash' ? (
                        <button
                          type="button"
                          onClick={() => onRestoreDocsFromTrash([item.id])}
                          className="h-7 px-2.5 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold"
                        >
                          {isFr ? 'Restaurer' : 'Restore'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onToggleStar(item.id)}
                            aria-label="Star"
                            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                              item.starred ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${item.starred ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenItem(item.id, item.kind)}
                            className="h-7 px-2.5 rounded-lg bg-[#EEF4FF] dark:bg-slate-800 text-blue-700 dark:text-sky-300 text-[11px] font-bold"
                          >
                            {isFr ? 'Ouvrir' : 'Open'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Create Letter shortcut */}
          {filterView === 'letter' && visibleItems.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onCreateLetter}
                className="h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isFr ? 'Nouvelle lettre' : 'New letter'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Create Folder Modal */}
      {newFolderOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setNewFolderOpen(false)}
          className="fixed inset-0 z-[70] bg-[#06132E]/55 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (newFolderName.trim()) {
                onCreateFolder(newFolderName.trim());
                setNewFolderName('');
                setNewFolderOpen(false);
              }
            }}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <h3 className="text-sm font-extrabold text-[#071738] dark:text-white">
              {isFr ? 'Créer un dossier' : 'Create new folder'}
            </h3>
            <input
              type="text"
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder={isFr ? 'Ex. Candidatures 2026, Visa...' : 'e.g. Job Search, Visa Docs...'}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-[#071738] dark:text-white focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewFolderOpen(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
              >
                {isFr ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                {isFr ? 'Créer' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Move to Folder Modal */}
      {moveModalIds && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setMoveModalIds(null)}
          className="fixed inset-0 z-[70] bg-[#06132E]/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-extrabold text-[#071738] dark:text-white">
              {isFr ? 'Déplacer dans un dossier' : 'Move to folder'}
            </h3>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  onMoveDocsToFolder(moveModalIds, null);
                  setMoveModalIds(null);
                  setSelectedIds([]);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 text-left text-xs font-bold text-[#071738] dark:text-slate-100"
              >
                {isFr ? 'Aucun dossier (Racine)' : 'No folder (Root)'}
              </button>
              {folders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    onMoveDocsToFolder(moveModalIds, f.id);
                    setMoveModalIds(null);
                    setSelectedIds([]);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 text-left text-xs font-bold text-[#071738] dark:text-slate-100 flex items-center gap-2"
                >
                  <Folder className="w-4 h-4 text-blue-600" />
                  <span>{f.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Rename Modal */}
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
                onRenameItem(renameTarget.id, renameTarget.kind, renameTarget.value.trim());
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

      {/* Document Details Modal */}
      {detailsItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailsItem(null)}
          className="fixed inset-0 z-[70] bg-[#06132E]/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#092D64] dark:text-white truncate">
                {detailsItem.title}
              </h3>
              <button
                type="button"
                onClick={() => setDetailsItem(null)}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500">{isFr ? 'Format' : 'Format'}</dt>
                <dd className="font-bold uppercase">{detailsItem.kind}</dd>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500">{isFr ? 'Taille' : 'Size'}</dt>
                <dd className="font-mono font-bold">{formatBytesCompact(detailsItem.sizeBytes)}</dd>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <dt className="text-slate-500">{isFr ? 'Dossier' : 'Folder'}</dt>
                <dd className="font-bold">
                  {detailsItem.folderId
                    ? folderNameById.get(detailsItem.folderId) || '—'
                    : isFr
                    ? 'Racine'
                    : 'Root'}
                </dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-slate-500">{isFr ? 'Dernière modification' : 'Last modified'}</dt>
                <dd className="font-mono">
                  {new Date(detailsItem.updatedAt).toLocaleString(isFr ? 'fr-FR' : 'en-US')}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const target = detailsItem;
                  setDetailsItem(null);
                  onOpenItem(target.id, target.kind);
                }}
                className="h-9 px-4 rounded-lg bg-[#092D64] text-white text-xs font-bold"
              >
                {isFr ? 'Ouvrir dans l’éditeur' : 'Open in editor'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Destructive Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || (isFr ? 'Confirmer' : 'Confirm')}
        cancelLabel={isFr ? 'Annuler' : 'Cancel'}
        tone="danger"
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          confirmState?.onConfirm();
          setConfirmState(null);
        }}
      />
    </div>
  );
};
