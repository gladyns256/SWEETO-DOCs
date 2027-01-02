import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Camera,
  ChevronDown,
  FileEdit,
  FileSpreadsheet,
  FileText,
  Globe,
  HelpCircle,
  Info,
  Mail,
  Menu,
  Moon,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import { AppTheme } from '../utils/theme';
import { PublicFeatureSlug, PublicPageRoute } from '../utils/urlRouting';

export interface PublicSiteLayoutProps {
  locale: UILocale;
  theme: AppTheme;
  activePage: PublicPageRoute | null;
  isAuthenticated: boolean;
  onGoHome: () => void;
  onNavigatePublic: (page: PublicPageRoute) => void;
  onOpenTemplates: () => void;
  onOpenDashboard: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export const PublicSiteLayout: React.FC<PublicSiteLayoutProps> = ({
  locale,
  theme,
  activePage,
  isAuthenticated,
  onGoHome,
  onNavigatePublic,
  onOpenTemplates,
  onOpenDashboard,
  onOpenAuth,
  onToggleLocale,
  onToggleTheme,
  children,
}) => {
  const isFr = locale === 'fr';
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<'products' | 'resources' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [openMenu]);

  const productItems: Array<{
    slug: PublicFeatureSlug;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      slug: 'word-editor',
      label: isFr ? 'Éditeur Word' : 'Word Editor',
      desc: isFr ? 'Éditez et créez des DOCX propres' : 'Edit DOCX files & rich layouts',
      icon: FileEdit,
    },
    {
      slug: 'pdf-editor',
      label: isFr ? 'Studio PDF & OCR' : 'PDF Studio & OCR',
      desc: isFr ? 'Annotez, signez et éditez les scans' : 'Annotate, sign, organize & OCR scans',
      icon: FileSpreadsheet,
    },
    {
      slug: 'cv-builder',
      label: isFr ? 'Créateur de CV' : 'CV Builder',
      desc: isFr ? '54+ modèles pro + aperçu A4' : '54+ pro templates & live A4 preview',
      icon: Briefcase,
    },
    {
      slug: 'invoice-generator',
      label: isFr ? 'Factures & Devis' : 'Invoice Generator',
      desc: isFr ? 'Facture, Devis & Reçu FCFA / PDF' : 'Auto totals, tax & PDF invoices',
      icon: Receipt,
    },
    {
      slug: 'document-converter',
      label: isFr ? 'Convertisseur' : 'Document Converter',
      desc: isFr ? 'PDF, Word, Images & compression' : 'Convert, merge, split & compress',
      icon: RefreshCw,
    },
    {
      slug: 'ai-assistant',
      label: isFr ? 'Assistant IA' : 'AI Assistant',
      desc: isFr ? 'Rédiger, résumer et traduire' : 'Draft, rewrite, summarize & translate',
      icon: Sparkles,
    },
    {
      slug: 'photo-editor',
      label: isFr ? 'Photo Passeport' : 'Photo Studio',
      desc: isFr ? 'Formats biométriques 300 DPI' : '300 DPI ID & passport photo sheets',
      icon: Camera,
    },
  ];

  const navigateAndClose = (page: PublicPageRoute) => {
    setOpenMenu(null);
    setMobileOpen(false);
    onNavigatePublic(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] dark:bg-[#081121] text-[#14233B] dark:text-slate-100 transition-colors">
      {/* Shared Public Header — 72px desktop / 56px mobile */}
      <header
        className={`sticky top-0 z-40 h-14 sm:h-[72px] transition-all ${
          scrolled
            ? 'bg-white/95 dark:bg-[#0B162B]/95 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-sm'
            : 'bg-white/85 dark:bg-[#0B162B]/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/70'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-1.5 sm:gap-3">
          {/* Logo */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={isFr ? 'Ouvrir le menu' : 'Open menu'}
              className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 sm:gap-2.5 font-serif text-[13px] sm:text-xl font-extrabold tracking-tight text-[#092D64] dark:text-white whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#092D64] text-white flex items-center justify-center shadow-xs shrink-0">
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
              <span>SWEETO DOCs</span>
            </button>
          </div>

          {/* Center Public Nav */}
          <nav ref={navRef} className="hidden lg:flex items-center gap-1" aria-label="Public navigation">
            {/* Products Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenMenu((cur) => (cur === 'products' ? null : 'products'))
                }
                className={`h-9 px-3.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1 transition-colors ${
                  activePage?.kind === 'features' || activePage?.kind === 'feature-detail'
                    ? 'text-[#2463EB] bg-blue-50 dark:bg-blue-950/50'
                    : 'text-[#14233B] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{isFr ? 'Produits' : 'Products'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openMenu === 'products' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openMenu === 'products' && (
                <div className="absolute left-0 mt-2 w-[540px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3 z-50">
                    <div className="grid grid-cols-2 gap-1.5">
                      {productItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.slug}
                            type="button"
                            onClick={() =>
                              navigateAndClose({ kind: 'feature-detail', slug: item.slug })
                            }
                            className="p-2.5 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800 text-left flex items-start gap-2.5 transition-colors"
                          >
                            <span className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2463EB] dark:text-sky-400 flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#14233B] dark:text-white">
                                {item.label}
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                                {item.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between px-2">
                      <span className="text-[11px] font-medium text-[#64748B]">
                        {isFr ? 'Explorez tous les studios SWEETO DOCs' : 'Explore all SWEETO DOCs studios'}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigateAndClose({ kind: 'features' })}
                        className="text-xs font-bold text-[#2463EB] hover:underline inline-flex items-center gap-1"
                      >
                        <span>{isFr ? 'Toutes les fonctionnalités' : 'All features'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenTemplates}
              className="h-9 px-3.5 rounded-lg text-sm font-semibold text-[#14233B] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isFr ? 'Modèles' : 'Templates'}
            </button>

            <button
              type="button"
              onClick={() => navigateAndClose({ kind: 'pricing' })}
              className={`h-9 px-3.5 rounded-lg text-sm font-semibold transition-colors ${
                activePage?.kind === 'pricing'
                  ? 'text-[#2463EB] bg-blue-50 dark:bg-blue-950/50'
                  : 'text-[#14233B] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isFr ? 'Tarifs' : 'Pricing'}
            </button>

            {/* Resources Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenMenu((cur) => (cur === 'resources' ? null : 'resources'))
                }
                className={`h-9 px-3.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1 transition-colors ${
                  activePage?.kind === 'resources' ||
                  activePage?.kind === 'about' ||
                  activePage?.kind === 'contact'
                    ? 'text-[#2463EB] bg-blue-50 dark:bg-blue-950/50'
                    : 'text-[#14233B] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{isFr ? 'Ressources' : 'Resources'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openMenu === 'resources' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openMenu === 'resources' && (
                <div className="absolute left-0 mt-2 w-60 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-2 z-50 space-y-0.5">
                    {[
                      {
                        label: isFr ? 'Centre d’aide & Guides' : 'Help Center & Guides',
                        icon: HelpCircle,
                        page: { kind: 'resources' } as PublicPageRoute,
                      },
                      {
                        label: isFr ? 'À propos de SWEETO DOCs' : 'About SWEETO DOCs',
                        icon: Info,
                        page: { kind: 'about' } as PublicPageRoute,
                      },
                      {
                        label: isFr ? 'Sécurité & Confidentialité' : 'Security & Privacy',
                        icon: ShieldCheck,
                        page: { kind: 'legal', section: 'security' } as PublicPageRoute,
                      },
                      {
                        label: isFr ? 'Nous contacter' : 'Contact Support',
                        icon: Mail,
                        page: { kind: 'contact' } as PublicPageRoute,
                      },
                    ].map((r) => {
                      const Icon = r.icon;
                      return (
                        <button
                          key={r.label}
                          type="button"
                          onClick={() => navigateAndClose(r.page)}
                          className="w-full px-3 py-2 rounded-lg hover:bg-[#F5F7FB] dark:hover:bg-slate-800 text-xs font-bold text-[#14233B] dark:text-slate-100 flex items-center gap-2.5 text-left"
                        >
                          <Icon className="w-4 h-4 text-[#2463EB] shrink-0" />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
              )}
            </div>
          </nav>

          {/* Right Controls: Theme, Locale, Login, Get Started */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#14233B] dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleLocale}
              className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#2463EB]" />
              <span>{locale.toUpperCase()}</span>
            </button>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hidden sm:inline-flex h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-[#14233B] dark:text-slate-100 items-center"
              >
                {isFr ? 'Connexion' : 'Login'}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenDashboard}
              className="h-8 sm:h-9 px-2.5 sm:px-4 rounded-lg bg-[#092D64] dark:bg-[#2463EB] hover:bg-[#2463EB] text-white text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap"
            >
              <span>
                {isAuthenticated
                  ? isFr
                    ? 'Espace App'
                    : 'Open App'
                  : isFr
                  ? 'Commencer'
                  : 'Get Started'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 hidden sm:inline" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#092D64]/50 backdrop-blur-[1px]"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[82vw] max-w-[300px] h-full bg-white dark:bg-[#0B162B] border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-4 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="font-serif text-base font-extrabold text-[#092D64] dark:text-white">
                SWEETO DOCs
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {isFr ? 'Produits' : 'Products'}
              </div>
              <button
                type="button"
                onClick={() => navigateAndClose({ kind: 'features' })}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isFr ? 'Toutes les fonctionnalités' : 'All Features Overview'}
              </button>
              {productItems.map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'feature-detail', slug: p.slug })}
                  className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenTemplates();
                }}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isFr ? 'Modèles' : 'Templates'}
              </button>
              <button
                type="button"
                onClick={() => navigateAndClose({ kind: 'pricing' })}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isFr ? 'Tarifs' : 'Pricing'}
              </button>
              <button
                type="button"
                onClick={() => navigateAndClose({ kind: 'resources' })}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isFr ? 'Centre d’aide' : 'Help & Resources'}
              </button>
              <button
                type="button"
                onClick={() => navigateAndClose({ kind: 'about' })}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isFr ? 'À propos' : 'About'}
              </button>
              <button
                type="button"
                onClick={() => navigateAndClose({ kind: 'contact' })}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isFr ? 'Contact' : 'Contact'}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1">{children}</div>

      {/* Shared Public Footer */}
      <footer className="bg-[#092D64] text-white border-t border-white/10 mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-2 font-serif text-lg font-extrabold">
              <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <FileText className="w-4 h-4 text-sky-200" />
              </span>
              <span>SWEETO DOCs</span>
            </div>
            <p className="text-xs text-blue-100/80 max-w-sm leading-relaxed">
              {isFr
                ? 'Tous vos documents dans un seul espace pro : Word, PDF & OCR, CV, lettres officielles, factures FCFA et photos passeport 300 DPI.'
                : 'All your documents in one professional workspace: Word, PDF & OCR, CVs, official letters, invoices, and 300 DPI passport photos.'}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              {isFr ? 'Produits' : 'Products'}
            </h4>
            <ul className="space-y-1.5 text-xs text-blue-100/85">
              {productItems.slice(0, 5).map((p) => (
                <li key={p.slug}>
                  <button
                    type="button"
                    onClick={() => navigateAndClose({ kind: 'feature-detail', slug: p.slug })}
                    className="hover:text-white hover:underline"
                  >
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              {isFr ? 'Ressources' : 'Resources'}
            </h4>
            <ul className="space-y-1.5 text-xs text-blue-100/85">
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'features' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Toutes les fonctionnalités' : 'All Features'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'pricing' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Tarifs' : 'Pricing'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'resources' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Centre d’aide & Tutoriels' : 'Help Center & Guides'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'about' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'À propos' : 'About'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'contact' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Contact' : 'Contact'}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              {isFr ? 'Légal & Sécurité' : 'Legal & Security'}
            </h4>
            <ul className="space-y-1.5 text-xs text-blue-100/85">
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'legal', section: 'privacy' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'legal', section: 'terms' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Conditions d’utilisation' : 'Terms of Service'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'legal', section: 'cookies' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Politique de cookies' : 'Cookie Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateAndClose({ kind: 'legal', section: 'security' })}
                  className="hover:text-white hover:underline"
                >
                  {isFr ? 'Sécurité' : 'Security'}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8 text-center text-[11px] text-blue-100/70">
          © {new Date().getFullYear()} SWEETO DOCs · {isFr ? 'Tous droits réservés.' : 'All rights reserved.'}
        </div>
      </footer>
    </div>
  );
};
