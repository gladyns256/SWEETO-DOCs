import {
  BuiltInTemplateId,
  CoreSectionKey,
  CoverLetterDocument,
  CoverLetterTemplateId,
  CVAccentId,
  CVBackgroundPatternId,
  CVDensityId,
  CVDocument,
  CVFontFamilyId,
  CVFontId,
  CVLineHeightStep,
  CVScaleStep,
  CVSectionKey,
  JobApplication,
  JobOffer,
  OptionalSectionKey,
  PersonalOptionalFieldKey,
  UILocale,
} from '../types/cv';
import { STRINGS } from './i18n';

export const PORTRAIT_ASSETS = {
  designer: '/src/assets/images/portrait_product_designer_1797637426866.jpg',
  engineer: '/src/assets/images/portrait_systems_engineer_1797637426584.jpg',
} as const;

export const CORE_SECTION_KEYS: CoreSectionKey[] = [
  'summary',
  'education',
  'experience',
  'skills',
  'languages',
  'interests',
];

export const OPTIONAL_SECTION_KEYS: OptionalSectionKey[] = [
  'courses',
  'internships',
  'extracurricular',
  'references',
  'qualities',
  'certifications',
  'achievements',
  'signature',
  'footer',
];

export const OPTIONAL_PERSONAL_FIELD_KEYS: PersonalOptionalFieldKey[] = [
  'dateOfBirth',
  'placeOfBirth',
  'drivingLicense',
  'licenseNumber',
  'securityClearance',
  'workAuthorization',
  'availability',
  'gender',
  'nationality',
  'maritalStatus',
  'website',
  'linkedin',
];

export interface TemplateMeta {
  id: BuiltInTemplateId;
  name: string;
  category: string;
  categoryFr: string;
  summary: string;
  summaryFr: string;
  recommendedFont: CVFontId;
  supportsColumnSwap: boolean;
}

export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    id: 'circulaire',
    name: 'Circulaire',
    category: 'Curved sidebar',
    categoryFr: 'Colonne courbée',
    summary:
      'Signature curved accent cap and footer on a clean two-column rail with clear visual balance.',
    summaryFr:
      'En-tête et pied de colonne courbés sur une mise en page en deux colonnes claire et équilibrée.',
    recommendedFont: 'swiss',
    supportsColumnSwap: true,
  },
  {
    id: 'elegant',
    name: 'Élégant',
    category: 'Dark rail + banner',
    categoryFr: 'Colonne sombre + bandeau',
    summary:
      'Deep charcoal sidebar paired with a refined tinted top name banner and crisp structured sections.',
    summaryFr:
      'Colonne latérale anthracite associée à un bandeau supérieur teinté et des rubriques structurées.',
    recommendedFont: 'swiss',
    supportsColumnSwap: true,
  },
  {
    id: 'moderne',
    name: 'Moderne',
    category: 'Full accent rail',
    categoryFr: 'Colonne colorée',
    summary:
      'Bold solid-accent sidebar with crisp white typography alongside an open white main timeline.',
    summaryFr:
      'Colonne latérale couleur unie avec typographie blanche nette et parcours principal aéré.',
    recommendedFont: 'swiss',
    supportsColumnSwap: true,
  },
  {
    id: 'swiss',
    name: 'Swiss',
    category: 'Two-column grid',
    categoryFr: 'Grille deux colonnes',
    summary:
      'Structured tinted rail for photo, contact details, skills, and languages with an open timeline column.',
    summaryFr:
      'Colonne teintée structurée pour photo, coordonnées, compétences et langues avec chronologie ouverte.',
    recommendedFont: 'swiss',
    supportsColumnSwap: true,
  },
  {
    id: 'editorial',
    name: 'Editorial',
    category: 'Single-column serif',
    categoryFr: 'Une colonne serif',
    summary:
      'Refined serif masthead, crisp hairline dividers, and generous typographic breathing room.',
    summaryFr:
      'En-tête serif raffiné, filets discrets et espace typographique généreux.',
    recommendedFont: 'editorial',
    supportsColumnSwap: false,
  },
  {
    id: 'executive',
    name: 'Executive',
    category: 'Traditional centered',
    categoryFr: 'Classique centré',
    summary:
      'Centered classical masthead with authoritative section rules tailored for finance, law, and management.',
    summaryFr:
      'En-tête classique centré avec filets structurés adapté à la finance, au droit et à la direction.',
    recommendedFont: 'editorial',
    supportsColumnSwap: false,
  },
  {
    id: 'technical',
    name: 'Technical',
    category: 'Date-gutter precision',
    categoryFr: 'Dates en marge',
    summary:
      'Dedicated monospace date gutter and structured rows built for software engineering and research.',
    summaryFr:
      'Colonne de dates alignées et lignes structurées conçues pour l’ingénierie et la recherche.',
    recommendedFont: 'technical',
    supportsColumnSwap: false,
  },
];

export interface AccentToken {
  id: CVAccentId;
  name: string;
  nameFr: string;
  swatchClass: string;
  solidBgClass: string;
  softBannerBgClass: string;
  textClass: string;
  borderClass: string;
  ruleClass: string;
  tintBgClass: string;
  subtleTextClass: string;
}

