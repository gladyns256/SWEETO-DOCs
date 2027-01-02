import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Crown,
  Eye,
  FilePlus2,
  Layers,
  Lock,
  Search,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { STARTER_DOCUMENTS, TEMPLATE_CATALOG } from '../data/presets';
import {
  buildSampleCoverLetterForTemplate,
  COVER_LETTER_CATEGORIES,
  COVER_LETTER_TEMPLATES,
  CoverLetterCategoryId,
  CoverLetterTemplateMeta,
} from '../data/coverLetterTemplates';
import {
  ALL_PROFESSION_TEMPLATES,
  buildProfessionCVDocument,
  PROFESSION_CATEGORIES,
  ProfessionCategoryId,
  ProfessionTemplatePreset,
} from '../data/professionTemplates';
import {
  FREE_COVER_LETTER_TEMPLATE_IDS,
  FREE_LAYOUT_TEMPLATE_IDS,
  isCoverLetterTemplateFree,
  isCoverLetterTemplateLocked,
  isExtractedTemplateFreeForUser,
  isExtractedTemplateLocked,
  isLayoutTemplateLocked,
  isProfessionTemplateFree,
  isProfessionTemplateLocked,
  PRO_CV_TEMPLATE_LIMIT,
  PRO_DAILY_UPLOAD_LIMIT,
  PRO_LETTER_TEMPLATE_LIMIT,
  PRO_MONTHLY_EXTRACT_LIMIT,
  PRO_MONTHLY_PRICE_FCFA,
  UserPlanTier,
  YEARLY_MONTHLY_EQUIVALENT_FCFA,
  YEARLY_PRICE_FCFA,
} from '../data/templateAccess';
import {
  BuiltInTemplateId,
  CoverLetterDocument,
  CoverLetterTemplateId,
  CVAccentId,
  CVDocument,
  ExtractedTemplateConfig,
  ProfileDefaults,
  UILocale,
} from '../types/cv';
import { CoverLetterPreview } from './CoverLetterPreview';
import { CVDocumentPreview } from './CVDocumentPreview';
import { PricingPlansSection } from './PricingPlansSection';

export type TemplateShelfTab = 'professions' | 'cover-letters' | 'layouts' | 'extracted';

interface TemplatesHubViewProps {
  locale: UILocale;
  planTier?: UserPlanTier;
  proUnlocked: boolean;
  profileDefaults: ProfileDefaults;
  extractedTemplates: ExtractedTemplateConfig[];
  currentUserId?: string;
  ownedTemplateIds?: Set<string>;
  hasActiveDocument?: boolean;
  initialTab?: TemplateShelfTab;
  onCreateFromProfession: (preset: ProfessionTemplatePreset) => void;
  onApplyProfessionStyle?: (preset: ProfessionTemplatePreset) => void;
  onStartWithLayout: (templateId: BuiltInTemplateId, accent: CVAccentId) => void;
  onCreateLetterFromTemplate: (templateId: CoverLetterTemplateId) => void;
  onApplyExtractedTemplate: (templateId: `extracted_${string}`) => void;
  onOpenTemplateExtractor: () => void;
  onRequestUnlock: (templateName?: string) => void;
  onToggleProLock?: () => void;
}

/**
 * Lazy-mounted, auto-scaled A4 live preview card so large galleries (54+ CVs / 20 Letters)
 * render crisp real documents edge-to-edge while staying silky fast on scroll.
 */
