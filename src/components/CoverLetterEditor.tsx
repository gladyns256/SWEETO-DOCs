import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Layers,
  Loader2,
  Lock,
  PenTool,
  Plus,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import { STRINGS } from '../data/i18n';
import {
  COVER_LETTER_TEMPLATES,
  resolveCoverLetterTemplateId,
} from '../data/coverLetterTemplates';
import {
  isCoverLetterTemplateLocked,
  isExtractedTemplateFreeForUser,
  isExtractedTemplateLocked,
} from '../data/templateAccess';
import { CoverLetterDocument, ExtractedTemplateConfig, UILocale } from '../types/cv';
import { CoverLetterMiniPoster } from './CoverLetterMiniPoster';
import { SignatureModal } from './SignatureModal';
import { InlineAIActions } from './InlineAIActions';
import { SectionExplainer } from './SectionExplainer';

interface CoverLetterEditorProps {
  letter: CoverLetterDocument;
  locale: UILocale;
  planTier?: 'free' | 'pro' | 'yearly';
  proUnlocked?: boolean;
  currentUserId?: string;
  ownedTemplateIds?: Set<string>;
  importingLetter?: boolean;
  extractedTemplates?: ExtractedTemplateConfig[];
  onImportLetterFile?: (file: File) => void;
  onOpenTemplateExtractor?: () => void;
  onRequestUnlock?: (templateName?: string) => void;
  onOpenAIDraft?: () => void;
  onOpenAIReview?: (tab: 'review' | 'tailor') => void;
  onNotify?: (msg: string, tone?: 'default' | 'error') => void;
  onChange: (updater: (prev: CoverLetterDocument) => CoverLetterDocument) => void;
}

const SOFT_INPUT =
  'w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-3 py-2 text-sm text-[#0F244D] placeholder:text-slate-400 hover:border-blue-200 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

const FIELD_LABEL = 'block text-xs font-medium text-slate-600 mb-1.5';

const LETTER_STARTERS = {
  en: [
    {
      label: 'Direct application',
      body: 'I am writing to apply for the [Job Title] position at [Company]. With hands-on experience delivering measurable outcomes in fast-moving teams, I am excited about the opportunity to contribute directly to your upcoming goals.\n\nIn my recent work, I led key initiatives from discovery through delivery, partnering closely across functions to improve reliability and user outcomes. I admire [Company]’s craftsmanship and focus, and I would welcome the chance to bring that same rigor to your team.\n\nThank you for your time and consideration. I would be glad to discuss how my background aligns with your needs.',
    },
    {
      label: 'Spontaneous outreach',
      body: 'I have followed [Company]’s work closely and am reaching out to express my interest in joining your team. My background blends strategic execution with strong day-to-day ownership, and I believe I could add immediate value to your roadmap.\n\nI would appreciate a brief conversation to learn more about upcoming roles where my experience could be most helpful.',
    },
  ],
  fr: [
    {
      label: 'Candidature classique',
      body: "Je vous adresse ma candidature pour le poste de [Intitulé du poste] au sein de [Entreprise]. Fort d'une expérience solide sur des projets à fort impact, je souhaite mettre mes compétences au service de vos prochains défis.\n\nAu cours de mes expériences récentes, j'ai piloté des projets de bout en bout en collaboration étroite avec les équipes métiers et techniques, avec des résultats mesurables. Votre approche et la qualité de vos réalisations correspondent pleinement aux valeurs que je défends.\n\nJe reste à votre entière disposition pour un entretien afin d'échanger sur ma motivation et ma contribution potentielle.",
    },
    {
      label: 'Candidature spontanée',
      body: "Suivant avec grand intérêt le développement de [Entreprise], je me permets de vous adresser ma candidature spontanée. Mon parcours m'a permis de développer une forte autonomie ainsi qu'une réelle capacité à faire avancer des projets exigeants.\n\nJe serais ravi d'échanger avec vous sur vos besoins actuels ou à venir.",
    },
  ],
};