export const ACCENT_TOKENS: Record<CVAccentId, AccentToken> = {
  cobalt: {
    id: 'cobalt',
    name: 'Royal Navy',
    nameFr: 'Bleu royal',
    swatchClass: 'bg-[#2B5288]',
    solidBgClass: 'bg-[#2B5288]',
    softBannerBgClass: 'bg-[#EBF2FA]',
    textClass: 'text-[#234371]',
    borderClass: 'border-[#2B5288]',
    ruleClass: 'bg-[#2B5288]',
    tintBgClass: 'bg-[#F4F7FB]',
    subtleTextClass: 'text-[#2B5288]',
  },
  pine: {
    id: 'pine',
    name: 'Forest Pine',
    nameFr: 'Vert sapin',
    swatchClass: 'bg-[#235446]',
    solidBgClass: 'bg-[#235446]',
    softBannerBgClass: 'bg-[#E9F3F0]',
    textClass: 'text-[#1B4237]',
    borderClass: 'border-[#235446]',
    ruleClass: 'bg-[#235446]',
    tintBgClass: 'bg-[#F3F8F6]',
    subtleTextClass: 'text-[#235446]',
  },
  burgundy: {
    id: 'burgundy',
    name: 'Burgundy',
    nameFr: 'Bordeaux',
    swatchClass: 'bg-[#7A1E3A]',
    solidBgClass: 'bg-[#7A1E3A]',
    softBannerBgClass: 'bg-[#F7ECF0]',
    textClass: 'text-[#64162E]',
    borderClass: 'border-[#7A1E3A]',
    ruleClass: 'bg-[#7A1E3A]',
    tintBgClass: 'bg-[#FAF5F7]',
    subtleTextClass: 'text-[#7A1E3A]',
  },
  slate: {
    id: 'slate',
    name: 'Nordic Slate',
    nameFr: 'Ardoise nordique',
    swatchClass: 'bg-[#3A4D63]',
    solidBgClass: 'bg-[#3A4D63]',
    softBannerBgClass: 'bg-[#EEF2F6]',
    textClass: 'text-[#2B3B4D]',
    borderClass: 'border-[#3A4D63]',
    ruleClass: 'bg-[#3A4D63]',
    tintBgClass: 'bg-[#F5F7FA]',
    subtleTextClass: 'text-[#3A4D63]',
  },
  espresso: {
    id: 'espresso',
    name: 'Terracotta',
    nameFr: 'Terre cuite',
    swatchClass: 'bg-[#94562B]',
    solidBgClass: 'bg-[#94562B]',
    softBannerBgClass: 'bg-[#F8EFE8]',
    textClass: 'text-[#78431F]',
    borderClass: 'border-[#94562B]',
    ruleClass: 'bg-[#94562B]',
    tintBgClass: 'bg-[#FAF6F2]',
    subtleTextClass: 'text-[#94562B]',
  },
  sky: {
    id: 'sky',
    name: 'Glacier Blue',
    nameFr: 'Bleu glacier',
    swatchClass: 'bg-[#5B8AB5]',
    solidBgClass: 'bg-[#3C6D96]',
    softBannerBgClass: 'bg-[#EAF3FA]',
    textClass: 'text-[#2C567A]',
    borderClass: 'border-[#5B8AB5]',
    ruleClass: 'bg-[#5B8AB5]',
    tintBgClass: 'bg-[#F2F7FB]',
    subtleTextClass: 'text-[#3C6D96]',
  },
  sand: {
    id: 'sand',
    name: 'Warm Ochre',
    nameFr: 'Ocre chaud',
    swatchClass: 'bg-[#B9894E]',
    solidBgClass: 'bg-[#9A6F38]',
    softBannerBgClass: 'bg-[#F8F2E8]',
    textClass: 'text-[#7A5527]',
    borderClass: 'border-[#B9894E]',
    ruleClass: 'bg-[#B9894E]',
    tintBgClass: 'bg-[#FBF8F3]',
    subtleTextClass: 'text-[#8F6532]',
  },
  ink: {
    id: 'ink',
    name: 'Charcoal Ink',
    nameFr: 'Noir encre',
    swatchClass: 'bg-zinc-900',
    solidBgClass: 'bg-zinc-900',
    softBannerBgClass: 'bg-zinc-100',
    textClass: 'text-zinc-900',
    borderClass: 'border-zinc-900',
    ruleClass: 'bg-zinc-900',
    tintBgClass: 'bg-zinc-50',
    subtleTextClass: 'text-zinc-700',
  },
  teal: {
    id: 'teal',
    name: 'Deep Teal',
    nameFr: 'Bleu canard',
    swatchClass: 'bg-[#0F5E5E]',
    solidBgClass: 'bg-[#0F5E5E]',
    softBannerBgClass: 'bg-[#E8F5F5]',
    textClass: 'text-[#0B4A4A]',
    borderClass: 'border-[#0F5E5E]',
    ruleClass: 'bg-[#0F5E5E]',
    tintBgClass: 'bg-[#F2FAFA]',
    subtleTextClass: 'text-[#0F5E5E]',
  },
  plum: {
    id: 'plum',
    name: 'Royal Plum',
    nameFr: 'Prune royal',
    swatchClass: 'bg-[#5B2C6F]',
    solidBgClass: 'bg-[#5B2C6F]',
    softBannerBgClass: 'bg-[#F4EEF7]',
    textClass: 'text-[#482059]',
    borderClass: 'border-[#5B2C6F]',
    ruleClass: 'bg-[#5B2C6F]',
    tintBgClass: 'bg-[#F9F5FB]',
    subtleTextClass: 'text-[#5B2C6F]',
  },
  terracotta: {
    id: 'terracotta',
    name: 'Sienna Rust',
    nameFr: 'Rouille sienne',
    swatchClass: 'bg-[#A63D2F]',
    solidBgClass: 'bg-[#A63D2F]',
    softBannerBgClass: 'bg-[#FBEFEE]',
    textClass: 'text-[#872E22]',
    borderClass: 'border-[#A63D2F]',
    ruleClass: 'bg-[#A63D2F]',
    tintBgClass: 'bg-[#FCF6F5]',
    subtleTextClass: 'text-[#A63D2F]',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    nameFr: 'Émeraude',
    swatchClass: 'bg-[#1D7A57]',
    solidBgClass: 'bg-[#1D7A57]',
    softBannerBgClass: 'bg-[#EAF7F1]',
    textClass: 'text-[#155E42]',
    borderClass: 'border-[#1D7A57]',
    ruleClass: 'bg-[#1D7A57]',
    tintBgClass: 'bg-[#F3FAF7]',
    subtleTextClass: 'text-[#1D7A57]',
  },
  indigo: {
    id: 'indigo',
    name: 'Indigo',
    nameFr: 'Indigo',
    swatchClass: 'bg-[#3730A3]',
    solidBgClass: 'bg-[#3730A3]',
    softBannerBgClass: 'bg-[#EEF2FF]',
    textClass: 'text-[#2C2585]',
    borderClass: 'border-[#3730A3]',
    ruleClass: 'bg-[#3730A3]',
    tintBgClass: 'bg-[#F5F7FF]',
    subtleTextClass: 'text-[#3730A3]',
  },
  rose: {
    id: 'rose',
    name: 'Dusty Rose',
    nameFr: 'Rose poudré',
    swatchClass: 'bg-[#A4385A]',
    solidBgClass: 'bg-[#A4385A]',
    softBannerBgClass: 'bg-[#FBF0F4]',
    textClass: 'text-[#842846]',
    borderClass: 'border-[#A4385A]',
    ruleClass: 'bg-[#A4385A]',
    tintBgClass: 'bg-[#FDF6F8]',
    subtleTextClass: 'text-[#A4385A]',
  },
  olive: {
    id: 'olive',
    name: 'Moss Olive',
    nameFr: 'Olive mousse',
    swatchClass: 'bg-[#556333]',
    solidBgClass: 'bg-[#556333]',
    softBannerBgClass: 'bg-[#F2F5EA]',
    textClass: 'text-[#414D25]',
    borderClass: 'border-[#556333]',
    ruleClass: 'bg-[#556333]',
    tintBgClass: 'bg-[#F7F9F2]',
    subtleTextClass: 'text-[#556333]',
  },
  cyan: {
    id: 'cyan',
    name: 'Ocean Cyan',
    nameFr: 'Cyan océan',
    swatchClass: 'bg-[#0E6B8A]',
    solidBgClass: 'bg-[#0E6B8A]',
    softBannerBgClass: 'bg-[#E9F5F9]',
    textClass: 'text-[#0A536C]',
    borderClass: 'border-[#0E6B8A]',
    ruleClass: 'bg-[#0E6B8A]',
    tintBgClass: 'bg-[#F2F9FC]',
    subtleTextClass: 'text-[#0E6B8A]',
  },
};

