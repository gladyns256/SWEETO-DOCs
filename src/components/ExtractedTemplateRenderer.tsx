import React, { useState } from 'react';
import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { STRINGS } from '../data/i18n';
import {
  DENSITY_SCALE,
  FONT_PAIRINGS,
  getDefaultSectionLabel,
  getFullName,
} from '../data/presets';
import { EXTRACTED_SURFACES, SurfaceStyle } from '../data/templateSurfaces';
import {
  CVDocument,
  CVPhotoShape,
  CVSectionKey,
  ExtractedTemplateConfig,
  UILocale,
} from '../types/cv';
import { CVQrCodeBadge } from './CVQrCodeBadge';

interface ExtractedTemplateRendererProps {
  doc: CVDocument;
  template: ExtractedTemplateConfig;
  locale: UILocale;
  blankMode?: boolean;
  interactive?: boolean;
  activeSection?: 'personal' | CVSectionKey | null;
  onSelectSection?: (section: 'personal' | CVSectionKey) => void;
  showPageBreakLine?: boolean;
}

function PortraitSlot({
  url,
  fullName,
  shape,
  blankMode,
  surface,
  sizeClass,
}: {
  url: string;
  fullName: string;
  shape: CVPhotoShape;
  blankMode: boolean;
  surface: SurfaceStyle;
  sizeClass: string;
}) {
  const [failed, setFailed] = useState(false);
  if (shape === 'hidden') return null;

  const radius =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'rounded'
      ? 'rounded-lg'
      : 'rounded-none';

  if (blankMode || !url || failed) {
    return (
      <div
        className={`${sizeClass} ${radius} border border-dashed ${surface.borderClass} ${surface.placeholderSubClass} shrink-0`}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      src={url}
      alt={fullName || 'Portrait'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${radius} object-cover object-top shrink-0 border ${surface.borderClass}`}
    />
  );
}

function BlankBlock({
  surface,
  lines = 3,
}: {
  surface: SurfaceStyle;
  lines?: number;
}) {
  return (
    <div className="space-y-2 py-1" aria-hidden="true">
      <div className={`h-2.5 w-2/5 rounded-xs ${surface.placeholderBarClass}`} />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={`h-2 rounded-xs ${surface.placeholderSubClass} ${
            idx === lines - 1 ? 'w-3/4' : 'w-full'
          }`}
        />
      ))}
    </div>
  );
}

interface PersonalLine {
  kind: 'address' | 'email' | 'phone' | 'website' | 'meta';
  label?: string;
  value: string;
}

function getPersonalLines(doc: CVDocument, locale: UILocale): PersonalLine[] {
  const p = doc.personal;
  const s = STRINGS[locale];
  const out: PersonalLine[] = [];
  if (p.phone.trim()) out.push({ kind: 'phone', value: p.phone.trim() });
  if (p.website.trim()) out.push({ kind: 'website', value: p.website.trim() });
  if (p.email.trim()) out.push({ kind: 'email', value: p.email.trim() });
  const addr = [p.address, [p.postalCode, p.city].filter(Boolean).join(' ')].filter(Boolean);
  if (addr.length > 0) out.push({ kind: 'address', value: addr.join(', ') });

  for (const key of p.enabledOptionalFields) {
    if (key === 'website') continue; // Already included above with globe icon
    const val = p[key]?.trim();
    if (!val) continue;
    if (key === 'linkedin') {
      out.push({ kind: 'website', value: val });
    } else {
      out.push({ kind: 'meta', label: s.optionalPersonalFields[key], value: val });
    }
  }
  for (const cf of p.customFields) {
    if (cf.value.trim()) {
      out.push({ kind: 'meta', label: cf.label.trim() || undefined, value: cf.value.trim() });
    }
  }
  return out;
}

function hasSectionData(doc: CVDocument, key: CVSectionKey): boolean {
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
          doc.signature.drawnDataUrl
      );
    case 'footer':
      return false;
    default: {
      const sec = doc.customSections.find((c) => c.id === key);
      return Boolean(sec && sec.items.length > 0);
    }
  }
}

export const ExtractedTemplateRenderer: React.FC<ExtractedTemplateRendererProps> = ({
  doc,
  template,
  locale,
  blankMode = false,
  interactive = false,
  activeSection,
  onSelectSection,
  showPageBreakLine = false,
}) => {
  const s = STRINGS[locale];
  const headerSurf = EXTRACTED_SURFACES[template.headerSurface] || EXTRACTED_SURFACES.white;
  const sidebarSurf = EXTRACTED_SURFACES[template.sidebarSurface] || EXTRACTED_SURFACES.offwhite;
  const accentSurf = EXTRACTED_SURFACES[template.accentSurface] || EXTRACTED_SURFACES.charcoal;
  const mainSurf = EXTRACTED_SURFACES.white;

  const fonts = FONT_PAIRINGS[template.headingFont] || FONT_PAIRINGS.swiss;
  const density = DENSITY_SCALE[template.density || doc.design.density];
  const paperClass = doc.design.paperSize === 'letter' ? 'paper-letter' : 'paper-a4';
  const pageBreakTopClass = doc.design.paperSize === 'letter' ? 'top-[1056px]' : 'top-[1123px]';

  const fullName = getFullName(doc);
  const headlinePrimary =
    doc.personal.useRoleAsTitle && doc.personal.role.trim()
      ? doc.personal.role.trim()
      : fullName || doc.title || s.untitledCv;
  const headlineSecondary =
    doc.personal.useRoleAsTitle && doc.personal.role.trim()
      ? fullName
      : doc.personal.role.trim();
  const contacts = getPersonalLines(doc, locale);
  const showFooter =
    !blankMode && doc.activeSections.includes('footer') && doc.footerText.trim().length > 0;

  const sidebarWidthClass =
    template.sidebarWidth === 'narrow'
      ? 'grid-cols-[215px_1fr]'
      : template.sidebarWidth === 'wide'
      ? 'grid-cols-[276px_1fr]'
      : 'grid-cols-[244px_1fr]';

  const rightSidebarWidthClass =
    template.sidebarWidth === 'narrow'
      ? 'grid-cols-[1fr_215px]'
      : template.sidebarWidth === 'wide'
      ? 'grid-cols-[1fr_276px]'
      : 'grid-cols-[1fr_244px]';

  const activeList = blankMode
    ? (['summary', 'experience', 'education', 'skills', 'languages', 'interests'] as CVSectionKey[])
    : doc.activeSections.filter((k) => hasSectionData(doc, k));

  const sidebarOrder: CVSectionKey[] =
    template.sidebarSections.length > 0
      ? template.sidebarSections
      : ['skills', 'languages', 'interests', 'qualities', 'certifications'];
  const sidebarSet = new Set<CVSectionKey>(sidebarOrder);

  const sidebarSections = activeList
    .filter((k) => sidebarSet.has(k))
    .sort((a, b) => sidebarOrder.indexOf(a) - sidebarOrder.indexOf(b));
  const mainSections = activeList.filter((k) => !sidebarSet.has(k));

  const wrapClick = (sec: 'personal' | CVSectionKey, isHeaderBlock = false) => {
    if (!interactive || blankMode) return '';
    const isSelected = activeSection === sec;
    if (isHeaderBlock) {
      return `cursor-pointer transition-shadow ${
        isSelected ? 'ring-2 ring-inset ring-blue-400/70' : 'hover:ring-1 hover:ring-inset hover:ring-white/30'
      }`;
    }
    return `rounded-md cursor-pointer transition-shadow ${
      isSelected ? 'ring-1 ring-blue-400/60 ring-offset-2 ring-offset-transparent' : 'hover:ring-1 hover:ring-zinc-400/30'
    }`;
  };

  const renderSectionTitle = (title: string, surf: SurfaceStyle) => {
    const titleColor = surf.isDark ? surf.primaryTextClass : accentSurf.accentTextClass;

    if (blankMode) {
      return (
        <div className={`pb-1.5 mb-2.5 border-b ${surf.borderClass}`}>
          <div className={`h-3 w-28 rounded-xs ${surf.placeholderBarClass}`} />
        </div>
      );
    }

    if (template.sectionStyle === 'tinted-bar') {
      return (
        <h3
          className={`cv-section-heading ${fonts.headingClass} ${density.headingText} font-semibold px-2.5 py-1 rounded-xs mb-2.5 ${
            surf.isDark
              ? 'bg-white/10 text-white'
              : `${accentSurf.tintedBarBgClass} ${accentSurf.accentTextClass}`
          }`}
        >
          {title}
        </h3>
      );
    }

    if (template.sectionStyle === 'uppercase-rule') {
      return (
        <div className="cv-section-heading flex items-center gap-3 mb-2.5">
          <h3
            className={`${fonts.headingClass} text-[11px] font-semibold tracking-wider uppercase shrink-0 ${titleColor}`}
          >
            {title}
          </h3>
          <div className={`h-px flex-1 ${surf.isDark ? 'bg-white/20' : 'bg-zinc-200'}`} />
        </div>
      );
    }

    if (template.sectionStyle === 'minimal') {
      return (
        <h3
          className={`cv-section-heading ${fonts.headingClass} text-[16px] font-bold tracking-tight uppercase mb-2.5 ${titleColor}`}
        >
          {title}
        </h3>
      );
    }

    return (
      <h3
        className={`cv-section-heading ${fonts.headingClass} ${density.headingText} font-semibold pb-1.5 mb-2.5 border-b ${surf.borderClass} ${titleColor}`}
      >
        {title}
      </h3>
    );
  };

  const renderSectionBody = (key: CVSectionKey, surf: SurfaceStyle, isRail: boolean) => {
    if (blankMode) {
      return <BlankBlock surface={surf} lines={isRail ? 2 : 3} />;
    }

    const bodyText = surf.isDark ? surf.secondaryTextClass : 'text-zinc-700';
    const primaryText = surf.isDark ? surf.primaryTextClass : 'text-zinc-900';
    const mutedText = surf.isDark ? surf.mutedTextClass : 'text-zinc-500';
    const subAccent = surf.isDark ? surf.secondaryTextClass : accentSurf.accentTextClass;

    if (key === 'summary') {
      return <p className={`${bodyText} ${density.bodyText} whitespace-pre-line`}>{doc.summary}</p>;
    }

    if (key === 'experience' || key === 'internships') {
      return (
        <div className={density.itemGap}>
          {doc[key].map((exp) => {
            const range = [exp.startDate, exp.current ? s.present : exp.endDate]
              .filter(Boolean)
              .join(' – ');
            return (
              <div key={exp.id} className="cv-entry">
                {template.sectionStyle === 'minimal' ? (
                  <div>
                    <h4 className={`font-bold text-[13px] leading-snug ${primaryText}`}>
                      {exp.role}
                    </h4>
                    {(exp.company || range) && (
                      <div className={`text-[12px] font-medium mt-0.5 ${subAccent}`}>
                        {[exp.company, range].filter(Boolean).join(' | ')}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <h4 className={`font-semibold text-[13px] ${primaryText}`}>{exp.role}</h4>
                      {exp.company && (
                        <span className={`text-[12.5px] font-medium ${subAccent}`}>
                          {exp.company}
                        </span>
                      )}
                    </div>
                    {range && (
                      <span className={`text-[11px] shrink-0 ${mutedText} ${fonts.metaClass}`}>
                        {range}
                      </span>
                    )}
                  </div>
                )}
                {exp.location && <div className={`text-[11px] mt-0.5 ${mutedText}`}>{exp.location}</div>}
                {exp.description && exp.description.trim() && (
                  <p className={`mt-1.5 ${bodyText} ${density.bodyText} whitespace-pre-line`}>
                    {exp.description}
                  </p>
                )}
                {exp.highlights.filter((b) => b.trim()).length > 0 && (
                  <ul className={`mt-1.5 space-y-1 ${bodyText} ${density.bodyText}`}>
                    {exp.highlights
                      .filter((b) => b.trim())
                      .map((b, i) => (
                        <li key={i} className="flex gap-2">
                          <span className={mutedText}>•</span>
                          <span>{b}</span>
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
      if (isRail) {
        return (
          <div className="space-y-3">
            {doc.education.map((edu) => {
              const range = [edu.startDate, edu.current ? s.present : edu.endDate]
                .filter(Boolean)
                .join(' – ');
              return (
                <div key={edu.id} className="cv-entry text-[11.5px] leading-snug">
                  {range && (
                    <div className={`text-[10.5px] ${mutedText} ${fonts.metaClass}`}>{range}</div>
                  )}
                  {edu.institution && (
                    <div className={`font-semibold mt-0.5 ${primaryText}`}>{edu.institution}</div>
                  )}
                  <div className={bodyText}>{edu.degree}</div>
                  {edu.honors && <div className={`text-[10.5px] mt-0.5 ${mutedText}`}>{edu.honors}</div>}
                  {edu.notes && <p className={`mt-0.5 text-[11px] ${bodyText}`}>{edu.notes}</p>}
                </div>
              );
            })}
          </div>
        );
      }

      return (
        <div className={density.itemGap}>
          {doc.education.map((edu) => {
            const range = [edu.startDate, edu.current ? s.present : edu.endDate]
              .filter(Boolean)
              .join(' – ');
            return (
              <div key={edu.id} className="cv-entry">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <h4 className={`font-semibold text-[13px] ${primaryText}`}>{edu.degree}</h4>
                    {edu.institution && (
                      <span className={`text-[12px] ${bodyText}`}>{edu.institution}</span>
                    )}
                  </div>
                  {range && (
                    <span className={`text-[11px] shrink-0 ${mutedText} ${fonts.metaClass}`}>
                      {range}
                    </span>
                  )}
                </div>
                {(edu.location || edu.honors) && (
                  <div className={`text-[11px] mt-0.5 ${mutedText}`}>
                    {[edu.location, edu.honors].filter(Boolean).join(' · ')}
                  </div>
                )}
                {edu.notes && <p className={`mt-1 ${bodyText} ${density.bodyText}`}>{edu.notes}</p>}
              </div>
            );
          })}
        </div>
      );
    }

    if (key === 'skills') {
      const list = doc.skills.filter((sk) => sk.name.trim());
      const getSkillWidthClass = (rawLevel?: string): string => {
        const lower = (rawLevel || '').toLowerCase();
        const pct = parseInt(lower, 10);
        if (Number.isFinite(pct)) {
          if (pct >= 90) return 'w-11/12';
          if (pct >= 75) return 'w-4/5';
          if (pct >= 55) return 'w-3/5';
          if (pct >= 35) return 'w-2/5';
          return 'w-1/4';
        }
        if (/expert|master|native|fluent|100/.test(lower)) return 'w-11/12';
        if (/advanced|proficient|strong|avancé/.test(lower)) return 'w-4/5';
        if (/intermediate|good|medium|intermédiaire/.test(lower)) return 'w-3/5';
        if (/basic|beginner|débutant/.test(lower)) return 'w-2/5';
        return 'w-4/5';
      };

      if (isRail) {
        return (
          <div className="space-y-2.5">
            {list.map((sk) => (
              <div key={sk.id} className="grid grid-cols-[1fr_64px] items-center gap-2 text-[11.5px]">
                <span className={`font-medium truncate ${primaryText}`}>{sk.name}</span>
                <div
                  className={`h-2 w-full rounded-full overflow-hidden ${
                    surf.isDark ? 'bg-white/90' : 'bg-zinc-200'
                  }`}
                >
                  <div
                    className={`h-full rounded-full ${getSkillWidthClass(sk.level)} ${
                      surf.isDark ? 'bg-stone-400' : accentSurf.bgClass
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        );
      }

      return (
        <div className={`grid grid-cols-2 gap-x-5 gap-y-1.5 ${density.bodyText}`}>
          {list.map((sk) => (
            <div key={sk.id} className="flex items-baseline justify-between gap-2 text-[11.5px]">
              <span className={`font-medium ${primaryText}`}>{sk.name}</span>
              {sk.level && <span className={`text-[10.5px] ${mutedText}`}>{sk.level}</span>}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'languages') {
      const list = doc.languages.filter((l) => l.name.trim());
      return (
        <div className={isRail ? 'space-y-1.5' : `flex flex-wrap gap-x-5 gap-y-1 ${density.bodyText}`}>
          {list.map((lang) => (
            <div key={lang.id} className={isRail ? 'flex justify-between text-[11.5px]' : ''}>
              <span className={`font-medium ${primaryText}`}>{lang.name}</span>
              {lang.level && (
                <span className={mutedText}>{isRail ? lang.level : ` — ${lang.level}`}</span>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'interests' || key === 'qualities') {
      return (
        <div className={`${bodyText} ${isRail ? 'text-[11.5px] leading-[1.6]' : density.bodyText}`}>
          {doc[key].filter((x) => x.trim()).join(' · ')}
        </div>
      );
    }

    if (
      key === 'courses' ||
      key === 'extracurricular' ||
      key === 'certifications' ||
      key === 'achievements'
    ) {
      return (
        <div className={density.itemGap}>
          {doc[key].map((item) => (
            <div key={item.id} className="cv-entry">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h4 className={`font-semibold text-[12.5px] ${primaryText}`}>{item.title}</h4>
                  {item.subtitle && <span className={`text-[11.5px] ${mutedText}`}>{item.subtitle}</span>}
                </div>
                {item.date && (
                  <span className={`text-[11px] shrink-0 ${mutedText} ${fonts.metaClass}`}>
                    {item.date}
                  </span>
                )}
              </div>
              {item.description && <p className={`mt-1 ${bodyText} ${density.bodyText}`}>{item.description}</p>}
            </div>
          ))}
        </div>
      );
    }

    if (key === 'references') {
      return (
        <div className={isRail ? 'space-y-2.5' : 'grid grid-cols-2 gap-3.5'}>
          {doc.references.map((ref) => (
            <div key={ref.id} className="cv-entry text-[11.5px]">
              <div className={`font-semibold ${primaryText}`}>{ref.name}</div>
              {ref.organization && <div className={bodyText}>{ref.organization}</div>}
              <div className={`text-[10.5px] ${mutedText}`}>
                {[ref.email, ref.phone].filter(Boolean).join(' · ')}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (key === 'signature') {
      return (
        <div className="cv-entry pt-1 space-y-1.5">
          {(doc.signature.city || doc.signature.date) && (
            <div className={`text-[11px] ${mutedText} ${fonts.metaClass}`}>
              {[doc.signature.city, doc.signature.date].filter(Boolean).join(', ')}
            </div>
          )}
          {doc.signature.drawnDataUrl && (
            <img src={doc.signature.drawnDataUrl} alt="Signature" className="h-12 object-contain" />
          )}
          {doc.signature.typedName && (
            <div className={`font-serif italic text-lg ${primaryText}`}>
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
        <div className={density.itemGap}>
          {sec.items.map((item) => (
            <div key={item.id} className="cv-entry">
              <div className="flex items-baseline justify-between gap-3">
                <h4 className={`font-semibold text-[12.5px] ${primaryText}`}>{item.title}</h4>
                {item.date && <span className={`text-[11px] ${mutedText}`}>{item.date}</span>}
              </div>
              {item.subtitle && <div className={`text-[11.5px] ${mutedText}`}>{item.subtitle}</div>}
              {item.description && <p className={`mt-1 ${bodyText} ${density.bodyText}`}>{item.description}</p>}
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const renderHeaderBlock = (
    surf: SurfaceStyle,
    fullBleedBanner: boolean,
    showPhoto = true,
    showContacts = true
  ) => {
    const centered = template.headerAlign === 'center';
    const padClass = fullBleedBanner ? 'px-10 py-8' : 'pb-6 mb-6 border-b';

    return (
      <header
        onClick={() => interactive && !blankMode && onSelectSection?.('personal')}
        className={`${surf.bgClass} ${padClass} ${!fullBleedBanner ? surf.borderClass : ''} ${wrapClick('personal', fullBleedBanner)}`}
      >
        <div
          className={`flex gap-6 ${
            centered ? 'flex-col items-center text-center' : 'items-center justify-between'
          }`}
        >
          <div className="min-w-0 flex-1">
            {blankMode ? (
              <div className={`space-y-2.5 ${centered ? 'flex flex-col items-center' : ''}`}>
                <div className={`h-6 w-52 rounded-xs ${surf.placeholderBarClass}`} />
                <div className={`h-3.5 w-36 rounded-xs ${surf.placeholderSubClass}`} />
                <div className="flex gap-3 pt-1">
                  <div className={`h-2 w-24 rounded-xs ${surf.placeholderSubClass}`} />
                  <div className={`h-2 w-28 rounded-xs ${surf.placeholderSubClass}`} />
                </div>
              </div>
            ) : (
              <>
                <h1
                  className={`${fonts.headingClass} text-[28px] leading-[1.1] font-semibold tracking-tight ${
                    surf.isDark ? surf.primaryTextClass : accentSurf.accentTextClass
                  }`}
                >
                  {headlinePrimary}
                </h1>
                {headlineSecondary && (
                  <p className={`mt-1.5 text-[14px] font-medium ${surf.secondaryTextClass}`}>
                    {headlineSecondary}
                  </p>
                )}
                {showContacts && contacts.length > 0 && (
                  <div
                    className={`mt-3 flex flex-wrap gap-x-2.5 gap-y-1 text-[11.5px] ${
                      centered ? 'justify-center' : ''
                    } ${surf.mutedTextClass} ${fonts.metaClass}`}
                  >
                    {contacts.map((c, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <span>{c.label ? `${c.label}: ${c.value}` : c.value}</span>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {((showPhoto && template.photoShape !== 'hidden') ||
            (showContacts && !blankMode && doc.personal.qrCodeUrl?.trim())) && (
            <div className="flex items-center gap-3 shrink-0">
              {showContacts && !blankMode && doc.personal.qrCodeUrl?.trim() && (
                <CVQrCodeBadge
                  url={doc.personal.qrCodeUrl}
                  label={doc.personal.qrCodeLabel}
                  darkSurface={surf.isDark}
                  align="center"
                />
              )}
              {showPhoto && template.photoShape !== 'hidden' && (
                <PortraitSlot
                  url={doc.personal.photoUrl}
                  fullName={fullName}
                  shape={template.photoShape}
                  blankMode={blankMode}
                  surface={surf}
                  sizeClass="w-20 h-20"
                />
              )}
            </div>
          )}
        </div>
      </header>
    );
  };

  const renderSidebarRail = (
    includeContact: boolean,
    includePhoto: boolean,
    borderSide: 'right' | 'left'
  ) => (
    <aside
      className={`${sidebarSurf.bgClass} ${
        borderSide === 'right' ? 'border-r' : 'border-l'
      } ${sidebarSurf.borderClass} px-7 py-8 flex flex-col gap-6`}
    >
      {(includeContact || (includePhoto && template.photoShape !== 'hidden')) && (
        <div
          onClick={() => interactive && !blankMode && onSelectSection?.('personal')}
          className={wrapClick('personal')}
        >
          {includePhoto && template.photoShape !== 'hidden' && (
            <div className="mb-5 flex justify-center">
              <div className="rounded-full ring-4 ring-white/95 overflow-hidden">
                <PortraitSlot
                  url={doc.personal.photoUrl}
                  fullName={fullName}
                  shape={template.photoShape}
                  blankMode={blankMode}
                  surface={sidebarSurf}
                  sizeClass="w-32 h-32"
                />
              </div>
            </div>
          )}

          {includeContact &&
            (blankMode ? (
              <BlankBlock surface={sidebarSurf} lines={4} />
            ) : (
              contacts.length > 0 && (
                <div className="space-y-2">
                  {renderSectionTitle(s.personalInfo, sidebarSurf)}
                  <div className={`space-y-2 text-[11.5px] break-words ${sidebarSurf.secondaryTextClass}`}>
                    {contacts.map((c, idx) => {
                      const Icon =
                        c.kind === 'phone'
                          ? Phone
                          : c.kind === 'website'
                          ? Globe
                          : c.kind === 'email'
                          ? Mail
                          : c.kind === 'address'
                          ? MapPin
                          : null;
                      return (
                        <div key={idx} className="flex items-start gap-2.5">
                          {Icon && (
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                sidebarSurf.isDark
                                  ? 'bg-white text-[#5A483A]'
                                  : 'bg-zinc-900 text-white'
                              }`}
                            >
                              <Icon className="w-2.5 h-2.5" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1 leading-snug">
                            {c.label && (
                              <span className={`text-[10px] block ${sidebarSurf.mutedTextClass}`}>
                                {c.label}
                              </span>
                            )}
                            <span>{c.value}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
            ))}

          {includeContact && !blankMode && doc.personal.qrCodeUrl?.trim() && (
            <div className={`mt-4 pt-3 border-t ${sidebarSurf.borderClass}`}>
              <CVQrCodeBadge
                url={doc.personal.qrCodeUrl}
                label={doc.personal.qrCodeLabel}
                darkSurface={sidebarSurf.isDark}
              />
            </div>
          )}
        </div>
      )}

      {sidebarSections.map((key) => (
        <section
          key={key}
          onClick={() => interactive && !blankMode && onSelectSection?.(key)}
          className={wrapClick(key)}
        >
          {renderSectionTitle(getDefaultSectionLabel(key, locale, doc), sidebarSurf)}
          {renderSectionBody(key, sidebarSurf, true)}
        </section>
      ))}
    </aside>
  );

  const renderMainColumn = (
    includeHeader: boolean,
    showHeaderPhoto = true,
    showHeaderContacts = true
  ) => (
    <div className="px-10 py-9 flex flex-col flex-1 bg-white">
      {includeHeader &&
        renderHeaderBlock(headerSurf, false, showHeaderPhoto, showHeaderContacts)}
      <div className={`${density.sectionGap} flex-1`}>
        {mainSections.map((key) => (
          <section
            key={key}
            onClick={() => interactive && !blankMode && onSelectSection?.(key)}
            className={wrapClick(key)}
          >
            {renderSectionTitle(getDefaultSectionLabel(key, locale, doc), mainSurf)}
            {renderSectionBody(key, mainSurf, false)}
          </section>
        ))}
      </div>
      {showFooter && (
        <footer
          onClick={() => interactive && onSelectSection?.('footer')}
          className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center"
        >
          {doc.footerText}
        </footer>
      )}
    </div>
  );

  // LAYOUT 1: TOP BANNER + LEFT SIDEBAR
  if (template.layout === 'top-banner-left-sidebar') {
    const resolvedHeaderSurf =
      template.headerSurface === template.sidebarSurface && template.sidebarSurface === 'espresso'
        ? EXTRACTED_SURFACES.taupe
        : headerSurf;

    return (
      <article className={`relative bg-white text-zinc-900 ${paperClass} ${fonts.bodyClass} flex flex-col`}>
        {/* Top margin band matching modern two-tone sidebar CVs */}
        <div className={`grid ${sidebarWidthClass} h-9 shrink-0`}>
          <div className={sidebarSurf.bgClass} />
          <div className="bg-white" />
        </div>

        <header
          onClick={() => interactive && !blankMode && onSelectSection?.('personal')}
          className={`relative z-10 ${resolvedHeaderSurf.bgClass} grid ${sidebarWidthClass} items-center min-h-[160px] ${wrapClick('personal', true)}`}
        >
          <div className="flex items-center justify-center py-2 px-4">
            {template.photoShape !== 'hidden' && (
              <div
                className={`relative z-10 ${
                  template.photoShape === 'circle'
                    ? 'rounded-full'
                    : template.photoShape === 'rounded'
                    ? 'rounded-lg'
                    : ''
                } ring-[6px] ring-white overflow-hidden -my-8 bg-stone-200`}
              >
                <PortraitSlot
                  url={doc.personal.photoUrl}
                  fullName={fullName}
                  shape={template.photoShape}
                  blankMode={blankMode}
                  surface={resolvedHeaderSurf}
                  sizeClass="w-36 h-36"
                />
              </div>
            )}
          </div>
          <div className="px-9 py-6 min-w-0">
            <h1
              className={`${fonts.headingClass} text-[32px] leading-[1.06] font-bold tracking-tight uppercase ${
                resolvedHeaderSurf.isDark
                  ? resolvedHeaderSurf.primaryTextClass
                  : accentSurf.accentTextClass
              }`}
            >
              {headlinePrimary}
            </h1>
            {headlineSecondary && (
              <p
                className={`mt-2 text-[14px] font-medium tracking-wider uppercase ${resolvedHeaderSurf.secondaryTextClass}`}
              >
                {headlineSecondary}
              </p>
            )}
          </div>
        </header>

        <div className={`grid ${sidebarWidthClass} flex-1`}>
          <aside className={`${sidebarSurf.bgClass} flex flex-col pt-10`}>
            <div className="px-7 pb-6 flex flex-col gap-6">
              {(contacts.length > 0 || Boolean(doc.personal.qrCodeUrl?.trim())) && !blankMode && (
                <div
                  onClick={() => interactive && onSelectSection?.('personal')}
                  className={wrapClick('personal')}
                >
                  {contacts.length > 0 && (
                    <>
                      {renderSectionTitle(s.personalInfo, sidebarSurf)}
                      <div className={`space-y-2 text-[11.5px] break-words ${sidebarSurf.secondaryTextClass}`}>
                        {contacts.map((c, idx) => {
                          const Icon =
                            c.kind === 'phone'
                              ? Phone
                              : c.kind === 'website'
                              ? Globe
                              : c.kind === 'email'
                              ? Mail
                              : c.kind === 'address'
                              ? MapPin
                              : null;
                          return (
                            <div key={idx} className="flex items-start gap-2.5">
                              {Icon && (
                                <span
                                  className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                    sidebarSurf.isDark
                                      ? 'bg-white text-[#5A483A]'
                                      : 'bg-zinc-900 text-white'
                                  }`}
                                >
                                  <Icon className="w-2.5 h-2.5" />
                                </span>
                              )}
                              <div className="min-w-0 flex-1 leading-snug">
                                {c.label && (
                                  <span className={`text-[10px] block ${sidebarSurf.mutedTextClass}`}>
                                    {c.label}
                                  </span>
                                )}
                                <span>{c.value}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                  {doc.personal.qrCodeUrl?.trim() && (
                    <div
                      className={
                        contacts.length > 0
                          ? `mt-4 pt-3 border-t ${sidebarSurf.borderClass}`
                          : ''
                      }
                    >
                      <CVQrCodeBadge
                        url={doc.personal.qrCodeUrl}
                        label={doc.personal.qrCodeLabel}
                        darkSurface={sidebarSurf.isDark}
                      />
                    </div>
                  )}
                </div>
              )}

              {blankMode && <BlankBlock surface={sidebarSurf} lines={4} />}

              {sidebarSections
                .filter((k) => k !== 'education')
                .map((key) => (
                  <section
                    key={key}
                    onClick={() => interactive && !blankMode && onSelectSection?.(key)}
                    className={wrapClick(key)}
                  >
                    {renderSectionTitle(getDefaultSectionLabel(key, locale, doc), sidebarSurf)}
                    {renderSectionBody(key, sidebarSurf, true)}
                  </section>
                ))}
            </div>

            {sidebarSections.includes('education') && (
              <section
                onClick={() => interactive && !blankMode && onSelectSection?.('education')}
                className={`${resolvedHeaderSurf.bgClass} px-7 py-7 flex-1 ${wrapClick('education')}`}
              >
                {renderSectionTitle(
                  getDefaultSectionLabel('education', locale, doc),
                  resolvedHeaderSurf
                )}
                {renderSectionBody('education', resolvedHeaderSurf, true)}
              </section>
            )}
          </aside>
          {renderMainColumn(false)}
        </div>
        {showPageBreakLine && doc.design.showPageGuide && !blankMode && (
          <div className={`no-print pointer-events-none absolute left-0 right-0 ${pageBreakTopClass} border-t border-dashed border-zinc-300 flex justify-end pr-3`}>
            <span className="text-[10px] font-mono text-zinc-400 bg-white px-1.5 -mt-2">Page 1</span>
          </div>
        )}
      </article>
    );
  }

  // LAYOUT 2: LEFT SIDEBAR
  if (template.layout === 'left-sidebar') {
    return (
      <article className={`relative bg-white text-zinc-900 ${paperClass} ${fonts.bodyClass} flex flex-col`}>
        <div className={`grid ${sidebarWidthClass} flex-1`}>
          {renderSidebarRail(true, true, 'right')}
          {renderMainColumn(true, false, false)}
        </div>
        {showPageBreakLine && doc.design.showPageGuide && !blankMode && (
          <div className={`no-print pointer-events-none absolute left-0 right-0 ${pageBreakTopClass} border-t border-dashed border-zinc-300 flex justify-end pr-3`}>
            <span className="text-[10px] font-mono text-zinc-400 bg-white px-1.5 -mt-2">Page 1</span>
          </div>
        )}
      </article>
    );
  }

  // LAYOUT 3: RIGHT SIDEBAR
  if (template.layout === 'right-sidebar') {
    return (
      <article className={`relative bg-white text-zinc-900 ${paperClass} ${fonts.bodyClass} flex flex-col`}>
        <div className={`grid ${rightSidebarWidthClass} flex-1`}>
          {renderMainColumn(true, false, false)}
          {renderSidebarRail(true, true, 'left')}
        </div>
        {showPageBreakLine && doc.design.showPageGuide && !blankMode && (
          <div className={`no-print pointer-events-none absolute left-0 right-0 ${pageBreakTopClass} border-t border-dashed border-zinc-300 flex justify-end pr-3`}>
            <span className="text-[10px] font-mono text-zinc-400 bg-white px-1.5 -mt-2">Page 1</span>
          </div>
        )}
      </article>
    );
  }

  // LAYOUT 4: TOP BANNER + SINGLE COLUMN
  if (template.layout === 'top-banner-single') {
    return (
      <article className={`relative bg-white text-zinc-900 ${paperClass} ${fonts.bodyClass} flex flex-col`}>
        {renderHeaderBlock(headerSurf, true)}
        <div className={`${density.pagePadding} ${density.sectionGap} flex-1`}>
          {activeList.map((key) => (
            <section
              key={key}
              onClick={() => interactive && !blankMode && onSelectSection?.(key)}
              className={wrapClick(key)}
            >
              {renderSectionTitle(getDefaultSectionLabel(key, locale, doc), mainSurf)}
              {renderSectionBody(key, mainSurf, false)}
            </section>
          ))}
          {showFooter && (
            <footer className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center">
              {doc.footerText}
            </footer>
          )}
        </div>
      </article>
    );
  }

  // LAYOUT 5: SINGLE COLUMN
  return (
    <article className={`relative bg-white text-zinc-900 ${paperClass} ${fonts.bodyClass} ${density.pagePadding} flex flex-col`}>
      {renderHeaderBlock(headerSurf, false)}
      <div className={`${density.sectionGap} flex-1`}>
        {activeList.map((key) => (
          <section
            key={key}
            onClick={() => interactive && !blankMode && onSelectSection?.(key)}
            className={wrapClick(key)}
          >
            {renderSectionTitle(getDefaultSectionLabel(key, locale, doc), mainSurf)}
            {renderSectionBody(key, mainSurf, false)}
          </section>
        ))}
      </div>
      {showFooter && (
        <footer className="mt-8 pt-3 border-t border-zinc-200 text-[11px] text-zinc-400 text-center">
          {doc.footerText}
        </footer>
      )}
    </article>
  );
};
