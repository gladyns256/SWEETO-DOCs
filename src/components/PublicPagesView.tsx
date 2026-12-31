import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  FileEdit,
  FileSpreadsheet,
  HelpCircle,
  Lock,
  Mail,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import { AppTheme } from '../utils/theme';
import { PublicFeatureSlug, PublicPageRoute } from '../utils/urlRouting';
import { PublicSiteLayout } from './PublicSiteLayout';
import { TemplatesMarketplaceView } from './TemplatesMarketplaceView';
import { MarketplaceTemplate } from '../data/marketplaceTemplates';
import {
  PASS_24H_PRICE_FCFA,
  PRO_MONTHLY_PRICE_FCFA,
  SINGLE_EXPORT_PRICE_FCFA,
  YEARLY_MONTHLY_EQUIVALENT_FCFA,
} from '../data/templateAccess';

interface PublicPagesViewProps {
  page: PublicPageRoute;
  locale: UILocale;
  theme: AppTheme;
  isAuthenticated: boolean;
  proUnlocked?: boolean;
  onGoHome: () => void;
  onNavigatePublic: (page: PublicPageRoute) => void;
  onOpenTemplates: () => void;
  onOpenDashboard: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onLaunchStudio: (slug: PublicFeatureSlug) => void;
  onUseMarketplaceTemplate?: (tpl: MarketplaceTemplate) => void;
  onOpenTemplateExtractor?: () => void;
}

interface FeatureDetailContent {
  slug: PublicFeatureSlug;
  icon: React.ComponentType<{ className?: string }>;
  titleEn: string;
  titleFr: string;
  taglineEn: string;
  taglineFr: string;
  formats: string[];
  capabilitiesEn: string[];
  capabilitiesFr: string[];
  stepsEn: string[];
  stepsFr: string[];
  ctaEn: string;
  ctaFr: string;
}