export const PRIMARY_ACCENT_IDS: CVAccentId[] = [
  'cobalt',
  'pine',
  'burgundy',
  'slate',
  'espresso',
  'sky',
  'sand',
];

export const EXTENDED_ACCENT_IDS: CVAccentId[] = [
  'ink',
  'teal',
  'plum',
  'terracotta',
  'emerald',
  'indigo',
  'rose',
  'olive',
  'cyan',
];

export const FONT_FAMILY_OPTIONS: {
  id: CVFontFamilyId;
  name: string;
  cssClass: string;
}[] = [
  { id: 'arial', name: 'Arial', cssClass: 'cv-font-arial' },
  { id: 'calibri', name: 'Calibri', cssClass: 'cv-font-calibri' },
  { id: 'courier', name: 'Courier New', cssClass: 'cv-font-courier' },
  { id: 'dejavu', name: 'DejaVu Sans', cssClass: 'cv-font-dejavu' },
  { id: 'garamond', name: 'Garamond', cssClass: 'cv-font-garamond' },
  { id: 'georgia', name: 'Georgia', cssClass: 'cv-font-georgia' },
  { id: 'helvetica', name: 'Helvetica', cssClass: 'cv-font-helvetica' },
  { id: 'lato', name: 'Lato', cssClass: 'cv-font-lato' },
  { id: 'notosans', name: 'Noto Sans', cssClass: 'cv-font-notosans' },
  { id: 'notoserif', name: 'Noto Serif', cssClass: 'cv-font-notoserif' },
  { id: 'poppins', name: 'Poppins', cssClass: 'cv-font-poppins' },
  { id: 'times', name: 'Times New Roman', cssClass: 'cv-font-times' },
  { id: 'trebuchet', name: 'Trebuchet', cssClass: 'cv-font-trebuchet' },
];

