export type UILocale = 'en' | 'fr';

export type BuiltInTemplateId =
  | 'circulaire'
  | 'elegant'
  | 'moderne'
  | 'swiss'
  | 'editorial'
  | 'executive'
  | 'technical';

export type CVTemplateId = BuiltInTemplateId | `extracted_${string}`;

export type CoverLetterTemplateId =
  | 'cl_sovereign'
  | 'cl_meridian'
  | 'cl_diplomat'
  | 'cl_vanguard'
  | 'cl_atelier'
  | 'cl_monolith'
  | 'cl_oxford'
  | 'cl_cobalt_frame'
  | 'cl_aurora'
  | 'cl_swiss_grid'
  | 'cl_executive_slate'
  | 'cl_minimal_line'
  | 'cl_arch'
  | 'cl_chronicle'
  | 'cl_horizon'
  | 'cl_veritas'
  | 'cl_studio_badge'
  | 'cl_summit'
  | 'cl_metro'
  | 'cl_prestige';

export type CVAccentId =
  | 'cobalt'
  | 'pine'
  | 'burgundy'
  | 'slate'
  | 'espresso'
  | 'sky'
  | 'sand'
  | 'ink'
  | 'teal'
  | 'plum'
  | 'terracotta'
  | 'emerald'
  | 'indigo'
  | 'rose'
  | 'olive'
  | 'cyan';

export type CVFontId = 'editorial' | 'swiss' | 'technical';

export type CVFontFamilyId =
  | 'arial'
  | 'calibri'
  | 'courier'
  | 'dejavu'
  | 'garamond'
  | 'georgia'
  | 'helvetica'
  | 'lato'
  | 'notosans'
  | 'notoserif'
  | 'poppins'
  | 'times'
  | 'trebuchet'
  | 'jakarta'
  | 'fraunces'
  | 'mono';

export type CVScaleStep = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type CVLineHeightStep = 'tight' | 'snug' | 'normal' | 'relaxed' | 'loose';
export type CVColumnLayout = 'left' | 'right';
export type CVBackgroundPatternId =
  | 'none'
  | 'dots'
  | 'diagonal'
  | 'waves-top'
  | 'waves-side'
  | 'arcs'
  | 'geo'
  | 'constellation';

export type CVDensityId = 'compact' | 'balanced' | 'airy';
export type CVPaperSize = 'a4' | 'letter';
export type CVPhotoShape = 'circle' | 'rounded' | 'square' | 'hidden';

export type PersonalOptionalFieldKey =
  | 'dateOfBirth'
  | 'placeOfBirth'
  | 'drivingLicense'
  | 'licenseNumber'
  | 'securityClearance'
  | 'workAuthorization'
  | 'availability'
  | 'gender'
  | 'nationality'
  | 'maritalStatus'
  | 'website'
  | 'linkedin';

export type CoreSectionKey =
  | 'summary'
  | 'education'
  | 'experience'
  | 'skills'
  | 'languages'
  | 'interests';

export type OptionalSectionKey =
  | 'courses'
  | 'internships'
  | 'extracurricular'
  | 'references'
  | 'qualities'
  | 'certifications'
  | 'achievements'
  | 'signature'
  | 'footer';

export type CVSectionKey = CoreSectionKey | OptionalSectionKey | `custom_${string}`;

export type ExtractedTemplateLayout =
  | 'left-sidebar'
  | 'right-sidebar'
  | 'top-banner-left-sidebar'
  | 'top-banner-single'
  | 'single-column';

export type ExtractedSurfaceId =
  | 'white'
  | 'offwhite'
  | 'stone'
  | 'slate'
  | 'charcoal'
  | 'navy'
  | 'cobalt'
  | 'teal'
  | 'forest'
  | 'burgundy'
  | 'terracotta'
  | 'plum'
  | 'espresso'
  | 'taupe';

export type ExtractedLetterLayout =
  | 'classic-header'
  | 'split-banner'
  | 'sidebar-accent'
  | 'minimal-centered'
  | 'boxed-frame';

export interface ExtractedTemplateConfig {
  id: `extracted_${string}`;
  kind?: 'cv' | 'letter';
  name: string;
  description: string;
  createdAt: string;
  createdById?: string;
  createdByName?: string;
  isCommunity?: boolean;
  layout: ExtractedTemplateLayout;
  letterLayout?: ExtractedLetterLayout;
  sidebarWidth: 'narrow' | 'medium' | 'wide';
  headerSurface: ExtractedSurfaceId;
  sidebarSurface: ExtractedSurfaceId;
  accentSurface: ExtractedSurfaceId;
  headerAlign: 'left' | 'center';
  headingFont: CVFontId;
  sectionStyle: 'underline' | 'uppercase-rule' | 'tinted-bar' | 'minimal';
  photoShape: CVPhotoShape;
  sidebarSections: CVSectionKey[];
  density: CVDensityId;
}

export interface CustomPersonalField {
  id: string;
  label: string;
  value: string;
}

