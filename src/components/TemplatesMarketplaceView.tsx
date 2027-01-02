import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Eye,
  FileText,
  GraduationCap,
  Heart,
  Layers,
  LayoutList,
  Lock,
  Mail,
  Receipt,
  Search,
  Sparkles,
  UserCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  ALL_MARKETPLACE_TEMPLATES,
  findMarketplaceTemplateBySlug,
  loadFavoriteTemplateSlugs,
  MarketplaceCategory,
  MarketplaceTemplate,
  TemplateStyleTag,
  toggleFavoriteTemplateSlug,
} from '../data/marketplaceTemplates';
import { EmptyState } from './ui/EmptyState';

export interface TemplatesMarketplaceViewProps {
  locale: UILocale;
  selectedSlug?: string | null;
  isAppMode?: boolean;
  proUnlocked?: boolean;
  onSelectTemplateSlug: (slug: string | null) => void;
  onUseTemplate: (tpl: MarketplaceTemplate) => void;
  onOpenTemplateExtractor?: () => void;
}

const CATEGORY_META: Array<{
  id: 'all' | MarketplaceCategory;
  labelEn: string;
  labelFr: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'all', labelEn: 'All', labelFr: 'Tous', icon: Layers },
  { id: 'cv', labelEn: 'CV & Resume', labelFr: 'CV & Carrière', icon: Briefcase },
  { id: 'business', labelEn: 'Business', labelFr: 'Entreprise', icon: Receipt },
  { id: 'letters', labelEn: 'Letters', labelFr: 'Courriers', icon: Mail },
  { id: 'education', labelEn: 'Education', labelFr: 'Éducation', icon: GraduationCap },
  { id: 'productivity', labelEn: 'Productivity', labelFr: 'Productivité', icon: LayoutList },
  { id: 'personal', labelEn: 'Personal', labelFr: 'Personnel', icon: UserCheck },
];