export const SCALE_STEPS: CVScaleStep[] = ['xs', 'sm', 'md', 'lg', 'xl'];

export const SCALE_LABELS: Record<CVScaleStep, string> = {
  xs: 'XS',
  sm: 'S',
  md: 'M',
  lg: 'L',
  xl: 'XL',
};

export const FONT_SIZE_CLASSES: Record<
  CVScaleStep,
  { body: string; heading: string; title: string }
> = {
  xs: { body: 'text-[10.5px]', heading: 'text-[11px]', title: 'text-[24px]' },
  sm: { body: 'text-[11.5px]', heading: 'text-[12px]', title: 'text-[26px]' },
  md: { body: 'text-[12.5px]', heading: 'text-[13px]', title: 'text-[28px]' },
  lg: { body: 'text-[13.5px]', heading: 'text-[14px]', title: 'text-[30px]' },
  xl: { body: 'text-[14.5px]', heading: 'text-[15px]', title: 'text-[32px]' },
};

export const LINE_HEIGHT_STEPS: CVLineHeightStep[] = [
  'tight',
  'snug',
  'normal',
  'relaxed',
  'loose',
];

export const LINE_HEIGHT_META: Record<
  CVLineHeightStep,
  { label: string; cssClass: string }
> = {
  tight: { label: '1.15', cssClass: 'leading-[1.15]' },
  snug: { label: '1.25', cssClass: 'leading-[1.25]' },
  normal: { label: '1.40', cssClass: 'leading-[1.4]' },
  relaxed: { label: '1.55', cssClass: 'leading-[1.55]' },
  loose: { label: '1.70', cssClass: 'leading-[1.7]' },
};

export const PARAGRAPH_GAP_CLASSES: Record<CVScaleStep, string> = {
  xs: 'space-y-1.5',
  sm: 'space-y-2.5',
  md: 'space-y-3.5',
  lg: 'space-y-4.5',
  xl: 'space-y-5.5',
};

export const SECTION_GAP_CLASSES: Record<CVScaleStep, string> = {
  xs: 'space-y-3',
  sm: 'space-y-4',
  md: 'space-y-5',
  lg: 'space-y-6',
  xl: 'space-y-8',
};

export const PAGE_MARGIN_CLASSES: Record<
  CVScaleStep,
  { page: string; mainCol: string; sidebar: string }
> = {
  xs: { page: 'px-8 py-7', mainCol: 'px-7 py-7', sidebar: 'px-5 py-7' },
  sm: { page: 'px-10 py-9', mainCol: 'px-8 py-8', sidebar: 'px-6 py-8' },
  md: { page: 'px-12 py-11', mainCol: 'px-10 py-10', sidebar: 'px-7 py-9' },
  lg: { page: 'px-14 py-12', mainCol: 'px-12 py-11', sidebar: 'px-8 py-10' },
  xl: { page: 'px-16 py-14', mainCol: 'px-14 py-12', sidebar: 'px-9 py-11' },
};

export const BACKGROUND_PATTERNS: {
  id: CVBackgroundPatternId;
  label: string;
  labelFr: string;
  cssClass: string;
}[] = [
  { id: 'none', label: 'Plain', labelFr: 'Uni', cssClass: 'cv-pattern-none' },
  { id: 'dots', label: 'Dots', labelFr: 'Points', cssClass: 'cv-pattern-dots' },
  { id: 'diagonal', label: 'Diagonal', labelFr: 'Diagonales', cssClass: 'cv-pattern-diagonal' },
  { id: 'waves-top', label: 'Top waves', labelFr: 'Vagues haut', cssClass: 'cv-pattern-waves-top' },
  { id: 'waves-side', label: 'Flowing', labelFr: 'Fluide', cssClass: 'cv-pattern-waves-side' },
  { id: 'arcs', label: 'Arcs', labelFr: 'Arcs', cssClass: 'cv-pattern-arcs' },
  { id: 'geo', label: 'Geometric', labelFr: 'Géométrique', cssClass: 'cv-pattern-geo' },
  { id: 'constellation', label: 'Nodes', labelFr: 'Constellation', cssClass: 'cv-pattern-constellation' },
];

export interface FontPairingMeta {
  id: CVFontId;
  name: string;
  description: string;
  headingClass: string;
  bodyClass: string;
  metaClass: string;
}

export const FONT_PAIRINGS: Record<CVFontId, FontPairingMeta> = {
  editorial: {
    id: 'editorial',
    name: 'Fraunces & Jakarta',
    description: 'Editorial serif headings paired with clean sans-serif body text.',
    headingClass: 'font-serif',
    bodyClass: 'font-sans',
    metaClass: 'font-sans tabular-nums',
  },
  swiss: {
    id: 'swiss',
    name: 'Plus Jakarta Sans',
    description: 'Unified geometric sans-serif hierarchy with crisp tracking.',
    headingClass: 'font-sans',
    bodyClass: 'font-sans',
    metaClass: 'font-sans tabular-nums',
  },
  technical: {
    id: 'technical',
    name: 'Jakarta & IBM Plex Mono',
    description: 'Geometric prose paired with tabular monospace dates and labels.',
    headingClass: 'font-sans',
    bodyClass: 'font-sans',
    metaClass: 'font-mono tabular-nums',
  },
};

