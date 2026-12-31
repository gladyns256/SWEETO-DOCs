import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileEdit,
  FilePenLine,
  FileText,
  FileX2,
  Fingerprint,
  FolderOpen,
  Globe,
  LayoutDashboard,
  Layers,
  LayoutList,
  Loader2,
  Menu,
  Moon,
  Receipt,
  RefreshCw,
  ScanSearch,
  ShieldCheck,
  Shrink,
  Sparkles,
  Sun,
  Upload,
  UserCircle2,
  UserSquare2,
  Video,
} from 'lucide-react';
import { DOCUMENT_UPLOAD_ACCEPT } from '../utils/fileUpload';
import {
  ACCENT_TOKENS,
  PRIMARY_ACCENT_IDS,
  STARTER_COVER_LETTERS,
  STARTER_DOCUMENTS,
  TEMPLATE_CATALOG,
} from '../data/presets';
import { ALL_PROFESSION_TEMPLATES } from '../data/professionTemplates';
import {
  BuiltInTemplateId,
  CVAccentId,
  CVDocument,
  ProfileDefaults,
  StudioView,
  UILocale,
} from '../types/cv';
import { CareerSuiteTabId } from './CareerSuiteModal';
import { CoverLetterPreview } from './CoverLetterPreview';
import { CVDocumentPreview } from './CVDocumentPreview';
import { LegalTabId } from './LegalInfoModal';
import { PricingPlansSection } from './PricingPlansSection';
import { AppNotificationItem, NotificationToggle } from './NotificationToggle';
import { UserPlanTier } from '../data/templateAccess';
import { AppTheme } from '../utils/theme';

interface HomeLandingPageProps {
  locale: UILocale;
  theme?: AppTheme;
  onToggleTheme?: () => void;
  documentCount: number;
  letterCount: number;
  trackedJobCount?: number;
  profileDefaults: ProfileDefaults;
  planTier?: UserPlanTier;
  proUnlocked?: boolean;
  onUpgradePro?: (tier?: UserPlanTier) => void;
  onToggleLocale: () => void;
  onOpenSidebar: () => void;
  onOpenProfile: () => void;
  onStartWithTemplate: (templateId: BuiltInTemplateId, accent: CVAccentId) => void;
  onOpenTemplatesPage: () => void;
  onOpenWorkspace: (
    tab?: Extract<StudioView, 'library' | 'templates' | 'documents' | 'letters'>
  ) => void;
  onCreateCoverLetter: () => void;
  importingDocument?: boolean;
  onImportCVFile: (file: File) => void;
  onOpenAIDraft?: () => void;
  onOpenResignationBuilder?: () => void;
  onOpenResumeChecker?: () => void;
  onOpenHeadshotPro?: () => void;
  onOpenSkillsGenerator?: () => void;
  onOpenSummaryGenerator?: () => void;
  onOpenConverter?: (
    tool?:
      | 'pdf-to-word'
      | 'pdf-to-image'
      | 'image-to-word'
      | 'image-to-pdf'
      | 'word-to-pdf'
      | 'merge-split'
      | 'compress'
  ) => void;
  onOpenDocEditor?: () => void;
  onOpenSmartLetters?: () => void;
  onOpenInvoiceStudio?: () => void;
  onOpenCareerSuite?: (tab: CareerSuiteTabId) => void;
  authUser?: { id: string; displayName: string; email: string } | null;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
  notificationsEnabled?: boolean;
  notifications?: AppNotificationItem[];
  onToggleNotifications?: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onClearNotifications?: () => void;
  onOpenLegal?: (tab: LegalTabId) => void;
  onOpenCookieSettings?: () => void;
}

interface HeroShowcaseSlide {
  templateId: BuiltInTemplateId;
  defaultAccent: CVAccentId;
  docIndex: number;
}

const HERO_SHOWCASE_SLIDES: HeroShowcaseSlide[] = [
  { templateId: 'circulaire', defaultAccent: 'cobalt', docIndex: 1 },
  { templateId: 'elegant', defaultAccent: 'pine', docIndex: 0 },
  { templateId: 'moderne', defaultAccent: 'cobalt', docIndex: 1 },
  { templateId: 'swiss', defaultAccent: 'burgundy', docIndex: 0 },
  { templateId: 'editorial', defaultAccent: 'slate', docIndex: 0 },
  { templateId: 'executive', defaultAccent: 'cobalt', docIndex: 1 },
];