const FEATURE_CATALOG: Record<PublicFeatureSlug, FeatureDetailContent> = {
  'word-editor': {
    slug: 'word-editor',
    icon: FileEdit,
    titleEn: 'Word Document Editor',
    titleFr: 'Éditeur de documents Word',
    taglineEn:
      'Open, write, and format structured Word (.docx) documents directly in your browser with AI Copilot and instant DOCX/PDF export.',
    taglineFr:
      'Ouvrez, rédigez et mettez en forme vos documents Word (.docx) directement dans le navigateur avec Copilote IA et export DOCX/PDF.',
    formats: ['DOCX', 'PDF', 'A4', 'US Letter'],
    capabilitiesEn: [
      'Structured headings, subheadings, paragraphs, bullet lists, and dividers',
      'Font family switcher (Sans, Serif, Mono), accent themes, and A4 / US Letter paper sizes',
      'Built-in Find & Replace and Undo/Redo history with automatic draft recovery',
      'Integrated AI Copilot to rewrite, formalize, translate, or draft complete documents',
    ],
    capabilitiesFr: [
      'Titres, sous-titres, paragraphes, listes à puces et séparateurs structurés',
      'Choix de police (Sans, Serif, Mono), couleurs d’accent et formats A4 / US Letter',
      'Rechercher & Remplacer, historique Annuler/Rétablir et sauvegarde locale automatique',
      'Copilote IA intégré pour reformuler, formaliser, traduire ou rédiger de zéro',
    ],
    stepsEn: [
      'Upload an existing .docx file or start a blank document',
      'Edit text manually or ask AI Copilot to improve sections',
      'Export cleanly as an editable .docx or print-ready PDF',
    ],
    stepsFr: [
      'Importez un fichier .docx existant ou démarrez un document vierge',
      'Modifiez manuellement ou demandez au Copilote IA d’améliorer le texte',
      'Exportez en .docx modifiable ou en PDF prêt à imprimer',
    ],
    ctaEn: 'Launch Word Editor',
    ctaFr: 'Ouvrir l’éditeur Word',
  },
  'pdf-editor': {
    slug: 'pdf-editor',
    icon: FileSpreadsheet,
    titleEn: 'PDF Studio & Direct Scanned OCR',
    titleFr: 'Studio PDF & OCR Direct sur Scans',
    taglineEn:
      'Annotate, sign, whiteout, organize pages, insert photos or stamps, and click scanned words directly using browser OCR with paper-color blending.',
    taglineFr:
      'Annotez, signez, masquez, réorganisez les pages, insérez photos/tampons et cliquez directement sur les mots scannés via OCR.',
    formats: ['PDF', 'PNG', 'JPG', 'WebP'],
    capabilitiesEn: [
      'Add text anywhere, whiteout mistakes, and highlight key passages',
      '3-way e-signature pad (draw, type, or upload handwritten photo with auto background removal)',
      'Direct browser OCR (French + English) that blends surrounding paper color seamlessly',
      'Page organizer to reorder, rotate 90°, delete pages, and flatten into a crisp PDF',
    ],
    capabilitiesFr: [
      'Ajout de texte, masque blanc, surlignage et insertion de photos/tampons',
      'Signature électronique 3 modes (dessiner, taper ou importer photo sans fond blanc)',
      'OCR local (Français + Anglais) avec détection automatique de la couleur du papier',
      'Gestionnaire de pages (réordonner, pivoter 90°, supprimer) et export PDF aplati',
    ],
    stepsEn: [
      'Drop any PDF or scanned image into Studio 02',
      'Use text, sign, whiteout, or click OCR to edit scanned words',
      'Download your flattened PDF or high-resolution PNG',
    ],
    stepsFr: [
      'Déposez un PDF ou une photo scannée dans le Studio 02',
      'Utilisez Texte, Signer, Masquer ou OCR pour éditer directement',
      'Téléchargez votre PDF aplati ou image PNG haute résolution',
    ],
    ctaEn: 'Open PDF Studio',
    ctaFr: 'Ouvrir le Studio PDF',
  },
  'cv-builder': {
    slug: 'cv-builder',
    icon: Briefcase,
    titleEn: 'CV & Cover Letter Builder',
    titleFr: 'Créateur de CV & Lettres de Motivation',
    taglineEn:
      'Choose from 54+ profession-tailored layouts with live A4 / US Letter preview, AI bullet improvement, and ATS readiness checks.',
    taglineFr:
      'Choisissez parmi 54+ modèles métiers avec aperçu A4 en direct, amélioration IA et vérification ATS.',
    formats: ['PDF', 'DOCX', 'JSON', 'Markdown'],
    capabilitiesEn: [
      '54+ profession templates across Tech, Healthcare, Law, Finance, Security & Engineering',
      'Real-time A4 and US Letter editorial preview with customizable fonts and accents',
      'AI section guides, summary generator, skill suggestions, and ATS keyword review',
      'Matching cover letter templates and LinkedIn / existing CV import',
    ],
    capabilitiesFr: [
      '54+ modèles métiers (Tech, Santé, Droit, Finance, Sécurité, Ingénierie)',
      'Aperçu en direct A4 et US Letter avec polices et palettes personnalisables',
      'Guides IA par rubrique, générateur de résumé, compétences et audit ATS',
      'Lettres de motivation assorties et importation de CV existant',
    ],
    stepsEn: [
      'Pick a profession layout or import your current CV',
      'Fill each section with live preview and AI polish',
      'Export as vector PDF or editable Word (.docx)',
    ],
    stepsFr: [
      'Choisissez un modèle métier ou importez votre CV actuel',
      'Complétez chaque rubrique avec aperçu en direct et aide IA',
      'Exportez en PDF vectoriel ou Word (.docx)',
    ],
    ctaEn: 'Open CV Builder',
    ctaFr: 'Créer mon CV',
  },
  'invoice-generator': {
    slug: 'invoice-generator',
    icon: Receipt,
    titleEn: 'Invoice, Quote & Receipt Generator',
    titleFr: 'Générateur de Factures, Devis & Reçus',
    taglineEn:
      'Create clean Factures, Devis, and Reçus with automatic totals, configurable tax/TVA, FCFA & multi-currency support, and WhatsApp-ready PDFs.',
    taglineFr:
      'Créez des Factures, Devis et Reçus propres avec totaux automatiques, TVA configurable, FCFA/EUR/USD et partage WhatsApp.',
    formats: ['PDF', 'FCFA (XOF)', 'EUR', 'USD', 'GHS', 'NGN'],
    capabilitiesEn: [
      'Switch between Invoice (Facture), Quote (Devis), and Receipt (Reçu) in one click',
      'Automatic line-item calculation, configurable TVA/tax percentage, and discounts',
      'Company logo upload, custom accent color, PAID/PAYÉ stamp, and e-signature',
      'Payment instructions for Wave, Orange Money, MTN MoMo, bank transfer, or cash',
    ],
    capabilitiesFr: [
      'Basculez entre Facture, Devis et Reçu en un clic',
      'Calcul automatique des lignes, TVA configurable et remises',
      'Logo d’entreprise, couleur de marque, tampon PAYÉ et signature électronique',
      'Instructions de paiement Wave, Orange Money, MTN MoMo ou virement',
    ],
    stepsEn: [
      'Enter business & client details and pick your currency (FCFA default)',
      'Add line items, optional tax/discount, and payment note',
      'Preview A4 layout and download vector PDF or share via WhatsApp',
    ],
    stepsFr: [
      'Renseignez votre entreprise, le client et la devise (FCFA par défaut)',
      'Ajoutez vos articles, TVA/remise et mode de règlement',
      'Prévisualisez en A4 et téléchargez le PDF ou partagez sur WhatsApp',
    ],
    ctaEn: 'Create Invoice / Receipt',
    ctaFr: 'Créer une facture',
  },
  'document-converter': {
    slug: 'document-converter',
    icon: RefreshCw,
    titleEn: 'Document Converter & Free Compressor',
    titleFr: 'Convertisseur & Compresseur Gratuit',
    taglineEn:
      'Shrink PDFs and photos under 200 KB for WhatsApp & visa portals for free, merge or split PDFs, and convert between PDF, Word, and Images.',
    taglineFr:
      'Compressez vos PDF et photos sous 200 Ko gratuitement pour WhatsApp et portails, fusionnez/divisez vos PDF et convertissez PDF/Word/Images.',
    formats: ['PDF', 'DOCX', 'PNG', 'JPG', 'WebP'],
    capabilitiesEn: [
      '100% Free WhatsApp / <200 KB PDF and Image compression processed locally',
      'Free PDF Merge and Split / page extraction with thumbnail preview',
      'PDF to Word (.docx), Word to PDF, PDF to HD Images, and Image to PDF/Word',
      'Full-screen preview before downloading any converted file',
    ],
    capabilitiesFr: [
      'Compression PDF & Image 100% gratuite (<200 Ko WhatsApp) traitée localement',
      'Fusion et division PDF gratuites avec aperçu des pages',
      'PDF vers Word (.docx), Word vers PDF, PDF vers Images HD et Image vers PDF/Word',
      'Prévisualisation plein écran avant téléchargement',
    ],
    stepsEn: [
      'Select your tool (Compress, Merge/Split, PDF↔Word, Image↔PDF)',
      'Upload your file(s) and preview the result instantly',
      'Download cleanly or open directly in the Editor',
    ],
    stepsFr: [
      'Choisissez votre outil (Compresser, Fusionner, PDF↔Word, Image↔PDF)',
      'Importez vos fichiers et vérifiez l’aperçu en direct',
      'Téléchargez immédiatement ou ouvrez dans l’éditeur',
    ],
    ctaEn: 'Open Converter & Free Tools',
    ctaFr: 'Ouvrir le convertisseur',
  },
  'ai-assistant': {
    slug: 'ai-assistant',
    icon: Sparkles,
    titleEn: 'AI Document Copilot & Generator',
    titleFr: 'Copilote & Générateur IA de Documents',
    taglineEn:
      'Draft complete Visa letters, invitations, sponsorships, contracts, and formal French/English correspondence — then review and edit every word.',
    taglineFr:
      'Rédigez des lettres de Visa, invitations, prises en charge, contrats et courriers officiels FR/EN — puis relisez et ajustez librement.',
    formats: ['French (FR)', 'English (EN)', 'DOCX', 'PDF'],
    capabilitiesEn: [
      'Generate complete structured documents from simple facts or a reference upload',
      'Rewrite rough notes into polite, embassy-ready formal French or English',
      'Translate entire documents between French and English while keeping formatting',
      'Privacy-first processing (requests sent with store: false, never used for public training)',
    ],
    capabilitiesFr: [
      'Génération complète depuis vos infos clés ou un modèle de référence',
      'Reformulation en français ou anglais administratif/diplomatique impeccable',
      'Traduction complète FR ↔ EN en conservant la structure du document',
      'Confidentialité : requêtes envoyées sans conservation d’entraînement',
    ],
    stepsEn: [
      'Choose "Create with AI" or open AI Copilot inside any document',
      'Describe what you need or attach a reference document',
      'Review the generated draft, apply edits, and export',
    ],
    stepsFr: [
      'Cliquez sur « Créer avec l’IA » ou ouvrez le Copilote dans l’éditeur',
      'Indiquez vos informations ou joignez un document de référence',
      'Relisez la proposition, appliquez-la et exportez',
    ],
    ctaEn: 'Try AI Document Studio',
    ctaFr: 'Essayer le Studio IA',
  },
  'photo-editor': {
    slug: 'photo-editor',
    icon: Camera,
    titleEn: 'Photo Minute — Passport & ID Photo Studio',
    titleFr: 'Photo Minute — Studio Passeport & Identité',
    taglineEn:
      'Prepare 300 DPI ICAO biometric passport, visa, CNI, and CV photos with live camera guides, background replacement, and printable sheets.',
    taglineFr:
      'Préparez vos photos passeport 300 DPI ICAO, visa, CNI et CV avec guide caméra, détourage du fond et planches prêtes à imprimer.',
    formats: ['35×45mm ICAO', '4×4cm', '2×2" US Visa', '300 DPI JPG/PNG', '4/6/8 Sheet'],
    capabilitiesEn: [
      'Configurable official sizes (35×45mm CNI/Schengen, 2×2" US Visa, 4×4cm, CV Portrait)',
      'Automatic background removal & replacement (white, light blue, light gray)',
      'Live biometric alignment guides, studio lighting retouch, and AI compliance review',
      'Export single digital HD photo or printable 4, 6, or 8-photo sheet with cut guides',
    ],
    capabilitiesFr: [
      'Formats officiels configurables (35×45mm CNI/Passeport, 2×2" Visa US, 4×4cm, CV)',
      'Détourage et remplacement du fond (blanc, bleu clair, gris clair)',
      'Guide biométrique, retouche lumière studio et vérification IA',
      'Export photo numérique HD ou planche imprimable de 4, 6 ou 8 photos',
    ],
    stepsEn: [
      'Take a photo with your camera or upload from your gallery',
      'Pick your official format, background color, and alignment',
      'Download your 300 DPI photo or printable sheet',
    ],
    stepsFr: [
      'Prenez une photo à la caméra ou importez depuis la galerie',
      'Choisissez le format officiel, le fond et ajustez le cadrage',
      'Téléchargez votre photo 300 DPI ou planche imprimable',
    ],
    ctaEn: 'Open Photo Studio',
    ctaFr: 'Ouvrir Photo Studio',
  },
};