export const DENSITY_SCALE: Record<
  CVDensityId,
  {
    label: string;
    description: string;
    pagePadding: string;
    sectionGap: string;
    itemGap: string;
    bodyText: string;
    headingText: string;
  }
> = {
  compact: {
    label: 'Compact',
    description: 'Fits more history cleanly onto a single page.',
    pagePadding: 'px-10 py-9',
    sectionGap: 'space-y-4',
    itemGap: 'space-y-2.5',
    bodyText: 'text-[11.5px] leading-[1.45]',
    headingText: 'text-[12px]',
  },
  balanced: {
    label: 'Balanced',
    description: 'Standard editorial spacing with clear visual rhythm.',
    pagePadding: 'px-12 py-11',
    sectionGap: 'space-y-5',
    itemGap: 'space-y-3.5',
    bodyText: 'text-[12.5px] leading-[1.55]',
    headingText: 'text-[13px]',
  },
  airy: {
    label: 'Airy',
    description: 'Generous margins and breathing room for executive editions.',
    pagePadding: 'px-14 py-12',
    sectionGap: 'space-y-6',
    itemGap: 'space-y-4',
    bodyText: 'text-[13px] leading-[1.6]',
    headingText: 'text-[13.5px]',
  },
};

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getDefaultSectionLabel(key: CVSectionKey, locale: UILocale, doc?: CVDocument): string {
  if (doc?.sectionLabels[key]) return doc.sectionLabels[key];
  const s = STRINGS[locale];
  if (key in s.coreSections) return s.coreSections[key as CoreSectionKey];
  if (key in s.optionalSections) return s.optionalSections[key as OptionalSectionKey];
  if (key.startsWith('custom_')) {
    const found = doc?.customSections.find((c) => c.id === key);
    return found?.title || s.customSection;
  }
  return key;
}

export function getFullName(doc: CVDocument): string {
  const combined = `${doc.personal.firstName} ${doc.personal.lastName}`.trim();
  return combined;
}

export function createBlankDocument(locale: UILocale = 'en', title?: string): CVDocument {
  const s = STRINGS[locale];
  return {
    id: createId('cv'),
    title: title || s.untitledCv,
    updatedAt: new Date().toISOString(),
    templateId: 'circulaire',
    design: {
      accent: 'cobalt',
      font: 'swiss',
      fontFamily: 'jakarta',
      fontSize: 'md',
      lineHeight: 'normal',
      paragraphGap: 'md',
      sectionGap: 'md',
      pageMargin: 'md',
      columnLayout: 'left',
      backgroundPattern: 'none',
      density: 'balanced',
      paperSize: 'a4',
      photoShape: 'circle',
      showPageGuide: true,
    },
    activeSections: [...CORE_SECTION_KEYS],
    sectionLabels: {},
    personal: {
      firstName: '',
      lastName: '',
      role: '',
      useRoleAsTitle: false,
      email: '',
      phone: '',
      address: '',
      postalCode: '',
      city: '',
      dateOfBirth: '',
      placeOfBirth: '',
      drivingLicense: '',
      licenseNumber: '',
      securityClearance: '',
      workAuthorization: '',
      availability: '',
      gender: '',
      nationality: '',
      maritalStatus: '',
      website: '',
      linkedin: '',
      qrCodeUrl: '',
      qrCodeLabel: '',
      photoUrl: '',
      enabledOptionalFields: [],
      customFields: [],
    },
    summary: '',
    education: [],
    experience: [],
    skills: [],
    languages: [],
    interests: [],
    courses: [],
    internships: [],
    extracurricular: [],
    references: [],
    qualities: [],
    certifications: [],
    achievements: [],
    signature: {
      city: '',
      date: '',
      typedName: '',
      drawnDataUrl: '',
    },
    footerText: '',
    customSections: [],
  };
}

