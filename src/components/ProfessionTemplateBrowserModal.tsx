import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  FilePlus2,
  Layers,
  ListFilter,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ACCENT_TOKENS, TEMPLATE_CATALOG } from '../data/presets';
import {
  ALL_PROFESSION_TEMPLATES,
  buildProfessionCVDocument,
  PROFESSION_CATEGORIES,
  ProfessionCategoryId,
  ProfessionTemplatePreset,
} from '../data/professionTemplates';
import {
  BuiltInTemplateId,
  CVAccentId,
  ProfileDefaults,
  UILocale,
} from '../types/cv';
import { CVDocumentPreview } from './CVDocumentPreview';

interface ProfessionMiniPreviewProps {
  layout: BuiltInTemplateId;
  accent: CVAccentId;
  size?: 'sm' | 'md';
}

export const ProfessionMiniPreview: React.FC<ProfessionMiniPreviewProps> = ({
  layout,
  accent,
  size = 'sm',
}) => {
  const token = ACCENT_TOKENS[accent] || ACCENT_TOKENS.cobalt;
  const dims =
    size === 'md'
      ? 'w-[92px] h-[126px]'
      : 'w-[46px] h-[64px]';

  if (layout === 'circulaire') {
    return (
      <div
        className={`${dims} bg-white border border-zinc-200 rounded-[3px] overflow-hidden grid grid-cols-[34%_1fr] shadow-2xs shrink-0`}
      >
        <div className={`${token.tintBgClass} flex flex-col justify-between overflow-hidden`}>
          <div>
            <div className={`${token.solidBgClass} h-[14%] rounded-b-[50%] -mx-0.5 mb-1`} />
            <div className="w-1/2 aspect-square rounded-full bg-zinc-300 mx-auto mb-1" />
            <div className="px-1 space-y-0.5">
              <div className="h-[2px] bg-zinc-400 rounded-full" />
              <div className="h-[2px] bg-zinc-300 rounded-full w-3/4" />
            </div>
          </div>
          <div className={`${token.solidBgClass} h-[8%] rounded-t-[50%] -mx-0.5`} />
        </div>
        <div className="p-1.5 space-y-1">
          <div className={`h-[4px] w-3/4 rounded-[1px] ${token.solidBgClass}`} />
          <div className="h-[2px] w-1/2 bg-zinc-300 rounded-full" />
          <div className="pt-1 space-y-0.5">
            <div className="h-[2px] bg-zinc-200 rounded-full" />
            <div className="h-[2px] bg-zinc-200 rounded-full w-5/6" />
            <div className="h-[2px] bg-zinc-200 rounded-full w-4/5" />
          </div>
          <div className="pt-1 space-y-0.5">
            <div className="h-[2px] bg-zinc-400 rounded-full w-2/5" />
            <div className="h-[2px] bg-zinc-200 rounded-full" />
            <div className="h-[2px] bg-zinc-200 rounded-full w-3/4" />
          </div>
        </div>
      </div>
    );
  }

  if (layout === 'elegant') {
    return (
      <div
        className={`${dims} bg-white border border-zinc-200 rounded-[3px] overflow-hidden grid grid-cols-[34%_1fr] shadow-2xs shrink-0`}
      >
        <div className="bg-[#23262E] p-1 space-y-1">
          <div className="w-1/2 aspect-square rounded-full bg-white/25 mx-auto mt-0.5" />
          <div className="h-[2px] bg-white/45 rounded-full" />
          <div className="h-[2px] bg-white/25 rounded-full w-3/4" />
          <div className="h-[2px] bg-white/25 rounded-full w-4/5" />
        </div>
        <div className="flex flex-col">
          <div className={`${token.softBannerBgClass} px-1.5 py-2 space-y-0.5`}>
            <div className={`h-[4px] w-3/4 rounded-[1px] ${token.solidBgClass}`} />
            <div className="h-[2px] w-1/2 bg-zinc-400 rounded-full" />
          </div>
          <div className="p-1.5 space-y-0.5">
            <div className="h-[2px] bg-zinc-400 rounded-full w-2/5" />
            <div className="h-[2px] bg-zinc-200 rounded-full" />
            <div className="h-[2px] bg-zinc-200 rounded-full w-4/5" />
            <div className="h-[2px] bg-zinc-200 rounded-full w-3/4" />
          </div>
        </div>
      </div>
    );
  }

  if (layout === 'moderne') {
    return (
      <div
        className={`${dims} bg-white border border-zinc-200 rounded-[3px] overflow-hidden grid grid-cols-[35%_1fr] shadow-2xs shrink-0`}
      >
        <div className={`${token.solidBgClass} p-1 space-y-1`}>
          <div className="w-1/2 aspect-square rounded-full bg-white/30 mx-auto mt-0.5" />
          <div className="h-[3px] bg-white/90 rounded-[1px] w-4/5" />
          <div className="h-[2px] bg-white/45 rounded-full" />
          <div className="h-[2px] bg-white/35 rounded-full w-3/4" />
        </div>
        <div className="p-1.5 space-y-1">
          <div className={`h-[2.5px] w-2/5 rounded-full ${token.solidBgClass}`} />
          <div className="h-[2px] bg-zinc-200 rounded-full" />
          <div className="h-[2px] bg-zinc-200 rounded-full w-5/6" />
          <div className={`h-[2.5px] w-1/2 rounded-full ${token.solidBgClass} mt-1`} />
          <div className="h-[2px] bg-zinc-200 rounded-full" />
          <div className="h-[2px] bg-zinc-200 rounded-full w-4/5" />
        </div>
      </div>
    );
  }

  if (layout === 'swiss') {
    return (
      <div
        className={`${dims} bg-white border border-zinc-200 rounded-[3px] overflow-hidden grid grid-cols-[32%_1fr] shadow-2xs shrink-0`}
      >
        <div className={`${token.tintBgClass} border-r border-zinc-200 p-1 space-y-1`}>
          <div className="w-1/2 aspect-square rounded-[2px] bg-zinc-300" />
          <div className="h-[2px] bg-zinc-400 rounded-full" />
          <div className="h-[2px] bg-zinc-300 rounded-full w-3/4" />
        </div>
        <div className="p-1.5 space-y-1">
          <div className={`h-[4px] w-3/4 rounded-[1px] ${token.solidBgClass}`} />
          <div className="h-[2px] bg-zinc-200 rounded-full" />
          <div className="h-[2px] bg-zinc-200 rounded-full w-5/6" />
          <div className="h-[2px] bg-zinc-200 rounded-full w-4/5" />
        </div>
      </div>
    );
  }

  if (layout === 'executive') {
    return (
      <div
        className={`${dims} bg-white border border-zinc-200 rounded-[3px] overflow-hidden p-1.5 space-y-1.5 shadow-2xs shrink-0`}
      >
        <div className={`flex flex-col items-center gap-0.5 pb-1 border-b ${token.borderClass}`}>
          <div className={`h-[4px] w-3/5 rounded-[1px] ${token.solidBgClass}`} />
          <div className="h-[2px] w-2/5 bg-zinc-300 rounded-full" />
        </div>
        <div className="space-y-0.5">
          <div className="h-[2px] w-2/5 bg-zinc-500 rounded-full" />
          <div className="h-[2px] bg-zinc-200 rounded-full" />
          <div className="h-[2px] bg-zinc-200 rounded-full w-5/6" />
        </div>
        <div className="space-y-0.5">
          <div className="h-[2px] w-2/5 bg-zinc-500 rounded-full" />
          <div className="h-[2px] bg-zinc-200 rounded-full" />
          <div className="h-[2px] bg-zinc-200 rounded-full w-3/4" />
        </div>
      </div>
    );
  }

  if (layout === 'technical') {
    return (
      <div
        className={`${dims} bg-white border border-zinc-200 rounded-[3px] overflow-hidden p-1.5 space-y-1.5 shadow-2xs shrink-0`}
      >
        <div className="pb-1 border-b border-zinc-200 space-y-0.5">
          <div className="h-[4px] w-3/5 bg-zinc-900 rounded-[1px]" />
          <div className={`h-[2px] w-2/5 rounded-full ${token.solidBgClass}`} />
        </div>
        <div className="grid grid-cols-[24%_1fr] gap-1">
          <div className="h-[2px] bg-zinc-400 rounded-full mt-0.5" />
          <div className="space-y-0.5">
            <div className="h-[2px] bg-zinc-700 rounded-full w-4/5" />
            <div className="h-[2px] bg-zinc-200 rounded-full" />
          </div>
          <div className="h-[2px] bg-zinc-400 rounded-full mt-0.5" />
          <div className="space-y-0.5">
            <div className="h-[2px] bg-zinc-700 rounded-full w-3/4" />
            <div className="h-[2px] bg-zinc-200 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${dims} bg-white border border-zinc-200 rounded-[3px] overflow-hidden p-1.5 space-y-1.5 shadow-2xs shrink-0`}
    >
      <div className="flex items-start justify-between pb-1 border-b border-zinc-200">
        <div className="space-y-0.5 flex-1">
          <div className={`h-[4px] w-3/4 rounded-[1px] ${token.solidBgClass}`} />
          <div className="h-[2px] w-1/2 bg-zinc-300 rounded-full" />
        </div>
        <div className="w-2.5 h-2.5 rounded-[2px] bg-zinc-200 shrink-0" />
      </div>
      <div className="space-y-0.5">
        <div className="h-[2px] w-2/5 bg-zinc-400 rounded-full" />
        <div className="h-[2px] bg-zinc-200 rounded-full" />
        <div className="h-[2px] bg-zinc-200 rounded-full w-4/5" />
      </div>
    </div>
  );
};

interface ProfessionTemplateBrowserModalProps {
  locale: UILocale;
  profileDefaults?: ProfileDefaults;
  initialCategory?: 'all' | ProfessionCategoryId;
  initialPresetId?: string;
  hasActiveDocument?: boolean;
  onClose: () => void;
  onCreateFromProfession: (preset: ProfessionTemplatePreset) => void;
  onApplyStyleAndRequirements?: (preset: ProfessionTemplatePreset) => void;
  onOpenTemplateExtractor?: () => void;
}

export const ProfessionTemplateBrowserModal: React.FC<ProfessionTemplateBrowserModalProps> = ({
  locale,
  profileDefaults,
  initialCategory = 'all',
  initialPresetId,
  hasActiveDocument = false,
  onClose,
  onCreateFromProfession,
  onApplyStyleAndRequirements,
  onOpenTemplateExtractor,
}) => {
  const isFr = locale === 'fr';
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | ProfessionCategoryId>(
    initialCategory
  );
  const [selectedId, setSelectedId] = useState<string>(
    initialPresetId || ALL_PROFESSION_TEMPLATES[0].id
  );
  const [mobilePane, setMobilePane] = useState<'list' | 'preview'>(
    initialPresetId ? 'preview' : 'list'
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: ALL_PROFESSION_TEMPLATES.length };
    for (const cat of PROFESSION_CATEGORIES) {
      counts[cat.id] = ALL_PROFESSION_TEMPLATES.filter((p) => p.category === cat.id).length;
    }
    return counts;
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_PROFESSION_TEMPLATES.filter((preset) => {
      if (activeCategory !== 'all' && preset.category !== activeCategory) return false;
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.nameFr.toLowerCase().includes(q) ||
        preset.roleTitle.toLowerCase().includes(q) ||
        preset.requirementsSummary.toLowerCase().includes(q) ||
        preset.requirementsSummaryFr.toLowerCase().includes(q) ||
        preset.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, activeCategory]);

  const selectedPreset = useMemo(() => {
    return (
      ALL_PROFESSION_TEMPLATES.find((p) => p.id === selectedId) ||
      filteredTemplates[0] ||
      ALL_PROFESSION_TEMPLATES[0]
    );
  }, [selectedId, filteredTemplates]);

  const previewDoc = useMemo(
    () => buildProfessionCVDocument(selectedPreset, locale, profileDefaults),
    [selectedPreset, locale, profileDefaults]
  );

  const includedFieldLabels = useMemo(() => {
    const items: string[] = [];
    if (selectedPreset.licenseNumber) {
      items.push(isFr ? 'N° Licence / Agrément' : 'License / Registration No.');
    }
    if (selectedPreset.securityClearance) {
      items.push(isFr ? 'Habilitation sécurité' : 'Security Clearance');
    }
    if (selectedPreset.drivingLicense) {
      items.push(isFr ? 'Permis de conduire' : 'Driving / CDL Class');
    }
    if (selectedPreset.customPersonalFields && selectedPreset.customPersonalFields.length > 0) {
      for (const cf of selectedPreset.customPersonalFields) {
        items.push(cf.label);
      }
    }
    if (selectedPreset.certifications.length > 0) {
      items.push(
        isFr
          ? `${selectedPreset.certifications.length} certifications`
          : `${selectedPreset.certifications.length} certifications`
      );
    }
    if (selectedPreset.extraSection) {
      items.push(selectedPreset.extraSection.title);
    }
    if (selectedPreset.references && selectedPreset.references.length > 0) {
      items.push(isFr ? 'Références' : 'References');
    }
    return items;
  }, [selectedPreset, isFr]);

  const getCategoryLabel = (id: ProfessionCategoryId) => {
    const found = PROFESSION_CATEGORIES.find((c) => c.id === id);
    return found ? (isFr ? found.labelFr : found.labelEn) : id;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Modèles de CV par métier' : 'Profession CV Templates'}
      className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[88dvh] bg-white rounded-xl border border-blue-100 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="shrink-0 bg-[#232326] text-white px-4 sm:px-5 py-3.5 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-semibold tracking-tight text-white">
                {isFr
                  ? `${ALL_PROFESSION_TEMPLATES.length} Modèles de CV par Métier`
                  : `${ALL_PROFESSION_TEMPLATES.length} Profession-Specific CV Templates`}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isFr
                  ? 'Police, médecins, infirmiers, avocats, ingénieurs, pilotes, artisans… avec licences, habilitations et rubriques requises.'
                  : 'Police, doctors, nurses, lawyers, engineers, pilots, trades & more—pre-built with job licenses, clearances, and required sections.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isFr ? 'Fermer' : 'Close'}
              className="sm:hidden w-8 h-8 rounded-md border border-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isFr
                    ? 'Rechercher : police, médecin, pilote...'
                    : 'Search job: police, doctor, nurse, pilot...'
                }
                className="w-full bg-[#17171A] border border-zinc-700 rounded-md pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={isFr ? 'Effacer la recherche' : 'Clear search'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={isFr ? 'Fermer' : 'Close'}
              className="hidden sm:flex w-8 h-8 rounded-md border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="shrink-0 bg-[#F8F8F6] border-b border-zinc-200 px-3 sm:px-5 py-2 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeCategory === 'all'
                ? 'bg-zinc-900 text-white'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
            }`}
          >
            {isFr ? `Tous (${categoryCounts.all})` : `All (${categoryCounts.all})`}
          </button>
          {PROFESSION_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                {isFr ? cat.labelFr : cat.labelEn} ({categoryCounts[cat.id]})
              </button>
            );
          })}
        </div>

        {/* Mobile Browse / Live Preview Switcher */}
        <div className="lg:hidden shrink-0 grid grid-cols-2 border-b border-zinc-200 bg-white text-xs font-medium">
          <button
            type="button"
            onClick={() => setMobilePane('list')}
            className={`py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              mobilePane === 'list'
                ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                : 'border-transparent text-zinc-600'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>
              {isFr
                ? `Métiers (${filteredTemplates.length})`
                : `Browse (${filteredTemplates.length})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors truncate ${
              mobilePane === 'preview'
                ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                : 'border-transparent text-zinc-600'
            }`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isFr ? selectedPreset.nameFr : selectedPreset.name}
            </span>
          </button>
        </div>

        {/* Main Split Content: Left Catalog List + Right Full Live CV Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[400px_1fr]">
          {/* Left Pane: Searchable Profession List */}
          <div
            className={`${
              mobilePane === 'list' ? 'flex' : 'hidden lg:flex'
            } flex-col min-h-0 border-r border-zinc-200 bg-white`}
          >
            <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
              {filteredTemplates.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-medium text-zinc-800">
                    {isFr
                      ? 'Aucun métier trouvé pour cette recherche.'
                      : 'No profession templates matched your search.'}
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    {isFr
                      ? 'Essayez un mot-clé plus large ou importez votre propre modèle.'
                      : 'Try a broader keyword or upload your own CV template to extract.'}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                      }}
                      className="px-3 py-1.5 rounded-md border border-zinc-300 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      {isFr
                        ? `Afficher les ${ALL_PROFESSION_TEMPLATES.length} modèles`
                        : `Show all ${ALL_PROFESSION_TEMPLATES.length} templates`}
                    </button>
                    {onOpenTemplateExtractor && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenTemplateExtractor();
                        }}
                        className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
                      >
                        {isFr ? 'Extraire un modèle' : 'Extract template'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                filteredTemplates.map((preset) => {
                  const isSelected = preset.id === selectedPreset.id;
                  const layoutName =
                    TEMPLATE_CATALOG.find((t) => t.id === preset.layout)?.name || preset.layout;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(preset.id);
                        setMobilePane('preview');
                      }}
                      className={`w-full px-3.5 py-3 text-left flex items-start gap-3 transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70 border-l-2 border-l-blue-600'
                          : 'hover:bg-zinc-50 border-l-2 border-l-transparent'
                      }`}
                    >
                      <ProfessionMiniPreview
                        layout={preset.layout}
                        accent={preset.accent}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-900 truncate">
                            {isFr ? preset.nameFr : preset.name}
                          </span>
                          <span className="text-[10.5px] text-zinc-400 shrink-0 whitespace-nowrap">
                            {layoutName}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5 truncate">
                          {getCategoryLabel(preset.category)}
                        </div>
                        <p className="text-[11px] text-zinc-600 mt-1 line-clamp-2 leading-snug">
                          {isFr ? preset.requirementsSummaryFr : preset.requirementsSummary}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {onOpenTemplateExtractor && (
              <div className="shrink-0 border-t border-zinc-200 bg-[#FAF9F7] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-600 truncate">
                  {isFr
                    ? 'Vous avez déjà un modèle en PDF ou image ?'
                    : 'Have your own CV layout image or PDF?'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTemplateExtractor();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Extraire' : 'Extract it'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Pane: Full Live CV Specimen + Requirements Breakdown + Action Footer */}
          <div
            className={`${
              mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
            } flex-col min-h-0 bg-[#EFEEE9]`}
          >
            {/* Requirements Summary Header */}
            <div className="shrink-0 bg-white border-b border-zinc-200 px-4 sm:px-5 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-zinc-950 truncate">
                    {isFr ? selectedPreset.nameFr : selectedPreset.name}
                  </h3>
                  <p className="text-xs text-zinc-500 truncate mt-0.5">
                    {selectedPreset.roleTitle}
                  </p>
                </div>
                <span className="text-[11px] text-zinc-500 whitespace-nowrap">
                  {getCategoryLabel(selectedPreset.category)} ·{' '}
                  {TEMPLATE_CATALOG.find((t) => t.id === selectedPreset.layout)?.name}
                </span>
              </div>

              <div className="mt-2 pt-2 border-t border-zinc-100 text-[11px] text-zinc-600 leading-relaxed">
                <span className="font-semibold text-zinc-800 mr-1.5">
                  {isFr ? 'Exigences incluses :' : 'Included requirements:'}
                </span>
                <span>{includedFieldLabels.join(' · ')}</span>
              </div>
            </div>

            {/* Live Scaled CV Paper Stage */}
            <div className="flex-1 min-h-0 overflow-auto preview-drafting-mat p-4 sm:p-6 flex justify-center">
              <div className="w-[302px] sm:w-[445px] xl:w-[492px] min-h-[427px] sm:min-h-[629px] xl:min-h-[696px] shrink-0">
                <div className="origin-top-left scale-[0.38] sm:scale-[0.56] xl:scale-[0.62] shadow-[0_16px_40px_-12px_rgba(24,24,27,0.22)] ring-1 ring-zinc-900/10 bg-white inline-block pointer-events-none select-none">
                  <CVDocumentPreview doc={previewDoc} locale={locale} />
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="shrink-0 bg-white border-t border-zinc-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
              <p className="text-[11px] text-zinc-500 hidden sm:block">
                {isFr
                  ? 'Chaque champ, licence, certification et rubrique reste 100 % modifiable.'
                  : 'Every personal detail, license, certification, and section is 100% editable.'}
              </p>

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                {hasActiveDocument && onApplyStyleAndRequirements && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyStyleAndRequirements(selectedPreset);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-zinc-300 bg-white hover:border-zinc-500 text-zinc-800 text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>
                      {isFr
                        ? 'Appliquer style & rubriques au CV actuel'
                        : 'Apply layout & required fields to current CV'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onCreateFromProfession(selectedPreset);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>
                    {isFr ? 'Créer mon CV avec ce modèle' : 'Use this job template'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
