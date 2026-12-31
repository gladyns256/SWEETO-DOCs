import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  FileEdit,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Mail,
  PenTool,
  Receipt,
  RefreshCw,
  ScanText,
  ShieldCheck,
  Shrink,
  Sparkles,
  Upload,
  User,
  Wand2,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import { AppTheme } from '../utils/theme';
import { PublicFeatureSlug, PublicPageRoute } from '../utils/urlRouting';
import { PublicSiteLayout } from './PublicSiteLayout';
import {
  ALL_MARKETPLACE_TEMPLATES,
  MarketplaceTemplate,
} from '../data/marketplaceTemplates';
import {
  PASS_24H_PRICE_FCFA,
  PRO_MONTHLY_PRICE_FCFA,
  SINGLE_EXPORT_PRICE_FCFA,
  YEARLY_MONTHLY_EQUIVALENT_FCFA,
} from '../data/templateAccess';
import { DOCUMENT_UPLOAD_ACCEPT } from '../utils/fileUpload';

export interface RedesignedHomePageProps {
  locale: UILocale;
  theme: AppTheme;
  isAuthenticated: boolean;
  importingDocument?: boolean;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onGoHome: () => void;
  onNavigatePublic: (page: PublicPageRoute) => void;
  onOpenDashboard: () => void;
  onOpenDocuments: () => void;
  onOpenTemplates: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onLaunchStudio: (slug: PublicFeatureSlug) => void;
  onOpenSmartLetters: () => void;
  onUseMarketplaceTemplate: (tpl: MarketplaceTemplate) => void;
  onImportFile: (file: File) => void;
}

type HeroPreviewTab = 'word' | 'pdf' | 'cv' | 'invoice';