export const STARTER_DOCUMENTS: CVDocument[] = [
  {
    id: 'cv_untitled_fresh',
    title: 'Untitled CV',
    updatedAt: '2026-12-19T23:40:00.000Z',
    templateId: 'swiss',
    design: {
      accent: 'cobalt',
      font: 'swiss',
      density: 'balanced',
      paperSize: 'a4',
      photoShape: 'rounded',
      showPageGuide: true,
    },
    activeSections: ['summary', 'education', 'experience', 'skills', 'languages', 'interests'],
    sectionLabels: {},
    personal: {
      firstName: 'Clara',
      lastName: 'Lindholm',
      role: 'Principal Product Designer',
      useRoleAsTitle: false,
      email: 'clara@lindholm.studio',
      phone: '+46 70 412 88 90',
      address: 'Hornsgatan 42',
      postalCode: '118 20',
      city: 'Stockholm',
      dateOfBirth: '',
      placeOfBirth: '',
      drivingLicense: 'Category B',
      gender: '',
      nationality: 'Swedish',
      maritalStatus: '',
      website: 'lindholm.studio',
      linkedin: 'linkedin.com/in/claralindholm',
      photoUrl: PORTRAIT_ASSETS.designer,
      enabledOptionalFields: ['website', 'linkedin'],
      customFields: [],
    },
    summary:
      'Product designer with 10+ years crafting financial workspaces, collaborative publishing suites, and scalable design systems across Northern Europe.',
    education: [
      {
        id: 'edu_clara_1',
        degree: 'M.F.A. in Interaction Design',
        institution: 'Umeå Institute of Design',
        location: 'Umeå, Sweden',
        startDate: '2014',
        endDate: '2016',
        honors: 'With Distinction',
        notes: 'Thesis on calm information density in analytical interfaces.',
      },
      {
        id: 'edu_clara_2',
        degree: 'B.A. in Visual Communication',
        institution: 'Konstfack University',
        location: 'Stockholm, Sweden',
        startDate: '2011',
        endDate: '2014',
        honors: '',
        notes: '',
      },
    ],
    experience: [
      {
        id: 'exp_clara_1',
        role: 'Principal Product Designer',
        company: 'Nordkapp Financial Systems',
        location: 'Stockholm',
        startDate: 'Mar 2022',
        endDate: '',
        current: true,
        description: '',
        highlights: [
          'Architected the cross-platform Ledger Design System used by 14 squads, cutting UI regression defects by 41%.',
          'Redesigned the institutional treasury workspace for 18,000+ finance operators, improving daily task speed by 34%.',
        ],
      },
      {
        id: 'exp_clara_2',
        role: 'Lead Product Designer',
        company: 'Klara Publishing Tools',
        location: 'Copenhagen',
        startDate: 'Aug 2019',
        endDate: 'Feb 2022',
        current: false,
        description: '',
        highlights: [
          'Led the collaborative manuscript editor redesign used by 420+ European newsrooms and academic presses.',
          'Mentored 5 senior product designers and established weekly design critiques.',
        ],
      },
    ],
    skills: [
      { id: 'sk_1', name: 'Design Systems', category: 'Craft', level: 'Expert' },
      { id: 'sk_2', name: 'Figma & Tokens', category: 'Tools', level: 'Expert' },
      { id: 'sk_3', name: 'Editorial Typography', category: 'Craft', level: 'Advanced' },
      { id: 'sk_4', name: 'React & Tailwind CSS', category: 'Code', level: 'Proficient' },
      { id: 'sk_5', name: 'WCAG Accessibility', category: 'Craft', level: 'Advanced' },
    ],
    languages: [
      { id: 'lang_1', name: 'Swedish', level: 'Native' },
      { id: 'lang_2', name: 'English', level: 'Fluent (C2)' },
      { id: 'lang_3', name: 'French', level: 'Intermediate (B1)' },
    ],
    interests: ['Swiss Typography', 'Architectural Photography', 'Nordic Rowing'],
    courses: [],
    internships: [],
    extracurricular: [],
    references: [],
    qualities: [],
    certifications: [],
    achievements: [],
    signature: { city: 'Stockholm', date: '', typedName: 'Clara Lindholm', drawnDataUrl: '' },
    footerText: '',
    customSections: [],
  },
  {
    id: 'cv_marcus_vance',
    title: 'Marcus Vance — Staff Engineer',
    updatedAt: '2026-12-16T10:30:00.000Z',
    templateId: 'technical',
    design: {
      accent: 'ink',
      font: 'technical',
      density: 'compact',
      paperSize: 'a4',
      photoShape: 'square',
      showPageGuide: true,
    },
    activeSections: [
      'summary',
      'experience',
      'education',
      'skills',
      'certifications',
      'languages',
    ],
    sectionLabels: {},
    personal: {
      firstName: 'Marcus',
      lastName: 'Vance',
      role: 'Staff Distributed Systems Engineer',
      useRoleAsTitle: true,
      email: 'marcus.vance@protonmail.com',
      phone: '+1 (415) 890-3341',
      address: '540 Howard St',
      postalCode: '94105',
      city: 'San Francisco',
      dateOfBirth: '',
      placeOfBirth: '',
      drivingLicense: '',
      gender: '',
      nationality: '',
      maritalStatus: '',
      website: 'marcusvance.dev',
      linkedin: 'linkedin.com/in/marcusvance',
      photoUrl: PORTRAIT_ASSETS.engineer,
      enabledOptionalFields: ['website', 'linkedin'],
      customFields: [{ id: 'cf_gh', label: 'GitHub', value: 'github.com/mvance-sys' }],
    },
    summary:
      'Staff engineer with 9 years building low-latency distributed storage and observability pipelines in Rust, Go, and TypeScript.',
    education: [
      {
        id: 'edu_mv_1',
        degree: 'B.S. in Computer Science',
        institution: 'University of Washington',
        location: 'Seattle, WA',
        startDate: '2013',
        endDate: '2017',
        honors: 'Magna Cum Laude',
        notes: 'Focus in Operating Systems and Database Internals.',
      },
    ],
    experience: [
      {
        id: 'exp_mv_1',
        role: 'Staff Software Engineer',
        company: 'Helios Cloud Telemetry',
        location: 'San Francisco',
        startDate: 'May 2023',
        endDate: '',
        current: true,
        description: '',
        highlights: [
          'Designed partitioned Rust ingestion router handling 1.2M metrics/sec at p99 latency under 14ms.',
          'Led columnar storage compression migration saving $1.8M/year in AWS compute and EBS spend.',
        ],
      },
      {
        id: 'exp_mv_2',
        role: 'Senior Backend Engineer',
        company: 'Meridian Payments',
        location: 'Seattle',
        startDate: 'Jan 2020',
        endDate: 'Apr 2023',
        current: false,
        description: '',
        highlights: [
          'Built idempotent double-entry settlement ledger in Go and PostgreSQL processing $4.6B annually.',
          'Cut batch reconciliation latency from 4 hours to 11 minutes via Kafka CDC streaming.',
        ],
      },
    ],
    skills: [
      { id: 'sk_mv_1', name: 'Rust & Go', category: 'Languages', level: 'Expert' },
      { id: 'sk_mv_2', name: 'TypeScript & SQL', category: 'Languages', level: 'Advanced' },
      { id: 'sk_mv_3', name: 'PostgreSQL & Kafka', category: 'Systems', level: 'Expert' },
      { id: 'sk_mv_4', name: 'Kubernetes & AWS', category: 'Cloud', level: 'Advanced' },
    ],
    languages: [{ id: 'lang_mv_1', name: 'English', level: 'Native' }],
    interests: ['Open-Source Databases', 'Trail Running'],
    courses: [],
    internships: [],
    extracurricular: [],
    references: [],
    qualities: [],
    certifications: [
      {
        id: 'cert_mv_1',
        title: 'Certified Kubernetes Administrator (CKA)',
        subtitle: 'CNCF',
        date: '2024',
        description: '',
      },
    ],
    achievements: [],
    signature: { city: '', date: '', typedName: '', drawnDataUrl: '' },
    footerText: '',
    customSections: [],
  },
];