export const PublicPagesView: React.FC<PublicPagesViewProps> = ({
  page,
  locale,
  theme,
  isAuthenticated,
  proUnlocked = false,
  onGoHome,
  onNavigatePublic,
  onOpenTemplates,
  onOpenDashboard,
  onOpenAuth,
  onToggleLocale,
  onToggleTheme,
  onLaunchStudio,
  onUseMarketplaceTemplate,
  onOpenTemplateExtractor,
}) => {
  const isFr = locale === 'fr';
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactReason, setContactReason] = useState('support');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const allFeatures = Object.values(FEATURE_CATALOG);

  const renderContent = () => {
    // 0. PUBLIC TEMPLATES MARKETPLACE (/templates & /templates/:slug)
    if (page.kind === 'templates' || page.kind === 'template-detail') {
      return (
        <TemplatesMarketplaceView
          locale={locale}
          selectedSlug={page.kind === 'template-detail' ? page.slug : null}
          isAppMode={false}
          proUnlocked={proUnlocked}
          onSelectTemplateSlug={(slug) =>
            onNavigatePublic(
              slug ? { kind: 'template-detail', slug } : { kind: 'templates' }
            )
          }
          onUseTemplate={(tpl) => {
            if (onUseMarketplaceTemplate) {
              onUseMarketplaceTemplate(tpl);
            } else {
              onOpenDashboard();
            }
          }}
          onOpenTemplateExtractor={onOpenTemplateExtractor}
        />
      );
    }

    // 1. FEATURES OVERVIEW (/features)
    if (page.kind === 'features') {
      return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2463EB] dark:text-sky-300 text-xs font-bold">
              {isFr ? 'Plateforme complète' : 'Complete Document Platform'}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#092D64] dark:text-white tracking-tight">
              {isFr
                ? 'Tous les studios dont vous avez besoin, unifiés.'
                : 'Every document studio you need, in one workspace.'}
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
              {isFr
                ? 'Conçu pour les particuliers, étudiants et entreprises : éditez Word et PDF, générez des CV et factures, convertissez vos fichiers et créez vos photos d’identité.'
                : 'Built for individuals, job seekers, and businesses: edit Word & PDFs, build CVs and invoices, compress or convert files, and prepare biometric ID photos.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {allFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.slug}
                  role="button"
                  tabIndex={0}
                  onClick={() => onLaunchStudio(feat.slug)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onLaunchStudio(feat.slug);
                    }
                  }}
                  className="group cursor-pointer rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5 hover:border-[#2463EB] hover:shadow-md active:scale-[0.99] transition-all focus:outline-none focus:ring-2 focus:ring-[#2463EB]/40"
                >
                  <div className="space-y-3">
                    <span className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2463EB] dark:text-sky-400 group-hover:bg-[#092D64] group-hover:text-white flex items-center justify-center transition-colors">
                      <Icon className="w-5 h-5" />
                    </span>
                    <h2 className="text-lg font-extrabold text-[#14233B] dark:text-white group-hover:text-[#2463EB] dark:group-hover:text-sky-400 transition-colors">
                      {isFr ? feat.titleFr : feat.titleEn}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                      {isFr ? feat.taglineFr : feat.taglineEn}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {feat.formats.map((f) => (
                        <span
                          key={f}
                          className="px-2 py-0.5 rounded bg-[#F5F7FB] dark:bg-slate-800 text-[10.5px] font-mono font-bold text-[#14233B] dark:text-slate-300"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigatePublic({ kind: 'feature-detail', slug: feat.slug });
                      }}
                      className="text-xs font-bold text-[#2463EB] hover:underline inline-flex items-center gap-1 py-1"
                    >
                      <span>{isFr ? 'En savoir plus' : 'Learn more'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchStudio(feat.slug);
                      }}
                      className="h-8 px-3 rounded-lg bg-[#092D64] dark:bg-[#2463EB] group-hover:bg-[#2463EB] text-white text-xs font-bold transition-colors"
                    >
                      {isFr ? 'Ouvrir' : 'Try now'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 2. INDIVIDUAL FEATURE PAGE (/features/:slug)
    if (page.kind === 'feature-detail') {
      const feat = FEATURE_CATALOG[page.slug];
      const Icon = feat.icon;
      const caps = isFr ? feat.capabilitiesFr : feat.capabilitiesEn;
      const steps = isFr ? feat.stepsFr : feat.stepsEn;

      return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-xs text-[#64748B]">
            <button type="button" onClick={onGoHome} className="hover:text-[#2463EB]">
              {isFr ? 'Accueil' : 'Home'}
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => onNavigatePublic({ kind: 'features' })}
              className="hover:text-[#2463EB]"
            >
              {isFr ? 'Fonctionnalités' : 'Features'}
            </button>
            <span>/</span>
            <span className="font-bold text-[#14233B] dark:text-white">
              {isFr ? feat.titleFr : feat.titleEn}
            </span>
          </nav>

          {/* Hero */}
          <div className="rounded-2xl bg-gradient-to-br from-[#092D64] via-[#0F3C85] to-[#2463EB] text-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center shadow-xl">
            <div className="space-y-4">
              <span className="w-12 h-12 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                <Icon className="w-6 h-6 text-sky-200" />
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-tight">
                {isFr ? feat.titleFr : feat.titleEn}
              </h1>
              <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-2xl">
                {isFr ? feat.taglineFr : feat.taglineEn}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {feat.formats.map((f) => (
                  <span
                    key={f}
                    className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-mono font-bold"
                  >
                    {f}
                  </span>
                ))}
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onLaunchStudio(feat.slug)}
                  className="h-11 px-6 rounded-lg bg-white hover:bg-blue-50 text-[#092D64] text-sm font-extrabold inline-flex items-center gap-2 shadow-md"
                >
                  <span>{isFr ? feat.ctaFr : feat.ctaEn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="h-11 px-5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-bold"
                >
                  {isFr ? 'Ouvrir le tableau de bord' : 'Open Dashboard'}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-white/10 border border-white/20 p-5 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-sky-200">
                {isFr ? 'Comment ça marche' : 'How it works'}
              </div>
              <ol className="space-y-3">
                {steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-3 text-xs sm:text-sm">
                    <span className="w-6 h-6 rounded-full bg-white text-[#092D64] font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-blue-50 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Capabilities & Security */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-[#14233B] dark:text-white">
                {isFr ? 'Capacités incluses' : 'Included capabilities'}
              </h2>
              <ul className="space-y-3">
                {caps.map((c) => (
                  <li
                    key={c}
                    className="flex items-start gap-2.5 text-sm text-[#14233B] dark:text-slate-200"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#092D64] dark:text-sky-300">
                <ShieldCheck className="w-5 h-5" />
                <h2 className="text-lg font-extrabold text-[#14233B] dark:text-white">
                  {isFr ? 'Confidentialité & transparence' : 'Privacy & transparency'}
                </h2>
              </div>
              <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {isFr
                  ? 'Vous pouvez créer, modifier et prévisualiser gratuitement sans inscription. Les outils de compression, fusion/division et OCR tournent localement dans votre navigateur.'
                  : 'Create, edit, and preview for free without signing up. Compression, PDF merge/split, and scanned OCR run right in your browser.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigatePublic({ kind: 'legal', section: 'security' })}
                className="text-xs font-bold text-[#2463EB] hover:underline"
              >
                {isFr ? 'Lire notre politique de sécurité →' : 'Read our security practices →'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    // 3. PRICING PAGE (/pricing)
    if (page.kind === 'pricing') {
      return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#092D64] dark:text-white">
              {isFr ? 'Tarifs simples et transparents' : 'Simple, transparent pricing'}
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300">
              {isFr
                ? 'Éditez et prévisualisez gratuitement sans inscription. Payez uniquement pour les exports HD ou passez en illimité.'
                : 'Build and preview for free with no sign-up. Pay only for HD exports or upgrade for unlimited access.'}
            </p>
            <div className="inline-flex p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 mt-2">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-md text-xs font-bold ${
                  billingCycle === 'monthly'
                    ? 'bg-[#092D64] text-white'
                    : 'text-[#64748B]'
                }`}
              >
                {isFr ? 'Mensuel' : 'Monthly'}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-1.5 rounded-md text-xs font-bold ${
                  billingCycle === 'annual'
                    ? 'bg-[#092D64] text-white'
                    : 'text-[#64748B]'
                }`}
              >
                {isFr ? 'Annuel (−30%)' : 'Annual (−30%)'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Free / Pay-As-You-Go */}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <h2 className="text-base font-extrabold text-[#14233B] dark:text-white">
                  {isFr ? 'Gratuit & À l’acte' : 'Free & Pay-As-You-Go'}
                </h2>
                <div className="font-mono text-3xl font-extrabold text-[#092D64] dark:text-white">
                  0 FCFA
                </div>
                <p className="text-xs text-[#64748B]">
                  {isFr
                    ? `Puis ${SINGLE_EXPORT_PRICE_FCFA} FCFA / export ou ${PASS_24H_PRICE_FCFA} FCFA Pass 24h`
                    : `Or ${SINGLE_EXPORT_PRICE_FCFA} FCFA / export · ${PASS_24H_PRICE_FCFA} FCFA 24h Pass`}
                </p>
                <ul className="space-y-2 pt-2 text-xs text-[#14233B] dark:text-slate-200">
                  {[
                    isFr ? 'Édition & aperçu gratuits sans compte' : 'Free editing & preview, no account required',
                    isFr ? 'Compression WhatsApp, Fusion & Division PDF 100% gratuites' : '100% Free PDF/Image compression, Merge & Split',
                    isFr ? '2 modèles CV + 2 modèles lettres inclus' : '2 CV + 2 cover letter templates included',
                    isFr ? 'Paiement Mobile Money (Wave, Orange, MTN, Moov) & Carte' : 'Wave, Orange Money, MTN MoMo, Moov & Cards',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold"
              >
                {isFr ? 'Commencer gratuitement' : 'Start free'}
              </button>
            </div>

            {/* Pro */}
            <div className="rounded-xl bg-[#092D64] text-white border-2 border-[#2463EB] p-6 flex flex-col justify-between gap-6 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold">
                    {isFr ? 'Professionnel' : 'Professional'}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#2463EB] text-[10px] font-extrabold uppercase">
                    {isFr ? 'Populaire' : 'Popular'}
                  </span>
                </div>
                <div className="font-mono text-3xl font-extrabold">
                  {(billingCycle === 'annual'
                    ? YEARLY_MONTHLY_EQUIVALENT_FCFA
                    : PRO_MONTHLY_PRICE_FCFA
                  ).toLocaleString('fr-FR')}{' '}
                  <span className="text-sm font-semibold text-blue-200">
                    FCFA/{isFr ? 'mois' : 'mo'}
                  </span>
                </div>
                <ul className="space-y-2 pt-2 text-xs text-blue-50">
                  {[
                    isFr ? 'Exports HD illimités (PDF, DOCX, Photos 300 DPI)' : 'Unlimited HD exports (PDF, DOCX, 300 DPI Photos)',
                    isFr ? 'Tous les modèles CV (54+) et lettres officielles' : 'Full access to CV (54+) & official letter templates',
                    isFr ? 'Copilote IA complet & OCR direct sur scans' : 'Full AI Copilot & direct scanned PDF OCR',
                    isFr ? 'Jusqu’à 5 appareils synchronisés' : 'Sync across up to 5 devices',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-sky-300 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="w-full h-10 rounded-lg bg-white hover:bg-blue-50 text-[#092D64] text-xs font-extrabold"
              >
                {isFr ? 'Choisir Professionnel' : 'Choose Professional'}
              </button>
            </div>

            {/* Business */}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <h2 className="text-base font-extrabold text-[#14233B] dark:text-white">
                  {isFr ? 'Entreprise & Équipe' : 'Business & Teams'}
                </h2>
                <div className="font-mono text-2xl font-extrabold text-[#092D64] dark:text-white">
                  {isFr ? 'Sur mesure' : 'Custom'}
                </div>
                <ul className="space-y-2 pt-2 text-xs text-[#14233B] dark:text-slate-200">
                  {[
                    isFr ? 'Espace entreprise dédié avec logo & couleurs' : 'Dedicated business workspace with branding',
                    isFr ? 'Factures, Devis, Reçus & modèles partagés' : 'Shared business templates, invoices & quotes',
                    isFr ? 'Gestion des membres et rôles (à venir en Phase 8)' : 'Team seats & role permissions (Phase 8 roadmap)',
                    isFr ? 'Support prioritaire WhatsApp & e-mail' : 'Priority WhatsApp & email support',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onNavigatePublic({ kind: 'contact' })}
                className="w-full h-10 rounded-lg bg-[#092D64] dark:bg-[#2463EB] hover:bg-[#2463EB] text-white text-xs font-bold"
              >
                {isFr ? 'Contacter l’équipe' : 'Contact Sales'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    // 4. RESOURCES & HELP CENTER (/resources, /help)
    if (page.kind === 'resources') {
      const guides = [
        {
          title: isFr ? 'Bien démarrer sur SWEETO DOCs' : 'Getting started with SWEETO DOCs',
          desc: isFr
            ? 'Créez votre premier CV, éditez un PDF ou préparez une photo passeport en 3 minutes.'
            : 'Create your first CV, edit a PDF, or prepare a passport photo in 3 minutes.',
          slug: 'word-editor' as PublicFeatureSlug,
        },
        {
          title: isFr ? 'Modifier un PDF scanné grâce à l’OCR' : 'Edit scanned PDFs with browser OCR',
          desc: isFr
            ? 'Comment cliquer sur n’importe quel mot scanné et le remplacer sans laisser de carré blanc.'
            : 'How to click detected words on scanned pages with automatic paper-color matching.',
          slug: 'pdf-editor' as PublicFeatureSlug,
        },
        {
          title: isFr ? 'Réduire un fichier sous 200 Ko pour WhatsApp' : 'Shrink files under 200 KB for WhatsApp',
          desc: isFr
            ? 'Utilisez notre outil de compression 100% gratuit directement dans votre navigateur.'
            : 'Use our 100% free local compressor for visa portals, school uploads, and WhatsApp.',
          slug: 'document-converter' as PublicFeatureSlug,
        },
      ];

      return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#092D64] dark:text-white">
              {isFr ? 'Centre d’aide & Ressources' : 'Help Center & Resources'}
            </h1>
            <p className="text-sm text-[#64748B] dark:text-slate-300">
              {isFr
                ? 'Guides pratiques, tutoriels par studio et réponses aux questions fréquentes.'
                : 'Practical tutorials, studio walkthroughs, and answers to common questions.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {guides.map((g) => (
              <div
                key={g.title}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <BookOpen className="w-5 h-5 text-[#2463EB]" />
                  <h2 className="text-base font-extrabold text-[#14233B] dark:text-white">
                    {g.title}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed">
                    {g.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigatePublic({ kind: 'feature-detail', slug: g.slug })}
                  className="self-start text-xs font-bold text-[#2463EB] hover:underline"
                >
                  {isFr ? 'Lire le guide →' : 'Read guide →'}
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-[#2463EB] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-extrabold text-[#14233B] dark:text-white">
                  {isFr ? 'Besoin d’une aide personnalisée ?' : 'Need direct support?'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isFr
                    ? 'Contactez notre équipe support pour toute question technique ou facturation.'
                    : 'Reach out to our team for any technical or billing question.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePublic({ kind: 'contact' })}
              className="h-9 px-4 rounded-lg bg-[#092D64] text-white text-xs font-bold shrink-0"
            >
              {isFr ? 'Contacter le support' : 'Contact Support'}
            </button>
          </div>
        </div>
      );
    }

    // 5. ABOUT (/about)
    if (page.kind === 'about') {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
          <div className="space-y-3">
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-[#092D64] dark:text-white">
              {isFr ? 'À propos de SWEETO DOCs' : 'About SWEETO DOCs'}
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
              {isFr
                ? 'SWEETO DOCs a été conçu pour rendre la création, l’édition et l’impression de documents professionnels rapides et accessibles sur mobile comme sur ordinateur — en Côte d’Ivoire, en Afrique de l’Ouest et partout dans le monde.'
                : 'SWEETO DOCs is built to make creating, editing, converting, and printing everyday professional documents fast and accessible on both mobile and desktop — across Côte d’Ivoire, West Africa, and worldwide.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                t: isFr ? 'Un seul espace' : 'One unified workspace',
                d: isFr
                  ? 'Word, PDF/OCR, CV, courriers, factures et photos passeport réunis.'
                  : 'Word, PDF/OCR, CVs, letters, invoices, and passport photos together.',
              },
              {
                t: isFr ? 'Transparence totale' : 'Zero surprises',
                d: isFr
                  ? 'Édition et prévisualisation gratuites; outils utilitaires 100% gratuits.'
                  : 'Free editing & previews, with 100% free everyday compression and PDF utilities.',
              },
              {
                t: isFr ? 'Conçu pour le mobile' : 'Mobile & desktop ready',
                d: isFr
                  ? 'Interfaces adaptées aux smartphones comme aux grands écrans.'
                  : 'Purpose-built layouts for phones as well as wide desktop monitors.',
              },
            ].map((card) => (
              <div
                key={card.t}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-1.5"
              >
                <h2 className="text-sm font-extrabold text-[#14233B] dark:text-white">{card.t}</h2>
                <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed">{card.d}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 6. CONTACT (/contact)
    if (page.kind === 'contact') {
      return (
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-extrabold text-[#092D64] dark:text-white">
              {isFr ? 'Nous contacter' : 'Contact SWEETO DOCs'}
            </h1>
            <p className="text-sm text-[#64748B] dark:text-slate-300">
              {isFr
                ? 'Une question sur un studio, un paiement ou un espace entreprise ? Écrivez-nous.'
                : 'Have a question about a studio, billing, or a business workspace? Send us a message.'}
            </p>
          </div>

          {contactSubmitted ? (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-6 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-extrabold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>{isFr ? 'Message enregistré !' : 'Message received!'}</span>
              </div>
              <p className="text-xs text-emerald-800 dark:text-emerald-200">
                {isFr
                  ? 'Merci de nous avoir contactés. Notre équipe reviendra vers vous rapidement.'
                  : 'Thank you for reaching out. Our support team will respond shortly.'}
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (contactName.trim() && contactEmail.trim() && contactMessage.trim()) {
                  setContactSubmitted(true);
                }
              }}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isFr ? 'Nom complet' : 'Full name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {isFr ? 'Objet' : 'Reason'}
                </label>
                <select
                  value={contactReason}
                  onChange={(e) => setContactReason(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-sm"
                >
                  <option value="support">{isFr ? 'Support technique' : 'Technical support'}</option>
                  <option value="billing">{isFr ? 'Facturation / Mobile Money' : 'Billing / Payments'}</option>
                  <option value="business">{isFr ? 'Espace Entreprise' : 'Business Workspace'}</option>
                  <option value="privacy">{isFr ? 'Confidentialité & Données' : 'Privacy & Data Request'}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Message</label>
                <textarea
                  rows={4}
                  required
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-sm"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#092D64] hover:bg-[#2463EB] text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isFr ? 'Envoyer le message' : 'Send message'}</span>
              </button>
            </form>
          )}
        </div>
      );
    }

    // 7. LEGAL & SECURITY PAGES (/privacy, /terms, /cookies, /security)
    const section = page.section;
    const legalTitle =
      section === 'privacy'
        ? isFr
          ? 'Politique de confidentialité'
          : 'Privacy Policy'
        : section === 'terms'
        ? isFr
          ? 'Conditions générales d’utilisation'
          : 'Terms of Service'
        : section === 'cookies'
        ? isFr
          ? 'Politique de cookies'
          : 'Cookie Policy'
        : isFr
        ? 'Sécurité de la plateforme'
        : 'Platform Security';

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
        <div className="flex items-center gap-2.5 text-[#2463EB]">
          <Lock className="w-5 h-5" />
          <span className="text-xs font-extrabold uppercase tracking-wider">
            SWEETO DOCs · {isFr ? 'Légal & Confiance' : 'Legal & Trust'}
          </span>
        </div>
        <h1 className="font-serif text-3xl font-extrabold text-[#092D64] dark:text-white">
          {legalTitle}
        </h1>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 text-sm text-[#14233B] dark:text-slate-200 leading-relaxed">
          {section === 'privacy' && (
            <>
              <p>
                {isFr
                  ? 'SWEETO DOCs respecte les principes de protection des données personnelles applicables en Côte d’Ivoire (Loi n° 2013-450) ainsi que les standards internationaux (RGPD).'
                  : 'SWEETO DOCs respects personal data protection principles applicable in Côte d’Ivoire (Law No. 2013-450) and international GDPR standards.'}
              </p>
              <p>
                {isFr
                  ? 'Mode invité : vos brouillons restent sur votre appareil (localStorage) tant que vous ne créez pas de compte. Traitement IA : le contenu transmis aux outils IA est traité uniquement pour répondre à votre demande (store: false) et n’est jamais revendu.'
                  : 'Guest mode: drafts remain locally on your device until you sign up. AI processing: content sent to AI tools is processed strictly to fulfill your request (store: false) and is never sold.'}
              </p>
            </>
          )}
          {section === 'terms' && (
            <>
              <p>
                {isFr
                  ? 'En utilisant SWEETO DOCs, vous conservez 100% de la propriété intellectuelle des documents que vous créez ou importez.'
                  : 'When using SWEETO DOCs, you retain 100% ownership of all documents you create or upload.'}
              </p>
              <p>
                {isFr
                  ? 'Signatures électroniques : SWEETO DOCs fournit des signatures électroniques simples (dessinées, tapées ou importées) et non des signatures électroniques qualifiées ou notariées.'
                  : 'Electronic signatures: SWEETO DOCs provides ordinary electronic signatures (drawn, typed, or image-based) and does not represent them as legally qualified digital signatures where notarization or PKI certification is required.'}
              </p>
            </>
          )}
          {section === 'cookies' && (
            <p>
              {isFr
                ? 'Nous utilisons uniquement des cookies techniques essentiels (session d’authentification HttpOnly, préférences de langue FR/EN et thème clair/sombre).'
                : 'We use strictly necessary functional cookies and local storage (HttpOnly authentication session, FR/EN language preference, and Light/Dark theme selection).'}
            </p>
          )}
          {section === 'security' && (
            <>
              <p>
                {isFr
                  ? 'Toutes les connexions sont chiffrées en HTTPS/TLS avec HSTS. Les endpoints API sont protégés par des en-têtes de sécurité (X-Frame-Options, X-Content-Type-Options, Permissions-Policy), une limitation de débit (rate limiting) et des mots de passe hachés via scrypt salé.'
                  : 'All traffic is encrypted over HTTPS/TLS with HSTS. API routes enforce security headers, sliding-window rate limiting, salted scrypt password hashing, and Row Level Security on PostgreSQL tables.'}
              </p>
              <p>
                {isFr
                  ? 'Les outils de compression, fusion/division PDF et OCR fonctionnent directement dans votre navigateur sans transfert inutile de fichiers sensibles.'
                  : 'PDF/image compression, merge/split, and scanned OCR execute directly inside your browser to minimize unnecessary file transfers.'}
              </p>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <PublicSiteLayout
      locale={locale}
      theme={theme}
      activePage={page}
      isAuthenticated={isAuthenticated}
      onGoHome={onGoHome}
      onNavigatePublic={onNavigatePublic}
      onOpenTemplates={onOpenTemplates}
      onOpenDashboard={onOpenDashboard}
      onOpenAuth={onOpenAuth}
      onToggleLocale={onToggleLocale}
      onToggleTheme={onToggleTheme}
    >
      {renderContent()}
    </PublicSiteLayout>
  );
};
