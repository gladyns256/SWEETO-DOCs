import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  FileEdit,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Sparkles,
  Star,
  Sun,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import { AppTheme } from '../utils/theme';
import { AuthenticatedUser } from './AuthPage';
import { AppNotificationItem, NotificationToggle } from './NotificationToggle';
import { SaveStatusBadge, SaveSyncState } from './ui/SaveStatusBadge';

export type ShellNavId =
  | 'dashboard'
  | 'documents'
  | 'recent'
  | 'starred'
  | 'shared'
  | 'templates'
  | 'trash'
  | 'settings';

export interface AppShellProps {
  locale: UILocale;
  theme: AppTheme;
  activeNav: ShellNavId;
  breadcrumb: string;
  workspaceName: string;
  workspaceMode: 'personal' | 'business';
  trashCount: number;
  planTier: 'free' | 'pro' | 'yearly';
  saveState: SaveSyncState;
  searchQuery: string;
  authUser: AuthenticatedUser | null;
  notificationsEnabled: boolean;
  notifications: AppNotificationItem[];
  onChangeSearchQuery: (q: string) => void;
  onSelectNav: (nav: ShellNavId) => void;
  onToggleWorkspaceMode: (mode: 'personal' | 'business') => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onOpenWordEditor: () => void;
  onOpenPdfStudio: () => void;
  onOpenCvBuilder: () => void;
  onOpenLetterStudio: () => void;
  onOpenBusinessDocs: () => void;
  onOpenPhotoStudio: () => void;
  onOpenConverter: () => void;
  onOpenAiStudio: () => void;
  onOpenPricing: () => void;
  onOpenHelp: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onLogout: () => void;
  onGoHome: () => void;
  onToggleNotifications: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onClearNotifications: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  locale,
  theme,
  activeNav,
  breadcrumb,
  workspaceName,
  workspaceMode,
  trashCount,
  planTier,
  saveState,
  searchQuery,
  authUser,
  notificationsEnabled,
  notifications,
  onChangeSearchQuery,
  onSelectNav,
  onToggleWorkspaceMode,
  onToggleLocale,
  onToggleTheme,
  onOpenWordEditor,
  onOpenPdfStudio,
  onOpenCvBuilder,
  onOpenLetterStudio,
  onOpenBusinessDocs,
  onOpenPhotoStudio,
  onOpenConverter,
  onOpenAiStudio,
  onOpenPricing,
  onOpenHelp,
  onOpenAuth,
  onLogout,
  onGoHome,
  onToggleNotifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onClearNotifications,
  children,
}) => {
  const isFr = locale === 'fr';
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Ctrl+K / Cmd+K global search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setCreateMenuOpen(false);
        setWsMenuOpen(false);
        setUserMenuOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const primaryNav: Array<{
    id: ShellNavId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: isFr ? 'Vue d’ensemble' : 'Overview', icon: LayoutDashboard },
    { id: 'documents', label: isFr ? 'Mes Documents' : 'My Documents', icon: FolderOpen },
    { id: 'recent', label: isFr ? 'Récents' : 'Recent', icon: Clock },
    { id: 'starred', label: isFr ? 'Favoris' : 'Starred', icon: Star },
    { id: 'shared', label: isFr ? 'Partagés' : 'Shared with me', icon: Share2 },
    { id: 'templates', label: isFr ? 'Modèles' : 'Templates', icon: LayoutGrid },
  ];

  const studioNav: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
  }> = [
    { id: 'word', label: isFr ? 'Éditeur Word' : 'Word Editor', icon: FileEdit, onClick: onOpenWordEditor },
    { id: 'pdf', label: isFr ? 'Studio PDF & OCR' : 'PDF Studio', icon: FileSpreadsheet, onClick: onOpenPdfStudio },
    { id: 'cv', label: isFr ? 'Créateur de CV' : 'CV Builder', icon: Briefcase, onClick: onOpenCvBuilder },
    { id: 'letter', label: isFr ? 'Studio Courriers' : 'Letter Studio', icon: Mail, onClick: onOpenLetterStudio },
    { id: 'invoice', label: isFr ? 'Factures & Devis' : 'Business Docs', icon: Receipt, onClick: onOpenBusinessDocs },
    { id: 'photo', label: isFr ? 'Photo Passeport' : 'Photo Studio', icon: Camera, onClick: onOpenPhotoStudio },
    { id: 'converter', label: isFr ? 'Convertisseur' : 'Converter', icon: RefreshCw, onClick: onOpenConverter },
    { id: 'ai', label: isFr ? 'Studio IA' : 'AI Studio', icon: Sparkles, onClick: onOpenAiStudio },
  ];

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const mini = !isMobileDrawer && collapsed;
    return (
      <div className="h-full flex flex-col bg-white dark:bg-[#0B162B] border-r border-blue-100/90 dark:border-slate-800 select-none">
        {/* Brand + Workspace Switcher */}
        <div className="h-14 px-3 flex items-center justify-between gap-2 border-b border-blue-100/80 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 min-w-0 text-left group"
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
                  {workspaceMode === 'business'
                    ? isFr
                      ? 'Espace Entreprise'
                      : 'Business Workspace'
                    : isFr
                    ? 'Espace Personnel'
                    : 'Personal Workspace'}
                </div>
              </div>
            )}
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={isFr ? 'Fermer le menu' : 'Close menu'}
              className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-7 h-7 rounded-lg text-slate-400 hover:text-[#071738] dark:hover:text-white hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Workspace Switcher Pill */}
        {!mini && (
          <div className="px-2.5 pt-2.5 pb-1 relative">
            <button
              type="button"
              onClick={() => setWsMenuOpen((o) => !o)}
              className="w-full px-2.5 py-2 rounded-xl bg-[#F4F8FF] dark:bg-slate-900 border border-blue-100 dark:border-slate-700 hover:border-blue-300 flex items-center justify-between gap-2 text-left transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                {workspaceMode === 'business' ? (
                  <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                ) : (
                  <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                )}
                <span className="text-xs font-bold text-[#071738] dark:text-slate-100 truncate">
                  {workspaceName}
                </span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
            {wsMenuOpen && (
              <div className="absolute left-2.5 right-2.5 top-14 z-30 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-xl p-1.5 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onToggleWorkspaceMode('personal');
                    setWsMenuOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 ${
                    workspaceMode === 'personal'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Personnel' : 'Personal'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleWorkspaceMode('business');
                    setWsMenuOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 ${
                    workspaceMode === 'business'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Équipe / Entreprise' : 'Business Team'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Scrollable Nav Items */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2.5 space-y-4">
          {/* Workspace Section */}
          <div className="space-y-0.5">
            {!mini && (
              <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                {isFr ? 'Espace de travail' : 'Workspace'}
              </div>
            )}
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={mini ? item.label : undefined}
                  onClick={() => {
                    onSelectNav(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full h-9 rounded-xl px-2.5 flex items-center gap-2.5 text-xs font-bold transition-colors ${
                    mini ? 'justify-center' : ''
                  } ${
                    active
                      ? 'bg-[#071738] dark:bg-blue-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/80'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-sky-300 dark:text-white' : 'text-blue-600 dark:text-sky-400'
                    }`}
                  />
                  {!mini && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Document Studios Section */}
          <div className="space-y-0.5">
            {!mini && (
              <div className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                {isFr ? 'Studios Documents' : 'Document Studios'}
              </div>
            )}
            {studioNav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={mini ? item.label : undefined}
                  onClick={() => {
                    item.onClick();
                    setMobileOpen(false);
                  }}
                  className={`w-full h-9 rounded-xl px-2.5 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/80 transition-colors ${
                    mini ? 'justify-center' : ''
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-blue-600 dark:text-sky-400" />
                  {!mini && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Utility Links */}
        <div className="p-2 border-t border-blue-100/80 dark:border-slate-800 space-y-0.5 shrink-0">
          <button
            type="button"
            title={mini ? (isFr ? 'Corbeille' : 'Trash') : undefined}
            onClick={() => {
              onSelectNav('trash');
              setMobileOpen(false);
            }}
            className={`w-full h-9 rounded-xl px-2.5 flex items-center justify-between gap-2 text-xs font-bold transition-colors ${
              mini ? 'justify-center' : ''
            } ${
              activeNav === 'trash'
                ? 'bg-rose-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/40'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Trash2
                className={`w-4 h-4 shrink-0 ${
                  activeNav === 'trash' ? 'text-white' : 'text-rose-500'
                }`}
              />
              {!mini && <span className="truncate">{isFr ? 'Corbeille' : 'Trash'}</span>}
            </span>
            {!mini && trashCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  activeNav === 'trash'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                }`}
              >
                {trashCount}
              </span>
            )}
          </button>

          <button
            type="button"
            title={mini ? (isFr ? 'Paramètres' : 'Settings') : undefined}
            onClick={() => {
              onSelectNav('settings');
              setMobileOpen(false);
            }}
            className={`w-full h-9 rounded-xl px-2.5 flex items-center gap-2.5 text-xs font-bold transition-colors ${
              mini ? 'justify-center' : ''
            } ${
              activeNav === 'settings'
                ? 'bg-[#071738] dark:bg-blue-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/80'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
            {!mini && <span className="truncate">{isFr ? 'Paramètres' : 'Settings'}</span>}
          </button>

          <button
            type="button"
            title={mini ? (isFr ? 'Aide & Support' : 'Help & Support') : undefined}
            onClick={() => {
              onOpenHelp();
              setMobileOpen(false);
            }}
            className={`w-full h-9 rounded-xl px-2.5 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-[#EEF4FF] dark:hover:bg-slate-800/80 transition-colors ${
              mini ? 'justify-center' : ''
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
            {!mini && <span className="truncate">{isFr ? 'Aide & Support' : 'Help & Support'}</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full flex bg-[#F4F8FF] dark:bg-[#081121] text-[#071738] dark:text-slate-100 transition-colors">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#06132E]/55 backdrop-blur-[1px]"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[82vw] max-w-[300px] h-full shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Right Column: Top Header + Content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Global Top Header (56px desktop / 48px mobile) */}
        <header className="sticky top-0 z-30 h-12 sm:h-14 px-2.5 sm:px-5 bg-white/95 dark:bg-[#0B162B]/95 backdrop-blur-md border-b border-blue-100/90 dark:border-slate-800 flex items-center justify-between gap-2">
          {/* Left: Mobile Menu + Desktop Toggle + Breadcrumb */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={isFr ? 'Ouvrir le menu' : 'Open menu'}
              className="lg:hidden w-8 h-8 rounded-lg border border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-900 text-[#071738] dark:text-slate-100 flex items-center justify-center shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex w-8 h-8 rounded-lg text-slate-500 hover:bg-blue-50 dark:hover:bg-slate-800 items-center justify-center shrink-0"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <div className="min-w-0 flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#071738] dark:text-white truncate">
              <span className="truncate">{breadcrumb}</span>
            </div>
            <div className="hidden xl:block ml-1">
              <SaveStatusBadge state={saveState} locale={locale} />
            </div>
          </div>

          {/* Center: Global Search (desktop/tablet) */}
          <div className="hidden md:flex items-center flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onChangeSearchQuery(e.target.value)}
                placeholder={
                  isFr ? 'Rechercher un document... (Ctrl+K)' : 'Search documents... (Ctrl+K)'
                }
                className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F4F8FF] dark:bg-slate-900 border border-blue-100 dark:border-slate-700 text-xs font-medium text-[#071738] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Right: Create New, Plan, Theme, Locale, Bell, Profile */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* + Create New Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCreateMenuOpen((o) => !o)}
                aria-label={isFr ? 'Créer un document' : 'Create new document'}
                aria-expanded={createMenuOpen}
                className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{isFr ? 'Créer' : 'Create'}</span>
              </button>
              {createMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-2xl p-1.5 z-40">
                  {[
                    {
                      label: isFr ? 'Nouveau document Word' : 'New Word document',
                      icon: FileEdit,
                      action: onOpenWordEditor,
                    },
                    {
                      label: isFr ? 'Éditer un PDF / Scan OCR' : 'Edit PDF / Scan OCR',
                      icon: FileSpreadsheet,
                      action: onOpenPdfStudio,
                    },
                    {
                      label: isFr ? 'Créer un CV' : 'Create CV',
                      icon: Briefcase,
                      action: onOpenCvBuilder,
                    },
                    {
                      label: isFr ? 'Lettre officielle / Visa' : 'Official / Visa Letter',
                      icon: Mail,
                      action: onOpenLetterStudio,
                    },
                    {
                      label: isFr ? 'Facture / Devis / Reçu' : 'Invoice / Quote / Receipt',
                      icon: Receipt,
                      action: onOpenBusinessDocs,
                    },
                    {
                      label: isFr ? 'Photo Passeport & ID' : 'Passport & ID Photo',
                      icon: Camera,
                      action: onOpenPhotoStudio,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setCreateMenuOpen(false);
                          item.action();
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#071738] dark:text-slate-100 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 flex items-center gap-2.5 text-left"
                      >
                        <Icon className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Upgrade Plan Indicator */}
            {planTier === 'free' && (
              <button
                type="button"
                onClick={onOpenPricing}
                className="hidden sm:inline-flex h-8 sm:h-9 px-3 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100 text-xs font-extrabold items-center gap-1.5 whitespace-nowrap"
              >
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                <span>{isFr ? 'Passer Pro' : 'Upgrade'}</span>
              </button>
            )}

            {/* Theme Toggle (Light / Dark) */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? (isFr ? 'Mode clair' : 'Light mode') : isFr ? 'Mode sombre' : 'Dark mode'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-900 text-[#071738] dark:text-amber-300 hover:bg-blue-100/70 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Language Pill */}
            <button
              type="button"
              onClick={onToggleLocale}
              className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-full border border-blue-100 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-900 text-[#071738] dark:text-slate-100 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>{locale.toUpperCase()}</span>
            </button>

            {/* Notifications */}
            <NotificationToggle
              locale={locale}
              enabled={notificationsEnabled}
              notifications={notifications}
              onToggleEnabled={onToggleNotifications}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onClearAll={onClearNotifications}
              compact
            />

            {/* Profile / Sign In */}
            {authUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((o) => !o)}
                  className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-full bg-[#071738] dark:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-extrabold uppercase">
                    {(authUser.displayName || authUser.email || 'U').slice(0, 1)}
                  </span>
                  <span className="hidden sm:inline max-w-[90px] truncate">
                    {authUser.displayName}
                  </span>
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 shadow-xl p-1.5 z-40">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onSelectNav('settings');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#071738] dark:text-slate-100 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Settings className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Paramètres' : 'Account Settings'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Déconnexion' : 'Sign Out'}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                aria-label={isFr ? 'Connexion' : 'Sign In'}
                className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-[#071738] dark:bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isFr ? 'Connexion' : 'Sign In'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Body */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
};