export function createBlankCoverLetter(
  locale: UILocale = 'en',
  sourceCv?: CVDocument,
  templateOverride?: CoverLetterTemplateId
): CoverLetterDocument {
  const s = STRINGS[locale];
  const today = new Date().toISOString().slice(0, 10);
  const letterTpl: CoverLetterTemplateId = templateOverride || 'cl_sovereign';

  return {
    id: createId('ltr'),
    title: s.untitledLetter,
    updatedAt: new Date().toISOString(),
    linkedCvId: sourceCv?.id || '',
    linkedApplicationId: '',
    templateId: letterTpl,
    design: sourceCv
      ? { ...sourceCv.design }
      : {
          accent: 'cobalt',
          font: 'swiss',
          fontFamily: 'jakarta',
          fontSize: 'md',
          lineHeight: 'normal',
          paragraphGap: 'md',
          sectionGap: 'md',
          pageMargin: 'md',
          columnLayout: 'left',
          backgroundPattern: 'none',
          density: 'balanced',
          paperSize: 'a4',
          photoShape: 'circle',
          showPageGuide: false,
        },
    personal: {
      firstName: sourceCv?.personal.firstName || '',
      lastName: sourceCv?.personal.lastName || '',
      role: sourceCv?.personal.role || '',
      useRoleAsTitle: false,
      email: sourceCv?.personal.email || '',
      phone: sourceCv?.personal.phone || '',
      address: sourceCv?.personal.address || '',
      postalCode: sourceCv?.personal.postalCode || '',
      city: sourceCv?.personal.city || '',
      photoUrl: sourceCv?.personal.photoUrl || '',
    },
    recipient: {
      company: '',
      contactName: '',
      department: '',
      address: '',
      postalCode: '',
      city: '',
    },
    date: today,
    city: sourceCv?.personal.city || '',
    subject: '',
    greeting: locale === 'fr' ? 'Madame, Monsieur,' : 'Dear Hiring Team,',
    body: '',
    closing:
      locale === 'fr'
        ? 'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées,'
        : 'Sincerely,',
    signatureName: sourceCv ? getFullName(sourceCv) : '',
    signatureImage: sourceCv?.signature.drawnDataUrl || sourceCv?.signature.uploadedDataUrl || '',
  };
}

export const STARTER_COVER_LETTERS: CoverLetterDocument[] = [
  {
    id: 'ltr_clara_nordic',
    title: 'Product Design Lead — Nordisk Labs',
    updatedAt: '2026-12-19T23:50:00.000Z',
    linkedCvId: 'cv_untitled_fresh',
    linkedApplicationId: 'app_nordisk_1',
    templateId: 'cl_meridian',
    design: {
      accent: 'cobalt',
      font: 'swiss',
      fontFamily: 'jakarta',
      fontSize: 'md',
      lineHeight: 'normal',
      paragraphGap: 'md',
      sectionGap: 'md',
      pageMargin: 'md',
      columnLayout: 'left',
      backgroundPattern: 'none',
      density: 'balanced',
      paperSize: 'a4',
      photoShape: 'circle',
      showPageGuide: false,
    },
    personal: {
      firstName: 'Clara',
      lastName: 'Lindholm',
      role: 'Principal Product Designer',
      useRoleAsTitle: false,
      email: 'clara.lindholm@studio.se',
      phone: '+46 70 412 88 90',
      address: 'Hornsgatan 42',
      postalCode: '118 20',
      city: 'Stockholm',
      photoUrl: PORTRAIT_ASSETS.designer,
    },
    recipient: {
      company: 'Nordisk Labs AB',
      contactName: 'Henrik Sjöberg',
      department: 'VP of Product Design',
      address: 'Kungsgatan 18',
      postalCode: '111 35',
      city: 'Stockholm',
    },
    date: '2026-12-19',
    city: 'Stockholm',
    subject: 'Application for Principal Product Designer',
    greeting: 'Dear Henrik Sjöberg,',
    body: 'I am writing to express my strong interest in the Principal Product Designer position at Nordisk Labs. Over the past eight years leading design systems and complex workflow tools across Europe, I have focused on turning dense operational interfaces into clear, calm software people rely on every day.\n\nIn my current role, I architected a multi-product component library adopted by 40+ engineers and redesigned core onboarding journeys, lifting activation by 28% while reducing design-to-engineering handoff time by nearly half. I admire Nordisk Labs’ commitment to typographic rigor and measurable craft, and I would love to bring that same discipline to your upcoming workspace platform.\n\nThank you for considering my application. I would welcome the opportunity to walk through selected case studies and discuss how I can contribute to your team.',
    closing: 'Warm regards,',
    signatureName: 'Clara Lindholm',
    signatureImage: '',
  },
];