export const RedesignedHomePage: React.FC<RedesignedHomePageProps> = ({
  locale,
  theme,
  isAuthenticated,
  importingDocument = false,
  onToggleLocale,
  onToggleTheme,
  onGoHome,
  onNavigatePublic,
  onOpenDashboard,
  onOpenDocuments,
  onOpenTemplates,
  onOpenAuth,
  onLaunchStudio,
  onOpenSmartLetters,
  onUseMarketplaceTemplate,
  onImportFile,
}) => {
  const isFr = locale === 'fr';
  const [heroTab, setHeroTab] = useState<HeroPreviewTab>('word');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const featuredTemplates = ALL_MARKETPLACE_TEMPLATES.filter((t) => t.featured).slice(0, 4);

  const studios: Array<{
    slug: PublicFeatureSlug;
    badge: string;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    action: () => void;
  }> = [
    {
      slug: 'word-editor',
      badge: 'DOCX · AI',
      title: isFr ? 'Éditeur Word & Copilote IA' : 'Word Editor & AI Copilot',
      desc: isFr
        ? 'Rédigez, modifiez vos fichiers .docx, traduisez FR/EN et générez des documents complets avec l’IA.'
        : 'Write, edit .docx files, translate FR/EN, and draft complete official documents with AI.',
      icon: FileEdit,
      action: () => onLaunchStudio('word-editor'),
    },
    {
      slug: 'pdf-editor',
      badge: 'PDF · OCR',
      title: isFr ? 'Studio PDF & OCR Direct' : 'PDF Studio & Scanned OCR',
      desc: isFr
        ? 'Ajoutez du texte, signez, masquez, réorganisez les pages et modifiez les scans directement par OCR.'
        : 'Add text, sign, whiteout, organize pages, and tap scanned words directly with browser OCR.',
      icon: FileSpreadsheet,
      action: () => onLaunchStudio('pdf-editor'),
    },
    {
      slug: 'cv-builder',
      badge: '54+ CV',
      title: isFr ? 'Créateur de CV & Lettres' : 'CV & Cover Letter Builder',
      desc: isFr
        ? '54+ modèles métiers prêts ATS, aperçu A4 en direct, score IA et export PDF vectoriel ou Word.'
        : '54+ ATS-ready profession layouts, live A4 preview, AI review, and vector PDF/DOCX export.',
      icon: Briefcase,
      action: () => onLaunchStudio('cv-builder'),
    },
    {
      slug: 'invoice-generator',
      badge: 'FCFA · EUR · USD',
      title: isFr ? 'Factures, Devis & Reçus' : 'Invoices, Quotes & Receipts',
      desc: isFr
        ? 'Totaux automatiques, TVA configurable, logo, tampon PAYÉ, signature et partage PDF WhatsApp.'
        : 'Auto totals, configurable tax, custom logo, PAID stamp, signature, and WhatsApp-ready PDF.',
      icon: Receipt,
      action: () => onLaunchStudio('invoice-generator'),
    },
    {
      slug: 'photo-editor',
      badge: '300 DPI · ICAO',
      title: isFr ? 'Photo Minute (Passeport & ID)' : 'Photo Studio (Passport & ID)',
      desc: isFr
        ? 'Formats 35×45mm, 4×4cm, Visa US 2×2", détourage du fond et planches 4/6/8 photos prêtes à imprimer.'
        : 'Official 35×45mm, 4×4cm, US Visa 2×2", background removal, and printable 4/6/8-photo sheets.',
      icon: Camera,
      action: () => onLaunchStudio('photo-editor'),
    },
    {
      slug: 'document-converter',
      badge: isFr ? '100% Gratuit' : 'Free Tools',
      title: isFr ? 'Convertisseur & Compresseur' : 'Converter & Free Compressor',
      desc: isFr
        ? 'Compression <200 Ko pour WhatsApp, fusion/division PDF gratuites et conversion PDF ↔ Word ↔ Image.'
        : 'Free <200 KB WhatsApp compression, free PDF merge/split, and instant PDF ↔ Word ↔ Image.',
      icon: RefreshCw,
      action: () => onLaunchStudio('document-converter'),
    },
  ];

  const faqs = isFr
    ? [
        {
          q: 'Dois-je créer un compte pour commencer ?',
          a: 'Non. Vous pouvez créer, modifier et prévisualiser tous vos documents gratuitement sans inscription. Les outils de compression, fusion et division PDF sont 100% gratuits.',
        },
        {
          q: 'Comment fonctionne la modification de PDF scannés (OCR) ?',
          a: 'Importez un PDF ou une photo scannée dans le Studio PDF puis cliquez sur « OCR ». L’application détecte chaque mot dans votre navigateur, fusionne automatiquement la couleur du papier et vous permet de taper directement par-dessus.',
        },
        {
          q: 'Quels moyens de paiement sont acceptés pour les exports HD ?',
          a: 'Vous pouvez débloquer un document unique (600 FCFA) ou un Pass 24h Illimité (1 000 FCFA) via Wave, Orange Money, MTN MoMo, Moov Money ou carte Visa/Mastercard.',
        },
        {
          q: 'Mes documents sont-ils privés ?',
          a: 'Oui. En mode invité, vos brouillons restent sur votre appareil. Les requêtes IA sont traitées sans conservation d’entraînement (store: false) et les outils de compression/OCR s’exécutent localement dans votre navigateur.',
        },
      ]
    : [
        {
          q: 'Do I need an account to start editing?',
          a: 'No. You can build, edit, and preview any document for free without signing up. Everyday PDF/image compression, merge, and split tools are 100% free.',
        },
        {
          q: 'How does direct scanned PDF editing (OCR) work?',
          a: 'Upload any scanned PDF or photo into PDF Studio and click "OCR". Browser OCR detects every word, samples the surrounding paper shade seamlessly, and lets you type right over the scanned text.',
        },
        {
          q: 'How does pricing work for HD downloads and prints?',
          a: 'Create and preview free, then unlock a single HD export (600 FCFA) or a 24-Hour Unlimited Pass (1,000 FCFA) using Wave, Orange Money, MTN MoMo, Moov Money, or Visa/Mastercard.',
        },
        {
          q: 'Are my uploaded documents kept private?',
          a: 'Yes. Guest drafts stay locally on your device, compression and OCR run directly inside your browser, and AI requests are processed with store: false.',
        },
      ];

  return (
    <PublicSiteLayout
      locale={locale}
      theme={theme}
      activePage={null}
      isAuthenticated={isAuthenticated}
      onGoHome={onGoHome}
      onNavigatePublic={onNavigatePublic}
      onOpenTemplates={onOpenTemplates}
      onOpenDashboard={onOpenDashboard}
      onOpenAuth={onOpenAuth}
      onToggleLocale={onToggleLocale}
      onToggleTheme={onToggleTheme}
    >
      {/* ==================== 1. CLEAN SAAS HERO + INTERACTIVE PRODUCT PREVIEW ==================== */}
      <section className="relative bg-white dark:bg-[#0B162B] border-b border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_70%_-10%,rgba(36,99,235,0.10),transparent)]"
        />
        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF3FA] dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800 text-xs font-bold text-[#092D64] dark:text-sky-300">
              <Sparkles className="w-3.5 h-3.5 text-[#2463EB] dark:text-sky-400" />
              <span>
                {isFr
                  ? 'Suite Documents · Word, PDF, CV, Factures & Photos ID'
                  : 'All-in-One Document & ID Photo Workspace'}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-[-0.03em] text-[#092D64] dark:text-white leading-[1.06]">
              {isFr ? (
                <>
                  Tous vos documents.{' '}
                  <span className="text-[#2463EB] dark:text-sky-400">Un seul espace pro.</span>
                </>
              ) : (
                <>
                  All your documents.{' '}
                  <span className="text-[#2463EB] dark:text-sky-400">One workspace.</span>
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base lg:text-[17px] text-[#64748B] dark:text-slate-300 leading-relaxed max-w-xl">
              {isFr
                ? 'Créez, modifiez, signez, convertissez et imprimez vos fichiers Word, PDF scannés (OCR), CV, courriers officiels, factures FCFA et photos passeport — sur mobile comme sur ordinateur.'
                : 'Create, edit, sign, convert, and print Word files, scanned PDFs (OCR), CVs, official letters, invoices, and 300 DPI passport photos — cleanly on desktop and mobile.'}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="h-12 px-6 rounded-lg bg-[#092D64] dark:bg-[#2463EB] hover:bg-[#2463EB] text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-md shadow-[#092D64]/20 transition-all"
              >
                <LayoutDashboard className="w-4 h-4 text-sky-200 dark:text-white" />
                <span>{isFr ? 'Commencer gratuitement' : 'Get Started Free'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigatePublic({ kind: 'features' })}
                className="h-12 px-5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-[#2463EB] text-[#14233B] dark:text-slate-100 text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <span>{isFr ? 'Explorer les outils' : 'Explore Tools'}</span>
              </button>

              <input
                id="home-quick-upload"
                type="file"
                accept={DOCUMENT_UPLOAD_ACCEPT}
                disabled={importingDocument}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportFile(file);
                  e.target.value = '';
                }}
                className="sr-only"
              />
              <label
                htmlFor="home-quick-upload"
                className="h-12 px-4 rounded-lg bg-[#F5F7FB] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-[#2463EB] text-[#14233B] dark:text-slate-200 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-[#2463EB]" />
                <span>{isFr ? 'Importer PDF / DOCX' : 'Upload File'}</span>
              </label>
            </div>

            {/* Clean Trust Strip */}
            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#64748B] dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isFr ? 'Sans inscription requise' : 'No sign-up to start'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>DOCX · PDF · OCR · 300 DPI</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isFr ? 'Français & Anglais' : 'Bilingual FR & EN'}</span>
              </span>
            </div>
          </div>

          {/* Right Column: Genuine Interactive SWEETO DOCs Workspace Preview */}
          <div className="rounded-2xl bg-[#092D64] p-2 sm:p-3 shadow-2xl shadow-[#092D64]/20 border border-[#1E3A6E]">
            {/* Browser Chrome + Interactive Studio Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pb-2.5 text-white">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-300/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 text-[11px] font-mono text-blue-200/80 hidden sm:inline">
                  sweeto-docs / app
                </span>
              </div>
              <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg">
                {(
                  [
                    { id: 'word', label: isFr ? 'Word & IA' : 'Word & AI' },
                    { id: 'pdf', label: 'PDF & OCR' },
                    { id: 'cv', label: 'CV' },
                    { id: 'invoice', label: isFr ? 'Facture' : 'Invoice' },
                  ] as { id: HeroPreviewTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHeroTab(t.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      heroTab === t.id
                        ? 'bg-white text-[#092D64]'
                        : 'text-blue-100 hover:bg-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Simulated Application Window */}
            <div className="rounded-xl bg-[#F5F7FB] text-[#14233B] overflow-hidden grid grid-cols-1 sm:grid-cols-[155px_1fr] min-h-[340px]">
              {/* Mini App Sidebar */}
              <div className="hidden sm:flex flex-col justify-between bg-white border-r border-slate-200 p-3">
                <div className="space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 pb-1">
                    Workspace
                  </div>
                  {[
                    { id: 'word', label: isFr ? 'Éditeur Word' : 'Word Editor', icon: FileEdit },
                    { id: 'pdf', label: 'PDF & OCR', icon: ScanText },
                    { id: 'cv', label: isFr ? 'Créateur CV' : 'CV Builder', icon: Briefcase },
                    { id: 'invoice', label: isFr ? 'Factures' : 'Invoices', icon: Receipt },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = heroTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setHeroTab(item.id as HeroPreviewTab)}
                        className={`w-full px-2.5 py-2 rounded-lg text-[11px] font-bold flex items-center gap-2 transition-colors ${
                          active
                            ? 'bg-[#092D64] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-lg bg-[#EEF3FA] p-2.5 space-y-1">
                  <div className="text-[10px] font-extrabold text-[#092D64]">
                    {isFr ? 'Sauvegarde auto' : 'Autosave active'}
                  </div>
                  <div className="h-1.5 rounded-full bg-blue-200 overflow-hidden">
                    <div className="h-full w-2/3 bg-[#2463EB] rounded-full" />
                  </div>
                </div>
              </div>

              {/* Dynamic Preview Canvas */}
              <div className="p-4 sm:p-5 flex flex-col justify-between gap-4">
                {heroTab === 'word' && (
                  <>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200">A4</span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200">Sans</span>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2463EB] border border-blue-200 inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> AI Copilot
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {isFr ? 'Enregistré' : 'Saved'}
                      </span>
                    </div>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onLaunchStudio('word-editor')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onLaunchStudio('word-editor');
                        }
                      }}
                      className="bg-white rounded-lg border border-slate-200 hover:border-[#2463EB] shadow-xs p-4 space-y-2.5 flex-1 cursor-pointer transition-colors"
                    >
                      <div className="font-serif text-base font-extrabold text-[#092D64]">
                        {isFr ? 'Demande de Visa · Lettre Officielle' : 'Executive Business Proposal'}
                      </div>
                      <div className="text-[11px] text-slate-600 leading-relaxed">
                        {isFr
                          ? 'Madame, Monsieur le Consul, j’ai l’honneur de solliciter la délivrance d’un visa de court séjour afin de participer au sommet professionnel...'
                          : 'Prepared for Global Partners Ltd. This proposal outlines project milestones, deliverables, timeline, and investment terms for Q1 launch...'}
                      </div>
                      <div className="rounded-md bg-blue-50/80 border border-blue-200 p-2.5 text-[11px] text-[#092D64] flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Wand2 className="w-3.5 h-3.5 text-[#2463EB] shrink-0" />
                          <span>
                            {isFr
                              ? 'IA : Ton formel vérifié · Prêt à exporter'
                              : 'AI: Formal tone polished · Ready to export'}
                          </span>
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-slate-500">DOCX · PDF</span>
                      <button
                        type="button"
                        onClick={() => onLaunchStudio('word-editor')}
                        className="h-8 px-3.5 rounded-lg bg-[#2463EB] hover:bg-[#092D64] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <span>{isFr ? 'Ouvrir l’éditeur Word' : 'Try Word Editor'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}

                {heroTab === 'pdf' && (
                  <>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded bg-[#092D64] text-white inline-flex items-center gap-1">
                          <ScanText className="w-3 h-3 text-sky-300" /> OCR
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 inline-flex items-center gap-1">
                          <PenTool className="w-3 h-3 text-[#2463EB]" /> {isFr ? 'Signer' : 'Sign'}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-500">100% · Page 1/2</span>
                    </div>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onLaunchStudio('pdf-editor')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onLaunchStudio('pdf-editor');
                        }
                      }}
                      className="bg-white rounded-lg border border-slate-200 hover:border-[#2463EB] shadow-xs p-4 space-y-3 flex-1 cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-bold text-[#092D64]">
                        {isFr ? 'Contrat_Location_Scan.pdf' : 'Signed_Contract_Scan.pdf'}
                      </div>
                      <div className="space-y-1.5 text-[11px] text-slate-600">
                        <p>
                          {isFr ? 'Montant mensuel : ' : 'Monthly amount: '}
                          <span className="px-1.5 py-0.5 rounded border border-blue-500 bg-blue-50 font-bold text-[#092D64]">
                            250 000 FCFA
                          </span>
                        </p>
                        <p className="text-slate-400">
                          {isFr
                            ? 'Cliquez sur n’importe quel mot encadré en bleu pour le modifier sans patch blanc.'
                            : 'Click any blue-outlined scanned word to edit seamlessly with paper-color blending.'}
                        </p>
                      </div>
                      <div className="pt-2 flex items-center justify-end">
                        <span className="font-serif italic text-lg text-[#092D64] border-b border-blue-300 px-3">
                          A. Koné
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-slate-500">PDF · PNG · OCR</span>
                      <button
                        type="button"
                        onClick={() => onLaunchStudio('pdf-editor')}
                        className="h-8 px-3.5 rounded-lg bg-[#2463EB] hover:bg-[#092D64] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <span>{isFr ? 'Ouvrir Studio PDF' : 'Try PDF Studio'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}

                {heroTab === 'cv' && (
                  <>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                      <span className="text-[11px] font-bold text-[#092D64]">
                        {isFr ? '54+ Modèles Métiers · ATS' : '54+ Profession Layouts · ATS'}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        ATS 94/100
                      </span>
                    </div>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onLaunchStudio('cv-builder')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onLaunchStudio('cv-builder');
                        }
                      }}
                      className="bg-white rounded-lg border border-slate-200 hover:border-[#2463EB] shadow-xs p-4 grid grid-cols-3 gap-3 flex-1 cursor-pointer transition-colors"
                    >
                      <div className="col-span-1 rounded bg-[#092D64] text-white p-2.5 space-y-1.5">
                        <div className="w-8 h-8 rounded-full bg-white/20" />
                        <div className="text-[10px] font-extrabold">Amina Diallo</div>
                        <div className="text-[8.5px] text-sky-200">Product Manager</div>
                      </div>
                      <div className="col-span-2 space-y-2">
                        <div className="text-[10px] font-extrabold uppercase text-[#2463EB]">
                          {isFr ? 'Expérience' : 'Experience'}
                        </div>
                        <div className="h-2 w-full rounded bg-slate-200" />
                        <div className="h-2 w-5/6 rounded bg-slate-100" />
                        <div className="text-[10px] font-extrabold uppercase text-[#2463EB] pt-1">
                          {isFr ? 'Formation' : 'Education'}
                        </div>
                        <div className="h-2 w-3/4 rounded bg-slate-200" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-slate-500">A4 · US Letter · PDF/DOCX</span>
                      <button
                        type="button"
                        onClick={() => onLaunchStudio('cv-builder')}
                        className="h-8 px-3.5 rounded-lg bg-[#2463EB] hover:bg-[#092D64] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <span>{isFr ? 'Créer mon CV' : 'Open CV Builder'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}

                {heroTab === 'invoice' && (
                  <>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                      <span className="text-[11px] font-bold text-[#092D64]">
                        FACTURE #2026-042
                      </span>
                      <span className="text-[10px] font-mono font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        PAYÉ / PAID
                      </span>
                    </div>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onLaunchStudio('invoice-generator')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onLaunchStudio('invoice-generator');
                        }
                      }}
                      className="bg-white rounded-lg border border-slate-200 hover:border-[#2463EB] shadow-xs p-4 space-y-2.5 flex-1 text-xs cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="font-semibold text-slate-600">Design & Web Studio</span>
                        <span className="font-mono font-bold">150 000 FCFA</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span className="font-semibold text-slate-600">TVA (18%)</span>
                        <span className="font-mono font-bold">27 000 FCFA</span>
                      </div>
                      <div className="flex justify-between pt-1 text-sm font-extrabold text-[#092D64]">
                        <span>Total TTC</span>
                        <span className="font-mono text-[#2463EB]">177 000 FCFA</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-slate-500">FCFA · EUR · USD · WhatsApp</span>
                      <button
                        type="button"
                        onClick={() => onLaunchStudio('invoice-generator')}
                        className="h-8 px-3.5 rounded-lg bg-[#2463EB] hover:bg-[#092D64] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <span>{isFr ? 'Créer une facture' : 'Create Invoice'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2. SIX CORE STUDIOS GRID ==================== */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#2463EB]">
              {isFr ? '6 Studios Spécialisés' : '6 Specialized Studios'}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#092D64] dark:text-white tracking-tight">
              {isFr
                ? 'Un outil dédié pour chaque document du quotidien.'
                : 'A purpose-built studio for every document you work with.'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigatePublic({ kind: 'features' })}
            className="self-start sm:self-auto text-xs font-bold text-[#2463EB] hover:underline inline-flex items-center gap-1"
          >
            <span>{isFr ? 'Voir toutes les fonctionnalités' : 'View all features'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {studios.map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.slug}
                role="button"
                tabIndex={0}
                onClick={st.action}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    st.action();
                  }
                }}
                className="group cursor-pointer rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#2463EB] hover:shadow-lg active:scale-[0.99] transition-all p-6 flex flex-col justify-between gap-5 focus:outline-none focus:ring-2 focus:ring-[#2463EB]/40"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-11 h-11 rounded-xl bg-[#EEF3FA] dark:bg-blue-950/60 text-[#2463EB] dark:text-sky-400 group-hover:bg-[#092D64] group-hover:text-white flex items-center justify-center transition-colors">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F5F7FB] dark:bg-slate-800 text-[10.5px] font-mono font-bold text-[#64748B] dark:text-slate-300">
                      {st.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#14233B] dark:text-white group-hover:text-[#2463EB] dark:group-hover:text-sky-400 transition-colors">
                    {st.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                    {st.desc}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigatePublic({ kind: 'feature-detail', slug: st.slug });
                    }}
                    className="text-xs font-bold text-[#64748B] hover:text-[#2463EB] py-1"
                  >
                    {isFr ? 'Détails' : 'Learn more'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      st.action();
                    }}
                    className="h-8 px-3.5 rounded-lg bg-[#092D64] dark:bg-[#2463EB] group-hover:bg-[#2463EB] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>{isFr ? 'Ouvrir' : 'Open'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Extra Quick Bar: Official Letters & Free WhatsApp Compressor */}
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Shrink className="w-5 h-5" />
            </span>
            <div>
              <div className="text-sm font-extrabold text-[#14233B] dark:text-white">
                {isFr
                  ? 'Besoin d’un courrier officiel ou d’une compression WhatsApp gratuite ?'
                  : 'Need an official letter or free WhatsApp file compression?'}
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                {isFr
                  ? '14+ modèles administratifs/Visa prêts à remplir et outils PDF 100% gratuits.'
                  : '14+ ready-to-fill administrative & visa letters plus 100% free local PDF utilities.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSmartLetters}
              className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#2463EB] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-[#2463EB]" />
              <span>{isFr ? 'Courriers officiels' : 'Smart Letters'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenDocuments}
              className="h-9 px-4 rounded-lg bg-[#EEF3FA] dark:bg-slate-800 text-[#092D64] dark:text-sky-300 hover:bg-blue-100 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{isFr ? 'Ma Bibliothèque' : 'My Library'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ==================== 3. FEATURED TEMPLATES SHOWCASE ==================== */}
      <section className="bg-white dark:bg-[#0B162B] border-y border-slate-200/80 dark:border-slate-800 py-12 sm:py-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#2463EB]">
                {isFr ? 'Catalogue de modèles' : 'Templates Marketplace'}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#092D64] dark:text-white">
                {isFr ? 'Démarrez avec un modèle professionnel.' : 'Start from a ready-made design.'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenTemplates}
              className="self-start sm:self-auto h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#2463EB] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>{isFr ? 'Explorer tous les modèles' : 'Browse all templates'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredTemplates.map((tpl) => (
              <div
                key={tpl.slug}
                role="button"
                tabIndex={0}
                onClick={() => onUseMarketplaceTemplate(tpl)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onUseMarketplaceTemplate(tpl);
                  }
                }}
                className="group cursor-pointer rounded-xl bg-[#F5F7FB] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-4 hover:border-[#2463EB] hover:shadow-md active:scale-[0.99] transition-all focus:outline-none focus:ring-2 focus:ring-[#2463EB]/40"
              >
                <div className="space-y-3">
                  <div className="h-32 rounded-lg bg-white border border-slate-200 p-3 flex flex-col justify-between">
                    <div
                      style={{ backgroundColor: tpl.accentHex }}
                      className="h-1.5 w-full rounded-xs"
                    />
                    <div className="space-y-1">
                      <div className="text-xs font-extrabold text-[#092D64] truncate">
                        {isFr ? tpl.titleFr : tpl.titleEn}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {tpl.pageSize} · {tpl.format}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-1.5 w-4/5 rounded bg-slate-200" />
                      <div className="h-1.5 w-3/5 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#14233B] dark:text-white group-hover:text-[#2463EB] dark:group-hover:text-sky-400 truncate transition-colors">
                        {isFr ? tpl.titleFr : tpl.titleEn}
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase shrink-0">
                        {tpl.pricing === 'free' ? (isFr ? 'Gratuit' : 'Free') : 'Pro'}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 line-clamp-2">
                      {isFr ? tpl.descriptionFr : tpl.descriptionEn}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigatePublic({ kind: 'template-detail', slug: tpl.slug });
                    }}
                    className="flex-1 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-[#2463EB]"
                  >
                    {isFr ? 'Aperçu' : 'Preview'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUseMarketplaceTemplate(tpl);
                    }}
                    className="flex-1 h-8 rounded-lg bg-[#092D64] dark:bg-[#2463EB] group-hover:bg-[#2463EB] text-white text-xs font-bold transition-colors"
                  >
                    {isFr ? 'Utiliser' : 'Use'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 4. HOW IT WORKS + PERSONAL VS BUSINESS ==================== */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: isFr ? 'Créez ou importez' : 'Create or upload',
              desc: isFr
                ? 'Choisissez un modèle, ouvrez un document vierge ou glissez un fichier Word, PDF ou scan.'
                : 'Pick a template, start blank, or drop an existing Word, PDF, or scanned image.',
            },
            {
              step: '02',
              title: isFr ? 'Modifiez & peaufinez avec l’IA' : 'Edit & polish with AI',
              desc: isFr
                ? 'Formatez, signez, lancez l’OCR ou demandez au Copilote IA de traduire et formaliser le texte.'
                : 'Format pages, sign, run scanned OCR, or ask AI Copilot to polish and translate.',
            },
            {
              step: '03',
              title: isFr ? 'Exportez ou imprimez' : 'Export or print',
              desc: isFr
                ? 'Téléchargez en PDF haute définition, Word (.docx) ou planche photo 300 DPI prête à imprimer.'
                : 'Download crisp HD PDF, editable DOCX, or 300 DPI printable photo sheets.',
            },
          ].map((s) => (
            <div
              key={s.step}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-2"
            >
              <span className="font-mono text-xs font-extrabold text-[#2463EB]">{s.step}</span>
              <h3 className="text-base font-extrabold text-[#14233B] dark:text-white">{s.title}</h3>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {s.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            role="button"
            tabIndex={0}
            onClick={onOpenDashboard}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenDashboard();
              }
            }}
            className="group cursor-pointer rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#2463EB] hover:shadow-md transition-all p-6 sm:p-7 space-y-3"
          >
            <span className="w-10 h-10 rounded-xl bg-[#EEF3FA] dark:bg-slate-800 text-[#2463EB] flex items-center justify-center">
              <User className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-extrabold text-[#092D64] dark:text-white group-hover:text-[#2463EB] dark:group-hover:text-sky-400 transition-colors">
              {isFr ? 'Pour particuliers, étudiants & candidats' : 'For individuals, students & job seekers'}
            </h3>
            <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
              {isFr
                ? 'CV professionnels, lettres de motivation, dossiers de visa, rapports de stage, attestations sur l’honneur et photos passeport 300 DPI depuis votre téléphone.'
                : 'ATS CVs, cover letters, visa applications, internship reports, official declarations, and 300 DPI passport photos right from your phone or laptop.'}
            </p>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => onLaunchStudio('invoice-generator')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onLaunchStudio('invoice-generator');
              }
            }}
            className="group cursor-pointer rounded-xl bg-[#092D64] hover:bg-[#0F3C85] text-white p-6 sm:p-7 space-y-3 shadow-md transition-all"
          >
            <span className="w-10 h-10 rounded-xl bg-white/15 text-sky-200 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-extrabold">
              {isFr ? 'Pour freelances, PME & entreprises' : 'For freelancers, SMBs & teams'}
            </h3>
            <p className="text-sm text-blue-100/85 leading-relaxed">
              {isFr
                ? 'Factures, devis et reçus en FCFA/EUR/USD avec votre logo, contrats de prestation, propositions commerciales et bibliothèque organisée par dossiers.'
                : 'Branded invoices, quotes, and receipts in FCFA/EUR/USD, client proposals, service contracts, and folder-organized document libraries.'}
            </p>
          </div>
        </div>
      </section>

      {/* ==================== 5. COMPACT PRICING PREVIEW + FAQ ==================== */}
      <section className="bg-white dark:bg-[#0B162B] border-y border-slate-200/80 dark:border-slate-800 py-12 sm:py-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Transparent Pricing Strip */}
          <div className="rounded-2xl bg-[#F5F7FB] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2463EB]">
                <ShieldCheck className="w-4 h-4" />
                <span>{isFr ? 'Tarification 100% transparente' : '100% Transparent Pricing'}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#092D64] dark:text-white">
                {isFr
                  ? 'Éditez gratuitement. Payez uniquement quand vous téléchargez en HD.'
                  : 'Edit & preview free. Pay only when you export HD.'}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300">
                {isFr
                  ? `Export unique : ${SINGLE_EXPORT_PRICE_FCFA} FCFA · Pass 24h Illimité : ${PASS_24H_PRICE_FCFA} FCFA · Pro dès ${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} FCFA/mois (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} FCFA mensuel). Wave, Orange Money, MTN MoMo, Moov & Cartes.`
                  : `Single HD export: ${SINGLE_EXPORT_PRICE_FCFA} FCFA · 24h Unlimited Pass: ${PASS_24H_PRICE_FCFA} FCFA · Pro from ${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} FCFA/mo. Wave, Orange Money, MTN MoMo, Moov & Cards.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigatePublic({ kind: 'pricing' })}
                className="h-10 px-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              >
                {isFr ? 'Voir tous les tarifs' : 'Compare plans'}
              </button>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="h-10 px-5 rounded-lg bg-[#092D64] dark:bg-[#2463EB] hover:bg-[#2463EB] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <span>{isFr ? 'Ouvrir l’espace' : 'Start free now'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Clean Accordion FAQ */}
          <div className="max-w-3xl mx-auto space-y-4">
            <h2 className="font-serif text-2xl font-extrabold text-center text-[#092D64] dark:text-white">
              {isFr ? 'Questions fréquentes' : 'Frequently asked questions'}
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {faqs.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 text-sm font-bold text-[#14233B] dark:text-white hover:bg-[#F5F7FB] dark:hover:bg-slate-800/60"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 6. FINAL CTA BANNER ==================== */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="rounded-2xl bg-gradient-to-r from-[#092D64] via-[#0F3C85] to-[#2463EB] text-white p-8 sm:p-10 text-center space-y-4 shadow-xl">
          <h2 className="font-serif text-2xl sm:text-3xl font-extrabold">
            {isFr ? 'Créez votre premier document en quelques secondes.' : 'Create your first document in seconds.'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 max-w-xl mx-auto">
            {isFr
              ? 'Aucun téléchargement de logiciel. Ouvrez votre espace SWEETO DOCs sur mobile ou ordinateur.'
              : 'No software to install. Open your SWEETO DOCs workspace on mobile or desktop right now.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="h-11 px-6 rounded-lg bg-white hover:bg-blue-50 text-[#092D64] text-sm font-extrabold inline-flex items-center gap-2 shadow-md"
            >
              <FileText className="w-4 h-4 text-[#2463EB]" />
              <span>{isFr ? 'Ouvrir SWEETO DOCs' : 'Open SWEETO DOCs'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenTemplates}
              className="h-11 px-5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-bold"
            >
              {isFr ? 'Parcourir les modèles' : 'Browse templates'}
            </button>
          </div>
          <div className="pt-1 inline-flex items-center gap-4 text-[11px] text-blue-100/80">
            <span className="inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-sky-300" />
              <span>{isFr ? 'Gratuit à essayer' : 'Free to try'}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-sky-300" />
              <span>{isFr ? 'Mobile & Ordinateur' : 'Mobile & Desktop'}</span>
            </span>
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
};
