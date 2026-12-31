import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Camera,
  Clock,
  Copy,
  Crown,
  FileEdit,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDrive,
  Lightbulb,
  Mail,
  MoreVertical,
  Pencil,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  formatBytesCompact,
  LibraryDocKind,
  UnifiedLibraryItem,
} from '../utils/documentLibrary';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';

export interface UnifiedDashboardViewProps {
  locale: UILocale;
  userName: string;
  workspaceName: string;
  planTier: 'free' | 'pro' | 'yearly';
  items: UnifiedLibraryItem[];
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  onOpenWordEditor: () => void;
  onOpenPdfStudio: () => void;
  onCreateCv: () => void;
  onOpenBusinessDocs: () => void;
  onOpenPhotoStudio: () => void;
  onOpenAiStudio: () => void;
  onUploadFile: () => void;
  onViewAllDocuments: () => void;
  onOpenItem: (id: string, kind: LibraryDocKind) => void;
  onDuplicateItem: (id: string, kind: LibraryDocKind) => void;
  onRenameItem: (id: string, kind: LibraryDocKind, nextTitle: string) => void;
  onToggleStar: (id: string) => void;
  onMoveToTrash: (id: string) => void;
  onOpenPricing: () => void;
}

export const UnifiedDashboardView: React.FC<UnifiedDashboardViewProps> = ({
  locale,
  userName,
  workspaceName,
  planTier,
  items,
  searchQuery,
  onChangeSearchQuery,
  onOpenWordEditor,
  onOpenPdfStudio,
  onCreateCv,
  onOpenBusinessDocs,
  onOpenPhotoStudio,
  onOpenAiStudio,
  onUploadFile,
  onViewAllDocuments,
  onOpenItem,
  onDuplicateItem,
  onRenameItem,
  onToggleStar,
  onMoveToTrash,
  onOpenPricing,
}) => {
  const isFr = locale === 'fr';
  const [tab, setTab] = useState<'recent' | 'starred' | 'all'>('recent');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<{
    id: string;
    kind: LibraryDocKind;
    value: string;
  } | null>(null);
  const [trashTarget, setTrashTarget] = useState<UnifiedLibraryItem | null>(null);

  const activeItems = useMemo(() => items.filter((it) => !it.trashedAt), [items]);
  const totalBytes = useMemo(
    () => activeItems.reduce((sum, it) => sum + it.sizeBytes, 0),
    [activeItems]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = activeItems;
    if (tab === 'starred') {
      list = list.filter((it) => it.starred);
    }
    if (q) {
      list = list.filter(
        (it) =>
          it.title.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q)
      );
    }
    return tab === 'recent' ? list.slice(0, 8) : list;
  }, [activeItems, tab, searchQuery]);

  const quickActions = [
    {
      title: isFr ? 'Nouveau document Word' : 'New Word document',
      desc: isFr ? 'Créer et formater vos documents' : 'Create & format rich documents',
      icon: FileEdit,
      accent: 'bg-blue-600 text-white',
      onClick: onOpenWordEditor,
    },
    {
      title: isFr ? 'Éditer un PDF / OCR' : 'Edit PDF / OCR',
      desc: isFr ? 'Texte, signature, scan OCR, pages' : 'Text, sign, scanned OCR & pages',
      icon: FileSpreadsheet,
      accent: 'bg-[#071738] text-sky-300',
      onClick: onOpenPdfStudio,
    },
    {
      title: isFr ? 'Créer un CV' : 'Create CV',
      desc: isFr ? '54+ modèles pro + score ATS' : '54+ pro templates + ATS check',
      icon: Briefcase,
      accent: 'bg-indigo-600 text-white',
      onClick: onCreateCv,
    },
    {
      title: isFr ? 'Facture / Devis / Reçu' : 'Create invoice',
      desc: isFr ? 'FCFA, TVA auto, tampon PAYÉ' : 'Auto totals, tax & WhatsApp PDF',
      icon: Receipt,
      accent: 'bg-emerald-600 text-white',
      onClick: onOpenBusinessDocs,
    },
    {
      title: isFr ? 'Photo Passeport & ID' : 'Passport photo',
      desc: isFr ? '300 DPI ICAO + planche 4/6/8' : 'Biometric presets & print sheet',
      icon: Camera,
      accent: 'bg-sky-600 text-white',
      onClick: onOpenPhotoStudio,
    },
    {
      title: isFr ? 'Assistant IA (Visa & Docs)' : 'AI Assistant',
      desc: isFr ? 'Générer, traduire, améliorer' : 'Draft, translate & improve docs',
      icon: Sparkles,
      accent: 'bg-gradient-to-br from-[#071738] to-blue-600 text-sky-200',
      onClick: onOpenAiStudio,
    },
  ];

  const storageCapBytes =
    planTier === 'yearly'
      ? 50 * 1024 * 1024
      : planTier === 'pro'
      ? 20 * 1024 * 1024
      : 5 * 1024 * 1024;
  const storagePct = Math.min(100, Math.round((totalBytes / storageCapBytes) * 100));

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6 sm:space-y-8">
      {/* Top Welcome Hero Strip */}
      <section className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#071738] via-[#0B2351] to-[#123B8A] text-white p-5 sm:p-7 shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-sky-200">
            <span>{workspaceName}</span>
          </div>
          <h1 className="font-serif text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight">
            {isFr
              ? `Bonjour${userName ? `, ${userName}` : ''} — prêt à créer ?`
              : `Welcome back${userName ? `, ${userName}` : ''}`}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/85 max-w-xl">
            {isFr
              ? 'Tous vos CV, courriers, PDF, factures et photos d’identité dans un seul espace de travail fluide.'
              : 'All your CVs, Word & PDF files, official letters, invoices, and ID photos in one workspace.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onUploadFile}
            className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isFr ? 'Importer un fichier' : 'Upload file'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenWordEditor}
            className="h-10 px-5 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            <span>{isFr ? 'Nouveau document' : 'Create document'}</span>
          </button>
        </div>
      </section>

      {/* Mobile Search Input */}
      <div className="md:hidden relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onChangeSearchQuery(e.target.value)}
          placeholder={isFr ? 'Rechercher vos documents...' : 'Search your documents...'}
          className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 text-xs font-medium text-[#071738] dark:text-slate-100 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* 6 Quick-Action Studio Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            {isFr ? 'Actions rapides · Studios' : 'Quick actions · Studios'}
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {quickActions.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={card.onClick}
                className="group text-left p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <span
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${card.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold text-[#071738] dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-300 truncate">
                    {card.title}
                  </div>
                  <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {card.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Middle Section: Recent / Starred / All Documents */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800">
            {(
              [
                { id: 'recent', label: isFr ? 'Récents' : 'Recent', icon: Clock },
                { id: 'starred', label: isFr ? 'Favoris' : 'Starred', icon: Star },
                { id: 'all', label: isFr ? 'Tous' : 'All', icon: FolderOpen },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-[#071738] dark:bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#071738] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onViewAllDocuments}
            className="text-xs font-bold text-blue-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
          >
            <span>{isFr ? 'Gérer tous mes documents' : 'Manage all documents'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {filteredItems.length === 0 ? (
          <EmptyState
            icon={tab === 'starred' ? Star : FileText}
            title={
              tab === 'starred'
                ? isFr
                  ? 'Aucun document favori'
                  : 'No starred documents yet'
                : isFr
                ? 'Votre espace est prêt'
                : 'Your workspace is clean and ready'
            }
            description={
              tab === 'starred'
                ? isFr
                  ? 'Cliquez sur l’étoile d’un document pour le retrouver instantanément ici.'
                  : 'Click the star icon on any document to pin it here for quick access.'
                : isFr
                ? 'Créez un CV, importez un PDF/Word ou générez une lettre avec l’IA — vos brouillons apparaîtront ici.'
                : 'Create a CV, open the Word & PDF Editor, or draft a letter — your saved work will appear here.'
            }
            actionLabel={isFr ? 'Créer un CV' : 'Create a CV'}
            onAction={onCreateCv}
            secondaryLabel={isFr ? 'Ouvrir l’éditeur Word/PDF' : 'Open Word/PDF Editor'}
            onSecondary={onOpenWordEditor}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="group relative rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenItem(item.id, item.kind)}
                    className="flex items-start gap-3 min-w-0 text-left flex-1"
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        item.kind === 'cv'
                          ? 'bg-[#EEF4FF] dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                          : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {item.kind === 'cv' ? (
                        <Briefcase className="w-5 h-5" />
                      ) : (
                        <Mail className="w-5 h-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-[#071738] dark:text-white truncate group-hover:text-blue-700 dark:group-hover:text-sky-300">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStar(item.id)}
                      aria-label={isFr ? 'Favori' : 'Star'}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                        item.starred
                          ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                          : 'text-slate-300 hover:text-amber-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${item.starred ? 'fill-current' : ''}`} />
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setMenuId((cur) => (cur === item.id ? null : item.id))}
                        aria-label="More actions"
                        className="w-7 h-7 rounded-lg text-slate-400 hover:text-[#071738] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {menuId === item.id && (
                        <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-xl p-1 z-30">
                          <button
                            type="button"
                            onClick={() => {
                              setMenuId(null);
                              onOpenItem(item.id, item.kind);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#071738] dark:text-slate-100 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 flex items-center gap-2"
                          >
                            <FileEdit className="w-3.5 h-3.5 text-blue-600" />
                            <span>{isFr ? 'Ouvrir' : 'Open'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuId(null);
                              setRenameTarget({
                                id: item.id,
                                kind: item.kind,
                                value: item.title,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#071738] dark:text-slate-100 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 flex items-center gap-2"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-500" />
                            <span>{isFr ? 'Renommer' : 'Rename'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuId(null);
                              onDuplicateItem(item.id, item.kind);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#071738] dark:text-slate-100 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 flex items-center gap-2"
                          >
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            <span>{isFr ? 'Dupliquer' : 'Duplicate'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuId(null);
                              setTrashTarget(item);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isFr ? 'Corbeille' : 'Move to Trash'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-bold uppercase text-[10px]">
                    {item.kind === 'cv' ? 'CV' : isFr ? 'Lettre' : 'Letter'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {new Date(item.updatedAt).toLocaleDateString(isFr ? 'fr-FR' : 'en-US', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Row: Storage Usage, Current Plan & Tips */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#071738] dark:text-white inline-flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-blue-600" />
              <span>{isFr ? 'Stockage utilisé' : 'Storage usage'}</span>
            </span>
            <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
              {formatBytesCompact(totalBytes)} / {formatBytesCompact(storageCapBytes)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${Math.max(4, storagePct)}%` }}
              className="h-full rounded-full bg-blue-600 transition-all"
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {activeItems.length}{' '}
            {isFr ? 'document(s) actif(s) dans votre espace.' : 'active document(s) in your workspace.'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#071738] dark:text-white inline-flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-500" />
              <span>{isFr ? 'Formule actuelle' : 'Current plan'}</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300 text-[11px] font-extrabold uppercase">
              {planTier === 'yearly' ? (isFr ? 'Annuel' : 'Yearly') : planTier === 'pro' ? 'Pro' : isFr ? 'Gratuit' : 'Free'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {isFr
              ? 'Édition et aperçu gratuits. Débloquez les exports HD avec un Pass 24h ou un abonnement Pro.'
              : 'Editing & previews are free. Unlock HD downloads with a 24h Pass or Pro plan.'}
          </p>
          <button
            type="button"
            onClick={onOpenPricing}
            className="self-start h-8 px-3.5 rounded-full bg-[#071738] dark:bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold"
          >
            {isFr ? 'Voir les tarifs' : 'View plans'}
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-100/90 dark:border-slate-800 p-5 space-y-2.5">
          <div className="text-xs font-extrabold text-[#071738] dark:text-white inline-flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-blue-600" />
            <span>{isFr ? 'Astuce rapide' : 'Quick tip'}</span>
          </div>
          <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {isFr
              ? 'Appuyez sur Ctrl+K à tout moment pour rechercher un document, ou importez un PDF scanné dans le Studio PDF pour modifier son texte directement via OCR.'
              : 'Press Ctrl+K anytime to search documents, or upload a scanned PDF in PDF Studio to edit detected words directly with browser OCR.'}
          </p>
        </div>
      </section>

      {/* Inline Rename Modal */}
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

      {/* Move to Trash Confirmation */}
      <ConfirmDialog
        open={Boolean(trashTarget)}
        title={isFr ? 'Déplacer vers la corbeille ?' : 'Move document to Trash?'}
        description={
          isFr
            ? `« ${trashTarget?.title || ''} » sera déplacé dans la corbeille. Vous pourrez le restaurer à tout moment.`
            : `"${trashTarget?.title || ''}" will be moved to Trash. You can restore it anytime from the Trash tab.`
        }
        confirmLabel={isFr ? 'Mettre à la corbeille' : 'Move to Trash'}
        cancelLabel={isFr ? 'Annuler' : 'Cancel'}
        tone="danger"
        onCancel={() => setTrashTarget(null)}
        onConfirm={() => {
          if (trashTarget) onMoveToTrash(trashTarget.id);
          setTrashTarget(null);
        }}
      />
    </div>
  );
};