export const STARTER_APPLICATIONS: JobApplication[] = [
  {
    id: 'app_nordisk_1',
    role: 'Principal Product Designer',
    company: 'Nordisk Labs AB',
    location: 'Stockholm · Hybrid',
    url: 'https://nordisklabs.example/careers',
    status: 'interview',
    appliedDate: '2026-12-16',
    salary: '€95,000 – €110,000',
    notes: 'Portfolio walkthrough scheduled with VP of Design next Tuesday.',
    linkedCvId: 'cv_untitled_fresh',
    linkedLetterId: 'ltr_clara_nordic',
    updatedAt: '2026-12-19T23:55:00.000Z',
  },
  {
    id: 'app_atelier_2',
    role: 'Staff Design Systems Lead',
    company: 'Atelier Forma',
    location: 'Paris · Remote',
    url: '',
    status: 'applied',
    appliedDate: '2026-12-18',
    salary: '€90,000',
    notes: 'Submitted tailored CV and systems portfolio.',
    linkedCvId: 'cv_untitled_fresh',
    linkedLetterId: '',
    updatedAt: '2026-12-18T14:20:00.000Z',
  },
];

export const STARTER_JOB_OFFERS: JobOffer[] = [
  {
    id: 'job_digital_1',
    title: 'Head of Digital Transformation & Reporting',
    company: 'Trust Africa Advisory',
    location: 'Paris · Hybrid',
    workMode: 'hybrid',
    contract: 'Full-time',
    salary: '€72,000 – €85,000',
    postedLabel: '2d ago',
    summary:
      'Lead executive BI reporting, workflow modernization, and cross-regional analytics programs across West Africa and Europe.',
    requirements: [
      '5+ years leading digital operations or enterprise reporting initiatives',
      'Fluency in French and English with executive stakeholder communication',
      'Strong command of data governance and modern collaborative tooling',
    ],
    url: '',
  },
  {
    id: 'job_design_2',
    title: 'Senior Product Designer — Design Systems',
    company: 'Klara Studio',
    location: 'Stockholm · Remote',
    workMode: 'remote',
    contract: 'Full-time',
    salary: '€88,000 – €102,000',
    postedLabel: '3d ago',
    summary:
      'Own multi-platform component architecture, accessibility benchmarks, and interactive product workflows across web and mobile.',
    requirements: [
      'Track record shipping production design systems used by 20+ engineers',
      'Deep expertise in typography, WCAG AA contrast, and responsive layouts',
      'Collaborative mindset partnering closely with frontend engineering',
    ],
    url: '',
  },
  {
    id: 'job_ops_3',
    title: 'Operations & Logistics Coordinator',
    company: 'Dream Express Logistics',
    location: 'Lyon · On-site',
    workMode: 'on-site',
    contract: 'Full-time',
    salary: '€42,000 – €48,000',
    postedLabel: '4d ago',
    summary:
      'Coordinate regional fulfillment schedules, inventory precision, and carrier quality metrics across high-volume distribution centers.',
    requirements: [
      '3+ years in warehouse operations, supply chain, or dispatch planning',
      'Hands-on ERP and spreadsheet forecasting proficiency',
      'Clear communication under tight delivery windows',
    ],
    url: '',
  },
  {
    id: 'job_eng_4',
    title: 'Full-Stack TypeScript Engineer',
    company: 'Helios Cloud Systems',
    location: 'Berlin · Hybrid',
    workMode: 'hybrid',
    contract: 'Full-time',
    salary: '€80,000 – €95,000',
    postedLabel: '5d ago',
    summary:
      'Build reliable real-time document workflows, high-throughput APIs, and responsive React interfaces for European enterprise teams.',
    requirements: [
      '4+ years with TypeScript, React, Node.js, and relational databases',
      'Care for clean API contracts, automated testing, and low-latency UI',
      'Experience scaling multi-tenant SaaS products',
    ],
    url: '',
  },
  {
    id: 'job_support_5',
    title: 'Customer Success & Advisory Specialist',
    company: 'Educarriere Digital',
    location: 'Remote · Europe',
    workMode: 'remote',
    contract: 'Full-time',
    salary: '€38,000 – €46,000',
    postedLabel: '1w ago',
    summary:
      'Guide candidates and partner employers through onboarding, account optimization, and recruitment campaign performance.',
    requirements: [
      '2+ years in customer success, talent advisory, or B2B support',
      'Empathetic written and spoken communication skills',
      'Structured CRM tracking and retention focus',
    ],
    url: '',
  },
];