/** Silky scroll-triggered reveal wrapper */
const SmoothReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}> = ({ children, className = '', delayMs = 0 }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 sweeto-ease will-change-transform ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const HomeLandingPage: React.FC<HomeLandingPageProps> = ({
  locale,
  theme = 'light',
  onToggleTheme,
  documentCount,
  letterCount,
  trackedJobCount = 0,
  profileDefaults,
  planTier,
  proUnlocked = false,
  onUpgradePro,
  onToggleLocale,
  onOpenSidebar,
  onOpenProfile,
  onStartWithTemplate,
  onOpenTemplatesPage,
  onOpenWorkspace,
  onCreateCoverLetter,
  importingDocument = false,
  onImportCVFile,
  onOpenAIDraft,
  onOpenResignationBuilder,
  onOpenResumeChecker,
  onOpenHeadshotPro,
  onOpenSkillsGenerator,
  onOpenSummaryGenerator,
  onOpenConverter,
  onOpenDocEditor,
  onOpenSmartLetters,
  onOpenInvoiceStudio,
  onOpenCareerSuite,
  authUser,
  onOpenAuth,
  notificationsEnabled = true,
  notifications = [],
  onToggleNotifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onClearNotifications,
  onOpenLegal,
  onOpenCookieSettings,
}) => {
  const isFr = locale === 'fr';
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroAccentOverride, setHeroAccentOverride] = useState<CVAccentId | null>(null);
  const [carouselHovered, setCarouselHovered] = useState(false);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const featuresMenuRef = useRef<HTMLDivElement | null>(null);

  const activeHeroSlide = HERO_SHOWCASE_SLIDES[heroSlideIdx] ?? HERO_SHOWCASE_SLIDES[0];
  const heroTemplate = activeHeroSlide.templateId;
  const heroAccent = heroAccentOverride ?? activeHeroSlide.defaultAccent;
  const activeTemplateMeta = TEMPLATE_CATALOG.find((t) => t.id === heroTemplate);

  // Subtle glass elevation on scroll
  useEffect(() => {
    const onScroll = () => setHeaderScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Smooth auto-cycling across hero CV templates (pauses cleanly on hover)
  useEffect(() => {
    if (carouselHovered) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_SHOWCASE_SLIDES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [carouselHovered]);

  useEffect(() => {
    if (!featuresOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (featuresMenuRef.current && !featuresMenuRef.current.contains(e.target as Node)) {
        setFeaturesOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFeaturesOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [featuresOpen]);

  const runFeature = (fn?: () => void) => {
    setFeaturesOpen(false);
    fn?.();
  };

  const stepHeroSlide = (delta: number) => {
    setHeroSlideIdx(
      (prev) => (prev + delta + HERO_SHOWCASE_SLIDES.length) % HERO_SHOWCASE_SLIDES.length
    );
  };

  const heroSlideDocs = useMemo<CVDocument[]>(() => {
    return HERO_SHOWCASE_SLIDES.map((slide) => {
      const base =
        STARTER_DOCUMENTS[slide.docIndex] || STARTER_DOCUMENTS[1] || STARTER_DOCUMENTS[0];
      return {
        ...base,
        templateId: slide.templateId,
        design: {
          ...base.design,
          accent: heroAccentOverride ?? slide.defaultAccent,
        },
      };
    });
  }, [heroAccentOverride]);

  const sampleLetter = useMemo(() => {
    const base = STARTER_COVER_LETTERS[0];
    return {
      ...base,
      templateId: heroTemplate,
      design: {
        ...base.design,
        accent: heroAccent,
      },
    };
  }, [heroTemplate, heroAccent]);

  const toolGroups: Array<{
    id: string;
    step: string;
    eyebrow: string;
    title: string;
    accentBg: string;
    items: Array<{
      id: string;
      label: string;
      desc: string;
      icon: React.ComponentType<{ className?: string }>;
      featured?: boolean;
      tag?: string;
      onClick: () => void;
    }>;
  }> = [
    {
      id: 'builders',
      step: '01',
      eyebrow: isFr ? 'Rédaction & Design' : 'Design & Drafting',
      title: isFr ? 'Création de candidatures' : 'Application Builders',
      accentBg: 'from-[#071738] to-[#123B8A]',
      items: [
        {
          id: 'resume-builder',
          label: isFr ? 'Créateur de CV' : 'Resume Builder',
          desc: isFr
            ? 'Modèles ATS avec aperçu A4 & US Letter'
            : 'ATS-ready layouts with live preview',
          icon: FilePenLine,
          featured: true,
          onClick: () => onStartWithTemplate(heroTemplate, heroAccent),
        },
        {
          id: 'cover-letter',
          label: isFr ? 'Lettre de motivation' : 'Cover Letter Builder',
          desc: isFr
            ? 'Assortie automatiquement à votre CV'
            : 'Automatically styled to match your CV',
          icon: FileCheck2,
          onClick: onCreateCoverLetter,
        },
        {
          id: 'resignation-letter',
          label: isFr ? 'Lettre de démission' : 'Resignation letter builder',
          desc: isFr
            ? 'Préavis clair et ton professionnel'
            : 'Clear, polite formal notice drafts',
          icon: FileX2,
          onClick: () => onOpenResignationBuilder?.(),
        },
        {
          id: 'headshot-pro',
          label: 'Headshot Pro',
          desc: isFr
            ? 'Cadrage et retouche photo pour CV'
            : 'Clean studio portrait framing for CVs',
          icon: UserSquare2,
          onClick: () => onOpenHeadshotPro?.(),
        },
      ],
    },
    {
      id: 'documents-ai',
      step: '02',
      eyebrow: isFr ? 'Intelligence & Fichiers' : 'AI & Documents',
      title: isFr ? 'Documents & outils IA' : 'Document & AI Tools',
      accentBg: 'from-[#1245B5] to-[#2563EB]',
      items: [
        {
          id: 'resume-checker',
          label: isFr ? 'Vérificateur de CV IA' : 'Resume checker',
          desc: isFr
            ? 'Compétences manquantes, ATS et ciblage'
            : 'Audit missing skills, formatting & fit',
          icon: ScanSearch,
          onClick: () => onOpenResumeChecker?.(),
        },
        {
          id: 'doc-editor',
          label: isFr ? 'Éditeur Word & PDF' : 'Word & PDF editor',
          desc: isFr
            ? 'Importez et modifiez vos fichiers DOCX/PDF'
            : 'Upload and edit DOCX or PDF files live',
          icon: FileEdit,
          onClick: () => onOpenDocEditor?.(),
        },
        {
          id: 'converter',
          label: isFr ? 'Convertisseur PDF / Word' : 'PDF / Word converter',
          desc: isFr
            ? 'Convertir, fusionner ou extraire des pages'
            : 'Convert, merge, or split documents fast',
          icon: RefreshCw,
          onClick: () => onOpenConverter?.('pdf-to-word'),
        },
        {
          id: 'career-test',
          label: isFr ? 'Test de carrière' : 'Career test',
          desc: isFr
            ? 'Métiers recommandés et fourchettes salariales'
            : 'Discover matched roles & salary ranges',
          icon: Fingerprint,
          onClick: () => onOpenCareerSuite?.('career-test'),
        },
      ],
    },
    {
      id: 'career-suite',
      step: '03',
      eyebrow: isFr ? 'Accélérateur d’embauche' : 'Hiring Velocity',
      title: isFr ? 'Emploi & entretiens' : 'Job & Interview Suite',
      accentBg: 'from-[#0B2351] to-[#1D4ED8]',
      items: [
        {
          id: 'job-search',
          label: isFr ? 'Recherche d’emploi' : 'Job search',
          desc: isFr
            ? 'Offres en direct adaptées à votre profil'
            : 'Live openings matched to your background',
          icon: Briefcase,
          tag: 'Pro',
          onClick: () => onOpenCareerSuite?.('job-search'),
        },
        {
          id: 'remote-job',
          label: isFr ? 'Emploi à distance' : 'Remote job',
          desc: isFr
            ? 'Postes 100 % télétravail partout dans le monde'
            : 'Verified remote opportunities worldwide',
          icon: Globe,
          onClick: () => onOpenCareerSuite?.('remote-job'),
        },
        {
          id: 'job-tracker',
          label: isFr ? 'Suivi candidatures' : 'Job tracker',
          desc: isFr
            ? 'Suivez chaque étape jusqu’à l’offre'
            : 'Track applications from Saved to Offer',
          icon: LayoutList,
          tag: trackedJobCount > 0 ? String(trackedJobCount) : 'Pro',
          onClick: () => onOpenCareerSuite?.('job-tracker'),
        },
        {
          id: 'interview-prep',
          label: isFr ? 'Préparation d’entretien' : 'Interview prep',
          desc: isFr
            ? 'Questions ciblées et retours sur vos réponses'
            : 'Role-specific questions & answer coaching',
          icon: Video,
          tag: 'Pro',
          onClick: () => onOpenCareerSuite?.('interview-prep'),
        },
      ],
    },
  ];

  const proofMetrics = [
    {
      value: `${ALL_PROFESSION_TEMPLATES.length}+`,
      label: isFr ? 'Modèles métiers prêts ATS' : 'ATS-ready profession layouts',
    },
    {
      value: 'A4 · US',
      label: isFr ? 'Export PDF vectoriel & Word' : 'Vector PDF & editable DOCX',
    },
    {
      value: '12',
      label: isFr ? 'Outils CV, PDF & carrière intégrés' : 'Integrated CV, PDF & career tools',
    },
    {
      value: '100%',
      label: isFr ? 'Synchronisé dans Ma bibliothèque' : 'Synced inside My Library',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBFD] dark:bg-[#081121] text-[#071738] dark:text-slate-100 flex flex-col overflow-x-clip transition-colors">
      {/* Floating Frosted Glass Header */}
      <header
        className={`fixed top-0 inset-x-0 z-40 h-14 sm:h-16 transition-all duration-300 sweeto-ease ${
          headerScrolled
            ? 'bg-white/92 dark:bg-[#0B162B]/92 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 shadow-[0_12px_36px_-18px_rgba(7,23,56,0.16)]'
            : 'bg-white/75 dark:bg-[#0B162B]/75 backdrop-blur-md border-b border-slate-200/40 dark:border-slate-800/60'
        }`}
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-1.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenSidebar}
              aria-label={isFr ? 'Ouvrir le menu latéral' : 'Open sidebar menu'}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#071738] dark:text-slate-100 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/70 dark:hover:bg-slate-800 flex items-center justify-center transition-all duration-200 sweeto-ease active:scale-95 shrink-0"
            >
              <Menu className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </button>
            <a
              href="#top"
              className="group inline-flex items-center gap-1.5 sm:gap-2.5 font-serif text-[15px] sm:text-xl font-extrabold tracking-tight text-[#071738] dark:text-white whitespace-nowrap min-w-0"
            >
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-[#071738] via-[#123B8A] to-blue-600 flex items-center justify-center shadow-md shadow-blue-900/20 group-hover:scale-105 transition-transform duration-300 sweeto-ease shrink-0">
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
              </span>
              <span className="tracking-[-0.02em] truncate">SWEETO DOCs</span>
            </a>
          </div>

          {/* Center Pill Navigation */}
          <nav
            aria-label={isFr ? 'Navigation principale' : 'Primary navigation'}
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-slate-100/85 dark:bg-slate-900/90 border border-slate-200/75 dark:border-slate-800"
          >
            <button
              type="button"
              onClick={() => onOpenWorkspace('library')}
              className="px-3.5 py-1.5 rounded-full text-[13px] font-bold text-[#071738] dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xs inline-flex items-center gap-1.5 transition-all duration-200 sweeto-ease whitespace-nowrap shrink-0"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>{isFr ? 'Tableau de bord' : 'Dashboard'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenWorkspace('documents')}
              className="px-3.5 py-1.5 rounded-full text-[13px] font-semibold text-[#071738] dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xs inline-flex items-center gap-1.5 transition-all duration-200 sweeto-ease whitespace-nowrap shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>{isFr ? 'Mes Documents' : 'My Documents'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenTemplatesPage}
              className="px-3.5 py-1.5 rounded-full text-[13px] font-semibold text-[#071738] dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xs transition-all duration-200 sweeto-ease whitespace-nowrap shrink-0"
            >
              {isFr ? 'Modèles' : 'Templates'}
            </button>

            <div ref={featuresMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={featuresOpen}
                aria-haspopup="menu"
                onClick={() => setFeaturesOpen((prev) => !prev)}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-bold inline-flex items-center gap-1 transition-all duration-200 sweeto-ease whitespace-nowrap shrink-0 ${
                  featuresOpen
                    ? 'bg-[#071738] text-white shadow-sm'
                    : 'text-[#071738] dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-300 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xs'
                }`}
              >
                <span>{isFr ? 'Studios & Outils' : 'Studios & Tools'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-300 sweeto-ease ${
                    featuresOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {featuresOpen && (
                <>
                  {/* Subtle backdrop so underlying page text never distracts or bleeds through */}
                  <div
                    aria-hidden="true"
                    onClick={() => setFeaturesOpen(false)}
                    className="fixed inset-x-0 top-16 bottom-0 bg-[#06132E]/22 backdrop-blur-[2px] z-40"
                  />

                  <div
                    role="menu"
                    className="animate-sweeto-dropdown fixed top-[74px] left-1/2 -translate-x-1/2 w-[780px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-3xl bg-white border border-slate-200/90 shadow-[0_32px_80px_-18px_rgba(6,19,46,0.36)] z-50"
                  >
                    {/* Crisp Top Accent Bar */}
                    <div
                      aria-hidden="true"
                      className="h-1 w-full bg-gradient-to-r from-[#071738] via-blue-600 to-sky-400"
                    />

                    <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Column 1: Prepare your application + Free tools */}
                      <div className="space-y-5">
                        <div>
                          <div className="px-2.5 pb-2.5 flex items-center justify-between">
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-blue-600">
                              {isFr ? 'Préparer votre candidature' : 'Prepare your application'}
                            </span>
                            <span className="font-mono text-[10px] font-bold text-slate-400">01</span>
                          </div>
                          <div className="space-y-1">
                            {[
                              {
                                label: isFr ? 'Créateur de CV' : 'CV builder',
                                desc: isFr
                                  ? 'Modèles ATS avec aperçu A4 en direct'
                                  : 'ATS layouts with live A4 preview',
                                icon: FilePenLine,
                                onClick: () => runFeature(() => onOpenWorkspace('documents')),
                              },
                              {
                                label: isFr ? 'Lettre de motivation' : 'Cover letter builder',
                                desc: isFr
                                  ? 'Assortie automatiquement à votre CV'
                                  : 'Automatically styled to match your CV',
                                icon: FileCheck2,
                                onClick: () => runFeature(onCreateCoverLetter),
                              },
                              {
                                label: isFr ? 'Lettre de démission' : 'Resignation letter builder',
                                desc: isFr
                                  ? 'Préavis clair et ton professionnel'
                                  : 'Clear, polite formal notice drafts',
                                icon: FileX2,
                                onClick: () => runFeature(onOpenResignationBuilder),
                              },
                              {
                                label: isFr ? 'Vérificateur de CV IA' : 'AI Resume checker',
                                desc: isFr
                                  ? 'Score ATS et compétences manquantes'
                                  : 'ATS score & missing keyword audit',
                                icon: ScanSearch,
                                onClick: () => runFeature(onOpenResumeChecker),
                              },
                              {
                                label: isFr ? 'Headshot Pro & Passeport' : 'Headshot & Passport Pro',
                                desc: isFr
                                  ? 'Photo CV, format passeport 300 DPI & planche'
                                  : 'CV headshots, 300 DPI passport & print sheet',
                                icon: UserSquare2,
                                onClick: () => runFeature(onOpenHeadshotPro),
                              },
                            ].map((item) => {
                              const Icon = item.icon;
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  role="menuitem"
                                  onClick={item.onClick}
                                  className="group w-full px-3 py-2.5 rounded-2xl text-left hover:bg-[#F3F7FF] flex items-center gap-3 transition-all duration-200"
                                >
                                  <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-blue-700 group-hover:bg-[#071738] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                                    <Icon className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[13px] font-bold text-[#071738] group-hover:text-blue-700 transition-colors truncate">
                                      {item.label}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                      {item.desc}
                                    </div>
                                  </div>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100">
                          <div className="px-2.5 pb-2 flex items-center justify-between">
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                              {isFr ? 'Outils gratuits IA' : 'Free AI tools'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[10px] font-bold text-emerald-700">
                              {isFr ? 'Gratuit' : 'Free'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-1">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => runFeature(onOpenSkillsGenerator)}
                              className="group w-full px-3 py-2.5 rounded-2xl text-left hover:bg-[#F3F7FF] flex items-center gap-3 transition-all duration-200"
                            >
                              <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                                <Sparkles className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[13px] font-bold text-[#071738] group-hover:text-blue-700 truncate">
                                  {isFr ? 'Générateur de compétences' : 'CV skills generator'}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {isFr
                                    ? 'Compétences clés ciblées par métier'
                                    : 'Role-tailored technical & soft skills'}
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => runFeature(onOpenSummaryGenerator)}
                              className="group w-full px-3 py-2.5 rounded-2xl text-left hover:bg-[#F3F7FF] flex items-center gap-3 transition-all duration-200"
                            >
                              <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                                <FileText className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[13px] font-bold text-[#071738] group-hover:text-blue-700 truncate">
                                  {isFr ? 'Générateur de résumé' : 'CV summary generator'}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {isFr
                                    ? 'Accroches professionnelles percutantes'
                                    : 'Crisp executive profile introductions'}
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Column 2: Career & Jobs + Word & PDF tools */}
                      <div className="space-y-5 md:border-l md:border-slate-100 md:pl-6">
                        <div>
                          <div className="px-2.5 pb-2.5 flex items-center justify-between">
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-blue-600">
                              {isFr ? 'Carrière & emplois' : 'Career & jobs'}
                            </span>
                            <span className="font-mono text-[10px] font-bold text-slate-400">02</span>
                          </div>
                          <div className="space-y-1">
                            {[
                              {
                                label: isFr ? 'Test de carrière' : 'Career test',
                                desc: isFr
                                  ? 'Métiers compatibles & fourchettes salariales'
                                  : 'Matched roles & salary benchmarks',
                                icon: Fingerprint,
                                badge: null as string | null,
                                onClick: () => runFeature(() => onOpenCareerSuite?.('career-test')),
                              },
                              {
                                label: isFr ? 'Recherche d’emploi' : 'Job search',
                                desc: isFr
                                  ? 'Offres récentes adaptées à votre profil'
                                  : 'Live openings matched to your CV',
                                icon: Briefcase,
                                badge: 'PRO',
                                onClick: () => runFeature(() => onOpenCareerSuite?.('job-search')),
                              },
                              {
                                label: isFr ? 'Emploi à distance' : 'Remote job',
                                desc: isFr
                                  ? 'Postes 100 % télétravail vérifiés'
                                  : 'Verified remote listings worldwide',
                                icon: Globe,
                                badge: null,
                                onClick: () => runFeature(() => onOpenCareerSuite?.('remote-job')),
                              },
                              {
                                label: isFr ? 'Suivi candidatures' : 'Job tracker',
                                desc: isFr
                                  ? 'Pipeline de suivi jusqu’à l’offre'
                                  : 'Track applications from Saved to Offer',
                                icon: LayoutList,
                                badge: trackedJobCount > 0 ? String(trackedJobCount) : 'PRO',
                                onClick: () => runFeature(() => onOpenCareerSuite?.('job-tracker')),
                              },
                              {
                                label: isFr ? 'Prépa entretien' : 'Interview prep',
                                desc: isFr
                                  ? 'Questions ciblées & coaching sur vos réponses'
                                  : 'Role-specific questions & STAR feedback',
                                icon: Video,
                                badge: 'PRO',
                                onClick: () => runFeature(() => onOpenCareerSuite?.('interview-prep')),
                              },
                            ].map((item) => {
                              const Icon = item.icon;
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  role="menuitem"
                                  onClick={item.onClick}
                                  className="group w-full px-3 py-2.5 rounded-2xl text-left hover:bg-[#F3F7FF] flex items-center gap-3 transition-all duration-200"
                                >
                                  <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-blue-700 group-hover:bg-[#071738] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                                    <Icon className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[13px] font-bold text-[#071738] group-hover:text-blue-700 transition-colors truncate">
                                        {item.label}
                                      </span>
                                      {item.badge && (
                                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[9.5px] font-extrabold font-mono text-blue-700 shrink-0">
                                          {item.badge}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                      {item.desc}
                                    </div>
                                  </div>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100">
                          <div className="px-2.5 pb-2 flex items-center justify-between">
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                              {isFr ? 'Documents & fichiers' : 'Document tools'}
                            </span>
                            <span className="font-mono text-[10px] font-bold text-slate-400">
                              PDF · DOCX
                            </span>
                          </div>
                          <div className="space-y-1">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => runFeature(onOpenDocEditor)}
                              className="group w-full px-3 py-2.5 rounded-2xl text-left hover:bg-[#F3F7FF] flex items-center gap-3 transition-all duration-200"
                            >
                              <span className="w-9 h-9 rounded-xl bg-[#071738] text-white group-hover:bg-blue-600 flex items-center justify-center transition-colors shrink-0">
                                <FileEdit className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[13px] font-bold text-[#071738] group-hover:text-blue-700 truncate">
                                  {isFr ? 'Éditeur Word & PDF' : 'Word & PDF editor'}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {isFr
                                    ? 'Modifiez et annotez vos fichiers en ligne'
                                    : 'Edit text & annotate uploaded files live'}
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => runFeature(() => onOpenConverter?.('pdf-to-word'))}
                              className="group w-full px-3 py-2.5 rounded-2xl text-left hover:bg-[#F3F7FF] flex items-center gap-3 transition-all duration-200"
                            >
                              <span className="w-9 h-9 rounded-xl bg-[#071738] text-white group-hover:bg-blue-600 flex items-center justify-center transition-colors shrink-0">
                                <RefreshCw className="w-4 h-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[13px] font-bold text-[#071738] group-hover:text-blue-700 truncate">
                                  {isFr
                                    ? 'Convertisseur PDF / Word / Image'
                                    : 'PDF, Word & Image converter'}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {isFr
                                    ? 'Convertir, fusionner ou diviser en un clic'
                                    : 'Convert, merge, or split pages instantly'}
                                </div>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sleek Footer Spotlight Strip */}
                    <div className="px-5 sm:px-6 py-3.5 bg-gradient-to-r from-[#F4F8FF] to-[#EEF4FF] border-t border-slate-200/75 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#071738]">
                        <Layers className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>
                          {isFr
                            ? `${ALL_PROFESSION_TEMPLATES.length}+ modèles métiers prêts ATS & lettres assorties`
                            : `${ALL_PROFESSION_TEMPLATES.length}+ ATS-ready profession layouts & matching letters`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => runFeature(onOpenTemplatesPage)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        <span>{isFr ? 'Voir tous les modèles' : 'Browse all templates'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-[#071738] dark:text-amber-300 flex items-center justify-center transition-colors shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleLocale}
              aria-label={isFr ? 'Changer la langue (FR / EN)' : 'Switch language (FR / EN)'}
              className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-[11px] font-extrabold text-[#071738] dark:text-slate-100 tracking-wide transition-colors shrink-0"
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace('library')}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/70 text-blue-800 dark:text-sky-300 text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{isFr ? 'Espace App' : 'Open App'}</span>
            </button>
            {onToggleNotifications && (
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
            )}
            {!authUser && onOpenAuth ? (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center justify-center h-8 sm:h-9 px-2.5 sm:px-4 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-[11.5px] sm:text-[13px] font-bold shadow-md shadow-[#071738]/15 hover:shadow-blue-600/25 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 sweeto-ease whitespace-nowrap shrink-0"
              >
                {isFr ? 'Connexion' : 'Sign in'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenProfile}
                title={
                  authUser
                    ? `${authUser.displayName} (${authUser.id})`
                    : isFr
                    ? 'Mon profil / compte'
                    : 'Profile / Account'
                }
                aria-label={isFr ? 'Mon profil / compte' : 'Profile / Account'}
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-blue-200 bg-blue-50 hover:border-blue-500 text-blue-700 flex items-center justify-center overflow-hidden transition-all duration-200 hover:scale-105 shrink-0"
              >
                {profileDefaults.photoUrl ? (
                  <img
                    src={profileDefaults.photoUrl}
                    alt={
                      authUser?.displayName ||
                      [profileDefaults.firstName, profileDefaults.lastName]
                        .filter(Boolean)
                        .join(' ') ||
                      'Account'
                    }
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 pt-14 sm:pt-16">
        {/* SECTION 1: BOLD EDITORIAL HERO + SCULPTED MIDNIGHT SHOWCASE STAGE */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F4F8FF] via-[#FAFBFD] to-white dark:from-[#0B162B] dark:via-[#081121] dark:to-[#081121]">
          {/* Subtle Architectural Grid & Ambient Atmospheric Glows */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 sweeto-hero-grid" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 w-[520px] h-[520px] rounded-full bg-blue-500/[0.08] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/3 right-[-8%] w-[560px] h-[560px] rounded-full bg-sky-400/[0.11] blur-3xl"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 lg:pt-10 pb-12 sm:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-8 lg:gap-10 xl:gap-14 items-center">
              {/* Left: Bold Display Headline, High-Contrast Copy & Tactile Pill Actions */}
              <div className="animate-sweeto-fade-up">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-blue-200/80 dark:border-slate-700 shadow-xs mb-5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600" />
                  </span>
                  <span className="text-xs font-bold tracking-wide text-[#071738] dark:text-slate-100">
                    {isFr
                      ? 'Suite Documents · 6 Studios Tout-en-Un'
                      : 'All your documents. One workspace.'}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-mono font-bold text-blue-600 dark:text-sky-400">
                    {ALL_PROFESSION_TEMPLATES.length}+ {isFr ? 'modèles' : 'templates'}
                  </span>
                </div>

                <h1 className="font-serif text-[2.35rem] sm:text-[3.1rem] lg:text-[3.4rem] xl:text-[3.8rem] font-extrabold tracking-[-0.035em] text-[#071738] dark:text-white leading-[1.03] max-w-xl">
                  {isFr ? (
                    <>
                      Tous vos documents.{' '}
                      <span className="bg-gradient-to-r from-[#1245B5] via-[#2563EB] to-[#0284C7] dark:from-sky-300 dark:via-blue-400 dark:to-indigo-300 bg-clip-text text-transparent">
                        Un seul espace pro.
                      </span>
                    </>
                  ) : (
                    <>
                      All your documents.{' '}
                      <span className="bg-gradient-to-r from-[#1245B5] via-[#2563EB] to-[#0284C7] dark:from-sky-300 dark:via-blue-400 dark:to-indigo-300 bg-clip-text text-transparent">
                        One workspace.
                      </span>
                    </>
                  )}
                </h1>

                <p className="mt-5 text-base sm:text-[17px] font-medium text-slate-600 dark:text-slate-300 leading-[1.6] max-w-lg">
                  {isFr
                    ? 'Créez et éditez vos Word & PDF (avec OCR), CV professionnels, lettres officielles & Visa, factures FCFA et photos passeport 300 DPI — gratuitement et sans inscription.'
                    : 'Create, edit, convert, and print Word & PDF files (with scanned OCR), CVs, official & visa letters, invoices, and 300 DPI passport photos — free to build with no sign-up.'}
                </p>

                {/* Primary CTA Row */}
                <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('library')}
                    className="group inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 rounded-full bg-[#071738] dark:bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-[0_18px_38px_-12px_rgba(7,23,56,0.48)] hover:shadow-[0_22px_44px_-12px_rgba(37,99,235,0.52)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 sweeto-ease whitespace-nowrap shrink-0"
                  >
                    <LayoutDashboard className="w-4 h-4 text-sky-300 dark:text-white" />
                    <span>{isFr ? 'Ouvrir l’espace de travail' : 'Open Workspace'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 sweeto-ease group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartWithTemplate(heroTemplate, heroAccent)}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50/70 dark:hover:bg-slate-800 text-[#071738] dark:text-slate-100 text-sm font-bold shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 sweeto-ease whitespace-nowrap shrink-0"
                  >
                    <FilePenLine className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    <span>{isFr ? 'Créer un CV' : 'Create CV'}</span>
                  </button>

                  <input
                    id="landing-cv-upload"
                    type="file"
                    accept={DOCUMENT_UPLOAD_ACCEPT}
                    disabled={importingDocument}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportCVFile(file);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                  <label
                    htmlFor="landing-cv-upload"
                    className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-slate-800 text-[#071738] dark:text-slate-100 text-sm font-bold shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 cursor-pointer transition-all duration-300 sweeto-ease whitespace-nowrap shrink-0 ${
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
                        ? 'Importer un CV'
                        : 'Upload CV'}
                    </span>
                  </label>

                  {onOpenAIDraft && (
                    <button
                      type="button"
                      onClick={onOpenAIDraft}
                      className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-full bg-blue-50/95 border border-blue-200/80 hover:bg-blue-100 hover:border-blue-300 text-blue-700 text-sm font-bold hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 sweeto-ease whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isFr ? 'Écrire d’une note' : 'Write from a note'}</span>
                    </button>
                  )}
                </div>

                {/* Tactile Quick-Jump 6-Studio Workspace Chips */}
                <div className="mt-7 pt-5 border-t border-slate-200/75 flex flex-wrap items-center gap-2">
                  {onOpenDocEditor && (
                    <button
                      type="button"
                      onClick={onOpenDocEditor}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-blue-200 hover:border-blue-500 hover:bg-blue-50/70 text-xs font-bold text-[#071738] transition-all duration-200 whitespace-nowrap"
                    >
                      <FileEdit className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Éditeur IA PDF / Word' : 'AI PDF / Word Editor'}</span>
                    </button>
                  )}
                  {onOpenSmartLetters && (
                    <button
                      type="button"
                      onClick={onOpenSmartLetters}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-blue-200 hover:border-blue-500 hover:bg-blue-50/70 text-xs font-bold text-[#071738] transition-all duration-200 whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Courriers & Visa IA' : 'Smart & Visa Letters'}</span>
                    </button>
                  )}
                  {onOpenInvoiceStudio && (
                    <button
                      type="button"
                      onClick={onOpenInvoiceStudio}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50/70 text-xs font-bold text-[#071738] transition-all duration-200 whitespace-nowrap"
                    >
                      <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isFr ? 'Facture / Devis / Reçu' : 'Invoice / Receipt'}</span>
                    </button>
                  )}
                  {onOpenHeadshotPro && (
                    <button
                      type="button"
                      onClick={onOpenHeadshotPro}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 hover:border-blue-400 hover:bg-blue-50/60 text-xs font-bold text-[#071738] transition-all duration-200 whitespace-nowrap"
                    >
                      <UserSquare2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Photo Minute (ID)' : 'Photo Minute (ID)'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('library')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-bold text-[#071738] transition-all duration-200 sweeto-ease whitespace-nowrap"
                  >
                    <span>{isFr ? 'Ma bibliothèque' : 'My Library'}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-mono text-[10.5px]">
                      {documentCount + letterCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('documents')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-semibold text-slate-700 hover:text-[#071738] transition-all duration-200 sweeto-ease whitespace-nowrap"
                  >
                    <span>{isFr ? 'Mes CV' : 'My CVs'}</span>
                    <span className="font-mono text-[11px] text-slate-400">({documentCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('letters')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-semibold text-slate-700 hover:text-[#071738] transition-all duration-200 sweeto-ease whitespace-nowrap"
                  >
                    <span>{isFr ? 'Lettres' : 'Cover Letters'}</span>
                    <span className="font-mono text-[11px] text-slate-400">({letterCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTemplatesPage}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-semibold text-blue-700 transition-all duration-200 sweeto-ease whitespace-nowrap"
                  >
                    <span>{isFr ? 'Tous les modèles' : 'Browse templates'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right: Sculpted Midnight-Navy Live A4 Showcase Stage */}
              <div
                onMouseEnter={() => setCarouselHovered(true)}
                onMouseLeave={() => setCarouselHovered(false)}
                className="relative"
              >
                <div className="relative flex flex-col gap-4 rounded-[28px] bg-gradient-to-br from-[#06132E] via-[#0B2351] to-[#133E94] p-4 sm:p-5 lg:p-6 shadow-[0_36px_84px_-24px_rgba(7,23,56,0.52)] ring-1 ring-white/15 overflow-hidden">
                  {/* Architectural Dark Grid + Cobalt Light Aura */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 sweeto-dark-grid opacity-80"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-blue-400/25 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-sky-400/20 blur-3xl"
                  />

                  {/* Stage Header Bar */}
                  <div className="relative z-20 shrink-0 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-white">
                      <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span className="text-xs font-bold tracking-tight">
                        {activeTemplateMeta?.name ?? heroTemplate}
                      </span>
                      <span className="text-white/30" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[11px] font-mono text-sky-200">
                        0{heroSlideIdx + 1}/0{HERO_SHOWCASE_SLIDES.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/25 text-[11px] font-semibold text-emerald-200">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{isFr ? 'ATS & Vector PDF' : 'ATS & Vector PDF'}</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => stepHeroSlide(-1)}
                          aria-label={isFr ? 'Modèle précédent' : 'Previous template'}
                          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-all duration-200 active:scale-95"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepHeroSlide(1)}
                          aria-label={isFr ? 'Modèle suivant' : 'Next template'}
                          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-all duration-200 active:scale-95"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Elevated Crossfade A4 Paper Frame */}
                  <div className="relative z-10 flex justify-center py-1">
                    {/* Subtle depth ghost sheet behind active A4 */}
                    <div
                      aria-hidden="true"
                      className="hidden sm:block absolute inset-0 m-auto w-[332px] lg:w-[358px] xl:w-[384px] h-[468px] lg:h-[504px] xl:h-[540px] rounded-xl bg-white/12 border border-white/20 rotate-[2.4deg] transition-transform duration-700 sweeto-ease"
                    />

                    <div className="relative w-[280px] sm:w-[340px] lg:w-[366px] xl:w-[392px] h-[396px] sm:h-[481px] lg:h-[517px] xl:h-[554px] rounded-xl bg-white shadow-[0_28px_58px_-16px_rgba(3,10,28,0.72)] ring-1 ring-white/40 overflow-hidden">
                      {heroSlideDocs.map((slideDoc, idx) => {
                        const isActive = idx === heroSlideIdx;
                        return (
                          <button
                            key={`${slideDoc.templateId}-${idx}`}
                            type="button"
                            tabIndex={isActive ? 0 : -1}
                            aria-hidden={!isActive}
                            onClick={() =>
                              onStartWithTemplate(
                                HERO_SHOWCASE_SLIDES[idx].templateId,
                                heroAccentOverride ?? HERO_SHOWCASE_SLIDES[idx].defaultAccent
                              )
                            }
                            aria-label={
                              isFr
                                ? `Commencer avec le modèle ${slideDoc.templateId}`
                                : `Start editing with ${slideDoc.templateId} CV template`
                            }
                            className={`group absolute inset-0 w-full h-full overflow-hidden text-left bg-white transition-all duration-700 sweeto-ease ${
                              isActive
                                ? 'opacity-100 scale-100 translate-y-0 z-20'
                                : 'opacity-0 scale-[0.97] translate-y-3 pointer-events-none z-10'
                            }`}
                          >
                            <div className="origin-top-left scale-[0.3526] sm:scale-[0.4282] lg:scale-[0.461] xl:scale-[0.4937] pointer-events-none select-none">
                              <CVDocumentPreview doc={slideDoc} locale={locale} />
                            </div>
                            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#06132E]/90 via-[#06132E]/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-5">
                              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#071738] text-xs font-extrabold shadow-xl translate-y-2 group-hover:translate-y-0 transition-transform duration-300 sweeto-ease">
                                <span>
                                  {isFr ? 'Utiliser ce modèle' : 'Use this template'}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Glass Controls: Template Selector Pills + Color Swatches */}
                  <div className="relative z-20 shrink-0 pt-3.5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                      role="tablist"
                      aria-label={isFr ? 'Choisir un modèle' : 'Choose a CV template'}
                    >
                      {HERO_SHOWCASE_SLIDES.map((slide, idx) => {
                        const meta = TEMPLATE_CATALOG.find((t) => t.id === slide.templateId);
                        const active = heroSlideIdx === idx;
                        return (
                          <button
                            key={slide.templateId}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setHeroSlideIdx(idx)}
                            className={`relative overflow-hidden px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 sweeto-ease whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-white text-[#071738] shadow-md'
                                : 'bg-white/10 text-blue-100 hover:bg-white/20 hover:text-white'
                            }`}
                          >
                            <span>{meta?.name}</span>
                            {active && !carouselHovered && (
                              <span
                                key={`progress-${heroSlideIdx}`}
                                aria-hidden="true"
                                className="animate-sweeto-progress absolute inset-x-0 bottom-0 h-[2.5px] bg-blue-600"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center bg-white/10 px-2.5 py-1.5 rounded-full border border-white/15">
                      {PRIMARY_ACCENT_IDS.slice(0, 5).map((accId) => {
                        const token = ACCENT_TOKENS[accId];
                        const active = heroAccent === accId;
                        return (
                          <button
                            key={accId}
                            type="button"
                            onClick={() => setHeroAccentOverride(accId)}
                            aria-label={isFr ? token.nameFr : token.name}
                            title={isFr ? token.nameFr : token.name}
                            className={`w-5 h-5 rounded-full ${token.swatchClass} flex items-center justify-center transition-all duration-200 sweeto-ease ${
                              active
                                ? 'ring-2 ring-offset-2 ring-offset-[#0B2351] ring-white scale-110'
                                : 'opacity-85 hover:opacity-100 hover:scale-110'
                            }`}
                          >
                            {active && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BOLD ARCHITECTURAL METRICS RIBBON */}
        <section
          aria-label={isFr ? 'Chiffres clés SWEETO DOCs' : 'SWEETO DOCs highlights'}
          className="bg-[#06132E] text-white border-y border-white/10"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-white/12">
              {proofMetrics.map((metric) => (
                <div
                  key={metric.value}
                  className="lg:px-7 first:lg:pl-0 last:lg:pr-0 flex flex-col justify-center"
                >
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums">
                    {metric.value}
                  </span>
                  <span className="mt-1 text-xs sm:text-[13px] font-medium text-blue-200/85">
                    {metric.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 CLEAR STUDIOS COMMAND GRID + MOBILE MONEY TRUST STRIP */}
        <section
          aria-label={isFr ? 'Les 6 Studios SWEETO DOCs' : '6 SWEETO DOCs Studios'}
          className="bg-gradient-to-b from-[#F5F9FF] to-white py-14 sm:py-18 border-b border-slate-200/70"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-[11px] font-extrabold uppercase tracking-wider text-blue-700 mb-3">
                  <span>{isFr ? '6 Studios Tout-en-Un' : '6 All-in-One Studios'}</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#071738]">
                  {isFr
                    ? 'Créez, éditez et imprimez tout document ou photo d’identité en quelques minutes.'
                    : 'Create, edit & print any document or ID photo in minutes.'}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600 font-medium max-w-2xl">
                  {isFr
                    ? 'Commencez gratuitement sans inscription. Payez uniquement au téléchargement ou avec le Pass 24h Illimité (Wave, Orange Money, MTN MoMo, Moov Money, Carte).'
                    : 'Start free with no sign-up. Pay only when downloading or unlock the 24-Hour Unlimited Pass (Wave, Orange Money, MTN MoMo, Moov Money & Cards).'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  num: '01',
                  title: isFr ? 'CV & Lettres de motivation' : 'CVs & Cover Letters',
                  desc: isFr
                    ? '54+ modèles métiers ATS, rédaction IA et aperçu A4/Lettre en direct.'
                    : '54+ ATS profession templates, AI bullet enhancer & live A4 preview.',
                  icon: FilePenLine,
                  accent: 'bg-blue-600 text-white',
                  badge: isFr ? '54+ modèles' : '54+ templates',
                  onClick: () => onOpenWorkspace('documents'),
                },
                {
                  num: '02',
                  title: isFr ? 'Éditeur IA · Word, PDF & OCR' : 'AI Word, PDF & OCR Editor',
                  desc: isFr
                    ? 'Modifiez texte Word, cliquez les mots scannés (OCR), signez, insérez photo/tampon ou demandez à l’IA.'
                    : 'Edit Word text, click scanned words (OCR), sign, insert photos/stamps, or let AI draft completely.',
                  icon: FileEdit,
                  accent: 'bg-[#071738] text-sky-200',
                  badge: 'IA + OCR',
                  onClick: () => onOpenDocEditor?.(),
                },
                {
                  num: '03',
                  title: isFr ? 'Courriers & Lettres Visa (IA)' : 'Smart & Visa Letter Creator',
                  desc: isFr
                    ? 'Lettres Visa, invitation, prise en charge, stage, démission, préavis & attestation sur l’honneur.'
                    : 'Visa cover/invitation/sponsorship letters, internship, resignation, tenancy & sworn statements.',
                  icon: Sparkles,
                  accent: 'bg-indigo-600 text-white',
                  badge: isFr ? '14 modèles Visa & RH' : '14 Visa & HR kits',
                  onClick: () => onOpenSmartLetters?.(),
                },
                {
                  num: '04',
                  title: isFr ? 'Facture, Devis & Reçu' : 'Invoices, Quotes & Receipts',
                  desc: isFr
                    ? 'Calculs automatiques FCFA/EUR/USD, logo, TVA, tampon PAYÉ et partage WhatsApp.'
                    : 'Auto-math in FCFA/EUR/USD, logo, tax, PAID stamp, PDF & instant WhatsApp share.',
                  icon: Receipt,
                  accent: 'bg-emerald-600 text-white',
                  badge: 'FCFA · WhatsApp',
                  onClick: () => onOpenInvoiceStudio?.(),
                },
                {
                  num: '05',
                  title: isFr ? 'Photo Minute (Passeport & ID)' : 'Photo Minute (Passport & ID)',
                  desc: isFr
                    ? 'Recadrage biométrique 35×45mm / 2×2", fond blanc/bleu auto et planche 4/6/8 photos.'
                    : 'Biometric 35×45mm / 2×2" crop, white/blue background & printable 4/6/8 photo sheets.',
                  icon: UserSquare2,
                  accent: 'bg-sky-600 text-white',
                  badge: '300 DPI · CNI/Visa',
                  onClick: () => onOpenHeadshotPro?.(),
                },
                {
                  num: '06',
                  title: isFr ? 'Boîte à Outils PDF & Images' : 'Everyday PDF & Image Tools',
                  desc: isFr
                    ? 'Compresseur WhatsApp (<200 Ko) gratuit, Fusionner, Diviser, PDF ↔ Word & Images.'
                    : 'Free WhatsApp compressor (<200KB), Merge, Split, PDF ↔ Word & Image converters.',
                  icon: Shrink,
                  accent: 'bg-slate-800 text-white',
                  badge: isFr ? 'Compresseur gratuit' : 'Free compressor',
                  onClick: () => onOpenConverter?.('compress'),
                },
              ].map((studio) => {
                const Icon = studio.icon;
                return (
                  <button
                    key={studio.num}
                    type="button"
                    onClick={studio.onClick}
                    className="group text-left rounded-3xl bg-white border border-slate-200/90 hover:border-blue-400 p-6 shadow-[0_12px_34px_-22px_rgba(7,23,56,0.16)] hover:shadow-[0_24px_54px_-20px_rgba(18,69,181,0.24)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`w-11 h-11 rounded-2xl ${studio.accent} flex items-center justify-center shadow-sm`}>
                          <Icon className="w-5 h-5" />
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[10.5px] font-extrabold">
                            {studio.badge}
                          </span>
                          <span className="font-mono text-xs font-extrabold text-slate-300">
                            {studio.num}
                          </span>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-[#071738] group-hover:text-blue-700 transition-colors">
                          {studio.title}
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                          {studio.desc}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700">
                      <span>{isFr ? 'Ouvrir le studio' : 'Open studio'}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Honest Upfront Pricing & Mobile Money Trust Strip */}
            <div className="rounded-2xl bg-[#071738] text-white px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  {isFr
                    ? 'Aperçu gratuit · 600 FCFA / document ou Pass 24h Illimité à 1 000 FCFA'
                    : 'Free preview · 600 FCFA / download or 24-Hour Unlimited Pass for 1,000 FCFA'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                {['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money', 'Visa / Mastercard'].map((pm) => (
                  <span
                    key={pm}
                    className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-blue-100"
                  >
                    {pm}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: BOLD 3-COLUMN ELEVATED STUDIO SUITE */}
        <section
          aria-label={isFr ? 'Suite complète d’outils carrière' : 'Complete career tool suite'}
          className="bg-white py-16 sm:py-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SmoothReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-blue-600 mb-3">
                  {isFr ? 'Suite complète SWEETO DOCs' : 'Complete SWEETO DOCs Suite'}
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.7rem] font-extrabold tracking-[-0.03em] text-[#071738] leading-[1.06]">
                  {isFr
                    ? 'Tous vos outils de candidature, documents et carrière en un clic.'
                    : 'Every application, document, and career tool in one click.'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenTemplatesPage}
                className="group self-start lg:self-end inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-100 hover:bg-[#071738] text-[#071738] hover:text-white text-xs sm:text-sm font-bold transition-all duration-300 sweeto-ease whitespace-nowrap"
              >
                <span>{isFr ? 'Explorer les modèles' : 'Explore all templates'}</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </button>
            </SmoothReveal>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {toolGroups.map((group, groupIdx) => (
                <SmoothReveal key={group.id} delayMs={groupIdx * 80} className="h-full">
                  <div className="h-full rounded-3xl border border-slate-200/85 bg-white overflow-hidden flex flex-col shadow-[0_18px_48px_-24px_rgba(7,23,56,0.14)] hover:shadow-[0_28px_64px_-22px_rgba(18,69,181,0.22)] hover:border-blue-200 hover:-translate-y-1 transition-all duration-500 sweeto-ease">
                    {/* Sculpted Bold Group Header */}
                    <div
                      className={`relative px-6 py-5 bg-gradient-to-r ${group.accentBg} text-white overflow-hidden`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-2 -bottom-4 font-mono text-6xl font-black text-white/10 select-none leading-none"
                      >
                        {group.step}
                      </span>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-200/90">
                        {group.eyebrow}
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-bold text-white tracking-tight">
                        {group.title}
                      </h3>
                    </div>

                    {/* Smooth Interactive Rows */}
                    <div className="p-2.5 space-y-1 flex-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={item.onClick}
                            className="group w-full text-left px-3.5 py-3.5 rounded-2xl hover:bg-[#F3F7FF] transition-all duration-200 sweeto-ease flex items-center gap-3.5"
                          >
                            <span
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 sweeto-ease group-hover:scale-105 ${
                                item.featured
                                  ? 'bg-[#071738] text-white shadow-md shadow-[#071738]/20 group-hover:bg-blue-600'
                                  : 'bg-[#EEF4FF] text-blue-700 group-hover:bg-blue-600 group-hover:text-white group-hover:shadow-md group-hover:shadow-blue-600/20'
                              }`}
                            >
                              <Icon className="w-[18px] h-[18px]" />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-[#071738] group-hover:text-blue-700 transition-colors truncate">
                                  {item.label}
                                </span>
                                {item.tag && (
                                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[10px] font-bold text-blue-700 font-mono shrink-0">
                                    {item.tag}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 truncate mt-0.5">{item.desc}</p>
                            </div>

                            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0 transition-all duration-200 sweeto-ease" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </SmoothReveal>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: BOLD ASYMMETRIC 4-STUDIO BENTO SHOWCASE */}
        <section className="relative bg-[#F4F7FC] border-t border-slate-200/70 py-18 sm:py-24 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SmoothReveal className="max-w-2xl mb-12">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-blue-600 mb-3">
                {isFr ? 'De la rédaction à l’embauche' : 'From first draft to offer letter'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.7rem] font-extrabold tracking-[-0.03em] text-[#071738] leading-[1.06]">
                {isFr
                  ? 'Quatre espaces reliés autour de votre parcours.'
                  : 'Four connected studios built around your next move.'}
              </h2>
            </SmoothReveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Bento 01 (Wide 7 cols): Pearl & Cobalt Light Card */}
              <SmoothReveal className="lg:col-span-7">
                <div className="relative h-full bg-white border border-slate-200/85 rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-7 shadow-[0_18px_48px_-24px_rgba(7,23,56,0.12)] hover:shadow-[0_28px_64px_-22px_rgba(18,69,181,0.18)] hover:-translate-y-1 transition-all duration-500 sweeto-ease overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-blue-500/[0.06] blur-2xl"
                  />
                  <div className="relative">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-blue-50 border border-blue-200/70 font-mono text-xs font-extrabold text-blue-700 tabular-nums">
                        01 · {isFr ? 'ATELIER' : 'STUDIO'}
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-400">
                        {ALL_PROFESSION_TEMPLATES.length} {isFr ? 'modèles' : 'templates'}
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-2xl sm:text-[1.7rem] font-extrabold tracking-[-0.02em] text-[#071738] leading-tight">
                      {isFr
                        ? 'CV, Lettres de motivation & Ma bibliothèque'
                        : 'CVs, Cover Letters & My Library'}
                    </h3>
                    <p className="mt-3 text-sm sm:text-[15px] font-medium text-slate-600 leading-relaxed max-w-xl">
                      {isFr
                        ? `Accédez à ${ALL_PROFESSION_TEMPLATES.length} modèles métiers, importez un CV existant pour l’éditer, vérifiez votre score ATS et retrouvez chaque document directement modifiable dans Ma bibliothèque.`
                        : `Choose from ${ALL_PROFESSION_TEMPLATES.length} profession layouts, upload an existing CV to edit every field, run an instant ATS check, and manage every draft directly inside My Library.`}
                    </p>
                  </div>

                  <div className="relative flex flex-wrap items-center gap-2.5 pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onOpenWorkspace('library')}
                      className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all duration-300 sweeto-ease whitespace-nowrap"
                    >
                      <span>
                        {isFr
                          ? `Ouvrir Ma bibliothèque (${documentCount + letterCount})`
                          : `Open My Library (${documentCount + letterCount})`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenResumeChecker?.()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/70 text-xs font-bold text-[#071738] transition-all duration-200 whitespace-nowrap"
                    >
                      <ScanSearch className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Vérifier mon CV' : 'Resume checker'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenResignationBuilder?.()}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-[#071738] px-2.5 py-2 transition-colors whitespace-nowrap"
                    >
                      <span>{isFr ? 'Lettre de démission' : 'Resignation letter'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </SmoothReveal>

              {/* Bento 02 (Compact 5 cols): Deep Midnight Navy Showcase Card */}
              <SmoothReveal delayMs={80} className="lg:col-span-5">
                <div className="relative h-full bg-gradient-to-br from-[#06132E] via-[#0B2351] to-[#102E6B] text-white rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-7 shadow-[0_24px_56px_-18px_rgba(7,23,56,0.45)] hover:-translate-y-1 transition-all duration-500 sweeto-ease overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 sweeto-dark-grid opacity-60"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-blue-500/25 blur-3xl"
                  />

                  <div className="relative">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-white/10 border border-white/15 font-mono text-xs font-extrabold text-sky-200 tabular-nums">
                        02 · PDF & DOCX
                      </span>
                      <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-blue-200/90">
                        <span className="px-2 py-0.5 rounded bg-white/10">.PDF</span>
                        <span className="px-2 py-0.5 rounded bg-white/10">.DOCX</span>
                      </div>
                    </div>
                    <h3 className="mt-5 font-serif text-2xl sm:text-[1.65rem] font-extrabold tracking-[-0.02em] text-white leading-tight">
                      {isFr
                        ? 'Éditeur Word & PDF + Convertisseur'
                        : 'Word & PDF Editor + Converter'}
                    </h3>
                    <p className="mt-3 text-sm sm:text-[15px] font-medium text-blue-100/85 leading-relaxed">
                      {isFr
                        ? 'Importez n’importe quel fichier .docx ou .pdf pour modifier le texte, annoter les pages, convertir entre PDF, Word et Images, ou fusionner et diviser vos PDF.'
                        : 'Upload any .docx or .pdf to edit text, annotate PDF pages, convert between PDF, Word, and images with live previews, or merge and split files.'}
                    </p>
                  </div>

                  <div className="relative flex flex-wrap items-center gap-2.5 pt-5 border-t border-white/15">
                    <button
                      type="button"
                      onClick={() => onOpenDocEditor?.()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-xs font-extrabold shadow-md transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                    >
                      <FileEdit className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Éditer Word / PDF' : 'Edit Word / PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenConverter?.('pdf-to-word')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all duration-200 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Convertir' : 'Converter'}</span>
                    </button>
                  </div>
                </div>
              </SmoothReveal>

              {/* Bento 03 (Compact 5 cols): Vibrant Royal Cobalt Gradient Card */}
              <SmoothReveal delayMs={60} className="lg:col-span-5">
                <div className="relative h-full bg-gradient-to-br from-[#1245B5] via-[#1B57D8] to-[#2563EB] text-white rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-7 shadow-[0_24px_56px_-18px_rgba(27,87,216,0.42)] hover:-translate-y-1 transition-all duration-500 sweeto-ease overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-12 w-56 h-56 rounded-full bg-sky-300/25 blur-3xl"
                  />

                  <div className="relative">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-white/15 border border-white/20 font-mono text-xs font-extrabold text-white tabular-nums">
                        03 · {isFr ? 'EMPLOIS' : 'JOBS'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-mono font-bold text-white">
                        {isFr ? `Suivi: ${trackedJobCount}` : `Tracked: ${trackedJobCount}`}
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-2xl sm:text-[1.65rem] font-extrabold tracking-[-0.02em] text-white leading-tight">
                      {isFr
                        ? 'Recherche d’emploi, Télétravail & Suivi'
                        : 'Live Job Search, Remote Jobs & Tracker'}
                    </h3>
                    <p className="mt-3 text-sm sm:text-[15px] font-medium text-blue-50/90 leading-relaxed">
                      {isFr
                        ? 'Trouvez de vraies offres en direct ou 100 % à distance, puis sauvegardez chaque candidature dans votre tableau de suivi.'
                        : 'Search live openings or 100% remote listings across the web, then save every opportunity directly into your personal application pipeline.'}
                    </p>
                  </div>

                  <div className="relative flex flex-wrap items-center gap-2 pt-5 border-t border-white/20">
                    <button
                      type="button"
                      onClick={() => onOpenCareerSuite?.('job-search')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-xs font-extrabold shadow-md transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                    >
                      <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Trouver un poste' : 'Job search'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCareerSuite?.('remote-job')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-all duration-200 whitespace-nowrap"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Remote' : 'Remote jobs'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCareerSuite?.('job-tracker')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-white/95 hover:text-white px-2 py-2 transition-colors whitespace-nowrap"
                    >
                      <span>
                        {isFr
                          ? `Suivi (${trackedJobCount})`
                          : `Tracker (${trackedJobCount})`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </SmoothReveal>

              {/* Bento 04 (Wide 7 cols): High-Contrast White Editorial Card */}
              <SmoothReveal delayMs={120} className="lg:col-span-7">
                <div className="relative h-full bg-white border border-slate-200/85 rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-7 shadow-[0_18px_48px_-24px_rgba(7,23,56,0.12)] hover:shadow-[0_28px_64px_-22px_rgba(18,69,181,0.18)] hover:-translate-y-1 transition-all duration-500 sweeto-ease overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-sky-400/[0.09] blur-3xl"
                  />
                  <div className="relative">
                    <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-blue-50 border border-blue-200/70 font-mono text-xs font-extrabold text-blue-700 tabular-nums">
                      04 · {isFr ? 'COACHING & PORTRAIT' : 'COACHING & PORTRAIT'}
                    </span>
                    <h3 className="mt-5 font-serif text-2xl sm:text-[1.7rem] font-extrabold tracking-[-0.02em] text-[#071738] leading-tight">
                      {isFr
                        ? 'Test de carrière, Préparation d’entretien & Headshot Pro'
                        : 'Career Test, Interview Prep & Headshot Pro'}
                    </h3>
                    <p className="mt-3 text-sm sm:text-[15px] font-medium text-slate-600 leading-relaxed max-w-xl">
                      {isFr
                        ? 'Identifiez les métiers faits pour vos forces grâce au test de carrière, entraînez-vous sur de vraies questions d’entretien avec score et retours détaillés, et sublimez votre photo CV.'
                        : 'Discover best-fit roles with our guided Career Test, practice role-specific interview questions with instant answer scoring and stronger rewrites, and polish your portrait in Headshot Pro.'}
                    </p>
                  </div>

                  <div className="relative flex flex-wrap items-center gap-2.5 pt-5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onOpenCareerSuite?.('career-test')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                    >
                      <Fingerprint className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Passer le test de carrière' : 'Take career test'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCareerSuite?.('interview-prep')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/70 text-xs font-bold text-[#071738] transition-all duration-200 whitespace-nowrap"
                    >
                      <Video className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isFr ? 'Préparer un entretien' : 'Interview prep'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenHeadshotPro?.()}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-[#071738] px-2.5 py-2 transition-colors whitespace-nowrap"
                    >
                      <span>Headshot pro</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </SmoothReveal>
            </div>
          </div>
        </section>

        {/* SECTION 4: ELEVATED PLANS & PRICING */}
        <section
          id="plans"
          className="bg-white border-t border-slate-200/70 py-18 sm:py-24 scroll-mt-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SmoothReveal className="max-w-2xl mb-12 sm:mb-14">
              <p className="text-xs font-extrabold text-blue-600 uppercase tracking-[0.16em] mb-3">
                {isFr ? 'Tarifs & formules' : 'Plans & Pricing'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.7rem] font-extrabold tracking-[-0.03em] text-[#071738] leading-[1.06]">
                {isFr
                  ? 'Choisissez la formule adaptée à votre rythme.'
                  : 'Clear plans built around how you apply.'}
              </h2>
              <p className="mt-3.5 text-sm sm:text-base font-medium text-slate-600 leading-relaxed">
                {isFr
                  ? 'Commencez gratuitement, payez uniquement par document fini, choisissez Pro au mois ou passez à l’Annuel Illimité (3 500 F × 12).'
                  : 'Start free, pay once per finished document, choose Pro monthly, or unlock everything with Yearly Unlimited (3,500 F × 12).'}
              </p>
            </SmoothReveal>

            <SmoothReveal delayMs={80}>
              <PricingPlansSection
                locale={locale}
                planTier={planTier}
                proUnlocked={proUnlocked}
                onSelectFree={() => onStartWithTemplate(heroTemplate, heroAccent)}
                onSelectPayPerExport={() => onOpenWorkspace('library')}
                onSelectPro={() => {
                  if (onUpgradePro) onUpgradePro('pro');
                  else onOpenWorkspace('templates');
                }}
                onSelectYearly={() => {
                  if (onUpgradePro) onUpgradePro('yearly');
                  else onOpenWorkspace('templates');
                }}
              />
            </SmoothReveal>
          </div>
        </section>

        {/* SECTION 5: DRAMATIC ROYAL-MIDNIGHT COVER LETTER & TEMPLATES SPOTLIGHT */}
        <section className="relative bg-gradient-to-br from-[#06132E] via-[#0B2559] to-[#1342A3] text-white py-20 sm:py-28 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 sweeto-dark-grid opacity-75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-1/4 w-[520px] h-[520px] rounded-full bg-blue-400/20 blur-3xl"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] gap-12 lg:gap-16 items-center">
            <SmoothReveal>
              <div className="relative rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-md p-7 sm:p-10 flex flex-col items-center justify-center shadow-[0_32px_72px_-20px_rgba(3,10,28,0.6)]">
                <div className="animate-sweeto-float self-start mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[11px] font-bold text-sky-100">
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                  <span>
                    {isFr ? 'Assortie automatiquement à votre CV' : 'Auto-matched to your CV'}
                  </span>
                </div>

                <div className="w-[248px] sm:w-[300px] h-[350px] sm:h-[424px] rounded-lg bg-white shadow-[0_30px_60px_-14px_rgba(4,12,32,0.7)] ring-1 ring-white/30 overflow-hidden -rotate-2 hover:rotate-0 hover:scale-[1.02] transition-all duration-700 sweeto-ease">
                  <div className="origin-top-left scale-[0.312] sm:scale-[0.378] pointer-events-none select-none">
                    <CoverLetterPreview letter={sampleLetter} locale={locale} />
                  </div>
                </div>
              </div>
            </SmoothReveal>

            <SmoothReveal delayMs={100}>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-sky-300 mb-4">
                {isFr ? 'Harmonie visuelle & export PDF' : 'Coordinated letters & crisp PDF'}
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-white leading-[1.05] max-w-xl">
                {isFr
                  ? 'Prêt à rédiger votre CV ou votre lettre ?'
                  : 'Ready to craft your CV or matching letter?'}
              </h2>
              <p className="mt-5 text-base sm:text-lg font-medium text-blue-100/90 leading-relaxed max-w-lg">
                {isFr
                  ? 'Créez une lettre coordonnée à votre CV, ou parcourez tous nos modèles dédiés à chaque métier dans l’espace Modèles.'
                  : 'Draft a cover letter that mirrors your CV automatically, or open Templates to browse layouts tailored to your field.'}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onCreateCoverLetter}
                  className="group inline-flex items-center justify-center gap-2.5 min-h-[52px] px-7 py-3.5 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-sm sm:text-[15px] font-extrabold shadow-[0_18px_38px_-12px_rgba(3,10,28,0.55)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 sweeto-ease whitespace-nowrap shrink-0"
                >
                  <span>{isFr ? 'Rédiger une lettre' : 'Write a cover letter'}</span>
                  <ArrowRight className="w-4 h-4 text-blue-600 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={onOpenTemplatesPage}
                  className="inline-flex items-center justify-center min-h-[52px] px-6 py-3.5 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 hover:border-white/60 text-white text-sm sm:text-[15px] font-bold hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 sweeto-ease whitespace-nowrap shrink-0"
                >
                  {isFr ? 'Voir les modèles' : 'Browse Templates'}
                </button>
              </div>
            </SmoothReveal>
          </div>
        </section>
      </main>

      {/* Ultra-Deep Midnight Architectural Footer */}
      <footer className="bg-[#050E22] text-white border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-9">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_1fr] gap-8 pb-12 border-b border-white/10">
            {/* Brand Summary */}
            <div>
              <a
                href="#top"
                className="inline-flex items-center gap-2.5 font-serif text-lg font-extrabold tracking-tight text-white whitespace-nowrap"
              >
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shrink-0">
                  <FileText className="w-3.5 h-3.5 text-white" />
                </span>
                <span>SWEETO DOCs</span>
              </a>
              <p className="mt-3.5 text-sm text-blue-200/80 leading-relaxed max-w-xs">
                {isFr
                  ? 'Atelier complet pour créer vos CV, éditer vos documents Word & PDF, suivre vos candidatures et préparer vos entretiens.'
                  : 'A focused studio to craft CVs, edit Word & PDF files, discover jobs, track applications, and rehearse interviews.'}
              </p>
            </div>

            {/* Workspace Links */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-blue-300/90 mb-3.5">
                {isFr ? 'Espace de travail' : 'Workspace'}
              </h3>
              <ul className="space-y-2.5 text-sm text-blue-100/85">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('library')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Ma bibliothèque' : 'My Library'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('documents')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Mes CV' : 'My CVs'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('letters')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Lettres de motivation' : 'Cover Letters'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenTemplatesPage}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Modèles' : 'Templates'}
                  </button>
                </li>
                <li>
                  <a href="#plans" className="hover:text-white transition-colors">
                    {isFr ? 'Tarifs & formules' : 'Plans & Pricing'}
                  </a>
                </li>
              </ul>
            </div>

            {/* Career Suite Links */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-blue-300/90 mb-3.5">
                {isFr ? 'Carrière & emplois' : 'Career Suite'}
              </h3>
              <ul className="space-y-2.5 text-sm text-blue-100/85">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCareerSuite?.('career-test')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Test de carrière' : 'Career test'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCareerSuite?.('job-search')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Recherche d’emploi' : 'Job search'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCareerSuite?.('remote-job')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Emploi à distance' : 'Remote job'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCareerSuite?.('job-tracker')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Suivi candidatures' : 'Job tracker'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCareerSuite?.('interview-prep')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Préparation d’entretien' : 'Interview prep'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Document Tools & Language */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-blue-300/90 mb-3.5">
                {isFr ? 'Outils & langue' : 'Tools & Language'}
              </h3>
              <ul className="space-y-2.5 text-sm text-blue-100/85">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenDocEditor?.()}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Éditeur Word & PDF' : 'Word & PDF editor'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenConverter?.('pdf-to-word')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Convertisseur PDF / Word' : 'PDF & Word converter'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenResumeChecker?.()}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Vérificateur de CV' : 'Resume checker'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onToggleLocale}
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5 text-blue-400" />
                    <span>{locale === 'fr' ? 'Switch to English' : 'Passer en Français'}</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Company & Legal */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-blue-300/90 mb-3.5">
                {isFr ? 'Entreprise & légal' : 'Company & Legal'}
              </h3>
              <ul className="space-y-2.5 text-sm text-blue-100/85">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('about')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'À propos de nous' : 'About Us'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('terms')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Conditions générales' : 'Terms & Conditions'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('privacy')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal?.('cookies')}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Politique de cookies' : 'Cookie Policy'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenCookieSettings?.()}
                    className="hover:text-white transition-colors"
                  >
                    {isFr ? 'Préférences cookies' : 'Cookie Settings'}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-blue-200/70">
            <span>
              © 2026 SWEETO DOCs. {isFr ? 'Tous droits réservés.' : 'All rights reserved.'}
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => onOpenLegal?.('about')}
                className="hover:text-white transition-colors"
              >
                {isFr ? 'À propos' : 'About Us'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenLegal?.('terms')}
                className="hover:text-white transition-colors"
              >
                {isFr ? 'Conditions' : 'Terms'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenLegal?.('privacy')}
                className="hover:text-white transition-colors"
              >
                {isFr ? 'Confidentialité' : 'Privacy'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenCookieSettings?.()}
                className="hover:text-white transition-colors"
              >
                {isFr ? 'Cookies' : 'Cookie Settings'}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
