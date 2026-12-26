import React, { useState } from 'react';
import { STRINGS } from '../data/i18n';
import {
  ACCENT_TOKENS,
  BACKGROUND_PATTERNS,
  FONT_FAMILY_OPTIONS,
  FONT_PAIRINGS,
  FONT_SIZE_CLASSES,
  getDefaultSectionLabel,
  getFullName,
  LINE_HEIGHT_META,
  PAGE_MARGIN_CLASSES,
  PARAGRAPH_GAP_CLASSES,
  SECTION_GAP_CLASSES,
} from '../data/presets';
import {
  CVDocument,
  CVPhotoShape,
  CVSectionKey,
  ExtractedTemplateConfig,
  UILocale,
} from '../types/cv';
import { ExtractedTemplateRenderer } from './ExtractedTemplateRenderer';
import { CVQrCodeBadge } from './CVQrCodeBadge';

interface CVDocumentPreviewProps {
  doc: CVDocument;
  locale?: UILocale;
  extractedTemplates?: ExtractedTemplateConfig[];
  blankMode?: boolean;
  interactive?: boolean;
  activeSection?: 'personal' | CVSectionKey | null;
  onSelectSection?: (section: 'personal' | CVSectionKey) => void;
  showPageBreakLine?: boolean;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function PortraitBlock({
  url,
  fullName,
  shape,
  sizeClass,
  darkSurface = false,
}: {
  url: string;
  fullName: string;
  shape: CVPhotoShape;
  sizeClass: string;
  darkSurface?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (shape === 'hidden' || !url) return null;

  const radiusClass =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'rounded'
      ? 'rounded-lg'
      : 'rounded-none';

  const borderClass = darkSurface ? 'border-white/25' : 'border-zinc-200/80';

  if (failed) {
    return (
      <div
        className={`${sizeClass} ${radiusClass} ${
          darkSurface ? 'bg-white/15 text-white' : 'bg-zinc-100 text-zinc-500'
        } border ${borderClass} flex items-center justify-center shrink-0 font-serif text-lg font-medium select-none`}
        aria-label={fullName}
      >
        {getInitials(fullName)}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={fullName || 'Portrait'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${radiusClass} object-cover object-top shrink-0 border-2 ${borderClass}`}
    />
  );
}

function formatDateRange(
  start: string,
  end: string,
  current?: boolean,
  presentWord = 'Present'
): string {
  const right = current ? presentWord : end;
  return [start, right].filter(Boolean).join(' – ');
}

function getPersonalMetaEntries(
  doc: CVDocument,
  locale: UILocale
): { label?: string; value: string }[] {
  const p = doc.personal;
  const s = STRINGS[locale];
  const list: { label?: string; value: string }[] = [];

  const addressParts = [
    p.address,
    [p.postalCode, p.city].filter(Boolean).join(' '),
  ].filter(Boolean);
  if (addressParts.length > 0) list.push({ value: addressParts.join(', ') });
  if (p.email.trim()) list.push({ value: p.email.trim() });
  if (p.phone.trim()) list.push({ value: p.phone.trim() });

  for (const key of p.enabledOptionalFields) {
    const val = p[key]?.trim();
    if (!val) continue;
    if (key === 'website' || key === 'linkedin') {
      list.push({ value: val });
    } else {
      list.push({ label: s.optionalPersonalFields[key], value: val });
    }
  }

  for (const cf of p.customFields) {
    if (cf.value.trim()) {
      list.push({ label: cf.label.trim() || undefined, value: cf.value.trim() });
    }
  }

  return list;
}

function sectionHasContent(doc: CVDocument, key: CVSectionKey): boolean {
  switch (key) {
    case 'summary':
      return doc.summary.trim().length > 0;
    case 'education':
      return doc.education.length > 0;
    case 'experience':
      return doc.experience.length > 0;
    case 'internships':
      return doc.internships.length > 0;
    case 'skills':
      return doc.skills.some((sk) => sk.name.trim());
    case 'languages':
      return doc.languages.some((l) => l.name.trim());
    case 'interests':
      return doc.interests.some((i) => i.trim());
    case 'qualities':
      return doc.qualities.some((q) => q.trim());
    case 'courses':
      return doc.courses.length > 0;
    case 'extracurricular':
      return doc.extracurricular.length > 0;
    case 'certifications':
      return doc.certifications.length > 0;
    case 'achievements':
      return doc.achievements.length > 0;
    case 'references':
      return doc.references.length > 0;
    case 'signature':
      return Boolean(
        doc.signature.city.trim() ||
          doc.signature.date.trim() ||
          doc.signature.typedName.trim() ||
          doc.signature.drawnDataUrl ||
          doc.signature.uploadedDataUrl
      );
    case 'footer':
      return false;
    default: {
      const sec = doc.customSections.find((c) => c.id === key);
      return Boolean(sec && sec.items.length > 0);
    }
  }
}

export const CVDocumentPreview: React.FC<CVDocumentPreviewProps> = ({
  doc,
  locale = 'en',
  extractedTemplates = [],
  blankMode = false,
  interactive = false,
  activeSection,
  onSelectSection,
  showPageBreakLine = false,
}) => {
  const customTemplate = doc.templateId.startsWith('extracted_')
    ? extractedTemplates.find((t) => t.id === doc.templateId)
    : undefined;

  if (customTemplate) {
    return (
      <ExtractedTemplateRenderer
        doc={doc}
        template={customTemplate}
        locale={locale}
        blankMode={blankMode}
        interactive={interactive}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        showPageBreakLine={showPageBreakLine}
      />
    );
  }

  const s = STRINGS[locale];
  const accent = ACCENT_TOKENS[doc.design.accent] || ACCENT_TOKENS.cobalt;
  const fonts = FONT_PAIRINGS[doc.design.font] || FONT_PAIRINGS.swiss;

  // Granular live styling settings from the preview bottom toolbar
  const fontFamilyClass =
    FONT_FAMILY_OPTIONS.find((f) => f.id === doc.design.fontFamily)?.cssClass ||
    fonts.bodyClass;
  const headingFontClass = doc.design.fontFamily ? fontFamilyClass : fonts.headingClass;
  const sizeTokens = FONT_SIZE_CLASSES[doc.design.fontSize || 'md'];
  const lineHeightClass = LINE_HEIGHT_META[doc.design.lineHeight || 'normal'].cssClass;
  const bodyTextClass = `${sizeTokens.body} ${lineHeightClass}`;
  const headingTextClass = sizeTokens.heading;
  const titleTextClass = sizeTokens.title;
  const itemGapClass = PARAGRAPH_GAP_CLASSES[doc.design.paragraphGap || 'md'];
  const sectionGapClass = SECTION_GAP_CLASSES[doc.design.sectionGap || 'md'];
  const marginTokens = PAGE_MARGIN_CLASSES[doc.design.pageMargin || 'md'];
  const columnLayout = doc.design.columnLayout || 'left';
  const patternClass =
    BACKGROUND_PATTERNS.find((p) => p.id === (doc.design.backgroundPattern || 'none'))
      ?.cssClass || 'cv-pattern-none';

  const paperClass = doc.design.paperSize === 'letter' ? 'paper-letter' : 'paper-a4';
  const pageBreakTopClass =
    doc.design.paperSize === 'letter' ? 'top-[1056px]' : 'top-[1123px]';

  const fullName = getFullName(doc);
  const headlinePrimary =
    doc.personal.useRoleAsTitle && doc.personal.role.trim()
      ? doc.personal.role.trim()
      : fullName || doc.title || s.untitledCv;
  const headlineSecondary =
    doc.personal.useRoleAsTitle && doc.personal.role.trim()
      ? fullName
      : doc.personal.role.trim();

  const metaEntries = getPersonalMetaEntries(doc, locale);
  const visibleSections = doc.activeSections.filter((k) => sectionHasContent(doc, k));
  const showFooter =
    doc.activeSections.includes('footer') && doc.footerText.trim().length > 0;
  const isBlankDocument =
    visibleSections.length === 0 &&
    !fullName &&
    !doc.personal.role.trim() &&
    metaEntries.length === 0;

  const renderEmptyNotice = () =>
    isBlankDocument ? (
      <div className="no-print my-auto py-16 text-center max-w-sm mx-auto">
        <p className="text-sm font-medium text-zinc-500">
          {locale === 'fr'
            ? 'Votre CV se met à jour en direct'
            : 'Your CV updates live as you write'}
        </p>
        <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
          {locale === 'fr'
            ? 'Ajoutez vos informations personnelles, vos expériences ou importez un document existant pour voir la mise en page ici.'
            : 'Add your personal details, experience, or import an existing document to see your formatted page take shape here.'}
        </p>
      </div>
    ) : null;

  const sectionWrapperClass = (sec: 'personal' | CVSectionKey, darkSurface = false) => {
    if (!interactive) return '';
    const isActive = activeSection === sec;
    if (darkSurface) {
      return `rounded-md -mx-2 px-2 py-1 transition-colors duration-150 cursor-pointer ${
        isActive ? 'ring-1 ring-white/50 bg-white/10' : 'hover:bg-white/[0.06]'
      }`;
    }
    return `rounded-md -mx-2 px-2 py-1 transition-colors duration-150 cursor-pointer ${
      isActive ? 'ring-1 ring-blue-600/40 bg-blue-50/30' : 'hover:bg-zinc-900/[0.025]'
    }`;
  };

  const handleClick = (sec: 'personal' | CVSectionKey) => {
    if (interactive && onSelectSection) onSelectSection(sec);
  };

  const renderSectionBody = (
    key: CVSectionKey,
    variant: 'default' | 'technical' | 'sidebar' | 'dark-sidebar'
  ) => {
    const isDark = variant === 'dark-sidebar';
    const isSidebar = variant === 'sidebar' || isDark;
    const primaryText = isDark ? 'text-white' : 'text-zinc-900';
    const bodyColor = isDark ? 'text-white/95' : 'text-zinc-700';
    const mutedColor = isDark ? 'text-white/80' : 'text-zinc-500';
    const companyAccent = isDark ? 'text-white/95' : accent.subtleTextClass;

    if (key === 'summary') {
      return (
        <p className={`${bodyColor} ${bodyTextClass} whitespace-pre-line`}>
          {doc.summary}
        </p>
      );
    }

    if (key === 'experience' || key === 'internships') {
      const items = doc[key];
      return (
        <div className={itemGapClass}>
          {items.map((exp) => {
            const range = formatDateRange(
              exp.startDate,
              exp.endDate,
              exp.current,
              s.present
            );
            if (variant === 'technical') {
              return (
                <div key={exp.id} className="cv-entry grid grid-cols-[126px_1fr] gap-4">
                  <div className={`text-[11px] text-zinc-500 pt-0.5 ${fonts.metaClass}`}>
                    <div>{range}</div>
                    {exp.location && (
                      <div className="text-zinc-400 mt-0.5">{exp.location}</div>
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <h4 className="font-semibold text-zinc-900 text-[13px]">{exp.role}</h4>
                      {exp.company && (
                        <span className={`text-[12.5px] font-medium ${accent.subtleTextClass}`}>
                          {exp.company}
                        </span>
                      )}
                    </div>
                    {exp.description && exp.description.trim() && (
                      <p className={`mt-1.5 text-zinc-700 ${bodyTextClass} whitespace-pre-line`}>
                        {exp.description}
                      </p>
                    )}
                    {exp.highlights.filter((b) => b.trim()).length > 0 && (
                      <ul className={`mt-1.5 space-y-1 text-zinc-700 ${bodyTextClass}`}>
                        {exp.highlights
                          .filter((b) => b.trim())
                          .map((bullet, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="text-zinc-400 select-none">–</span>
                              <span>{bullet}</span>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div key={exp.id} className="cv-entry">
                <div className="flex items-baseline justify-between gap-4">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <h4 className={`font-semibold ${primaryText} text-[13.5px]`}>{exp.role}</h4>
                    {exp.company && (
                      <>
                        <span className={mutedColor} aria-hidden="true">·</span>
                        <span className={`font-medium text-[13px] ${companyAccent}`}>
                          {exp.company}
                        </span>
                      </>
                    )}
                  </div>
                  {range && (
                    <span
                      className={`text-[11.5px] ${mutedColor} whitespace-nowrap shrink-0 ${fonts.metaClass}`}
                    >
                      {range}
                    </span>
                  )}
                </div>
                {exp.location && (
                  <div className={`text-[11.5px] ${mutedColor} mt-0.5`}>{exp.location}</div>
                )}
                {exp.description && exp.description.trim() && (
                  <p className={`mt-1.5 ${bodyColor} ${bodyTextClass} whitespace-pre-line`}>
                    {exp.description}
                  </p>
                )}
                {exp.highlights.filter((b) => b.trim()).length > 0 && (
                  <ul className={`mt-1.5 space-y-1 ${bodyColor} ${bodyTextClass}`}>
                    {exp.highlights
                      .filter((b) => b.trim())
                      .map((bullet, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className={`${mutedColor} select-none`}>•</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (key === 'education') {
      return (
        <div className={itemGapClass}>
          {doc.education.map((edu) => {
            const range = formatDateRange(
              edu.startDate,
              edu.endDate,
              edu.current,
              s.present
            );
            if (variant === 'technical') {
              return (
                <div key={edu.id} className="cv-entry grid grid-cols-[126px_1fr] gap-4">
                  <div className={`text-[11px] text-zinc-500 pt-0.5 ${fonts.metaClass}`}>
                    <div>{range}</div>
                    {edu.location && (
                      <div className="text-zinc-400 mt-0.5">{edu.location}</div>
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold text-zinc-900 text-[13px]">{edu.degree}</h4>
                    <div className="text-[12px] text-zinc-600">
                      {[edu.institution, edu.honors].filter(Boolean).join(' · ')}
                    </div>
                    {edu.notes && (
                      <p className={`mt-1 text-zinc-600 ${bodyTextClass}`}>{edu.notes}</p>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div key={edu.id} className="cv-entry">
                <div className="flex items-baseline justify-between gap-4">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <h4 className={`font-semibold ${primaryText} text-[13px]`}>{edu.degree}</h4>
                    {edu.institution && (
                      <>
                        <span className={mutedColor} aria-hidden="true">·</span>
                        <span className={`text-[12.5px] ${bodyColor}`}>{edu.institution}</span>
                      </>
                    )}
                  </div>
                  {range && (
                    <span
                      className={`text-[11.5px] ${mutedColor} whitespace-nowrap shrink-0 ${fonts.metaClass}`}
                    >
                      {range}
                    </span>
                  )}
                </div>
                {(edu.location || edu.honors) && (
                  <div className={`text-[11.5px] ${mutedColor} mt-0.5`}>
                    {[edu.location, edu.honors].filter(Boolean).join(' · ')}
                  </div>
                )}
                {edu.notes && (
                  <p className={`mt-1 ${bodyColor} ${bodyTextClass}`}>{edu.notes}</p>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (key === 'skills') {
      const list = doc.skills.filter((sk) => sk.name.trim());
      if (isSidebar) {
        return (
          <div className="space-y-2">
            {list.map((sk) => (
              <div
                key={sk.id}
                className="flex items-baseline justify-between gap-2 text-[12px] leading-[1.45] tracking-[0.01em]"
              >
                <span className={`${isDark ? 'font-normal' : 'font-medium'} ${primaryText}`}>
                  {sk.name}
                </span>
                {sk.level && (
                  <span className={`${mutedColor} text-[11px] font-normal shrink-0`}>
                    {sk.level}
                  </span>
                )}
              </div>
            ))}
          </div>
        );
      }

      return (
        <div className={`grid grid-cols-2 gap-x-6 gap-y-1.5 ${bodyTextClass}`}>
          {list.map((sk) => (
            <div key={sk.id} className="flex items-baseline justify-between gap-2">
              <span className={`font-medium ${primaryText}`}>{sk.name}</span>
              {sk.level && <span className={`${mutedColor} text-[11px]`}>{sk.level}</span>}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'languages') {
      const list = doc.languages.filter((l) => l.name.trim());
      if (isSidebar) {
        return (
          <div className="space-y-2">
            {list.map((lang) => (
              <div
                key={lang.id}
                className="flex items-baseline justify-between gap-2 text-[12px] leading-[1.45] tracking-[0.01em]"
              >
                <span className={`${isDark ? 'font-normal' : 'font-medium'} ${primaryText}`}>
                  {lang.name}
                </span>
                <span className={`${mutedColor} text-[11px] font-normal shrink-0`}>
                  {lang.level}
                </span>
              </div>
            ))}
          </div>
        );
      }

      return (
        <div className={`flex flex-wrap gap-x-5 gap-y-1 ${bodyTextClass} ${bodyColor}`}>
          {list.map((lang) => (
            <div key={lang.id}>
              <span className={`font-medium ${primaryText}`}>{lang.name}</span>
              {lang.level && <span className={mutedColor}> — {lang.level}</span>}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'interests' || key === 'qualities') {
      const list = doc[key].filter((item) => item.trim());
      return (
        <div
          className={`${bodyColor} ${
            isSidebar ? 'text-[11.5px] leading-[1.6]' : bodyTextClass
          }`}
        >
          {list.join(' · ')}
        </div>
      );
    }

    if (
      key === 'courses' ||
      key === 'extracurricular' ||
      key === 'certifications' ||
      key === 'achievements'
    ) {
      const items = doc[key];
      return (
        <div className={itemGapClass}>
          {items.map((item) => (
            <div key={item.id} className="cv-entry">
              <div className="flex items-baseline justify-between gap-4">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h4 className={`font-semibold ${primaryText} text-[13px]`}>{item.title}</h4>
                  {item.subtitle && (
                    <>
                      <span className={mutedColor} aria-hidden="true">·</span>
                      <span className={`text-[12px] ${bodyColor}`}>{item.subtitle}</span>
                    </>
                  )}
                </div>
                {item.date && (
                  <span className={`text-[11.5px] ${mutedColor} shrink-0 ${fonts.metaClass}`}>
                    {item.date}
                  </span>
                )}
              </div>
              {item.description && (
                <p className={`mt-1 ${bodyColor} ${bodyTextClass}`}>{item.description}</p>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'references') {
      return (
        <div className={isSidebar ? 'space-y-2.5' : 'grid grid-cols-1 sm:grid-cols-2 gap-3.5'}>
          {doc.references.map((ref) => (
            <div key={ref.id} className="cv-entry">
              <div className={`font-semibold ${primaryText} text-[12.5px]`}>{ref.name}</div>
              {ref.organization && (
                <div className={`text-[11.5px] ${bodyColor}`}>{ref.organization}</div>
              )}
              <div className={`text-[11px] ${mutedColor} mt-0.5 ${fonts.metaClass}`}>
                {[ref.email, ref.phone].filter(Boolean).join(' · ')}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (key === 'signature') {
      const sigInkClass =
        doc.signature.inkColor === 'cobalt'
          ? 'text-blue-700'
          : doc.signature.inkColor === 'crimson'
          ? 'text-red-600'
          : primaryText;
      const sigFontClass =
        doc.signature.fontStyle === 'script'
          ? 'sig-font-script text-2xl'
          : doc.signature.fontStyle === 'editorial'
          ? 'sig-font-editorial text-lg uppercase'
          : 'sig-font-serif text-xl';

      return (
        <div className="cv-entry pt-1 flex flex-col items-start gap-2">
          {(doc.signature.city || doc.signature.date) && (
            <div className={`text-[11.5px] ${mutedColor} ${fonts.metaClass}`}>
              {[doc.signature.city, doc.signature.date].filter(Boolean).join(', ')}
            </div>
          )}
          {doc.signature.uploadedDataUrl ? (
            <img
              src={doc.signature.uploadedDataUrl}
              alt="Signature"
              className="h-12 object-contain"
            />
          ) : doc.signature.drawnDataUrl ? (
            <img
              src={doc.signature.drawnDataUrl}
              alt="Signature"
              className="h-12 object-contain"
            />
          ) : null}
          {doc.signature.typedName && (
            <div className={`${sigFontClass} ${sigInkClass}`}>
              {doc.signature.typedName}
            </div>
          )}
        </div>
      );
    }

    if (key.startsWith('custom_')) {
      const sec = doc.customSections.find((c) => c.id === key);
      if (!sec) return null;
      return (
        <div className={itemGapClass}>
          {sec.items.map((item) => (
            <div key={item.id} className="cv-entry">
              <div className="flex items-baseline justify-between gap-4">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h4 className={`font-semibold ${primaryText} text-[13px]`}>{item.title}</h4>
                  {item.subtitle && (
                    <>
                      <span className={mutedColor} aria-hidden="true">·</span>
                      <span className={`text-[12px] ${bodyColor}`}>{item.subtitle}</span>
                    </>
                  )}
                </div>
                {item.date && (
                  <span className={`text-[11.5px] ${mutedColor} shrink-0 ${fonts.metaClass}`}>
                    {item.date}
                  </span>
                )}
              </div>
              {item.description && (
                <p className={`mt-1 ${bodyColor} ${bodyTextClass}`}>{item.description}</p>
              )}
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const renderPageGuide = () =>
    showPageBreakLine && doc.design.showPageGuide ? (
      <div
        className={`no-print pointer-events-none absolute left-0 right-0 ${pageBreakTopClass} border-t border-dashed border-zinc-300 flex justify-end pr-3`}
      >
        <span className="text-[10px] font-mono text-zinc-400 bg-white px-1.5 -mt-2">
          Page 1
        </span>
      </div>
    ) : null;

  const sidebarKeys: CVSectionKey[] = [
    'skills',
    'languages',
    'interests',
    'qualities',
    'certifications',
  ];
  const leftSections = visibleSections.filter((k) => sidebarKeys.includes(k));
  const rightSections = visibleSections.filter((k) => !sidebarKeys.includes(k));

  // TEMPLATE 1: CIRCULAIRE (Signature curved accent cap & arc footer on sidebar)
  if (doc.templateId === 'circulaire') {
    const sidebarEl = (
      <aside
        className={`${accent.tintBgClass} ${
          columnLayout === 'right' ? 'border-l' : 'border-r'
        } border-zinc-200/70 flex flex-col justify-between overflow-hidden`}
      >
        <div>
          {/* Curved Top Dome Cap */}
          <div
            className={`${accent.solidBgClass} text-white text-center pt-5 pb-7 px-4 rounded-b-[50%] -mx-3 mb-5`}
          >
            <div className="text-[11.5px] font-semibold tracking-wide">
              Curriculum vitae
            </div>
          </div>

          <div className="px-6 pb-8 flex flex-col gap-6">
            <div
              onClick={() => handleClick('personal')}
              className={sectionWrapperClass('personal')}
            >
              {doc.design.photoShape !== 'hidden' && doc.personal.photoUrl && (
                <div className="flex justify-center mb-5">
                  <PortraitBlock
                    url={doc.personal.photoUrl}
                    fullName={fullName}
                    shape={doc.design.photoShape}
                    sizeClass="w-24 h-24"
                  />
                </div>
              )}

              {metaEntries.length > 0 && (
                <div className="space-y-1.5">
                  <div
                    className={`text-[11.5px] font-semibold ${accent.textClass} pb-1 mb-2 border-b border-zinc-300/70 ${headingFontClass}`}
                  >
                    {s.personalInfo}
                  </div>
                  <div className="space-y-1.5 text-[11.5px] text-zinc-700 break-words">
                    {metaEntries.map((entry, idx) => (
                      <div key={idx}>
                        {entry.label && (
                          <span className="text-zinc-400 text-[10px] block">
                            {entry.label}
                          </span>
                        )}
                        <span>{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {doc.personal.qrCodeUrl?.trim() && (
                <div className="mt-4 pt-3 border-t border-zinc-300/60">
                  <CVQrCodeBadge
                    url={doc.personal.qrCodeUrl}
                    label={doc.personal.qrCodeLabel}
                  />
                </div>
              )}
            </div>

            {leftSections.map((key) => (
              <section
                key={key}
                onClick={() => handleClick(key)}
                className={sectionWrapperClass(key)}
              >
                <h3
                  className={`cv-section-heading text-[11.5px] font-semibold ${accent.textClass} pb-1 mb-2.5 border-b border-zinc-300/70 ${headingFontClass}`}
                >
                  {getDefaultSectionLabel(key, locale, doc)}
                </h3>
                {renderSectionBody(key, 'sidebar')}
              </section>
            ))}
          </div>
        </div>

        {/* Matching Curved Bottom Accent Arc */}
        <div className="h-7 overflow-hidden relative mt-4">
          <div
            className={`${accent.solidBgClass} h-14 rounded-t-[50%] -mx-5 translate-y-4`}
          />
        </div>
      </aside>
    );

    const mainEl = (
      <div className={`${marginTokens.mainCol} flex flex-col ${patternClass}`}>
        <header
          onClick={() => handleClick('personal')}
          className={`pb-5 mb-5 border-b border-zinc-200 ${sectionWrapperClass('personal')}`}
        >
          <h1
            className={`${headingFontClass} ${titleTextClass} leading-[1.12] font-semibold tracking-tight ${accent.textClass}`}
          >
            {headlinePrimary}
          </h1>
          {headlineSecondary && (
            <p className="mt-1.5 text-[14.5px] font-medium text-zinc-600">
              {headlineSecondary}
            </p>
          )}
        </header>

        <div className={`${sectionGapClass} flex-1 flex flex-col`}>
          {renderEmptyNotice()}
          {rightSections.map((key) => (
            <section
              key={key}
              onClick={() => handleClick(key)}
              className={sectionWrapperClass(key)}
            >
              <h3
                className={`cv-section-heading ${headingTextClass} font-semibold ${accent.textClass} pb-1 mb-2.5 border-b border-zinc-200 ${headingFontClass}`}
              >
                {getDefaultSectionLabel(key, locale, doc)}
              </h3>
              {renderSectionBody(key, 'default')}
            </section>
          ))}
        </div>

        {showFooter && (
          <footer
            onClick={() => handleClick('footer')}
            className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center"
          >
            {doc.footerText}
          </footer>
        )}
      </div>
    );

    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontFamilyClass} flex flex-col`}
      >
        <div
          className={`grid flex-1 ${
            columnLayout === 'right' ? 'grid-cols-[1fr_244px]' : 'grid-cols-[244px_1fr]'
          }`}
        >
          {columnLayout === 'right' ? (
            <>
              {mainEl}
              {sidebarEl}
            </>
          ) : (
            <>
              {sidebarEl}
              {mainEl}
            </>
          )}
        </div>
        {renderPageGuide()}
      </article>
    );
  }

  // TEMPLATE 2: ÉLÉGANT (Dark Charcoal Rail + Soft Accent Name Banner)
  if (doc.templateId === 'elegant') {
    const sidebarEl = (
      <aside className="bg-[#23262E] text-white px-6 py-9 flex flex-col gap-6">
        <div
          onClick={() => handleClick('personal')}
          className={sectionWrapperClass('personal', true)}
        >
          {doc.design.photoShape !== 'hidden' && doc.personal.photoUrl && (
            <div className="flex justify-center mb-5">
              <PortraitBlock
                url={doc.personal.photoUrl}
                fullName={fullName}
                shape={doc.design.photoShape}
                sizeClass="w-24 h-24"
                darkSurface
              />
            </div>
          )}
          {metaEntries.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold tracking-wide text-white/90 pb-1.5 mb-2 border-b border-white/15">
                {s.personalInfo}
              </div>
              <div className="space-y-1.5 text-[11.5px] text-white/80 break-words">
                {metaEntries.map((entry, idx) => (
                  <div key={idx}>
                    {entry.label && (
                      <span className="text-white/50 text-[10px] block">
                        {entry.label}
                      </span>
                    )}
                    <span>{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {doc.personal.qrCodeUrl?.trim() && (
            <div className="mt-4 pt-3 border-t border-white/15">
              <CVQrCodeBadge
                url={doc.personal.qrCodeUrl}
                label={doc.personal.qrCodeLabel}
                darkSurface
              />
            </div>
          )}
        </div>

        {leftSections.map((key) => (
          <section
            key={key}
            onClick={() => handleClick(key)}
            className={sectionWrapperClass(key, true)}
          >
            <h3
              className={`cv-section-heading text-[11.5px] font-semibold tracking-wide text-white pb-1.5 mb-2.5 border-b border-white/15 ${headingFontClass}`}
            >
              {getDefaultSectionLabel(key, locale, doc)}
            </h3>
            {renderSectionBody(key, 'dark-sidebar')}
          </section>
        ))}
      </aside>
    );

    const mainEl = (
      <div className={`flex flex-col ${patternClass}`}>
        <header
          onClick={() => handleClick('personal')}
          className={`${accent.softBannerBgClass} px-9 py-7 border-b border-zinc-200/80 ${sectionWrapperClass('personal')}`}
        >
          <h1
            className={`${headingFontClass} ${titleTextClass} leading-[1.1] font-semibold tracking-tight ${accent.textClass}`}
          >
            {headlinePrimary}
          </h1>
          {headlineSecondary && (
            <p className="mt-1.5 text-[14px] font-medium text-zinc-700">
              {headlineSecondary}
            </p>
          )}
        </header>

        <div className={`${marginTokens.mainCol} ${sectionGapClass} flex-1 flex flex-col`}>
          {renderEmptyNotice()}
          {rightSections.map((key) => (
            <section
              key={key}
              onClick={() => handleClick(key)}
              className={sectionWrapperClass(key)}
            >
              <h3
                className={`cv-section-heading ${headingTextClass} font-semibold ${accent.textClass} pb-1 mb-2.5 border-b border-zinc-200 ${headingFontClass}`}
              >
                {getDefaultSectionLabel(key, locale, doc)}
              </h3>
              {renderSectionBody(key, 'default')}
            </section>
          ))}
        </div>

        {showFooter && (
          <footer
            onClick={() => handleClick('footer')}
            className="mx-9 mb-6 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center"
          >
            {doc.footerText}
          </footer>
        )}
      </div>
    );

    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontFamilyClass} flex flex-col`}
      >
        <div
          className={`grid flex-1 ${
            columnLayout === 'right' ? 'grid-cols-[1fr_242px]' : 'grid-cols-[242px_1fr]'
          }`}
        >
          {columnLayout === 'right' ? (
            <>
              {mainEl}
              {sidebarEl}
            </>
          ) : (
            <>
              {sidebarEl}
              {mainEl}
            </>
          )}
        </div>
        {renderPageGuide()}
      </article>
    );
  }

  // TEMPLATE 3: MODERNE (Full Saturated Accent Rail + White Main Column)
  if (doc.templateId === 'moderne') {
    const sidebarEl = (
      <aside className={`${accent.solidBgClass} text-white px-6 py-9 flex flex-col gap-6`}>
        <div
          onClick={() => handleClick('personal')}
          className={sectionWrapperClass('personal', true)}
        >
          {doc.design.photoShape !== 'hidden' && doc.personal.photoUrl && (
            <div className="flex justify-center mb-5">
              <PortraitBlock
                url={doc.personal.photoUrl}
                fullName={fullName}
                shape={doc.design.photoShape}
                sizeClass="w-24 h-24"
                darkSurface
              />
            </div>
          )}
          <div className="mb-4">
            <h1
              className={`${headingFontClass} text-[21px] leading-[1.15] font-semibold text-white`}
            >
              {headlinePrimary}
            </h1>
            {headlineSecondary && (
              <p className="mt-1.5 text-[13px] font-normal leading-snug tracking-[0.01em] text-white/90">
                {headlineSecondary}
              </p>
            )}
          </div>
          {metaEntries.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-white/25">
              <div className="space-y-2 text-[12px] font-normal leading-[1.45] tracking-[0.01em] text-white/95 break-words">
                {metaEntries.map((entry, idx) => (
                  <div key={idx}>
                    {entry.label && (
                      <span className="text-white/75 text-[10.5px] font-normal block">
                        {entry.label}
                      </span>
                    )}
                    <span>{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {doc.personal.qrCodeUrl?.trim() && (
            <div className="mt-4 pt-3 border-t border-white/20">
              <CVQrCodeBadge
                url={doc.personal.qrCodeUrl}
                label={doc.personal.qrCodeLabel}
                darkSurface
              />
            </div>
          )}
        </div>

        {leftSections.map((key) => (
          <section
            key={key}
            onClick={() => handleClick(key)}
            className={sectionWrapperClass(key, true)}
          >
            <h3
              className={`cv-section-heading text-[11.5px] font-semibold tracking-wide text-white pb-1.5 mb-2.5 border-b border-white/20 ${headingFontClass}`}
            >
              {getDefaultSectionLabel(key, locale, doc)}
            </h3>
            {renderSectionBody(key, 'dark-sidebar')}
          </section>
        ))}
      </aside>
    );

    const mainEl = (
      <div className={`${marginTokens.mainCol} flex flex-col ${patternClass}`}>
        <div className={`${sectionGapClass} flex-1 flex flex-col`}>
          {renderEmptyNotice()}
          {rightSections.map((key) => (
            <section
              key={key}
              onClick={() => handleClick(key)}
              className={sectionWrapperClass(key)}
            >
              <h3
                className={`cv-section-heading ${headingTextClass} font-semibold ${accent.textClass} pb-1.5 mb-2.5 border-b border-zinc-200 ${headingFontClass}`}
              >
                {getDefaultSectionLabel(key, locale, doc)}
              </h3>
              {renderSectionBody(key, 'default')}
            </section>
          ))}
        </div>

        {showFooter && (
          <footer
            onClick={() => handleClick('footer')}
            className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center"
          >
            {doc.footerText}
          </footer>
        )}
      </div>
    );

    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontFamilyClass} flex flex-col`}
      >
        <div
          className={`grid flex-1 ${
            columnLayout === 'right' ? 'grid-cols-[1fr_248px]' : 'grid-cols-[248px_1fr]'
          }`}
        >
          {columnLayout === 'right' ? (
            <>
              {mainEl}
              {sidebarEl}
            </>
          ) : (
            <>
              {sidebarEl}
              {mainEl}
            </>
          )}
        </div>
        {renderPageGuide()}
      </article>
    );
  }

  // TEMPLATE 4: SWISS ARCHITECTURAL (2-Column Grid with Tinted Sidebar)
  if (doc.templateId === 'swiss') {
    const sidebarEl = (
      <aside
        className={`${accent.tintBgClass} ${
          columnLayout === 'right' ? 'border-l' : 'border-r'
        } border-zinc-200/80 ${marginTokens.sidebar} flex flex-col gap-6`}
      >
        <div
          onClick={() => handleClick('personal')}
          className={sectionWrapperClass('personal')}
        >
          {doc.design.photoShape !== 'hidden' && doc.personal.photoUrl && (
            <div className="mb-5">
              <PortraitBlock
                url={doc.personal.photoUrl}
                fullName={fullName}
                shape={doc.design.photoShape}
                sizeClass="w-24 h-24"
              />
            </div>
          )}
          {metaEntries.length > 0 && (
            <div className="space-y-1.5">
              <div
                className={`text-[11px] font-semibold tracking-wide text-zinc-400 ${fonts.metaClass}`}
              >
                {s.personalInfo}
              </div>
              <div className="space-y-1.5 text-[11.5px] text-zinc-700 break-words">
                {metaEntries.map((entry, idx) => (
                  <div key={idx}>
                    {entry.label && (
                      <span className="text-zinc-400 text-[10.5px] block">
                        {entry.label}
                      </span>
                    )}
                    <span>{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {doc.personal.qrCodeUrl?.trim() && (
            <div className="mt-4 pt-3 border-t border-zinc-300/60">
              <CVQrCodeBadge
                url={doc.personal.qrCodeUrl}
                label={doc.personal.qrCodeLabel}
              />
            </div>
          )}
        </div>

        {leftSections.map((key) => (
          <section
            key={key}
            onClick={() => handleClick(key)}
            className={sectionWrapperClass(key)}
          >
            <h3
              className={`cv-section-heading text-[11.5px] font-semibold tracking-wide ${accent.textClass} pb-1.5 mb-2.5 border-b border-zinc-300/70 ${headingFontClass}`}
            >
              {getDefaultSectionLabel(key, locale, doc)}
            </h3>
            {renderSectionBody(key, 'sidebar')}
          </section>
        ))}
      </aside>
    );

    const mainEl = (
      <div className={`${marginTokens.mainCol} flex flex-col ${patternClass}`}>
        <header
          onClick={() => handleClick('personal')}
          className={`pb-6 mb-6 border-b border-zinc-200 ${sectionWrapperClass('personal')}`}
        >
          <h1
            className={`${headingFontClass} ${titleTextClass} leading-[1.12] font-semibold tracking-tight ${accent.textClass}`}
          >
            {headlinePrimary}
          </h1>
          {headlineSecondary && (
            <p className="mt-1.5 text-[14.5px] font-medium text-zinc-600">
              {headlineSecondary}
            </p>
          )}
        </header>

        <div className={`${sectionGapClass} flex-1 flex flex-col`}>
          {renderEmptyNotice()}
          {rightSections.map((key) => (
            <section
              key={key}
              onClick={() => handleClick(key)}
              className={sectionWrapperClass(key)}
            >
              <h3
                className={`cv-section-heading ${headingTextClass} font-semibold ${accent.textClass} mb-2.5 ${headingFontClass}`}
              >
                {getDefaultSectionLabel(key, locale, doc)}
              </h3>
              {renderSectionBody(key, 'default')}
            </section>
          ))}
        </div>

        {showFooter && (
          <footer
            onClick={() => handleClick('footer')}
            className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center"
          >
            {doc.footerText}
          </footer>
        )}
      </div>
    );

    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontFamilyClass} flex flex-col`}
      >
        <div
          className={`grid flex-1 ${
            columnLayout === 'right' ? 'grid-cols-[1fr_242px]' : 'grid-cols-[242px_1fr]'
          }`}
        >
          {columnLayout === 'right' ? (
            <>
              {mainEl}
              {sidebarEl}
            </>
          ) : (
            <>
              {sidebarEl}
              {mainEl}
            </>
          )}
        </div>
        {renderPageGuide()}
      </article>
    );
  }

  // TEMPLATE 5: EXECUTIVE CLASSIC
  if (doc.templateId === 'executive') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontFamilyClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header
          onClick={() => handleClick('personal')}
          className={`text-center pb-5 mb-6 border-b ${accent.borderClass} ${sectionWrapperClass('personal')}`}
        >
          {doc.design.photoShape !== 'hidden' && doc.personal.photoUrl && (
            <div className="flex justify-center mb-3">
              <PortraitBlock
                url={doc.personal.photoUrl}
                fullName={fullName}
                shape={doc.design.photoShape}
                sizeClass="w-18 h-18"
              />
            </div>
          )}
          <h1
            className={`${headingFontClass} ${titleTextClass} leading-[1.15] font-semibold tracking-tight ${accent.textClass}`}
          >
            {headlinePrimary}
          </h1>
          {headlineSecondary && (
            <p className="mt-1 text-[13.5px] text-zinc-600 font-medium">
              {headlineSecondary}
            </p>
          )}
          {metaEntries.length > 0 && (
            <div
              className={`mt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11.5px] text-zinc-600 ${fonts.metaClass}`}
            >
              {metaEntries.map((entry, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-zinc-300" aria-hidden="true">·</span>}
                  <span>
                    {entry.label ? `${entry.label}: ${entry.value}` : entry.value}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
          {doc.personal.qrCodeUrl?.trim() && (
            <div className="mt-3.5 flex justify-center">
              <CVQrCodeBadge
                url={doc.personal.qrCodeUrl}
                label={doc.personal.qrCodeLabel}
                align="center"
              />
            </div>
          )}
        </header>

        <div className={`${sectionGapClass} flex-1 flex flex-col`}>
          {renderEmptyNotice()}
          {visibleSections.map((key) => (
            <section
              key={key}
              onClick={() => handleClick(key)}
              className={sectionWrapperClass(key)}
            >
              <div className="cv-section-heading flex items-center gap-3 mb-2.5">
                <h3
                  className={`${headingTextClass} font-semibold ${accent.textClass} ${headingFontClass} shrink-0`}
                >
                  {getDefaultSectionLabel(key, locale, doc)}
                </h3>
                <div className="h-px flex-1 bg-zinc-200" />
              </div>
              {renderSectionBody(key, 'default')}
            </section>
          ))}
        </div>

        {showFooter && (
          <footer
            onClick={() => handleClick('footer')}
            className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center"
          >
            {doc.footerText}
          </footer>
        )}

        {renderPageGuide()}
      </article>
    );
  }

  // TEMPLATE 6: MINIMALIST TECHNICAL
  if (doc.templateId === 'technical') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontFamilyClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header
          onClick={() => handleClick('personal')}
          className={`flex items-start justify-between gap-6 pb-5 mb-6 border-b border-zinc-200 ${sectionWrapperClass('personal')}`}
        >
          <div className="min-w-0">
            <h1
              className={`${headingFontClass} ${titleTextClass} leading-[1.1] font-semibold tracking-tight text-zinc-900`}
            >
              {headlinePrimary}
            </h1>
            {headlineSecondary && (
              <p className={`mt-1 text-[13.5px] font-medium ${accent.subtleTextClass}`}>
                {headlineSecondary}
              </p>
            )}
            {metaEntries.length > 0 && (
              <div
                className={`mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500 ${fonts.metaClass}`}
              >
                {metaEntries.map((entry, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span className="text-zinc-300" aria-hidden="true">/</span>}
                    <span>
                      {entry.label ? `${entry.label}: ${entry.value}` : entry.value}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
          {(doc.personal.qrCodeUrl?.trim() ||
            (doc.design.photoShape !== 'hidden' && doc.personal.photoUrl)) && (
            <div className="flex items-start gap-3 shrink-0">
              {doc.personal.qrCodeUrl?.trim() && (
                <CVQrCodeBadge
                  url={doc.personal.qrCodeUrl}
                  label={doc.personal.qrCodeLabel}
                  align="center"
                />
              )}
              {doc.design.photoShape !== 'hidden' && doc.personal.photoUrl && (
                <PortraitBlock
                  url={doc.personal.photoUrl}
                  fullName={fullName}
                  shape={doc.design.photoShape}
                  sizeClass="w-20 h-20"
                />
              )}
            </div>
          )}
        </header>

        <div className={`${sectionGapClass} flex-1 flex flex-col`}>
          {renderEmptyNotice()}
          {visibleSections.map((key) => (
            <section
              key={key}
              onClick={() => handleClick(key)}
              className={sectionWrapperClass(key)}
            >
              <div className="cv-section-heading grid grid-cols-[126px_1fr] gap-4 items-center mb-2">
                <h3
                  className={`text-[11px] font-semibold tracking-wide ${accent.subtleTextClass} ${fonts.metaClass}`}
                >
                  {getDefaultSectionLabel(key, locale, doc)}
                </h3>
                <div className="h-px bg-zinc-200/80" />
              </div>
              {renderSectionBody(key, 'technical')}
            </section>
          ))}
        </div>

        {showFooter && (
          <footer
            onClick={() => handleClick('footer')}
            className="mt-8 pt-3 border-t border-zinc-200 text-[11px] font-mono text-zinc-400 text-center"
          >
            {doc.footerText}
          </footer>
        )}

        {renderPageGuide()}
      </article>
    );
  }

  // TEMPLATE 7: EDITORIAL MONOGRAPH (Default fallback)
  return (
    <article
      className={`relative bg-white text-zinc-900 ${paperClass} ${fontFamilyClass} ${patternClass} ${marginTokens.page} flex flex-col`}
    >
      <header
        onClick={() => handleClick('personal')}
        className={`flex items-start justify-between gap-8 pb-6 mb-6 border-b border-zinc-200 ${sectionWrapperClass('personal')}`}
      >
        <div className="min-w-0 flex-1">
          <h1
            className={`${headingFontClass} ${titleTextClass} leading-[1.1] font-semibold tracking-tight ${accent.textClass}`}
          >
            {headlinePrimary}
          </h1>
          {headlineSecondary && (
            <p className="mt-1.5 text-[14.5px] text-zinc-600">{headlineSecondary}</p>
          )}
          {metaEntries.length > 0 && (
            <div
              className={`mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-zinc-500 ${fonts.metaClass}`}
            >
              {metaEntries.map((entry, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-zinc-300" aria-hidden="true">·</span>}
                  <span>
                    {entry.label ? `${entry.label}: ${entry.value}` : entry.value}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
        {(doc.personal.qrCodeUrl?.trim() ||
          (doc.design.photoShape !== 'hidden' && doc.personal.photoUrl)) && (
          <div className="flex items-start gap-3.5 shrink-0">
            {doc.personal.qrCodeUrl?.trim() && (
              <CVQrCodeBadge
                url={doc.personal.qrCodeUrl}
                label={doc.personal.qrCodeLabel}
                align="center"
              />
            )}
            {doc.design.photoShape !== 'hidden' && doc.personal.photoUrl && (
              <PortraitBlock
                url={doc.personal.photoUrl}
                fullName={fullName}
                shape={doc.design.photoShape}
                sizeClass="w-22 h-22"
              />
            )}
          </div>
        )}
      </header>

      <div className={`${sectionGapClass} flex-1 flex flex-col`}>
        {renderEmptyNotice()}
        {visibleSections.map((key) => (
          <section
            key={key}
            onClick={() => handleClick(key)}
            className={sectionWrapperClass(key)}
          >
            <h3
              className={`cv-section-heading ${headingFontClass} ${headingTextClass} font-semibold ${accent.textClass} pb-1.5 mb-2.5 border-b border-zinc-200/90`}
            >
              {getDefaultSectionLabel(key, locale, doc)}
            </h3>
            {renderSectionBody(key, 'default')}
          </section>
        ))}
      </div>

      {showFooter && (
        <footer
          onClick={() => handleClick('footer')}
          className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center"
        >
          {doc.footerText}
        </footer>
      )}

      {renderPageGuide()}
    </article>
  );
};