const LazyLiveA4Stage: React.FC<{
  renderDocument: () => React.ReactNode;
}> = ({ renderDocument }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(310);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const measure = () => {
      const next = el.clientWidth;
      if (next > 40) setWidth(next);
    };
    measure();

    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(measure);
      resizeObs.observe(el);
    }

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return () => resizeObs?.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '320px 0px' }
    );
    io.observe(el);

    return () => {
      io.disconnect();
      resizeObs?.disconnect();
    };
  }, []);

  const scale = width / 794;

  return (
    <div
      ref={hostRef}
      className="relative w-full aspect-[794/1123] overflow-hidden bg-white"
    >
      {visible ? (
        <div
          style={{
            width: 794,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="pointer-events-none select-none"
        >
          {renderDocument()}
        </div>
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-5 flex flex-col gap-3 animate-pulse">
          <div className="h-4 w-1/2 rounded bg-slate-200/80" />
          <div className="h-2.5 w-1/3 rounded bg-slate-100" />
          <div className="mt-3 space-y-2">
            <div className="h-2 w-full rounded bg-slate-100" />
            <div className="h-2 w-5/6 rounded bg-slate-100" />
            <div className="h-2 w-4/6 rounded bg-slate-100" />
          </div>
        </div>
      )}
    </div>
  );
};

export const TemplatesHubView: React.FC<TemplatesHubViewProps> = ({
  locale,
  planTier,
  proUnlocked,
  profileDefaults,
  extractedTemplates,
  currentUserId,
  ownedTemplateIds,
  hasActiveDocument = false,
  initialTab = 'professions',
  onCreateFromProfession,
  onApplyProfessionStyle,
  onStartWithLayout,
  onCreateLetterFromTemplate,
  onApplyExtractedTemplate,
  onOpenTemplateExtractor,
  onRequestUnlock,
  onToggleProLock,
}) => {
  const isFr = locale === 'fr';
  const resolvedTier: UserPlanTier = planTier ?? (proUnlocked ? 'pro' : 'free');
  const isYearly = resolvedTier === 'yearly';
  const isPro = resolvedTier === 'pro';
  const [shelfTab, setShelfTab] = useState<TemplateShelfTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | ProfessionCategoryId>('all');
  const [letterCategory, setLetterCategory] = useState<'all' | CoverLetterCategoryId>('all');
  const [previewPreset, setPreviewPreset] = useState<ProfessionTemplatePreset | null>(null);
  const [previewLayoutId, setPreviewLayoutId] = useState<BuiltInTemplateId | null>(null);
  const [previewLetterTpl, setPreviewLetterTpl] = useState<CoverLetterTemplateMeta | null>(null);

  const freeProfessions = useMemo(
    () => ALL_PROFESSION_TEMPLATES.filter((p) => isProfessionTemplateFree(p.id)),
    []
  );

  const lockedProfessionsAll = useMemo(
    () => ALL_PROFESSION_TEMPLATES.filter((p) => !isProfessionTemplateFree(p.id)),
    []
  );

  const matchesSearch = (preset: ProfessionTemplatePreset, q: string) => {
    if (!q) return true;
    return (
      preset.name.toLowerCase().includes(q) ||
      preset.nameFr.toLowerCase().includes(q) ||
      preset.roleTitle.toLowerCase().includes(q) ||
      preset.requirementsSummary.toLowerCase().includes(q) ||
      preset.requirementsSummaryFr.toLowerCase().includes(q) ||
      preset.keywords.some((k) => k.toLowerCase().includes(q))
    );
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredFreeProfessions = useMemo(
    () =>
      freeProfessions.filter((p) => {
        if (activeCategory !== 'all' && p.category !== activeCategory) return false;
        return matchesSearch(p, q);
      }),
    [freeProfessions, activeCategory, q]
  );

  const filteredOtherProfessions = useMemo(
    () =>
      lockedProfessionsAll.filter((p) => {
        if (activeCategory !== 'all' && p.category !== activeCategory) return false;
        return matchesSearch(p, q);
      }),
    [lockedProfessionsAll, activeCategory, q]
  );

  const previewDoc = useMemo<CVDocument | null>(() => {
    if (previewPreset) {
      return buildProfessionCVDocument(previewPreset, locale, profileDefaults);
    }
    if (previewLayoutId) {
      const base = STARTER_DOCUMENTS[1] || STARTER_DOCUMENTS[0];
      return {
        ...base,
        templateId: previewLayoutId,
      };
    }
    return null;
  }, [previewPreset, previewLayoutId, locale, profileDefaults]);

  const previewLetterDoc = useMemo<CoverLetterDocument | null>(() => {
    if (!previewLetterTpl) return null;
    return buildSampleCoverLetterForTemplate(previewLetterTpl.id, locale, profileDefaults);
  }, [previewLetterTpl, locale, profileDefaults]);

  const matchesLetterSearch = (t: CoverLetterTemplateMeta, query: string) => {
    if (!query) return true;
    return (
      t.name.toLowerCase().includes(query) ||
      t.nameFr.toLowerCase().includes(query) ||
      t.summary.toLowerCase().includes(query) ||
      t.summaryFr.toLowerCase().includes(query)
    );
  };

  const freeCoverLetters = useMemo(
    () =>
      COVER_LETTER_TEMPLATES.filter((t) => {
        if (!isCoverLetterTemplateFree(t.id)) return false;
        if (letterCategory !== 'all' && t.category !== letterCategory) return false;
        return matchesLetterSearch(t, q);
      }),
    [letterCategory, q]
  );

  const lockedCoverLetters = useMemo(
    () =>
      COVER_LETTER_TEMPLATES.filter((t) => {
        if (isCoverLetterTemplateFree(t.id)) return false;
        if (letterCategory !== 'all' && t.category !== letterCategory) return false;
        return matchesLetterSearch(t, q);
      }),
    [letterCategory, q]
  );

  const getCategoryLabel = (id: ProfessionCategoryId) => {
    const found = PROFESSION_CATEGORIES.find((c) => c.id === id);
    return found ? (isFr ? found.labelFr : found.labelEn) : id;
  };

  const getLetterCategoryLabel = (id: CoverLetterCategoryId) => {
    const found = COVER_LETTER_CATEGORIES.find((c) => c.id === id);
    return found ? (isFr ? found.labelFr : found.labelEn) : id;
  };

  const handleUseProfession = (preset: ProfessionTemplatePreset) => {
    if (isProfessionTemplateLocked(preset.id, resolvedTier)) {
      onRequestUnlock(isFr ? preset.nameFr : preset.name);
      return;
    }
    setPreviewPreset(null);
    onCreateFromProfession(preset);
  };

  const handleUseLayout = (layoutId: BuiltInTemplateId, name: string) => {
    if (isLayoutTemplateLocked(layoutId, resolvedTier)) {
      onRequestUnlock(name);
      return;
    }
    setPreviewLayoutId(null);
    onStartWithLayout(layoutId, 'cobalt');
  };

  const handleUseCoverLetter = (tpl: CoverLetterTemplateMeta) => {
    if (isCoverLetterTemplateLocked(tpl.id, resolvedTier)) {
      onRequestUnlock(isFr ? tpl.nameFr : tpl.name);
      return;
    }
    setPreviewLetterTpl(null);
    onCreateLetterFromTemplate(tpl.id);
  };

  const renderProfessionCard = (preset: ProfessionTemplatePreset) => {
    const locked = isProfessionTemplateLocked(preset.id, resolvedTier);
    const isFreeItem = isProfessionTemplateFree(preset.id);
    const layoutName =
      TEMPLATE_CATALOG.find((t) => t.id === preset.layout)?.name || preset.layout;
    const title = isFr ? preset.nameFr : preset.name;

    return (
      <article
        key={preset.id}
        className="group relative flex flex-col rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_38px_-20px_rgba(7,23,56,0.14)] hover:shadow-[0_28px_60px_-20px_rgba(18,69,181,0.24)] hover:border-blue-300 hover:-translate-y-1.5 transition-all duration-400 sweeto-ease overflow-hidden"
      >
        {/* Top Real Live A4 Preview Stage */}
        <div className="relative p-4 bg-gradient-to-b from-[#EFF4FC] to-[#E6EEF9] border-b border-slate-200/70">
          <button
            type="button"
            onClick={() => setPreviewPreset(preset)}
            aria-label={`Preview ${title}`}
            className="relative block w-full rounded-xl overflow-hidden bg-white shadow-[0_14px_30px_-10px_rgba(7,23,56,0.22)] ring-1 ring-[#071738]/10 transition-transform duration-500 sweeto-ease group-hover:scale-[1.015] text-left"
          >
            <LazyLiveA4Stage
              renderDocument={() => (
                <CVDocumentPreview
                  doc={buildProfessionCVDocument(preset, locale, profileDefaults)}
                  locale={locale}
                />
              )}
            />

            {/* Hover Full-Preview Pill Overlay */}
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#06132E]/88 via-[#06132E]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#071738] text-xs font-extrabold shadow-lg translate-y-2 group-hover:translate-y-0 transition-transform duration-300 sweeto-ease">
                <Eye className="w-3.5 h-3.5 text-blue-600" />
                <span>{isFr ? 'Aperçu complet' : 'Full preview'}</span>
              </span>
            </div>
          </button>
        </div>

        {/* Clean Unclipped Metadata & Action Footer */}
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold truncate">
                  {getCategoryLabel(preset.category)}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                  {layoutName}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold shrink-0 ${
                  isFreeItem
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                    : locked
                    ? 'bg-[#071738] text-white'
                    : 'bg-blue-600 text-white'
                }`}
              >
                {locked && <Lock className="w-2.5 h-2.5" />}
                <span>
                  {isFreeItem
                    ? isFr
                      ? 'Gratuit'
                      : 'Free'
                    : locked
                    ? 'PRO'
                    : isFr
                    ? 'Déverrouillé'
                    : 'Unlocked'}
                </span>
              </span>
            </div>

            <h3 className="mt-2.5 font-serif text-base sm:text-[17px] font-extrabold text-[#071738] leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors">
              {title}
            </h3>

            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
              {isFr ? preset.requirementsSummaryFr : preset.requirementsSummary}
            </p>
          </div>

          <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPreviewPreset(preset)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-bold text-slate-700 hover:text-[#071738] transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-blue-600" />
              <span>{isFr ? 'Aperçu' : 'Preview'}</span>
            </button>

            {locked ? (
              <button
                type="button"
                onClick={() => onRequestUnlock(title)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-[#071738] text-[#071738] hover:text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Lock className="w-3 h-3" />
                <span>{isFr ? 'Déverrouiller' : 'Unlock'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleUseProfession(preset)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap"
              >
                <span>{isFreeItem ? (isFr ? 'Utiliser' : 'Use free') : isFr ? 'Utiliser' : 'Use'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  /** Symmetrical 3rd card beside the 2 free templates so the top row never looks lopsided */
  const renderUpgradeOrExtractSpotlightCard = (kind: 'cv' | 'letter') => (
    <div className="relative flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#06132E] via-[#0B2351] to-[#1342A3] text-white p-6 sm:p-7 shadow-[0_24px_56px_-18px_rgba(7,23,56,0.45)] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sweeto-dark-grid opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-sky-400/25 blur-3xl"
      />

      <div className="relative space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[11px] font-bold text-sky-200">
          {!isYearly ? <Crown className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
          <span>
            {!isYearly
              ? isFr
                ? 'Accès complet Pro & Annuel'
                : 'Pro & Yearly Full Access'
              : isFr
              ? 'Extraction sur mesure'
              : 'Custom Template Extractor'}
          </span>
        </span>

        <h3 className="font-serif text-2xl font-extrabold tracking-tight leading-tight">
          {!isYearly
            ? kind === 'cv'
              ? isFr
                ? `Débloquez les ${ALL_PROFESSION_TEMPLATES.length} modèles métiers`
                : `Unlock all ${ALL_PROFESSION_TEMPLATES.length} profession layouts`
              : isFr
              ? `Débloquez les ${COVER_LETTER_TEMPLATES.length} modèles de lettre`
              : `Unlock all ${COVER_LETTER_TEMPLATES.length} cover letter designs`
            : isFr
            ? 'Importez votre propre modèle PDF ou image'
            : 'Extract your own layout from any PDF or image'}
        </h3>

        <p className="text-sm text-blue-100/85 leading-relaxed">
          {!isYearly
            ? isFr
              ? `Passez à Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} F/mois) ou à l’Annuel Illimité (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F × 12) pour tout débloquer et exporter sans limite.`
              : `Upgrade to Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} F/mo) or Yearly Unlimited (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F × 12) for full access and unlimited exports.`
            : isFr
            ? 'Transformez n’importe quel exemple de CV ou de lettre en modèle réutilisable instantanément.'
            : 'Turn any existing CV or cover letter design into a clean reusable SWEETO DOCs template.'}
        </p>

        <ul className="space-y-2 pt-2 text-xs text-blue-100/90">
          <li className="flex items-center gap-2">
            <Check className="w-4 h-4 text-sky-300 shrink-0" />
            <span>
              {isFr
                ? 'Aperçu A4 & US Letter + export PDF / Word inclus'
                : 'Live A4 & US Letter + PDF / Word export included'}
            </span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="w-4 h-4 text-sky-300 shrink-0" />
            <span>
              {isFr
                ? 'Sections pré-remplies par secteur professionnel'
                : 'Pre-structured sections tailored to each profession'}
            </span>
          </li>
        </ul>
      </div>

      <div className="relative pt-6 mt-6 border-t border-white/15 flex flex-col gap-2.5">
        {!isYearly && (
          <button
            type="button"
            onClick={() => onRequestUnlock()}
            className="w-full h-11 px-5 rounded-full bg-white hover:bg-blue-50 text-[#071738] text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-lg transition-all hover:-translate-y-0.5"
          >
            <Unlock className="w-4 h-4 text-blue-600" />
            <span>{isFr ? 'Voir les formules & débloquer' : 'Compare plans & unlock'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenTemplateExtractor}
          className="w-full h-10 px-4 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{isFr ? 'Extraire mon propre modèle' : 'Extract my own template'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Cohesive Editorial Studio Header Card */}
      <div className="animate-sweeto-fade-up rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_40px_-22px_rgba(7,23,56,0.14)] p-5 sm:p-7 space-y-5">
        {/* Top Row: Heading + Primary Studio Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-blue-600">
                {isFr ? 'Galerie des modèles' : 'Template Gallery'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 font-mono text-[11px] font-bold text-blue-700">
                {ALL_PROFESSION_TEMPLATES.length + COVER_LETTER_TEMPLATES.length}
              </span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[#071738]">
              {isFr ? 'Tous les modèles' : 'All Templates'}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
              {isYearly
                ? isFr
                  ? `Annuel Illimité actif (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F × 12) · TOUS les modèles de CV et de lettre sont déverrouillés.`
                  : `Yearly Unlimited active (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F × 12) · ALL CV and cover letter templates are unlocked.`
                : isPro
                ? isFr
                  ? `Pro actif (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} FCFA/mois) · ${PRO_CV_TEMPLATE_LIMIT} modèles CV & ${PRO_LETTER_TEMPLATE_LIMIT} lettres déverrouillés.`
                  : `Pro active (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} FCFA/mo) · ${PRO_CV_TEMPLATE_LIMIT} CV & ${PRO_LETTER_TEMPLATE_LIMIT} letter templates unlocked.`
                : isFr
                ? `2 modèles gratuits par catégorie · Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} F/mois) ou Annuel Illimité (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F×12).`
                : `2 free templates per type · Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} F/mo) or Yearly Unlimited (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F×12).`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!isYearly ? (
              <button
                type="button"
                onClick={() => onRequestUnlock()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-[#071738]/15 hover:-translate-y-0.5 transition-all duration-200 sweeto-ease whitespace-nowrap"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>
                  {isFr
                    ? isPro
                      ? 'Tout débloquer (Annuel)'
                      : 'Voir les formules & débloquer'
                    : isPro
                    ? 'Unlock all (Yearly)'
                    : 'Compare plans & unlock'}
                </span>
              </button>
            ) : (
              onToggleProLock && (
                <button
                  type="button"
                  onClick={onToggleProLock}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 bg-white hover:border-blue-300 text-[#071738] text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Reverrouiller (mode 2 gratuits)' : 'Restore lock (2 Free)'}</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onOpenTemplateExtractor}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-blue-50 border border-blue-200/80 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isFr ? 'Extraire mon modèle' : 'Extract my own template'}</span>
            </button>
          </div>
        </div>

        {/* Middle Row: Segmented Pill Shelf Tabs + Rounded Search Input */}
        <div className="pt-4 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-full bg-slate-100/90 border border-slate-200/75">
            {(
              [
                {
                  id: 'professions',
                  label: isFr
                    ? `Modèles de CV (${ALL_PROFESSION_TEMPLATES.length})`
                    : `CV Templates (${ALL_PROFESSION_TEMPLATES.length})`,
                },
                {
                  id: 'cover-letters',
                  label: isFr
                    ? `Lettres de motivation (${COVER_LETTER_TEMPLATES.length})`
                    : `Cover Letters (${COVER_LETTER_TEMPLATES.length})`,
                },
                {
                  id: 'layouts',
                  label: isFr
                    ? `Mises en page CV (${TEMPLATE_CATALOG.length})`
                    : `Blank Layouts (${TEMPLATE_CATALOG.length})`,
                },
                {
                  id: 'extracted',
                  label: isFr
                    ? `Partagés (${extractedTemplates.length})`
                    : `Shared (${extractedTemplates.length})`,
                },
              ] as const
            ).map((tab) => {
              const active = shelfTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShelfTab(tab.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all duration-200 whitespace-nowrap ${
                    active
                      ? 'bg-[#071738] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#071738] hover:bg-white/80'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {(shelfTab === 'professions' || shelfTab === 'cover-letters') && (
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  shelfTab === 'cover-letters'
                    ? isFr
                      ? 'Rechercher un style de lettre...'
                      : 'Search cover letter style...'
                    : isFr
                    ? 'Rechercher : police, médecin, ingénieur...'
                    : 'Search job: police, doctor, nurse, pilot...'
                }
                className="w-full bg-[#F6F9FF] focus:bg-white border border-slate-200/90 rounded-full pl-10 pr-8 py-2 text-xs font-medium text-[#071738] placeholder:text-slate-400 focus:border-blue-500 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={isFr ? 'Effacer la recherche' : 'Clear search'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#071738]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Cleanly Wrapped Category Pills (NO awkward cut-off horizontal scrollbar!) */}
        {shelfTab === 'professions' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                activeCategory === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-[#F5F8FF] border border-slate-200/80 text-slate-700 hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              {isFr
                ? `Tous (${ALL_PROFESSION_TEMPLATES.length})`
                : `All (${ALL_PROFESSION_TEMPLATES.length})`}
            </button>
            {PROFESSION_CATEGORIES.map((cat) => {
              const count = ALL_PROFESSION_TEMPLATES.filter((p) => p.category === cat.id).length;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-[#F5F8FF] border border-slate-200/80 text-slate-700 hover:border-blue-300 hover:text-blue-700'
                  }`}
                >
                  {isFr ? cat.labelFr : cat.labelEn} ({count})
                </button>
              );
            })}
          </div>
        )}

        {shelfTab === 'cover-letters' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setLetterCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                letterCategory === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-[#F5F8FF] border border-slate-200/80 text-slate-700 hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              {isFr
                ? `Tous (${COVER_LETTER_TEMPLATES.length})`
                : `All (${COVER_LETTER_TEMPLATES.length})`}
            </button>
            {COVER_LETTER_CATEGORIES.map((cat) => {
              const count = COVER_LETTER_TEMPLATES.filter((t) => t.category === cat.id).length;
              const active = letterCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setLetterCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-[#F5F8FF] border border-slate-200/80 text-slate-700 hover:border-blue-300 hover:text-blue-700'
                  }`}
                >
                  {isFr ? cat.labelFr : cat.labelEn} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* TAB 1: ALL PROFESSION TEMPLATES */}
      {shelfTab === 'professions' && (
        <div className="space-y-10">
          {filteredFreeProfessions.length === 0 && filteredOtherProfessions.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-3xl py-14 px-6 text-center shadow-xs">
              <p className="font-serif text-lg font-bold text-[#071738]">
                {isFr
                  ? 'Aucun modèle ne correspond à votre recherche.'
                  : 'No templates matched your search.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="mt-4 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                {isFr ? 'Afficher tous les modèles' : 'Show all templates'}
              </button>
            </div>
          ) : (
            <>
              {/* FREE TEMPLATES SECTION */}
              {filteredFreeProfessions.length > 0 && (
                <section aria-labelledby="free-templates-heading" className="space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <div className="inline-flex items-center gap-2">
                        <h2
                          id="free-templates-heading"
                          className="font-serif text-xl sm:text-2xl font-extrabold text-[#071738] tracking-tight"
                        >
                          {isFr ? 'Modèles gratuits' : 'Free Templates'}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/70 font-mono text-xs font-bold text-emerald-700">
                          {filteredFreeProfessions.length}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
                        {isFr
                          ? 'Inclus gratuitement — modifiez, imprimez et téléchargez immédiatement.'
                          : 'Included free — edit, customize, print, and download immediately.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-7">
                    {filteredFreeProfessions.map(renderProfessionCard)}
                    {filteredFreeProfessions.length === 2 &&
                      renderUpgradeOrExtractSpotlightCard('cv')}
                  </div>
                </section>
              )}

              {/* LOCKED / PRO TEMPLATES SECTION */}
              {filteredOtherProfessions.length > 0 && (
                <section
                  aria-labelledby="locked-templates-heading"
                  className="space-y-5 pt-6 border-t border-slate-200/80"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-2">
                        {!proUnlocked && <Lock className="w-4 h-4 text-slate-500" />}
                        <h2
                          id="locked-templates-heading"
                          className="font-serif text-xl sm:text-2xl font-extrabold text-[#071738] tracking-tight"
                        >
                          {isYearly
                            ? isFr
                              ? 'Tous les modèles métiers débloqués'
                              : 'All Profession Templates Unlocked'
                            : isPro
                            ? isFr
                              ? 'Catalogue Pro & Annuel'
                              : 'Pro & Yearly Templates'
                            : isFr
                            ? 'Catalogue complet des métiers'
                            : 'Complete Profession Catalog'}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 font-mono text-xs font-bold text-blue-700">
                          {filteredOtherProfessions.length}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
                        {isYearly
                          ? isFr
                            ? `Les ${ALL_PROFESSION_TEMPLATES.length} modèles de CV métiers sont tous débloqués avec votre offre Annuelle.`
                            : `All ${ALL_PROFESSION_TEMPLATES.length} profession CV templates are unlocked on Yearly.`
                          : isPro
                          ? isFr
                            ? `${PRO_CV_TEMPLATE_LIMIT} modèles CV métiers débloqués avec Pro — passez à l’Annuel pour les ${ALL_PROFESSION_TEMPLATES.length}.`
                            : `${PRO_CV_TEMPLATE_LIMIT} CV templates unlocked on Pro — upgrade to Yearly for all ${ALL_PROFESSION_TEMPLATES.length}.`
                          : isFr
                          ? 'Cliquez sur Aperçu pour inspecter chaque modèle en plein écran avant de déverrouiller.'
                          : 'Preview any profession layout in full screen freely — unlock to start editing.'}
                      </p>
                    </div>

                    {!isYearly && (
                      <button
                        type="button"
                        onClick={() => onRequestUnlock()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Tout déverrouiller' : 'Unlock all'}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-7">
                    {filteredOtherProfessions.map(renderProfessionCard)}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: COVER LETTER TEMPLATES (REAL LIVE A4 GALLERY) */}
      {shelfTab === 'cover-letters' && (
        <div className="space-y-10">
          {(() => {
            const renderCoverLetterCard = (tpl: CoverLetterTemplateMeta) => {
              const locked = isCoverLetterTemplateLocked(tpl.id, resolvedTier);
              const isFreeItem = isCoverLetterTemplateFree(tpl.id);
              const title = isFr ? tpl.nameFr : tpl.name;
              return (
                <article
                  key={tpl.id}
                  className="group relative flex flex-col rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_38px_-20px_rgba(7,23,56,0.14)] hover:shadow-[0_28px_60px_-20px_rgba(18,69,181,0.24)] hover:border-blue-300 hover:-translate-y-1.5 transition-all duration-400 sweeto-ease overflow-hidden"
                >
                  <div className="relative p-4 bg-gradient-to-b from-[#EFF4FC] to-[#E6EEF9] border-b border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => setPreviewLetterTpl(tpl)}
                      aria-label={`Preview ${title}`}
                      className="relative block w-full rounded-xl overflow-hidden bg-white shadow-[0_14px_30px_-10px_rgba(7,23,56,0.22)] ring-1 ring-[#071738]/10 transition-transform duration-500 sweeto-ease group-hover:scale-[1.015] text-left"
                    >
                      <LazyLiveA4Stage
                        renderDocument={() => (
                          <CoverLetterPreview
                            letter={buildSampleCoverLetterForTemplate(
                              tpl.id,
                              locale,
                              profileDefaults
                            )}
                            locale={locale}
                          />
                        )}
                      />

                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#06132E]/88 via-[#06132E]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#071738] text-xs font-extrabold shadow-lg translate-y-2 group-hover:translate-y-0 transition-transform duration-300 sweeto-ease">
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          <span>{isFr ? 'Aperçu complet' : 'Full preview'}</span>
                        </span>
                      </div>
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold truncate">
                          {getLetterCategoryLabel(tpl.category)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold shrink-0 ${
                            isFreeItem
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                              : locked
                              ? 'bg-[#071738] text-white'
                              : 'bg-blue-600 text-white'
                          }`}
                        >
                          {locked && <Lock className="w-2.5 h-2.5" />}
                          <span>
                            {isFreeItem
                              ? isFr
                                ? 'Gratuit'
                                : 'Free'
                              : locked
                              ? 'PRO'
                              : isFr
                              ? 'Déverrouillé'
                              : 'Unlocked'}
                          </span>
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-serif text-base sm:text-[17px] font-extrabold text-[#071738] leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors">
                        {title}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {isFr ? tpl.summaryFr : tpl.summary}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewLetterTpl(tpl)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-bold text-slate-700 hover:text-[#071738] transition-colors whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Aperçu' : 'Preview'}</span>
                      </button>

                      {locked ? (
                        <button
                          type="button"
                          onClick={() => onRequestUnlock(title)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-[#071738] text-[#071738] hover:text-white text-xs font-bold transition-colors whitespace-nowrap"
                        >
                          <Lock className="w-3 h-3" />
                          <span>{isFr ? 'Déverrouiller' : 'Unlock'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUseCoverLetter(tpl)}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap"
                        >
                          <span>{isFr ? 'Utiliser' : 'Use'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            };

            return (
              <>
                {freeCoverLetters.length > 0 && (
                  <section className="space-y-4">
                    <div>
                      <div className="inline-flex items-center gap-2">
                        <h2 className="font-serif text-xl sm:text-2xl font-extrabold text-[#071738] tracking-tight">
                          {isFr ? 'Modèles de lettre gratuits' : 'Free Cover Letter Templates'}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/70 font-mono text-xs font-bold text-emerald-700">
                          {FREE_COVER_LETTER_TEMPLATE_IDS.length}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
                        {isFr
                          ? 'Prêts à personnaliser, imprimer et exporter en PDF gratuitement.'
                          : 'Ready to customize, print, and export as PDF for free.'}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                      {freeCoverLetters.map(renderCoverLetterCard)}
                      {freeCoverLetters.length === 2 &&
                        renderUpgradeOrExtractSpotlightCard('letter')}
                    </div>
                  </section>
                )}

                {lockedCoverLetters.length > 0 && (
                  <section className="space-y-5 pt-6 border-t border-slate-200/80">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-2">
                          {!proUnlocked && <Lock className="w-4 h-4 text-slate-500" />}
                          <h2 className="font-serif text-xl sm:text-2xl font-extrabold text-[#071738] tracking-tight">
                            {isYearly
                              ? isFr
                                ? 'Tous les modèles de lettre débloqués'
                                : 'All Letter Templates Unlocked'
                              : isPro
                              ? isFr
                                ? 'Modèles Pro & Annuel'
                                : 'Pro & Yearly Letter Templates'
                              : isFr
                              ? 'Catalogue complet de lettres'
                              : 'Complete Cover Letter Catalog'}
                          </h2>
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 font-mono text-xs font-bold text-blue-700">
                            {lockedCoverLetters.length}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
                          {isFr
                            ? 'Cliquez sur Aperçu pour voir la lettre complète avant de déverrouiller.'
                            : 'Click Preview on any design to inspect the full formatted letter.'}
                        </p>
                      </div>

                      {!isYearly && (
                        <button
                          type="button"
                          onClick={() => onRequestUnlock()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>{isFr ? 'Tout déverrouiller' : 'Unlock all'}</span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                      {lockedCoverLetters.map(renderCoverLetterCard)}
                    </div>
                  </section>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* TAB 3: BLANK BASE LAYOUTS (REAL LIVE A4 GALLERY) */}
      {shelfTab === 'layouts' && (
        <div className="space-y-5">
          <p className="text-xs sm:text-sm font-medium text-slate-600">
            {proUnlocked
              ? isFr
                ? `Les ${TEMPLATE_CATALOG.length} mises en page vierges sont toutes déverrouillées.`
                : `All ${TEMPLATE_CATALOG.length} blank architectural layouts are unlocked.`
              : isFr
              ? `${FREE_LAYOUT_TEMPLATE_IDS.length} mises en page gratuites (Circulaire, Élégant) · ${
                  TEMPLATE_CATALOG.length - FREE_LAYOUT_TEMPLATE_IDS.length
                } mises en page Pro.`
              : `${FREE_LAYOUT_TEMPLATE_IDS.length} free layouts (Circulaire, Élégant) · ${
                  TEMPLATE_CATALOG.length - FREE_LAYOUT_TEMPLATE_IDS.length
                } Pro layouts.`}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {TEMPLATE_CATALOG.map((tpl) => {
              const locked = isLayoutTemplateLocked(tpl.id, resolvedTier);
              const isFreeLayout = FREE_LAYOUT_TEMPLATE_IDS.includes(tpl.id);
              const baseDoc = STARTER_DOCUMENTS[1] || STARTER_DOCUMENTS[0];
              return (
                <article
                  key={tpl.id}
                  className="group relative flex flex-col rounded-3xl bg-white border border-slate-200/85 shadow-[0_14px_38px_-20px_rgba(7,23,56,0.14)] hover:shadow-[0_28px_60px_-20px_rgba(18,69,181,0.24)] hover:border-blue-300 hover:-translate-y-1.5 transition-all duration-400 sweeto-ease overflow-hidden"
                >
                  <div className="relative p-4 bg-gradient-to-b from-[#EFF4FC] to-[#E6EEF9] border-b border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => setPreviewLayoutId(tpl.id)}
                      aria-label={isFr ? `Aperçu ${tpl.name}` : `Preview ${tpl.name}`}
                      className="relative block w-full rounded-xl overflow-hidden bg-white shadow-[0_14px_30px_-10px_rgba(7,23,56,0.22)] ring-1 ring-[#071738]/10 transition-transform duration-500 sweeto-ease group-hover:scale-[1.015] text-left"
                    >
                      <LazyLiveA4Stage
                        renderDocument={() => (
                          <CVDocumentPreview
                            doc={{ ...baseDoc, templateId: tpl.id }}
                            locale={locale}
                          />
                        )}
                      />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold truncate">
                          {isFr ? tpl.categoryFr : tpl.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold shrink-0 ${
                            isFreeLayout
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                              : locked
                              ? 'bg-[#071738] text-white'
                              : 'bg-blue-600 text-white'
                          }`}
                        >
                          {locked && <Lock className="w-2.5 h-2.5" />}
                          <span>
                            {isFreeLayout
                              ? isFr
                                ? 'Gratuit'
                                : 'Free'
                              : locked
                              ? 'PRO'
                              : isFr
                              ? 'Déverrouillé'
                              : 'Unlocked'}
                          </span>
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-serif text-base sm:text-[17px] font-extrabold text-[#071738]">
                        {tpl.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {isFr ? tpl.summaryFr : tpl.summary}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewLayoutId(tpl.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 hover:border-blue-300 hover:bg-blue-50/60 text-xs font-bold text-slate-700 hover:text-[#071738] transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        <span>{isFr ? 'Aperçu' : 'Preview'}</span>
                      </button>

                      {locked ? (
                        <button
                          type="button"
                          onClick={() => onRequestUnlock(tpl.name)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-[#071738] text-[#071738] hover:text-white text-xs font-bold transition-colors"
                        >
                          <Lock className="w-3 h-3" />
                          <span>{isFr ? 'Déverrouiller' : 'Unlock'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUseLayout(tpl.id, tpl.name)}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
                        >
                          <span>{isFr ? 'Utiliser' : 'Use layout'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: SHARED COMMUNITY EXTRACTED TEMPLATES */}
      {shelfTab === 'extracted' && (
        <div className="space-y-5">
          {extractedTemplates.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-blue-200 rounded-3xl py-14 px-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#071738] text-white mx-auto mb-4 flex items-center justify-center shadow-lg">
                <Layers className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-lg font-extrabold text-[#071738]">
                {isFr ? 'Aucun modèle partagé pour le moment' : 'No shared extracted templates yet'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
                {isFr
                  ? 'Extrayez un modèle de CV ou de lettre de motivation : tout le texte personnel est retiré et le modèle est partagé ici pour tous.'
                  : 'Extract any CV or cover letter layout—all personal text is stripped and the reusable template is shared here for everyone to use.'}
              </p>
              <button
                type="button"
                onClick={onOpenTemplateExtractor}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold shadow-md transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isFr ? 'Extraire et partager un modèle' : 'Extract & share a template'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {extractedTemplates.map((tpl) => {
                const isLetterTpl = tpl.kind === 'letter';
                const isOwner = isExtractedTemplateFreeForUser(
                  tpl,
                  currentUserId,
                  ownedTemplateIds
                );
                const locked = isExtractedTemplateLocked(
                  tpl,
                  resolvedTier,
                  currentUserId,
                  ownedTemplateIds
                );
                return (
                  <div
                    key={tpl.id}
                    className="bg-white border border-slate-200/85 hover:border-blue-300 rounded-3xl p-6 flex flex-col justify-between gap-4 shadow-[0_14px_38px_-20px_rgba(7,23,56,0.14)] hover:shadow-[0_24px_52px_-20px_rgba(18,69,181,0.22)] hover:-translate-y-1 transition-all duration-300 sweeto-ease"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">
                          {isLetterTpl
                            ? isFr
                              ? 'Lettre de motivation'
                              : 'Cover Letter'
                            : 'CV'}
                        </span>
                        {locked ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-[10.5px] font-bold text-slate-600">
                            <Lock className="w-3 h-3" />
                            <span>PRO</span>
                          </span>
                        ) : isOwner ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[10.5px] font-bold text-emerald-700">
                            {isFr ? 'À vous · Gratuit' : 'Yours · Free'}
                          </span>
                        ) : (
                          <span className="font-mono text-slate-400 truncate">
                            {tpl.createdById || (isFr ? 'Déverrouillé' : 'Unlocked')}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 font-serif text-base font-extrabold text-[#071738]">
                        {tpl.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {tpl.description}
                      </p>
                      {tpl.createdById && (
                        <div className="mt-2 text-[10.5px] font-mono text-slate-400 truncate">
                          {isFr ? `Par ${tpl.createdById}` : `By ${tpl.createdById}`}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        locked ? onRequestUnlock(tpl.name) : onApplyExtractedTemplate(tpl.id)
                      }
                      className={`w-full h-10 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        locked
                          ? 'bg-slate-100 hover:bg-[#071738] text-[#071738] hover:text-white'
                          : 'bg-[#071738] hover:bg-blue-700 text-white'
                      }`}
                    >
                      {locked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>{isFr ? 'Déverrouiller pour utiliser' : 'Unlock to use'}</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {isLetterTpl
                              ? isFr
                                ? 'Utiliser cette lettre'
                                : 'Use letter template'
                              : isFr
                              ? 'Appliquer ce CV'
                              : 'Apply CV template'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Full Live CV Preview Modal */}
      {previewDoc && (previewPreset || previewLayoutId) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#06132E]/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          onClick={() => {
            setPreviewPreset(null);
            setPreviewLayoutId(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[88dvh] bg-white rounded-3xl border border-slate-200/90 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="shrink-0 bg-gradient-to-r from-[#071738] to-[#123B8A] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-serif text-base sm:text-lg font-extrabold truncate">
                  {previewPreset
                    ? isFr
                      ? previewPreset.nameFr
                      : previewPreset.name
                    : TEMPLATE_CATALOG.find((t) => t.id === previewLayoutId)?.name}
                </h3>
                <p className="text-xs text-blue-100/85 truncate mt-0.5">
                  {previewPreset
                    ? isFr
                      ? previewPreset.requirementsSummaryFr
                      : previewPreset.requirementsSummary
                    : (() => {
                        const meta = TEMPLATE_CATALOG.find((t) => t.id === previewLayoutId);
                        return isFr ? meta?.summaryFr : meta?.summary;
                      })()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewPreset(null);
                  setPreviewLayoutId(null);
                }}
                aria-label={isFr ? 'Fermer l’aperçu' : 'Close preview'}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-auto preview-drafting-mat p-4 sm:p-6 flex justify-center">
              <div className="w-[302px] sm:w-[508px] md:w-[635px] lg:w-[715px] min-h-[427px] sm:min-h-[719px] md:min-h-[898px] lg:min-h-[1011px] shrink-0">
                <div className="origin-top-left scale-[0.38] sm:scale-[0.64] md:scale-[0.80] lg:scale-[0.90] shadow-[0_16px_40px_-12px_rgba(7,23,56,0.26)] ring-1 ring-[#071738]/10 bg-white inline-block pointer-events-none select-none">
                  <CVDocumentPreview doc={previewDoc} locale={locale} />
                </div>
              </div>
            </div>

            <div className="shrink-0 bg-white border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              {(() => {
                const locked = previewPreset
                  ? isProfessionTemplateLocked(previewPreset.id, resolvedTier)
                  : previewLayoutId
                  ? isLayoutTemplateLocked(previewLayoutId, resolvedTier)
                  : false;

                if (locked) {
                  return (
                    <>
                      <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                        <span>
                          {isFr
                            ? 'Ce modèle est verrouillé (seuls 2 modèles sont gratuits).'
                            : 'This template is locked (only 2 templates are free).'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const title = previewPreset
                            ? isFr
                              ? previewPreset.nameFr
                              : previewPreset.name
                            : TEMPLATE_CATALOG.find((t) => t.id === previewLayoutId)?.name;
                          setPreviewPreset(null);
                          setPreviewLayoutId(null);
                          onRequestUnlock(title);
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Déverrouiller ce modèle' : 'Unlock this template'}</span>
                      </button>
                    </>
                  );
                }

                return (
                  <>
                    <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Modèle prêt à éditer' : 'Template ready to edit'}</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {previewPreset && hasActiveDocument && onApplyProfessionStyle && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyProfessionStyle(previewPreset);
                            setPreviewPreset(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:border-blue-300 text-[#071738] text-xs font-bold whitespace-nowrap"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                          <span>
                            {isFr ? 'Appliquer au CV actuel' : 'Apply to current CV'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (previewPreset) handleUseProfession(previewPreset);
                          else if (previewLayoutId) {
                            const name =
                              TEMPLATE_CATALOG.find((t) => t.id === previewLayoutId)?.name ||
                              previewLayoutId;
                            handleUseLayout(previewLayoutId, name);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Utiliser ce modèle' : 'Use this template'}</span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Full Live Cover Letter Preview Modal */}
      {previewLetterDoc && previewLetterTpl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#06132E]/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          onClick={() => setPreviewLetterTpl(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[90vh] bg-white rounded-3xl border border-slate-200/90 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="shrink-0 bg-gradient-to-r from-[#071738] to-[#123B8A] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-serif text-base sm:text-lg font-extrabold truncate">
                  {isFr ? previewLetterTpl.nameFr : previewLetterTpl.name}
                </h3>
                <p className="text-xs text-blue-100/85 truncate mt-0.5">
                  {isFr ? previewLetterTpl.summaryFr : previewLetterTpl.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLetterTpl(null)}
                aria-label={isFr ? 'Fermer l’aperçu' : 'Close preview'}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-auto preview-drafting-mat p-4 sm:p-6 flex justify-center">
              <div className="w-[302px] sm:w-[508px] md:w-[635px] lg:w-[715px] min-h-[427px] sm:min-h-[719px] md:min-h-[898px] lg:min-h-[1011px] shrink-0">
                <div className="origin-top-left scale-[0.38] sm:scale-[0.64] md:scale-[0.80] lg:scale-[0.90] shadow-[0_16px_40px_-12px_rgba(7,23,56,0.26)] ring-1 ring-[#071738]/10 bg-white inline-block pointer-events-none select-none">
                  <CoverLetterPreview letter={previewLetterDoc} locale={locale} />
                </div>
              </div>
            </div>

            <div className="shrink-0 bg-white border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              {isCoverLetterTemplateLocked(previewLetterTpl.id, resolvedTier) ? (
                <>
                  <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      {isFr
                        ? 'Ce modèle de lettre est verrouillé (2 modèles gratuits inclus).'
                        : 'This cover letter template is locked (2 templates are free).'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const title = isFr ? previewLetterTpl.nameFr : previewLetterTpl.name;
                      setPreviewLetterTpl(null);
                      onRequestUnlock(title);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Déverrouiller ce modèle' : 'Unlock this template'}</span>
                  </button>
                </>
              ) : (
                <>
                  <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {isFr
                        ? 'Modèle de lettre prêt à éditer'
                        : 'Cover letter template ready to edit'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUseCoverLetter(previewLetterTpl)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Utiliser ce modèle' : 'Use this template'}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export type UnlockModalReason = 'template' | 'upload' | 'extract' | 'library' | 'export' | 'plans';

interface UnlockTemplatesModalProps {
  locale: UILocale;
  planTier?: UserPlanTier;
  proUnlocked?: boolean;
  requestedName?: string;
  reason?: UnlockModalReason;
  onUnlockAll: (tier?: UserPlanTier) => void;
  onClose: () => void;
}

export const UnlockTemplatesModal: React.FC<UnlockTemplatesModalProps> = ({
  locale,
  planTier,
  proUnlocked = false,
  requestedName,
  reason = 'template',
  onUnlockAll,
  onClose,
}) => {
  const isFr = locale === 'fr';
  const resolvedTier: UserPlanTier = planTier ?? (proUnlocked ? 'pro' : 'free');

  const heading =
    reason === 'plans'
      ? isFr
        ? 'Tarifs & formules'
        : 'Plans & Pricing'
      : reason === 'upload'
      ? isFr
        ? 'Limite d’imports atteinte'
        : 'Upload Limit Reached'
      : reason === 'extract'
      ? isFr
        ? 'Extraction de modèle'
        : 'Template Extraction Limit'
      : reason === 'library'
      ? isFr
        ? 'Bibliothèque verrouillée'
        : 'Library Locked on Free Tier'
      : reason === 'export'
      ? isFr
        ? 'Export & impression payants'
        : 'Paid Download & Print'
      : isFr
      ? 'Modèle verrouillé'
      : 'Locked Template';

  const bodyText =
    reason === 'plans'
      ? isFr
        ? `Comparez nos 4 formules : Gratuit, Paiement à l’export (600 F/doc), Pro Mensuel (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} F/mois) et Annuel Illimité (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F × 12 = ${YEARLY_PRICE_FCFA.toLocaleString('fr-FR')} F/an).`
        : `Compare all 4 options: Free, Pay per Export (600 F/doc), Pro Monthly (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} F/mo), and Yearly Unlimited (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F × 12 = ${YEARLY_PRICE_FCFA.toLocaleString('en-US')} F/yr).`
      : reason === 'upload'
      ? isFr
        ? requestedName ||
          `Besoin de plus d’imports ? Passez à Pro (${PRO_DAILY_UPLOAD_LIMIT}/jour) ou à l’Annuel Illimité (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F × 12) pour des imports illimités.`
        : requestedName ||
          `Need more uploads? Choose Pro (${PRO_DAILY_UPLOAD_LIMIT}/day) or Yearly Unlimited (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F × 12) for unlimited uploads.`
      : reason === 'extract'
      ? isFr
        ? requestedName ||
          `L’extraction de modèle nécessite Pro (${PRO_MONTHLY_EXTRACT_LIMIT}/mois) ou l’Annuel Illimité (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F × 12) pour des extractions illimitées.`
        : requestedName ||
          `Template extraction requires Pro (${PRO_MONTHLY_EXTRACT_LIMIT}/month) or Yearly Unlimited (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F × 12) for unlimited extractions.`
      : reason === 'library'
      ? isFr
        ? requestedName
          ? `« ${requestedName} » est visible mais verrouillé sur le plan gratuit. Choisissez Pro ou Annuel Illimité pour modifier, utiliser ou supprimer vos éléments.`
          : 'Sur le plan gratuit, Ma Bibliothèque est en lecture seule. Passez à Pro ou à l’Annuel Illimité pour tout modifier librement.'
        : requestedName
        ? `"${requestedName}" is view-only on the free tier. Upgrade to Pro or Yearly Unlimited to edit, use templates, or delete items.`
        : 'On the free tier, everything inside My Library is view-only. Upgrade to Pro or Yearly Unlimited to manage items freely.'
      : requestedName
      ? isFr
        ? `« ${requestedName} » est verrouillé sur votre formule actuelle. Pro débloque ${PRO_CV_TEMPLATE_LIMIT} modèles CV & ${PRO_LETTER_TEMPLATE_LIMIT} lettres ; l’Annuel Illimité débloque TOUS les modèles.`
        : `"${requestedName}" is locked on your current plan. Pro unlocks ${PRO_CV_TEMPLATE_LIMIT} CV & ${PRO_LETTER_TEMPLATE_LIMIT} letter templates; Yearly Unlimited unlocks ALL templates.`
      : isFr
      ? `Le plan gratuit donne accès à 2 modèles par catégorie. Passez à Pro (${PRO_CV_TEMPLATE_LIMIT} CV & ${PRO_LETTER_TEMPLATE_LIMIT} lettres) ou à l’Annuel Illimité pour TOUT débloquer.`
      : `Free tier users can access 2 templates per category. Upgrade to Pro (${PRO_CV_TEMPLATE_LIMIT} CV & ${PRO_LETTER_TEMPLATE_LIMIT} letters) or Yearly Unlimited to unlock ALL templates.`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      className="fixed inset-0 z-[85] bg-[#06132E]/60 backdrop-blur-xs text-[#0F244D] [color-scheme:light] flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[90dvh] flex flex-col bg-[#F5F8FF] rounded-3xl border border-slate-200/90 shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#071738] text-white flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-serif font-extrabold text-[#071738] truncate">
                {heading}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                {isFr
                  ? 'Comparez nos 4 formules et choisissez celle qui vous convient.'
                  : 'Compare all 4 options and choose the plan that fits you.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-9 h-9 rounded-full border border-slate-200 bg-[#F5F8FF] text-[#071738] hover:bg-blue-100/80 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white border border-slate-200/80 rounded-2xl px-4 py-3">
            {bodyText}
          </p>

          <PricingPlansSection
            locale={locale}
            planTier={resolvedTier}
            proUnlocked={proUnlocked}
            compact
            onSelectFree={onClose}
            onSelectPayPerExport={onClose}
            onSelectPro={() => {
              onUnlockAll('pro');
              onClose();
            }}
            onSelectYearly={() => {
              onUnlockAll('yearly');
              onClose();
            }}
          />
        </div>

        <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-white border-t border-slate-200/80 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            {isFr
              ? 'Changez ou annulez à tout moment.'
              : 'Switch or cancel anytime.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-slate-200 bg-[#F5F8FF] text-xs font-bold text-[#071738] hover:bg-blue-50 transition-colors"
          >
            {isFr ? 'Fermer' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