export const CoverLetterEditor: React.FC<CoverLetterEditorProps> = ({
  letter,
  locale,
  planTier,
  proUnlocked = false,
  currentUserId,
  ownedTemplateIds,
  importingLetter = false,
  extractedTemplates = [],
  onImportLetterFile,
  onOpenTemplateExtractor,
  onRequestUnlock,
  onOpenAIDraft,
  onOpenAIReview,
  onNotify,
  onChange,
}) => {
  const s = STRINGS[locale];
  const [expanded, setExpanded] = useState<'personal' | 'recipient' | 'content' | null>(
    'personal'
  );
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const prevExpandedRef = useRef<'personal' | 'recipient' | 'content' | null>(expanded);

  useLayoutEffect(() => {
    const prev = prevExpandedRef.current;
    prevExpandedRef.current = expanded;

    if (!expanded || expanded === prev) return;

    const container = scrollContainerRef.current;
    const target = sectionRefs.current[expanded];
    if (!container || !target) return;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    container.scrollTop = Math.max(
      0,
      container.scrollTop + (targetRect.top - containerRect.top) - 16
    );

    const updatedRect = target.getBoundingClientRect();
    if (updatedRect.top < 56 || updatedRect.top > window.innerHeight - 120) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + updatedRect.top - 72),
        behavior: 'auto',
      });
    }
  }, [expanded]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        onChange((prev) => ({
          ...prev,
          personal: { ...prev.personal, photoUrl: dataUrl },
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const starters = LETTER_STARTERS[locale];

  return (
    <div ref={scrollContainerRef} className="bg-white h-full overflow-y-auto [overflow-anchor:none]">
      <div className="max-w-[680px] mx-auto px-5 sm:px-8 pt-5 pb-24 space-y-4">
        {/* Upload Cover Letter to Edit & Extract Template Bar */}
        {(onImportLetterFile || onOpenTemplateExtractor) && (
          <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg border border-blue-100 bg-[#F5F8FF]">
            {onImportLetterFile && (
              <>
                <input
                  id="editor-letter-upload"
                  type="file"
                  accept=".pdf,.docx,.txt,.md,.json,image/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,application/json"
                  disabled={importingLetter}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportLetterFile(f);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
                <label
                  htmlFor="editor-letter-upload"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-blue-200 hover:border-blue-400 text-xs font-semibold text-[#0F244D] cursor-pointer transition-colors ${
                    importingLetter ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {importingLetter ? (
                    <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                  )}
                  <span>
                    {importingLetter
                      ? locale === 'fr'
                        ? 'Lecture...'
                        : 'Reading...'
                      : locale === 'fr'
                      ? 'Importer une lettre'
                      : 'Upload Cover Letter'}
                  </span>
                </label>
              </>
            )}

            {onOpenTemplateExtractor && (
              <button
                type="button"
                onClick={onOpenTemplateExtractor}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-blue-200 hover:bg-blue-50 text-xs font-semibold text-blue-700 transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {locale === 'fr' ? 'Extraire un modèle' : 'Extract Template'}
                </span>
              </button>
            )}

            {onOpenAIDraft && (
              <button
                type="button"
                onClick={onOpenAIDraft}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{locale === 'fr' ? 'Rédiger d’une note' : 'Write from note'}</span>
              </button>
            )}

            {onOpenAIReview && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAIReview('review')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-blue-200 hover:bg-blue-50 text-xs font-medium text-[#0F244D] transition-colors"
                >
                  <ClipboardCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>{locale === 'fr' ? 'Vérifier' : 'Check letter'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAIReview('tailor')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-blue-200 hover:bg-blue-50 text-xs font-medium text-[#0F244D] transition-colors"
                >
                  <Target className="w-3.5 h-3.5 text-blue-600" />
                  <span>{locale === 'fr' ? 'Adapter offre' : 'Match job'}</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Dedicated 20 Cover Letter Templates Picker (+ Shared Community Extracted Templates) */}
        <div className="border border-blue-100 rounded-lg bg-[#F8FAFF] p-3">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold text-[#0F244D]">
              {locale === 'fr'
                ? `Modèle de lettre (${COVER_LETTER_TEMPLATES.length})`
                : `Cover Letter Template (${COVER_LETTER_TEMPLATES.length})`}
            </span>
            <span className="text-[11px] text-slate-500">
              {planTier === 'yearly'
                ? locale === 'fr'
                  ? 'Tous déverrouillés'
                  : 'All unlocked'
                : planTier === 'pro' || proUnlocked
                ? locale === 'fr'
                  ? '10 Pro déverrouillés'
                  : '10 Pro unlocked'
                : locale === 'fr'
                ? '2 gratuits · 18 verrouillés'
                : '2 free · 18 locked'}
            </span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {extractedTemplates
              .filter((t) => t.kind === 'letter')
              .map((tpl) => {
                const selected = letter.templateId === tpl.id;
                const isOwner = isExtractedTemplateFreeForUser(
                  tpl,
                  currentUserId,
                  ownedTemplateIds
                );
                const locked = isExtractedTemplateLocked(
                  tpl,
                  planTier ?? (proUnlocked ? 'pro' : 'free'),
                  currentUserId,
                  ownedTemplateIds
                );
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      if (locked) {
                        onRequestUnlock?.(tpl.name);
                        return;
                      }
                      onChange((prev) => ({
                        ...prev,
                        templateId: tpl.id,
                        design: {
                          ...prev.design,
                          font: tpl.headingFont,
                          density: tpl.density,
                        },
                      }));
                    }}
                    className="flex flex-col items-center gap-1 shrink-0 group"
                  >
                    <div
                      className={`relative w-[68px] h-[94px] rounded border bg-white flex flex-col items-center justify-center p-1.5 text-center transition-all ${
                        selected
                          ? 'ring-2 ring-blue-600 border-blue-600'
                          : locked
                          ? 'border-slate-200 opacity-85 group-hover:border-blue-400'
                          : 'border-blue-200 group-hover:border-blue-400'
                      }`}
                    >
                      {locked && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#0B2351] text-white flex items-center justify-center">
                          <Lock className="w-2.5 h-2.5" />
                        </span>
                      )}
                      <Layers className={`w-4 h-4 mb-1 ${locked ? 'text-slate-400' : 'text-blue-600'}`} />
                      <span className="text-[9px] font-semibold text-[#0F244D] line-clamp-2 leading-tight">
                        {tpl.name}
                      </span>
                      <span className={`text-[8px] mt-0.5 ${locked ? 'text-slate-500' : 'text-blue-600'}`}>
                        {locked
                          ? locale === 'fr'
                            ? 'Verrouillé'
                            : 'Locked'
                          : isOwner
                          ? locale === 'fr'
                            ? 'À vous'
                            : 'Yours'
                          : locale === 'fr'
                          ? 'Libre'
                          : 'Unlocked'}
                      </span>
                    </div>
                    <span
                      className={`text-[10.5px] max-w-[78px] truncate ${
                        selected ? 'font-semibold text-blue-700' : 'text-slate-700'
                      }`}
                    >
                      {tpl.name}
                    </span>
                  </button>
                );
              })}
            {COVER_LETTER_TEMPLATES.map((tpl) => {
              const activeId = resolveCoverLetterTemplateId(letter.templateId);
              const selected = activeId === tpl.id;
              const locked = isCoverLetterTemplateLocked(
                tpl.id,
                planTier ?? (proUnlocked ? 'pro' : 'free')
              );
              const label = locale === 'fr' ? tpl.nameFr : tpl.name;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    if (locked) {
                      onRequestUnlock?.(label);
                      return;
                    }
                    onChange((prev) => ({
                      ...prev,
                      templateId: tpl.id,
                      design: {
                        ...prev.design,
                        fontFamily: tpl.defaultFont,
                      },
                    }));
                  }}
                  className="flex flex-col items-center gap-1 shrink-0 group"
                >
                  <div
                    className={`relative p-0.5 rounded transition-all ${
                      selected
                        ? 'ring-2 ring-blue-600 bg-white'
                        : 'ring-1 ring-transparent group-hover:ring-blue-300'
                    }`}
                  >
                    <div className={locked ? 'opacity-75' : ''}>
                      <CoverLetterMiniPoster id={tpl.id} accentId={letter.design.accent} />
                    </div>
                    {locked && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0.5 bg-zinc-950/20 rounded-xs flex items-center justify-center"
                      >
                        <span className="w-6 h-6 rounded-full bg-zinc-900/90 text-white flex items-center justify-center shadow-sm">
                          <Lock className="w-3 h-3" />
                        </span>
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10.5px] max-w-[84px] truncate inline-flex items-center gap-0.5 ${
                      selected
                        ? 'font-semibold text-blue-700'
                        : locked
                        ? 'text-slate-500'
                        : 'text-slate-700'
                    }`}
                  >
                    {locked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                    <span className="truncate">{label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 1: Personal Information */}
        <section
          ref={(el) => {
            sectionRefs.current['personal'] = el;
          }}
          className="mt-6 pb-6 border-b border-zinc-200"
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setExpanded(expanded === 'personal' ? null : 'personal')}
              className="text-left text-[15px] font-semibold text-zinc-900 hover:text-blue-700 transition-colors"
            >
              {s.personalInfo}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(expanded === 'personal' ? null : 'personal')}
              aria-label={locale === 'fr' ? 'Afficher les informations personnelles' : 'Toggle personal information'}
              className="w-7 h-7 flex items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:text-zinc-900"
            >
              {expanded === 'personal' ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {expanded === 'personal' && (
            <div className="mt-5 space-y-4">
              <SectionExplainer
                sectionKey="letter-personal"
                sectionLabel={s.personalInfo}
                role={letter.personal.role}
                locale={locale}
                onError={(msg) => onNotify?.(msg, 'error')}
              />
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="shrink-0">
                  <span className={FIELD_LABEL}>{s.photo}</span>
                  <input
                    id="letter-photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                  <div className="relative w-[108px] h-[108px] rounded-md bg-[#F3F3F5] overflow-hidden group">
                    {letter.personal.photoUrl ? (
                      <>
                        <img
                          src={letter.personal.photoUrl}
                          alt={locale === 'fr' ? 'Portrait' : 'Profile'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-zinc-900/55 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5">
                          <label
                            htmlFor="letter-photo-upload"
                            className="text-[11px] font-medium text-white hover:underline cursor-pointer"
                          >
                            {s.changePhoto}
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                personal: { ...prev.personal, photoUrl: '' },
                              }))
                            }
                            className="text-[11px] font-medium text-rose-200 hover:underline"
                          >
                            {s.removePhoto}
                          </button>
                        </div>
                      </>
                    ) : (
                      <label
                        htmlFor="letter-photo-upload"
                        className="w-full h-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 cursor-pointer"
                      >
                        <Camera className="w-6 h-6 stroke-[1.6]" />
                      </label>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-3.5 min-w-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={FIELD_LABEL}>{s.firstName}</label>
                      <input
                        type="text"
                        value={letter.personal.firstName}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            personal: { ...prev.personal, firstName: e.target.value },
                          }))
                        }
                        className={SOFT_INPUT}
                      />
                    </div>
                    <div>
                      <label className={FIELD_LABEL}>{s.lastName}</label>
                      <input
                        type="text"
                        value={letter.personal.lastName}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            personal: { ...prev.personal, lastName: e.target.value },
                          }))
                        }
                        className={SOFT_INPUT}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-zinc-600">
                        {s.desiredJobTitle}
                      </label>
                      <label className="inline-flex items-center gap-2 text-[11px] text-zinc-500 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={letter.personal.useRoleAsTitle}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: {
                                ...prev.personal,
                                useRoleAsTitle: e.target.checked,
                              },
                            }))
                          }
                          className="rounded border-zinc-300 text-blue-600"
                        />
                        <span>{s.makeCvTitle}</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={letter.personal.role}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          personal: { ...prev.personal, role: e.target.value },
                        }))
                      }
                      className={SOFT_INPUT}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={FIELD_LABEL}>{s.emailAddress}</label>
                  <input
                    type="email"
                    value={letter.personal.email}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, email: e.target.value },
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{s.phoneNumber}</label>
                  <input
                    type="text"
                    value={letter.personal.phone}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, phone: e.target.value },
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={FIELD_LABEL}>{s.address}</label>
                  <input
                    type="text"
                    value={letter.personal.address}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, address: e.target.value },
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{s.postalCode}</label>
                  <input
                    type="text"
                    value={letter.personal.postalCode}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, postalCode: e.target.value },
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{s.city}</label>
                  <input
                    type="text"
                    value={letter.personal.city}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, city: e.target.value },
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Recipient (Destinataire) */}
        <section
          ref={(el) => {
            sectionRefs.current['recipient'] = el;
          }}
          className="py-5 border-b border-zinc-200"
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setExpanded(expanded === 'recipient' ? null : 'recipient')}
              className="text-left text-[15px] font-semibold text-zinc-800 hover:text-blue-700 transition-colors"
            >
              {s.recipient}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(expanded === 'recipient' ? null : 'recipient')}
              aria-label={locale === 'fr' ? 'Afficher le destinataire' : 'Toggle recipient'}
              className="w-7 h-7 flex items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:text-zinc-900"
            >
              {expanded === 'recipient' ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {expanded === 'recipient' && (
            <div className="mt-4 space-y-3">
              <SectionExplainer
                sectionKey="letter-recipient"
                sectionLabel={locale === 'fr' ? 'Destinataire' : 'Recipient'}
                role={letter.personal.role}
                locale={locale}
                onError={(msg) => onNotify?.(msg, 'error')}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={FIELD_LABEL}>
                  {locale === 'fr' ? 'Entreprise' : 'Company'}
                </label>
                <input
                  type="text"
                  value={letter.recipient.company}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      recipient: { ...prev.recipient, company: e.target.value },
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div>
                <label className={FIELD_LABEL}>
                  {locale === 'fr' ? 'Nom du destinataire' : 'Contact person'}
                </label>
                <input
                  type="text"
                  value={letter.recipient.contactName}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      recipient: { ...prev.recipient, contactName: e.target.value },
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={FIELD_LABEL}>
                  {locale === 'fr' ? 'Poste / Service' : 'Role / Department'}
                </label>
                <input
                  type="text"
                  value={letter.recipient.department}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      recipient: { ...prev.recipient, department: e.target.value },
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={FIELD_LABEL}>{s.address}</label>
                <input
                  type="text"
                  value={letter.recipient.address}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      recipient: { ...prev.recipient, address: e.target.value },
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div>
                <label className={FIELD_LABEL}>{s.postalCode}</label>
                <input
                  type="text"
                  value={letter.recipient.postalCode}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      recipient: { ...prev.recipient, postalCode: e.target.value },
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div>
                <label className={FIELD_LABEL}>{s.city}</label>
                <input
                  type="text"
                  value={letter.recipient.city}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      recipient: { ...prev.recipient, city: e.target.value },
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              </div>
            </div>
          )}
        </section>

        {/* Section 3: Letter Content (Contenu) */}
        <section
          ref={(el) => {
            sectionRefs.current['content'] = el;
          }}
          className="py-5 border-b border-zinc-200"
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setExpanded(expanded === 'content' ? null : 'content')}
              className="text-left text-[15px] font-semibold text-zinc-800 hover:text-blue-700 transition-colors"
            >
              {s.letterContent}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(expanded === 'content' ? null : 'content')}
              aria-label={locale === 'fr' ? 'Afficher le contenu' : 'Toggle content'}
              className="w-7 h-7 flex items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:text-zinc-900"
            >
              {expanded === 'content' ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {expanded === 'content' && (
            <div className="mt-4 space-y-3.5">
              <SectionExplainer
                sectionKey="letter-content"
                sectionLabel={s.letterContent}
                role={letter.personal.role}
                context={`Company: ${letter.recipient.company}\nSubject: ${letter.subject}`}
                locale={locale}
                onError={(msg) => onNotify?.(msg, 'error')}
                onApplySuggestion={(sug) =>
                  onChange((prev) => ({
                    ...prev,
                    body: prev.body.trim() ? `${prev.body.trim()}\n\n${sug}` : sug,
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={FIELD_LABEL}>{s.city}</label>
                  <input
                    type="text"
                    value={letter.city}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-zinc-600">Date</label>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          date: new Date().toISOString().slice(0, 10),
                        }))
                      }
                      className="text-[11px] font-medium text-blue-600 hover:underline"
                    >
                      {locale === 'fr' ? "Aujourd'hui" : 'Today'}
                    </button>
                  </div>
                  <input
                    type="date"
                    value={letter.date}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
              </div>

              <div>
                <label className={FIELD_LABEL}>
                  {locale === 'fr' ? 'Objet' : 'Subject line'}
                </label>
                <input
                  type="text"
                  value={letter.subject}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  placeholder={
                    locale === 'fr'
                      ? 'ex. Candidature au poste de Chef de Projet'
                      : 'e.g. Application for Senior Product Designer'
                  }
                  className={SOFT_INPUT}
                />
              </div>

              <div>
                <label className={FIELD_LABEL}>
                  {locale === 'fr' ? 'Formule d’appel' : 'Greeting'}
                </label>
                <input
                  type="text"
                  value={letter.greeting}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, greeting: e.target.value }))
                  }
                  className={SOFT_INPUT}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-zinc-600">
                    {locale === 'fr' ? 'Corps de la lettre' : 'Letter body'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {starters.map((st) => (
                      <button
                        key={st.label}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            body: st.body
                              .replaceAll(
                                '[Company]',
                                prev.recipient.company || 'your company'
                              )
                              .replaceAll(
                                '[Entreprise]',
                                prev.recipient.company || 'votre entreprise'
                              ),
                          }))
                        }
                        className="px-2 py-0.5 rounded border border-zinc-200 bg-white text-[11px] font-medium text-zinc-600 hover:border-blue-500 hover:text-blue-700 transition-colors"
                      >
                        + {st.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mb-2">
                  <InlineAIActions
                    fieldType="letter"
                    text={letter.body}
                    context={`Sender: ${letter.personal.firstName} ${letter.personal.lastName} (${letter.personal.role})\nCompany: ${letter.recipient.company}\nContact: ${letter.recipient.contactName}\nSubject: ${letter.subject}`}
                    locale={locale}
                    onApply={(nextText) =>
                      onChange((prev) => ({ ...prev, body: nextText }))
                    }
                    onError={(msg) => onNotify?.(msg, 'error')}
                  />
                </div>
                <textarea
                  rows={10}
                  value={letter.body}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, body: e.target.value }))
                  }
                  placeholder={
                    locale === 'fr'
                      ? 'Rédigez votre lettre de motivation...'
                      : 'Write your cover letter paragraphs...'
                  }
                  className={SOFT_INPUT}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={FIELD_LABEL}>
                    {locale === 'fr' ? 'Formule de politesse' : 'Closing'}
                  </label>
                  <input
                    type="text"
                    value={letter.closing}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, closing: e.target.value }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>
                    {locale === 'fr' ? 'Nom signé' : 'Signed by'}
                  </label>
                  <input
                    type="text"
                    value={letter.signatureName}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, signatureName: e.target.value }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-zinc-600">Signature</label>
                  {letter.signatureImage && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({ ...prev, signatureImage: '' }))
                      }
                      className="text-[11px] font-medium text-zinc-500 hover:text-rose-700"
                    >
                      {s.signatureClear}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSignatureModalOpen(true)}
                  className="w-full h-24 rounded-md bg-[#F3F3F5] hover:bg-[#ECECEF] border border-dashed border-zinc-300 flex items-center justify-center px-4 transition-colors"
                >
                  {letter.signatureImage ? (
                    <img
                      src={letter.signatureImage}
                      alt={locale === 'fr' ? 'Signature de la lettre' : 'Cover letter signature'}
                      className="max-h-18 object-contain"
                    />
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                      <PenTool className="w-4 h-4" />
                      <span>
                        {locale === 'fr'
                          ? 'Ajouter une signature (dessiner, taper ou importer)'
                          : 'Add signature (draw, type, or upload)'}
                      </span>
                    </div>
                  )}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {signatureModalOpen && (
        <SignatureModal
          locale={locale}
          signature={{
            city: letter.city,
            date: letter.date,
            mode: letter.signatureImage ? 'draw' : 'type',
            typedName: letter.signatureName,
            drawnDataUrl: letter.signatureImage,
            uploadedDataUrl: '',
            inkColor: 'ink',
            fontStyle: 'script',
          }}
          onClose={() => setSignatureModalOpen(false)}
          onConfirm={(nextSig) => {
            const img =
              nextSig.mode === 'upload'
                ? nextSig.uploadedDataUrl || ''
                : nextSig.mode === 'draw'
                ? nextSig.drawnDataUrl || ''
                : '';
            onChange((prev) => ({
              ...prev,
              signatureName: nextSig.typedName || prev.signatureName,
              signatureImage: img,
            }));
            setSignatureModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