export interface CVPersonalInfo {
  firstName: string;
  lastName: string;
  role: string;
  useRoleAsTitle: boolean;
  email: string;
  phone: string;
  address: string;
  postalCode: string;
  city: string;
  photoUrl: string;
  dateOfBirth: string;
  placeOfBirth: string;
  drivingLicense: string;
  licenseNumber?: string;
  securityClearance?: string;
  workAuthorization?: string;
  availability?: string;
  gender: string;
  nationality: string;
  maritalStatus: string;
  website: string;
  linkedin: string;
  qrCodeUrl?: string;
  qrCodeLabel?: string;
  enabledOptionalFields: PersonalOptionalFieldKey[];
  customFields: CustomPersonalField[];
}

export interface CVExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
  highlights: string[];
}

export interface CVEducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  current?: boolean;
  honors: string;
  notes: string;
}

export interface CVSkillItem {
  id: string;
  name: string;
  category: string;
  level: string;
}

export interface CVLanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface CVSimpleEntry {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  description: string;
}

export interface CVReferenceItem {
  id: string;
  name: string;
  organization: string;
  phone: string;
  email: string;
}

export type SignatureInkColor = 'ink' | 'cobalt' | 'crimson';
export type SignatureFontStyle = 'serif' | 'script' | 'editorial';

export interface CVSignature {
  city: string;
  date: string;
  mode?: 'draw' | 'type' | 'upload';
  typedName: string;
  drawnDataUrl: string;
  uploadedDataUrl?: string;
  inkColor?: SignatureInkColor;
  fontStyle?: SignatureFontStyle;
}

export interface CVCustomSection {
  id: `custom_${string}`;
  title: string;
  items: CVSimpleEntry[];
}

export interface CVDesignSettings {
  accent: CVAccentId;
  font: CVFontId;
  fontFamily?: CVFontFamilyId;
  fontSize?: CVScaleStep;
  lineHeight?: CVLineHeightStep;
  paragraphGap?: CVScaleStep;
  sectionGap?: CVScaleStep;
  pageMargin?: CVScaleStep;
  columnLayout?: CVColumnLayout;
  backgroundPattern?: CVBackgroundPatternId;
  density: CVDensityId;
  paperSize: CVPaperSize;
  photoShape: CVPhotoShape;
  showPageGuide: boolean;
}

export interface CVDocument {
  id: string;
  title: string;
  updatedAt: string;
  templateId: CVTemplateId;
  design: CVDesignSettings;
  activeSections: CVSectionKey[];
  sectionLabels: Partial<Record<CVSectionKey, string>>;
  personal: CVPersonalInfo;
  summary: string;
  education: CVEducationItem[];
  experience: CVExperienceItem[];
  internships: CVExperienceItem[];
  skills: CVSkillItem[];
  languages: CVLanguageItem[];
  interests: string[];
  qualities: string[];
  courses: CVSimpleEntry[];
  extracurricular: CVSimpleEntry[];
  certifications: CVSimpleEntry[];
  achievements: CVSimpleEntry[];
  references: CVReferenceItem[];
  signature: CVSignature;
  footerText: string;
  customSections: CVCustomSection[];
}

export interface CoverLetterRecipient {
  company: string;
  contactName: string;
  department: string;
  address: string;
  postalCode: string;
  city: string;
}

export interface CoverLetterDocument {
  id: string;
  title: string;
  updatedAt: string;
  linkedCvId: string;
  linkedApplicationId: string;
  templateId: CoverLetterTemplateId | BuiltInTemplateId | `extracted_${string}`;
  design: CVDesignSettings;
  personal: {
    firstName: string;
    lastName: string;
    role: string;
    useRoleAsTitle: boolean;
    email: string;
    phone: string;
    address: string;
    postalCode: string;
    city: string;
    photoUrl: string;
  };
  recipient: CoverLetterRecipient;
  date: string;
  city: string;
  subject: string;
  greeting: string;
  body: string;
  closing: string;
  signatureName: string;
  signatureImage: string;
}

export type ApplicationStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'archived';

export interface JobApplication {
  id: string;
  role: string;
  company: string;
  location: string;
  url: string;
  status: ApplicationStatus;
  appliedDate: string;
  salary: string;
  notes: string;
  linkedCvId: string;
  linkedLetterId: string;
  updatedAt: string;
}

export interface JobOffer {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: 'on-site' | 'hybrid' | 'remote';
  contract: string;
  salary: string;
  postedLabel: string;
  summary: string;
  requirements: string[];
  url: string;
}

export interface ProfileDefaults {
  firstName: string;
  lastName: string;
  role: string;
  email: string;
  phone: string;
  address: string;
  postalCode: string;
  city: string;
  photoUrl: string;
}

export type StudioView =
  | 'landing'
  | 'auth'
  | 'library'
  | 'templates'
  | 'documents'
  | 'letters'
  | 'profile'
  | 'editor'
  | 'preview'
  | 'letter-editor'
  | 'letter-preview';
