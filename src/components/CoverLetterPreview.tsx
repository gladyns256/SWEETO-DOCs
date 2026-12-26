import React from 'react';
import {
  ACCENT_TOKENS,
  BACKGROUND_PATTERNS,
  FONT_FAMILY_OPTIONS,
  FONT_SIZE_CLASSES,
  LINE_HEIGHT_META,
  PAGE_MARGIN_CLASSES,
} from '../data/presets';
import { resolveCoverLetterTemplateId } from '../data/coverLetterTemplates';
import { EXTRACTED_SURFACES } from '../data/templateSurfaces';
import {
  CoverLetterDocument,
  CoverLetterTemplateId,
  ExtractedTemplateConfig,
  UILocale,
} from '../types/cv';

interface CoverLetterPreviewProps {
  letter: CoverLetterDocument;
  locale: UILocale;
  extractedTemplates?: ExtractedTemplateConfig[];
  blankMode?: boolean;
}

export const CoverLetterPreview: React.FC<CoverLetterPreviewProps> = ({
  letter,
  locale,
  extractedTemplates = [],
  blankMode = false,
}) => {
  const extractedTpl =
    typeof letter.templateId === 'string' && letter.templateId.startsWith('extracted_')
      ? extractedTemplates.find((t) => t.id === letter.templateId)
      : undefined;
  const tpl: CoverLetterTemplateId = resolveCoverLetterTemplateId(letter.templateId);
  const accent = ACCENT_TOKENS[letter.design.accent] || ACCENT_TOKENS.cobalt;
  const fontClass =
    FONT_FAMILY_OPTIONS.find((f) => f.id === letter.design.fontFamily)?.cssClass ||
    'cv-font-jakarta';
  const sizeTokens = FONT_SIZE_CLASSES[letter.design.fontSize || 'md'];
  const lineHeightClass = LINE_HEIGHT_META[letter.design.lineHeight || 'normal'].cssClass;
  const marginTokens = PAGE_MARGIN_CLASSES[letter.design.pageMargin || 'md'];
  const columnLayout = letter.design.columnLayout || 'left';
  const patternClass =
    BACKGROUND_PATTERNS.find(
      (p) => p.id === (letter.design.backgroundPattern || 'none')
    )?.cssClass || 'cv-pattern-none';

  const paperClass = letter.design.paperSize === 'letter' ? 'paper-letter' : 'paper-a4';
  const fullName = `${letter.personal.firstName} ${letter.personal.lastName}`.trim();
  const titleText =
    letter.personal.useRoleAsTitle && letter.personal.role.trim()
      ? letter.personal.role.trim()
      : fullName || letter.title;

  const initials = (
    (letter.personal.firstName?.[0] || '') +
    (letter.personal.lastName?.[0] || '')
  )
    .toUpperCase()
    .trim() || (titleText.slice(0, 2).toUpperCase() || 'CL');

  const senderLines = [
    letter.personal.address,
    [letter.personal.postalCode, letter.personal.city].filter(Boolean).join(' '),
    letter.personal.email,
    letter.personal.phone,
  ].filter(Boolean);

  const recipientLines = [
    letter.recipient.contactName,
    letter.recipient.department,
    letter.recipient.company,
    letter.recipient.address,
    [letter.recipient.postalCode, letter.recipient.city].filter(Boolean).join(' '),
  ].filter(Boolean);

  const dateLine = [letter.city, letter.date].filter(Boolean).join(', ');

  const bodyParagraphs = letter.body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const renderPortrait = (sizeClass: string, isDark: boolean) => {
    if (letter.design.photoShape === 'hidden' || !letter.personal.photoUrl) return null;
    return (
      <img
        src={letter.personal.photoUrl}
        alt={fullName || 'Portrait'}
        referrerPolicy="no-referrer"
        className={`${sizeClass} object-cover object-top border-2 shrink-0 ${
          isDark ? 'border-white/25' : 'border-zinc-200'
        } ${
          letter.design.photoShape === 'circle'
            ? 'rounded-full'
            : letter.design.photoShape === 'rounded'
            ? 'rounded-lg'
            : 'rounded-none'
        }`}
      />
    );
  };

  const renderBodyContent = (options?: {
    hideRecipientRow?: boolean;
    subjectVariant?: 'plain' | 'underline' | 'ribbon' | 'boxed' | 'legal' | 'leftbar';
    dropCap?: boolean;
  }) => {
    const subjectVariant = options?.subjectVariant || 'plain';
    const subjectLabel = locale === 'fr' ? `Objet : ${letter.subject}` : letter.subject;

    if (blankMode) {
      return (
        <div className="space-y-6 mt-6">
          <div className="flex justify-between gap-8">
            <div className="space-y-2 w-44">
              <div className="h-2.5 w-32 rounded-xs bg-slate-200/80" />
              <div className="h-2 w-40 rounded-xs bg-slate-100" />
              <div className="h-2 w-28 rounded-xs bg-slate-100" />
            </div>
            <div className="h-2.5 w-24 rounded-xs bg-slate-200/70" />
          </div>
          <div className="h-3.5 w-3/5 rounded-xs bg-slate-200/85" />
          <div className="space-y-2.5">
            <div className="h-2 w-full rounded-xs bg-slate-100" />
            <div className="h-2 w-11/12 rounded-xs bg-slate-100" />
            <div className="h-2 w-4/5 rounded-xs bg-slate-100" />
          </div>
          <div className="space-y-2.5">
            <div className="h-2 w-full rounded-xs bg-slate-100" />
            <div className="h-2 w-full rounded-xs bg-slate-100" />
            <div className="h-2 w-3/4 rounded-xs bg-slate-100" />
          </div>
          <div className="pt-8 space-y-2">
            <div className="h-2 w-28 rounded-xs bg-slate-200/70" />
            <div className="h-6 w-32 rounded-xs border-b border-slate-300" />
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col">
        {!options?.hideRecipientRow && (
          <div className="flex items-start justify-between gap-6 mb-7">
            <div className="text-[12px] text-zinc-700 leading-relaxed">
              {recipientLines.length > 0 ? (
                recipientLines.map((line, i) => (
                  <div key={i} className={i === 0 ? 'font-semibold text-zinc-900' : ''}>
                    {line}
                  </div>
                ))
              ) : (
                <div className="no-print text-zinc-400 italic text-xs">
                  {locale === 'fr' ? 'Destinataire' : 'Recipient details'}
                </div>
              )}
            </div>
            {dateLine && (
              <div className="text-[11.5px] text-zinc-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                {dateLine}
              </div>
            )}
          </div>
        )}

        {/* Subject */}
        {letter.subject.trim() && (
          <div className="mb-6">
            {subjectVariant === 'ribbon' ? (
              <div
                className={`${accent.tintBgClass} border-l-4 ${accent.borderClass} px-3.5 py-2 rounded-r text-[13px] font-semibold ${accent.textClass}`}
              >
                {subjectLabel}
              </div>
            ) : subjectVariant === 'boxed' ? (
              <div
                className={`border ${accent.borderClass} bg-white px-3.5 py-2 rounded text-[13px] font-semibold ${accent.textClass}`}
              >
                {subjectLabel}
              </div>
            ) : subjectVariant === 'underline' ? (
              <div
                className={`pb-2 border-b ${accent.borderClass} font-semibold text-[13.5px] ${accent.textClass}`}
              >
                {subjectLabel}
              </div>
            ) : subjectVariant === 'legal' ? (
              <div className="font-bold text-[13px] text-zinc-900 underline underline-offset-4 tracking-tight">
                {locale === 'fr' ? `OBJET : ${letter.subject}` : `RE: ${letter.subject}`}
              </div>
            ) : subjectVariant === 'leftbar' ? (
              <div className={`border-l-2 ${accent.borderClass} pl-3 font-semibold text-[13.5px] text-zinc-900`}>
                {subjectLabel}
              </div>
            ) : (
              <div className={`font-semibold text-[13.5px] ${accent.textClass}`}>
                {subjectLabel}
              </div>
            )}
          </div>
        )}

        {/* Greeting */}
        {letter.greeting.trim() && (
          <p className={`${sizeTokens.body} ${lineHeightClass} text-zinc-800 mb-4 font-medium`}>
            {letter.greeting}
          </p>
        )}

        {/* Body */}
        <div className={`space-y-4 ${sizeTokens.body} ${lineHeightClass} text-zinc-700 flex-1`}>
          {bodyParagraphs.length > 0 ? (
            bodyParagraphs.map((para, idx) => (
              <p
                key={idx}
                className={`whitespace-pre-line ${
                  options?.dropCap && idx === 0
                    ? 'first-letter:float-left first-letter:text-4xl first-letter:font-serif first-letter:font-bold first-letter:leading-none first-letter:mr-2.5 first-letter:mt-0.5 first-letter:text-zinc-900'
                    : ''
                }`}
              >
                {para}
              </p>
            ))
          ) : (
            <p className="no-print text-zinc-400 italic text-xs py-6">
              {locale === 'fr'
                ? 'Rédigez le contenu de votre lettre de motivation dans l’éditeur.'
                : 'Write your cover letter paragraphs in the editor to see your formatted page here.'}
            </p>
          )}
        </div>

        {/* Closing & Signature */}
        <div className="mt-8 space-y-3">
          {letter.closing.trim() && (
            <p className={`${sizeTokens.body} ${lineHeightClass} text-zinc-800`}>
              {letter.closing}
            </p>
          )}
          {letter.signatureImage && (
            <img
              src={letter.signatureImage}
              alt="Signature"
              className="h-12 object-contain"
            />
          )}
          {(letter.signatureName || fullName) && (
            <div className="font-semibold text-[13px] text-zinc-900">
              {letter.signatureName || fullName}
            </div>
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // COMMUNITY / USER EXTRACTED COVER LETTER TEMPLATE (extracted_*)
  // =========================================================================
  if (extractedTpl) {
    const headerSurf = EXTRACTED_SURFACES[extractedTpl.headerSurface] || EXTRACTED_SURFACES.navy;
    const sidebarSurf = EXTRACTED_SURFACES[extractedTpl.sidebarSurface] || EXTRACTED_SURFACES.offwhite;
    const accentSurf = EXTRACTED_SURFACES[extractedTpl.accentSurface] || EXTRACTED_SURFACES.cobalt;
    const lLayout = extractedTpl.letterLayout || 'classic-header';
    const headingFontClass =
      extractedTpl.headingFont === 'editorial'
        ? 'font-serif'
        : extractedTpl.headingFont === 'technical'
        ? 'font-mono'
        : 'font-sans';
    const alignCenter = extractedTpl.headerAlign === 'center';
    const isHeaderDark = headerSurf.isDark;
    const isSideDark = sidebarSurf.isDark;

    if (lLayout === 'sidebar-accent') {
      return (
        <article
          className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} grid grid-cols-[200px_1fr] overflow-hidden`}
        >
          <aside className={`${sidebarSurf.bgClass} ${isSideDark ? 'text-white' : 'text-zinc-900'} p-6 flex flex-col gap-5`}>
            {!blankMode ? (
              <>
                {renderPortrait('w-16 h-16', isSideDark)}
                <div>
                  <h1 className={`${headingFontClass} text-lg font-semibold leading-tight`}>
                    {titleText}
                  </h1>
                  {letter.personal.role && !letter.personal.useRoleAsTitle && (
                    <p className={`text-[11px] mt-1 ${isSideDark ? 'text-white/75' : 'text-zinc-500'}`}>
                      {letter.personal.role}
                    </p>
                  )}
                </div>
                {senderLines.length > 0 && (
                  <div className={`space-y-1 text-[10.5px] leading-relaxed ${isSideDark ? 'text-white/80' : 'text-zinc-600'}`}>
                    {senderLines.map((l, i) => (
                      <div key={i} className="break-words">{l}</div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <div className={`w-14 h-14 rounded-full ${isSideDark ? 'bg-white/20' : 'bg-slate-200'}`} />
                <div className={`h-4 w-28 rounded-xs ${isSideDark ? 'bg-white/35' : 'bg-slate-300'}`} />
                <div className={`h-2 w-24 rounded-xs ${isSideDark ? 'bg-white/20' : 'bg-slate-200'}`} />
                <div className="pt-4 space-y-1.5">
                  <div className={`h-1.5 w-32 rounded-xs ${isSideDark ? 'bg-white/20' : 'bg-slate-200'}`} />
                  <div className={`h-1.5 w-28 rounded-xs ${isSideDark ? 'bg-white/20' : 'bg-slate-200'}`} />
                </div>
              </div>
            )}
          </aside>
          <div className={`${marginTokens.page} flex flex-col`}>
            {renderBodyContent({ subjectVariant: 'underline' })}
          </div>
        </article>
      );
    }

    if (lLayout === 'split-banner') {
      return (
        <article className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} flex flex-col`}>
          <header className={`${headerSurf.bgClass} ${isHeaderDark ? 'text-white' : 'text-zinc-900'} px-10 py-8 flex items-center justify-between gap-6`}>
            {!blankMode ? (
              <>
                <div className={alignCenter ? 'mx-auto text-center' : ''}>
                  <h1 className={`${headingFontClass} text-2xl font-semibold tracking-tight`}>
                    {titleText}
                  </h1>
                  {letter.personal.role && !letter.personal.useRoleAsTitle && (
                    <p className={`text-xs mt-1 ${isHeaderDark ? 'text-white/80' : 'text-zinc-600'}`}>
                      {letter.personal.role}
                    </p>
                  )}
                </div>
                {!alignCenter && senderLines.length > 0 && (
                  <div className={`text-right text-[10.5px] space-y-0.5 ${isHeaderDark ? 'text-white/80' : 'text-zinc-600'}`}>
                    {senderLines.map((l, i) => (
                      <div key={i}>{l}</div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className={`w-full flex items-center ${alignCenter ? 'justify-center' : 'justify-between'}`}>
                <div className="space-y-2">
                  <div className={`h-5 w-44 rounded-xs ${isHeaderDark ? 'bg-white/35' : 'bg-slate-300'}`} />
                  <div className={`h-2.5 w-28 rounded-xs ${isHeaderDark ? 'bg-white/20' : 'bg-slate-200'}`} />
                </div>
              </div>
            )}
          </header>
          <div className={`h-1 w-full ${accentSurf.bgClass}`} />
          <div className={`${marginTokens.page} flex-1 flex flex-col`}>
            {renderBodyContent({ subjectVariant: 'leftbar' })}
          </div>
        </article>
      );
    }

    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col ${
          lLayout === 'boxed-frame' ? `border-4 ${accentSurf.borderClass}` : ''
        }`}
      >
        <header
          className={`pb-6 mb-6 border-b-2 ${accentSurf.borderClass} ${
            alignCenter || lLayout === 'minimal-centered' ? 'text-center' : 'flex items-start justify-between gap-6'
          }`}
        >
          {!blankMode ? (
            <>
              <div>
                <h1 className={`${headingFontClass} text-2xl font-semibold tracking-tight ${accentSurf.accentTextClass}`}>
                  {titleText}
                </h1>
                {letter.personal.role && !letter.personal.useRoleAsTitle && (
                  <p className="text-xs text-zinc-500 mt-1">{letter.personal.role}</p>
                )}
              </div>
              {senderLines.length > 0 && (
                <div
                  className={`text-[10.5px] text-zinc-500 space-y-0.5 ${
                    alignCenter || lLayout === 'minimal-centered' ? 'mt-2 flex flex-wrap justify-center gap-x-3' : 'text-right'
                  }`}
                >
                  {senderLines.map((l, i) => (
                    <span key={i} className="block">{l}</span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className={`space-y-2 ${alignCenter || lLayout === 'minimal-centered' ? 'flex flex-col items-center' : ''}`}>
              <div className={`h-5 w-48 rounded-xs ${accentSurf.bgClass} opacity-35`} />
              <div className="h-2.5 w-32 rounded-xs bg-slate-200" />
            </div>
          )}
        </header>
        {renderBodyContent({ subjectVariant: 'underline' })}
      </article>
    );
  }

  // =========================================================================
  // SIDEBAR ARCHETYPES (cl_meridian, cl_monolith, cl_arch, cl_metro, cl_swiss_grid)
  // =========================================================================
  if (
    tpl === 'cl_meridian' ||
    tpl === 'cl_monolith' ||
    tpl === 'cl_arch' ||
    tpl === 'cl_metro' ||
    tpl === 'cl_swiss_grid'
  ) {
    const isDarkRail = tpl === 'cl_monolith' || tpl === 'cl_metro';
    const railBg =
      tpl === 'cl_monolith'
        ? 'bg-[#102347] text-white'
        : tpl === 'cl_metro'
        ? `${accent.solidBgClass} text-white`
        : tpl === 'cl_swiss_grid'
        ? 'bg-[#F8FAFC] text-zinc-800'
        : `${accent.tintBgClass} text-zinc-800`;

    const railEl = (
      <aside
        className={`${railBg} ${
          !isDarkRail
            ? columnLayout === 'right'
              ? 'border-l border-zinc-200/80'
              : 'border-r border-zinc-200/80'
            : ''
        } flex flex-col justify-between overflow-hidden`}
      >
        <div>
          {tpl === 'cl_arch' && (
            <div
              className={`${accent.solidBgClass} text-white text-center pt-5 pb-7 px-3 rounded-b-[50%] -mx-3 mb-4`}
            >
              <div className="text-[11px] font-semibold tracking-wide">
                {locale === 'fr' ? 'Lettre de motivation' : 'Cover Letter'}
              </div>
            </div>
          )}

          <div className="px-6 py-7 space-y-5">
            {tpl !== 'cl_swiss_grid' && (
              <div className="flex justify-center">
                {renderPortrait('w-20 h-20', isDarkRail)}
              </div>
            )}

            <div>
              {tpl === 'cl_swiss_grid' && (
                <div className={`w-7 h-1 ${accent.solidBgClass} mb-3`} />
              )}
              <div
                className={`text-[17px] font-semibold leading-tight ${
                  isDarkRail ? 'text-white' : accent.textClass
                }`}
              >
                {titleText}
              </div>
              {letter.personal.role && !letter.personal.useRoleAsTitle && (
                <div
                  className={`text-xs mt-1 ${
                    isDarkRail ? 'text-white/80' : 'text-zinc-600'
                  }`}
                >
                  {letter.personal.role}
                </div>
              )}
            </div>

            {senderLines.length > 0 && (
              <div
                className={`pt-3.5 border-t ${
                  isDarkRail
                    ? 'border-white/20 text-white/85'
                    : 'border-zinc-300/70 text-zinc-700'
                } space-y-1.5 text-[11.5px] break-words`}
              >
                <div
                  className={`text-[10px] font-semibold uppercase tracking-widest mb-1 ${
                    isDarkRail ? 'text-white/60' : 'text-zinc-400'
                  }`}
                >
                  {locale === 'fr' ? 'Coordonnées' : 'Contact'}
                </div>
                {senderLines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            )}

            {tpl === 'cl_swiss_grid' && (
              <div className="pt-4 border-t border-zinc-200 space-y-4">
                {dateLine && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">
                      Date
                    </div>
                    <div className="text-[11.5px] font-mono tabular-nums text-zinc-700">
                      {dateLine}
                    </div>
                  </div>
                )}
                {recipientLines.length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">
                      {locale === 'fr' ? 'Destinataire' : 'Recipient'}
                    </div>
                    <div className="text-[11.5px] text-zinc-700 leading-relaxed space-y-0.5">
                      {recipientLines.map((line, i) => (
                        <div key={i} className={i === 0 ? 'font-semibold text-zinc-900' : ''}>
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {tpl === 'cl_arch' && (
          <div className="h-7 overflow-hidden relative mt-4">
            <div
              className={`${accent.solidBgClass} h-14 rounded-t-[50%] -mx-5 translate-y-4`}
            />
          </div>
        )}
      </aside>
    );

    const mainEl = (
      <div className={`${marginTokens.mainCol} flex flex-col ${patternClass}`}>
        {renderBodyContent({
          hideRecipientRow: tpl === 'cl_swiss_grid',
          subjectVariant:
            tpl === 'cl_monolith'
              ? 'leftbar'
              : tpl === 'cl_metro'
              ? 'ribbon'
              : tpl === 'cl_swiss_grid'
              ? 'underline'
              : 'plain',
        })}
      </div>
    );

    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} flex flex-col`}
      >
        <div
          className={`grid flex-1 ${
            columnLayout === 'right' ? 'grid-cols-[1fr_236px]' : 'grid-cols-[236px_1fr]'
          }`}
        >
          {columnLayout === 'right' ? (
            <>
              {mainEl}
              {railEl}
            </>
          ) : (
            <>
              {railEl}
              {mainEl}
            </>
          )}
        </div>
      </article>
    );
  }

  // =========================================================================
  // FULL-WIDTH BANNER HEADERS (cl_vanguard, cl_executive_slate, cl_aurora, cl_horizon)
  // =========================================================================
  if (
    tpl === 'cl_vanguard' ||
    tpl === 'cl_executive_slate' ||
    tpl === 'cl_aurora' ||
    tpl === 'cl_horizon'
  ) {
    if (tpl === 'cl_horizon') {
      return (
        <article
          className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} flex flex-col overflow-hidden`}
        >
          <header className="grid grid-cols-[1.35fr_1fr] border-b border-zinc-200">
            <div className={`${accent.solidBgClass} text-white px-10 py-8 flex items-center gap-4`}>
              {renderPortrait('w-14 h-14', true)}
              <div className="min-w-0">
                <h1 className={`${sizeTokens.title} font-semibold tracking-tight leading-tight text-white`}>
                  {titleText}
                </h1>
                {letter.personal.role && !letter.personal.useRoleAsTitle && (
                  <p className="mt-1 text-xs text-white/85">{letter.personal.role}</p>
                )}
              </div>
            </div>
            <div className={`${accent.tintBgClass} px-8 py-8 flex flex-col justify-center text-[11.5px] text-zinc-700 space-y-1`}>
              {senderLines.map((line, i) => (
                <div key={i} className="truncate">{line}</div>
              ))}
            </div>
          </header>
          <div className={`${marginTokens.page} flex-1 flex flex-col`}>
            {renderBodyContent({ subjectVariant: 'leftbar' })}
          </div>
        </article>
      );
    }

    const isDarkHeader = tpl === 'cl_vanguard' || tpl === 'cl_executive_slate';
    const headerBg =
      tpl === 'cl_executive_slate'
        ? 'bg-[#0F244D] text-white'
        : tpl === 'cl_vanguard'
        ? `${accent.solidBgClass} text-white`
        : `${accent.softBannerBgClass} text-zinc-900 border-b ${accent.borderClass}`;

    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} flex flex-col overflow-hidden`}
      >
        <header className={`${headerBg} px-11 py-8`}>
          <div className="flex items-center justify-between gap-6">
            <div className="min-w-0 flex-1">
              <h1
                className={`${sizeTokens.title} font-semibold tracking-tight leading-tight ${
                  isDarkHeader ? 'text-white' : accent.textClass
                }`}
              >
                {titleText}
              </h1>
              {letter.personal.role && !letter.personal.useRoleAsTitle && (
                <p
                  className={`mt-1 text-sm ${
                    isDarkHeader ? 'text-white/80' : 'text-zinc-600'
                  }`}
                >
                  {letter.personal.role}
                </p>
              )}
              {senderLines.length > 0 && (
                <div
                  className={`mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] ${
                    isDarkHeader ? 'text-white/80' : 'text-zinc-600'
                  }`}
                >
                  {senderLines.map((line, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span>{line}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
            {renderPortrait('w-16 h-16', isDarkHeader)}
          </div>
        </header>
        {tpl === 'cl_executive_slate' && (
          <div className={`h-1.5 w-full ${accent.solidBgClass}`} />
        )}
        <div className={`${marginTokens.page} flex-1 flex flex-col`}>
          {renderBodyContent({
            subjectVariant: tpl === 'cl_vanguard' ? 'ribbon' : 'underline',
          })}
        </div>
      </article>
    );
  }

  // =========================================================================
  // SPINE / FRAMED STATIONERY (cl_cobalt_frame, cl_oxford)
  // =========================================================================
  if (tpl === 'cl_cobalt_frame') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} flex overflow-hidden`}
      >
        <div className={`w-2.5 shrink-0 ${accent.solidBgClass}`} />
        <div className={`flex-1 flex flex-col ${marginTokens.page}`}>
          <header className="pb-5 mb-7 border-b border-zinc-200 flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h1 className={`${sizeTokens.title} font-bold tracking-tight ${accent.textClass}`}>
                {titleText}
              </h1>
              {letter.personal.role && !letter.personal.useRoleAsTitle && (
                <p className="mt-1 text-sm text-zinc-600">{letter.personal.role}</p>
              )}
            </div>
            <div className="text-right text-[11.5px] text-zinc-500 space-y-0.5 shrink-0">
              {senderLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </header>
          {renderBodyContent({ subjectVariant: 'ribbon' })}
        </div>
      </article>
    );
  }

  if (tpl === 'cl_oxford') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} p-7 flex flex-col`}
      >
        <div className={`flex-1 border ${accent.borderClass} p-8 sm:p-10 flex flex-col`}>
          <header className="text-center pb-6 mb-7 border-b border-zinc-200">
            <div
              className={`w-10 h-10 mx-auto mb-3 border ${accent.borderClass} ${accent.tintBgClass} ${accent.textClass} font-serif font-bold text-sm flex items-center justify-center tracking-widest`}
            >
              {initials}
            </div>
            <h1 className={`${sizeTokens.title} font-serif font-semibold tracking-tight text-zinc-900`}>
              {titleText}
            </h1>
            {letter.personal.role && !letter.personal.useRoleAsTitle && (
              <p className={`mt-1 text-xs uppercase tracking-[0.18em] ${accent.textClass}`}>
                {letter.personal.role}
              </p>
            )}
            {senderLines.length > 0 && (
              <div className="mt-2.5 flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-500">
                {senderLines.map((line, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span aria-hidden="true">·</span>}
                    <span>{line}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </header>
          {renderBodyContent({ subjectVariant: 'underline' })}
        </div>
      </article>
    );
  }

  // =========================================================================
  // EDITORIAL & SPECIALIZED SINGLE-COLUMN LETTERHEADS
  // (cl_sovereign, cl_diplomat, cl_atelier, cl_minimal_line, cl_chronicle,
  //  cl_veritas, cl_studio_badge, cl_summit, cl_prestige)
  // =========================================================================
  if (tpl === 'cl_sovereign') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} flex flex-col overflow-hidden`}
      >
        <div className={`h-2 w-full ${accent.solidBgClass}`} />
        <div className={`${marginTokens.page} flex-1 flex flex-col`}>
          <header className="pb-5 mb-7 border-b border-zinc-200 flex items-start justify-between gap-6">
            <div className="flex-1 min-w-0">
              <h1 className={`${sizeTokens.title} font-semibold tracking-tight leading-tight ${accent.textClass}`}>
                {titleText}
              </h1>
              {letter.personal.role && !letter.personal.useRoleAsTitle && (
                <p className="mt-1 text-sm text-zinc-600">{letter.personal.role}</p>
              )}
              {senderLines.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-x-2.5 gap-y-1 text-[11.5px] text-zinc-500">
                  {senderLines.map((line, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span>{line}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
            {renderPortrait('w-14 h-14', false)}
          </header>
          {renderBodyContent({ subjectVariant: 'underline' })}
        </div>
      </article>
    );
  }

  if (tpl === 'cl_diplomat') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header className="text-center pb-5 mb-8 border-b-2 border-double border-zinc-300">
          <h1 className={`${sizeTokens.title} font-serif font-semibold tracking-wide text-zinc-900`}>
            {titleText}
          </h1>
          {letter.personal.role && !letter.personal.useRoleAsTitle && (
            <p className={`mt-1 text-xs uppercase tracking-[0.16em] ${accent.textClass} font-medium`}>
              {letter.personal.role}
            </p>
          )}
          {senderLines.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[11.5px] text-zinc-500">
              {senderLines.map((line, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span>{line}</span>
                </React.Fragment>
              ))}
            </div>
          )}
        </header>
        {renderBodyContent({ subjectVariant: 'plain' })}
      </article>
    );
  }

  if (tpl === 'cl_atelier') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header className="grid grid-cols-[1.4fr_1fr] gap-6 items-end pb-6 mb-8 border-b border-zinc-900">
          <div>
            <h1 className="text-[28px] font-serif font-semibold tracking-tight leading-[1.08] text-zinc-900">
              {titleText}
            </h1>
            {letter.personal.role && !letter.personal.useRoleAsTitle && (
              <p className={`mt-2 text-xs font-medium uppercase tracking-[0.15em] ${accent.textClass}`}>
                {letter.personal.role}
              </p>
            )}
          </div>
          <div className={`border-l-2 ${accent.borderClass} pl-4 text-[11.5px] text-zinc-600 space-y-0.5`}>
            {senderLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </header>
        {renderBodyContent({ subjectVariant: 'leftbar' })}
      </article>
    );
  }

  if (tpl === 'cl_chronicle') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header className="border-t-4 border-b border-zinc-900 py-4 mb-8">
          <div className="flex items-baseline justify-between gap-4">
            <h1 className="text-[26px] font-serif font-bold tracking-tight text-zinc-900">
              {titleText}
            </h1>
            {dateLine && (
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 shrink-0">
                {dateLine}
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-zinc-600">
            {letter.personal.role && !letter.personal.useRoleAsTitle && (
              <span className={`font-semibold ${accent.textClass}`}>{letter.personal.role}</span>
            )}
            <span>{senderLines.join(' · ')}</span>
          </div>
        </header>
        {renderBodyContent({ subjectVariant: 'underline', dropCap: true })}
      </article>
    );
  }

  if (tpl === 'cl_veritas') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header className="flex justify-end mb-8">
          <div className="text-right text-[12px] text-zinc-700 leading-relaxed">
            <div className="text-[16px] font-serif font-bold text-zinc-900">{titleText}</div>
            {letter.personal.role && !letter.personal.useRoleAsTitle && (
              <div className="text-zinc-600 mb-1">{letter.personal.role}</div>
            )}
            {senderLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </header>
        {renderBodyContent({ subjectVariant: 'legal' })}
      </article>
    );
  }

  if (tpl === 'cl_studio_badge') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header className="flex items-center gap-4 pb-6 mb-7 border-b border-zinc-200">
          <div
            className={`w-14 h-14 rounded-lg ${accent.solidBgClass} text-white font-bold text-lg tracking-wider flex items-center justify-center shrink-0`}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className={`${sizeTokens.title} font-bold tracking-tight text-zinc-900`}>
              {titleText}
            </h1>
            {letter.personal.role && !letter.personal.useRoleAsTitle && (
              <p className={`text-xs font-medium ${accent.textClass} mt-0.5`}>
                {letter.personal.role}
              </p>
            )}
            {senderLines.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-500">
                {senderLines.map((line, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span aria-hidden="true">·</span>}
                    <span>{line}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </header>
        {renderBodyContent({ subjectVariant: 'ribbon' })}
      </article>
    );
  }

  if (tpl === 'cl_summit') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col`}
      >
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className={`${sizeTokens.title} font-bold tracking-tight text-zinc-900`}>
              {titleText}
            </h1>
            {letter.personal.role && !letter.personal.useRoleAsTitle && (
              <p className={`text-sm font-medium ${accent.textClass} mt-0.5`}>
                {letter.personal.role}
              </p>
            )}
          </div>
          <div className="text-right text-[11px] text-zinc-500 space-y-0.5">
            {senderLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </header>

        {/* Structured Correspondence Brief Card */}
        <div className={`${accent.tintBgClass} border ${accent.borderClass} rounded-md p-4 mb-7 grid grid-cols-[1fr_auto] gap-4 items-start`}>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-1">
              {locale === 'fr' ? 'Destinataire' : 'Prepared For'}
            </div>
            <div className="text-[12px] text-zinc-800 leading-relaxed">
              {recipientLines.length > 0 ? (
                recipientLines.map((line, i) => (
                  <div key={i} className={i === 0 ? 'font-semibold text-zinc-950' : ''}>
                    {line}
                  </div>
                ))
              ) : (
                <span className="italic text-zinc-400">
                  {locale === 'fr' ? 'Destinataire' : 'Recipient details'}
                </span>
              )}
            </div>
          </div>
          {dateLine && (
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-1">
                Date
              </div>
              <div className="text-[11.5px] font-mono tabular-nums text-zinc-700">
                {dateLine}
              </div>
            </div>
          )}
        </div>

        {renderBodyContent({ hideRecipientRow: true, subjectVariant: 'boxed' })}
      </article>
    );
  }

  if (tpl === 'cl_prestige') {
    return (
      <article
        className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col justify-between`}
      >
        <div className="flex-1 flex flex-col">
          <header className="text-center pb-6 mb-8">
            <h1 className="text-[22px] font-serif uppercase tracking-[0.22em] font-semibold text-zinc-900">
              {titleText}
            </h1>
            {letter.personal.role && !letter.personal.useRoleAsTitle && (
              <p className={`mt-2 text-[11px] uppercase tracking-[0.18em] ${accent.textClass}`}>
                {letter.personal.role}
              </p>
            )}
            <div className={`w-16 h-[2px] ${accent.solidBgClass} mx-auto mt-4`} />
          </header>

          {renderBodyContent({ subjectVariant: 'plain' })}
        </div>

        {/* Bottom Prestige Letterhead Contact Footer */}
        {senderLines.length > 0 && (
          <footer className="mt-10 pt-3.5 border-t border-zinc-200 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10.5px] tracking-wide text-zinc-500">
            {senderLines.map((line, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span aria-hidden="true">·</span>}
                <span>{line}</span>
              </React.Fragment>
            ))}
          </footer>
        )}
      </article>
    );
  }

  // cl_minimal_line (Nordic Minimal) & fallback
  return (
    <article
      className={`relative bg-white text-zinc-900 ${paperClass} ${fontClass} ${patternClass} ${marginTokens.page} flex flex-col`}
    >
      <header className="pb-6 mb-8 border-b border-zinc-200">
        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <h1 className="text-[19px] font-semibold uppercase tracking-[0.14em] text-zinc-900">
            {titleText}
          </h1>
          {letter.personal.role && !letter.personal.useRoleAsTitle && (
            <span className="text-xs text-zinc-500">{letter.personal.role}</span>
          )}
        </div>
        {senderLines.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-zinc-400 font-mono">
            {senderLines.map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </div>
        )}
      </header>

      {renderBodyContent({ subjectVariant: 'plain' })}
    </article>
  );
};