/** Clean miniature A4 document wireframe preview tailored to each template */
const TemplatePaperPreview: React.FC<{
  tpl: MarketplaceTemplate;
  isFr: boolean;
  large?: boolean;
}> = ({ tpl, isFr, large = false }) => {
  const title = isFr ? tpl.titleFr : tpl.titleEn;
  const items = isFr ? tpl.includedFr : tpl.includedEn;
  return (
    <div
      className={`w-full bg-white text-slate-800 border border-slate-200 shadow-sm rounded-lg overflow-hidden flex flex-col ${
        large ? 'min-h-[460px] sm:min-h-[540px] p-6 sm:p-9' : 'h-48 p-3.5'
      }`}
    >
      {/* Top Color Accent Band */}
      <div
        style={{ backgroundColor: tpl.accentHex }}
        className={`w-full rounded-xs shrink-0 ${large ? 'h-2.5 mb-5' : 'h-1.5 mb-2.5'}`}
      />
      <div className="space-y-1">
        <div
          className={`font-serif font-extrabold text-[#092D64] leading-tight ${
            large ? 'text-xl sm:text-2xl' : 'text-[11px] truncate'
          }`}
        >
          {title}
        </div>
        <div
          className={`font-mono uppercase tracking-wider text-slate-400 ${
            large ? 'text-xs' : 'text-[8.5px]'
          }`}
        >
          {tpl.pageSize} · {tpl.format} · {tpl.language}
        </div>
      </div>

      {/* Document Body Representation */}
      {tpl.wordSeedBlocks && tpl.wordSeedBlocks.length > 0 ? (
        <div className={`${large ? 'mt-5 space-y-3' : 'mt-2.5 space-y-1.5'} flex-1 overflow-hidden`}>
          {tpl.wordSeedBlocks.slice(0, large ? 7 : 3).map((b, i) => (
            <div key={i}>
              {b.type === 'heading' ? (
                <div
                  style={{ color: tpl.accentHex }}
                  className={`font-bold border-b border-slate-100 pb-0.5 ${
                    large ? 'text-sm' : 'text-[9px] truncate'
                  }`}
                >
                  {b.text}
                </div>
              ) : b.type === 'divider' ? (
                <hr className="border-slate-200 my-1" />
              ) : (
                <p
                  className={`text-slate-600 leading-snug ${
                    large ? 'text-xs' : 'text-[8px] line-clamp-2'
                  }`}
                >
                  {b.type === 'bullet' ? `• ${b.text}` : b.text}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className={`${large ? 'mt-6 space-y-4' : 'mt-3 space-y-2'} flex-1`}>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-1 space-y-1.5 bg-[#F5F7FB] rounded p-2">
              <div className="h-2 w-3/4 rounded bg-slate-300/80" />
              <div className="h-1.5 w-full rounded bg-slate-200" />
              <div className="h-1.5 w-4/5 rounded bg-slate-200" />
              {large && (
                <>
                  <div className="h-2 w-2/3 rounded bg-slate-300/70 mt-4" />
                  <div className="h-1.5 w-full rounded bg-slate-200" />
                  <div className="h-1.5 w-5/6 rounded bg-slate-200" />
                </>
              )}
            </div>
            <div className="col-span-2 space-y-2">
              {items.slice(0, large ? 4 : 3).map((line) => (
                <div key={line} className="space-y-1">
                  <div
                    className={`font-bold text-[#14233B] ${
                      large ? 'text-xs' : 'text-[8.5px] truncate'
                    }`}
                  >
                    {line}
                  </div>
                  <div className="h-1.5 w-full rounded bg-slate-100" />
                  {large && <div className="h-1.5 w-4/5 rounded bg-slate-100" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const TemplatesMarketplaceView: React.FC<TemplatesMarketplaceViewProps> = ({
  locale,
  selectedSlug = null,
  isAppMode = false,
  proUnlocked = false,
  onSelectTemplateSlug,
  onUseTemplate,
  onOpenTemplateExtractor,
}) => {
  const isFr = locale === 'fr';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | MarketplaceCategory>('all');
  const [pricingFilter, setPricingFilter] = useState<'all' | 'free' | 'pro'>('all');
  const [styleFilter, setStyleFilter] = useState<'all' | TemplateStyleTag>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'popular' | 'recent' | 'az'>('popular');
  const [favorites, setFavorites] = useState<string[]>(() => loadFavoriteTemplateSlugs());
  const [detailZoom, setDetailZoom] = useState(1);

  const handleToggleFavorite = (slug: string) => {
    setFavorites((prev) => toggleFavoriteTemplateSlug(prev, slug));
  };

  const detailTemplate = useMemo(
    () => (selectedSlug ? findMarketplaceTemplateBySlug(selectedSlug) : undefined),
    [selectedSlug]
  );

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = ALL_MARKETPLACE_TEMPLATES;
    if (category !== 'all') list = list.filter((t) => t.category === category);
    if (pricingFilter !== 'all') list = list.filter((t) => t.pricing === pricingFilter);
    if (styleFilter !== 'all') list = list.filter((t) => t.style === styleFilter);
    if (favoritesOnly) list = list.filter((t) => favorites.includes(t.slug));
    if (q) {
      list = list.filter(
        (t) =>
          t.titleEn.toLowerCase().includes(q) ||
          t.titleFr.toLowerCase().includes(q) ||
          t.descriptionEn.toLowerCase().includes(q) ||
          t.descriptionFr.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (sortBy === 'az') {
        return (isFr ? a.titleFr : a.titleEn).localeCompare(isFr ? b.titleFr : b.titleEn);
      }
      if (sortBy === 'recent') return b.createdAt.localeCompare(a.createdAt);
      return b.popularity - a.popularity;
    });
  }, [search, category, pricingFilter, styleFilter, favoritesOnly, favorites, sortBy, isFr]);

  const featuredTemplates = useMemo(
    () => ALL_MARKETPLACE_TEMPLATES.filter((t) => t.featured).slice(0, 4),
    []
  );

  // ==================== TEMPLATE DETAIL PAGE (/templates/:slug) ====================
  if (detailTemplate) {
    const isFav = favorites.includes(detailTemplate.slug);
    const related = ALL_MARKETPLACE_TEMPLATES.filter(
      (t) => t.category === detailTemplate.category && t.slug !== detailTemplate.slug
    ).slice(0, 4);
    const isLocked = detailTemplate.pricing === 'pro' && !proUnlocked;

    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-10">
        {/* Back & Breadcrumbs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectTemplateSlug(null)}
            className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-xs font-bold text-[#14233B] dark:text-slate-100 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isFr ? 'Retour aux modèles' : 'Back to all templates'}</span>
          </button>

          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1">
            <button
              type="button"
              onClick={() => setDetailZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="w-7 h-7 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono font-bold px-1.5">
              {Math.round(detailZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setDetailZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="w-7 h-7 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Left Large Preview + Right Template Metadata */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 items-start">
          <div className="rounded-2xl bg-[#EEF3FA] dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-8 flex justify-center overflow-auto">
            <div
              style={{ width: `${Math.round(detailZoom * 100)}%`, maxWidth: '620px' }}
              className="transition-all"
            >
              <TemplatePaperPreview tpl={detailTemplate} isFr={isFr} large />
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2463EB] dark:text-sky-300 text-[11px] font-extrabold uppercase">
                {detailTemplate.category}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                  detailTemplate.pricing === 'free'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                }`}
              >
                {detailTemplate.pricing === 'free'
                  ? isFr
                    ? 'Gratuit'
                    : 'Free'
                  : 'Pro'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                {detailTemplate.language}
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-extrabold text-[#092D64] dark:text-white">
                {isFr ? detailTemplate.titleFr : detailTemplate.titleEn}
              </h1>
              <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {isFr ? detailTemplate.descriptionFr : detailTemplate.descriptionEn}
              </p>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-3 gap-2.5 py-3 border-y border-slate-100 dark:border-slate-800 text-center">
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">
                  {isFr ? 'Format' : 'Format'}
                </div>
                <div className="text-xs font-extrabold text-[#14233B] dark:text-white mt-0.5">
                  {detailTemplate.format}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">
                  {isFr ? 'Pages' : 'Pages'}
                </div>
                <div className="text-xs font-extrabold text-[#14233B] dark:text-white mt-0.5">
                  {detailTemplate.pageCount} · {detailTemplate.pageSize}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-400">
                  {isFr ? 'Style' : 'Style'}
                </div>
                <div className="text-xs font-extrabold text-[#14233B] dark:text-white mt-0.5">
                  {detailTemplate.style}
                </div>
              </div>
            </div>

            {/* Included Features */}
            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {isFr ? 'Inclus dans ce modèle' : 'What is included'}
              </h2>
              <ul className="space-y-2">
                {(isFr ? detailTemplate.includedFr : detailTemplate.includedEn).map((feat) => (
                  <li
                    key={feat}
                    className="flex items-center gap-2 text-xs sm:text-sm text-[#14233B] dark:text-slate-200"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Primary CTA + Favorite */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onUseTemplate(detailTemplate)}
                className="flex-1 h-11 px-5 rounded-lg bg-[#092D64] dark:bg-[#2463EB] hover:bg-[#2463EB] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                {isLocked ? <Lock className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                <span>
                  {isLocked
                    ? isFr
                      ? 'Débloquer & Utiliser'
                      : 'Unlock & Use Template'
                    : isFr
                    ? 'Utiliser ce modèle'
                    : 'Use this template'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleFavorite(detailTemplate.slug)}
                className={`h-11 px-4 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  isFav
                    ? 'border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#14233B] dark:text-slate-200'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                <span>{isFav ? (isFr ? 'Favori' : 'Saved') : isFr ? 'Favori' : 'Favorite'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              {isFr
                ? 'Une copie personnelle modifiable est créée dans votre Bibliothèque — le modèle original reste intact.'
                : 'Creates an editable personal copy saved to your Library — the original template is never altered.'}
            </p>
          </div>
        </div>

        {/* Editing Instructions & Related Templates */}
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex items-start gap-3">
          <BookOpen className="w-5 h-5 text-[#2463EB] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-[#14233B] dark:text-white">
              {isFr ? 'Comment personnaliser ce modèle' : 'Editing instructions'}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed">
              {isFr
                ? 'Cliquez sur « Utiliser ce modèle » pour ouvrir l’éditeur dédié. Remplacez les textes entre crochets, ajustez les couleurs/polices, demandez une relecture au Copilote IA, puis téléchargez en PDF ou Word (.docx).'
                : 'Click "Use this template" to open a personal copy in the matching studio. Replace bracketed placeholders, customize fonts and accent colors, use AI Copilot for tone polish, then export to PDF or DOCX.'}
            </p>
          </div>
        </div>

        {related.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-[#092D64] dark:text-white">
              {isFr ? 'Modèles similaires' : 'Related templates'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {related.map((item) => (
                <div
                  key={item.slug}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-3 hover:border-[#2463EB] transition-colors"
                >
                  <TemplatePaperPreview tpl={item} isFr={isFr} />
                  <div>
                    <div className="text-sm font-extrabold text-[#14233B] dark:text-white truncate">
                      {isFr ? item.titleFr : item.titleEn}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {item.format} · {item.pricing === 'free' ? (isFr ? 'Gratuit' : 'Free') : 'Pro'}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTemplateSlug(item.slug)}
                      className="flex-1 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {isFr ? 'Aperçu' : 'Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseTemplate(item)}
                      className="flex-1 h-8 rounded-lg bg-[#092D64] dark:bg-[#2463EB] text-white text-xs font-bold"
                    >
                      {isFr ? 'Utiliser' : 'Use'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== TEMPLATES MARKETPLACE CATALOG (/templates & /app/templates) ====================
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-8">
      {/* Marketplace Hero + Search */}
      <div className="rounded-2xl bg-gradient-to-r from-[#092D64] via-[#0F3C85] to-[#2463EB] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold text-sky-200">
            <span>{ALL_MARKETPLACE_TEMPLATES.length}+ {isFr ? 'modèles structurés' : 'structured templates'}</span>
            <span>·</span>
            <span>{isAppMode ? (isFr ? 'Bibliothèque de modèles' : 'In-App Catalog') : 'FR & EN'}</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
            {isFr ? 'Trouvez le modèle parfait' : 'Find the perfect template'}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            {isFr
              ? 'CV métiers, factures FCFA, lettres officielles & Visa, rapports académiques et modèles de productivité — prévisualisez puis créez votre copie modifiable.'
              : 'Profession CVs, business invoices, official & visa letters, academic papers, and productivity docs — preview any design and create your editable copy.'}
          </p>
        </div>

        <div className="w-full lg:w-96 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isFr
                  ? 'Rechercher CV, facture, lettre, mémoire...'
                  : 'Search CVs, invoices, letters, APA...'
              }
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-slate-900 border border-transparent dark:border-slate-700 text-[#14233B] dark:text-white text-sm font-medium placeholder:text-slate-400 focus:outline-none shadow-sm"
            />
          </div>
          {onOpenTemplateExtractor && (
            <button
              type="button"
              onClick={onOpenTemplateExtractor}
              className="w-full h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-200" />
              <span>{isFr ? 'Importer mon propre modèle (PDF/Image)' : 'Import my own template (PDF/Image)'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORY_META.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#092D64] dark:bg-[#2463EB] text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[#14233B] dark:text-slate-200 hover:border-[#2463EB]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isFr ? cat.labelFr : cat.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Featured Strip (when on All & no search) */}
      {category === 'all' && !search.trim() && !favoritesOnly && (
        <section className="space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500">
            {isFr ? 'Modèles en vedette' : 'Featured templates'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredTemplates.map((tpl) => (
              <div
                key={`feat-${tpl.slug}`}
                className="rounded-xl bg-white dark:bg-slate-900 border-2 border-blue-100 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-[#2463EB] hover:shadow-md transition-all"
              >
                <TemplatePaperPreview tpl={tpl} isFr={isFr} />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#14233B] dark:text-white truncate">
                      {isFr ? tpl.titleFr : tpl.titleEn}
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase shrink-0">
                      {tpl.pricing === 'free' ? (isFr ? 'Gratuit' : 'Free') : 'Pro'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                    {isFr ? tpl.descriptionFr : tpl.descriptionEn}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectTemplateSlug(tpl.slug)}
                    className="flex-1 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Aperçu' : 'Preview'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="flex-1 h-8 rounded-lg bg-[#092D64] dark:bg-[#2463EB] hover:bg-[#2463EB] text-white text-xs font-bold"
                  >
                    {isFr ? 'Utiliser' : 'Use template'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter & Sort Toolbar */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={pricingFilter}
            onChange={(e) => setPricingFilter(e.target.value as 'all' | 'free' | 'pro')}
            aria-label="Filter by price"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-[#14233B] dark:text-slate-100 text-xs font-bold"
          >
            <option value="all">{isFr ? 'Tous les tarifs' : 'Free & Pro'}</option>
            <option value="free">{isFr ? 'Gratuits uniquement' : 'Free only'}</option>
            <option value="pro">{isFr ? 'Pro uniquement' : 'Pro only'}</option>
          </select>

          <select
            value={styleFilter}
            onChange={(e) => setStyleFilter(e.target.value as 'all' | TemplateStyleTag)}
            aria-label="Filter by style"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-[#14233B] dark:text-slate-100 text-xs font-bold"
          >
            <option value="all">{isFr ? 'Tous les styles' : 'All styles'}</option>
            <option value="Modern">{isFr ? 'Moderne' : 'Modern'}</option>
            <option value="Minimal">{isFr ? 'Minimaliste' : 'Minimal'}</option>
            <option value="Professional">{isFr ? 'Professionnel' : 'Professional'}</option>
            <option value="Creative">{isFr ? 'Créatif' : 'Creative'}</option>
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`h-8 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 ${
              favoritesOnly
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                : 'border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-[#14233B] dark:text-slate-200'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
            <span>
              {isFr ? 'Favoris' : 'Favorites'} ({favorites.length})
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
            {filteredTemplates.length} {isFr ? 'résultat(s)' : 'template(s)'}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'recent' | 'az')}
            aria-label="Sort templates"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-950 text-[#14233B] dark:text-slate-100 text-xs font-bold"
          >
            <option value="popular">{isFr ? 'Plus populaires' : 'Most popular'}</option>
            <option value="recent">{isFr ? 'Récemment ajoutés' : 'Recently added'}</option>
            <option value="az">A–Z</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filteredTemplates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={isFr ? 'Aucun modèle trouvé' : 'No matching templates'}
          description={
            isFr
              ? 'Essayez un autre mot-clé ou réinitialisez les filtres pour explorer tout le catalogue.'
              : 'Try another search keyword or reset your filters to browse the full catalog.'
          }
          actionLabel={isFr ? 'Réinitialiser les filtres' : 'Reset filters'}
          onAction={() => {
            setSearch('');
            setCategory('all');
            setPricingFilter('all');
            setStyleFilter('all');
            setFavoritesOnly(false);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTemplates.map((tpl) => {
            const isFav = favorites.includes(tpl.slug);
            const isLocked = tpl.pricing === 'pro' && !proUnlocked;
            return (
              <div
                key={tpl.slug}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3.5 hover:border-[#2463EB] hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="relative">
                    <TemplatePaperPreview tpl={tpl} isFr={isFr} />
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(tpl.slug)}
                      aria-label={isFr ? 'Ajouter aux favoris' : 'Toggle favorite'}
                      className={`absolute top-2 right-2 w-8 h-8 rounded-full bg-white/95 border shadow-xs flex items-center justify-center transition-colors ${
                        isFav
                          ? 'border-rose-300 text-rose-600'
                          : 'border-slate-200 text-slate-400 hover:text-rose-500'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#14233B] dark:text-white truncate">
                        {isFr ? tpl.titleFr : tpl.titleEn}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 ${
                          tpl.pricing === 'free'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {tpl.pricing === 'free' ? (isFr ? 'Gratuit' : 'Free') : 'Pro'}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500">
                      <span className="capitalize">{tpl.category}</span>
                      <span>·</span>
                      <span>{tpl.language}</span>
                      <span>·</span>
                      <span>{tpl.format}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSelectTemplateSlug(tpl.slug)}
                    className="flex-1 h-8 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Aperçu' : 'Preview'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="flex-1 h-8 rounded-lg bg-[#092D64] dark:bg-[#2463EB] hover:bg-[#2463EB] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    {isLocked && <Lock className="w-3 h-3" />}
                    <span>{isFr ? 'Utiliser' : 'Use'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
