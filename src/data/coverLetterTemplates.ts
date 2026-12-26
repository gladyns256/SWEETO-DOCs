import {
  BuiltInTemplateId,
  CoverLetterDocument,
  CoverLetterTemplateId,
  CVAccentId,
  CVFontFamilyId,
  ProfileDefaults,
  UILocale,
} from '../types/cv';
import { createId, PORTRAIT_ASSETS } from './presets';

export type CoverLetterCategoryId =
  | 'classic'
  | 'modern'
  | 'executive'
  | 'creative'
  | 'minimal';

export interface CoverLetterTemplateMeta {
  id: CoverLetterTemplateId;
  name: string;
  nameFr: string;
  category: CoverLetterCategoryId;
  summary: string;
  summaryFr: string;
  defaultAccent: CVAccentId;
  defaultFont: CVFontFamilyId;
  hasSidebar: boolean;
}

export const COVER_LETTER_CATEGORIES: {
  id: CoverLetterCategoryId;
  labelEn: string;
  labelFr: string;
}[] = [
  { id: 'classic', labelEn: 'Classic & Formal', labelFr: 'Classique & Formel' },
  { id: 'modern', labelEn: 'Modern', labelFr: 'Moderne' },
  { id: 'executive', labelEn: 'Executive', labelFr: 'Cadre & Direction' },
  { id: 'creative', labelEn: 'Editorial & Studio', labelFr: 'Éditorial & Studio' },
  { id: 'minimal', labelEn: 'Minimal', labelFr: 'Minimaliste' },
];

export const COVER_LETTER_TEMPLATES: CoverLetterTemplateMeta[] = [
  {
    id: 'cl_sovereign',
    name: 'Sovereign Classic',
    nameFr: 'Classique Souverain',
    category: 'classic',
    summary: 'Crisp top accent bar, refined letterhead, horizontal contact bar, and balanced correspondence layout.',
    summaryFr: 'Bandeau supérieur net, en-tête raffiné, coordonnées alignées et mise en page équilibrée.',
    defaultAccent: 'cobalt',
    defaultFont: 'jakarta',
    hasSidebar: false,
  },
  {
    id: 'cl_meridian',
    name: 'Meridian Sidebar',
    nameFr: 'Méridien Latéral',
    category: 'modern',
    summary: 'Soft tinted vertical sidebar for your name, portrait, and contact details beside a clean letter body.',
    summaryFr: 'Colonne latérale teintée pour vos coordonnées et portrait à côté d’un corps de lettre clair.',
    defaultAccent: 'cobalt',
    defaultFont: 'jakarta',
    hasSidebar: true,
  },
  {
    id: 'cl_diplomat',
    name: 'Diplomat Centered',
    nameFr: 'Diplomate Centré',
    category: 'classic',
    summary: 'Formal centered letterhead with double hairline dividers and refined serif typography.',
    summaryFr: 'En-tête formel centré avec doubles filets fins et typographie classique soignée.',
    defaultAccent: 'slate',
    defaultFont: 'georgia',
    hasSidebar: false,
  },
  {
    id: 'cl_vanguard',
    name: 'Vanguard Banner',
    nameFr: 'Bannière Avant-Garde',
    category: 'modern',
    summary: 'Full-width colored header banner with bold white name and crisp structured subject callout.',
    summaryFr: 'Bannière pleine largeur colorée avec nom en blanc et encadré d’objet structuré.',
    defaultAccent: 'cobalt',
    defaultFont: 'poppins',
    hasSidebar: false,
  },
  {
    id: 'cl_atelier',
    name: 'Atelier Editorial',
    nameFr: 'Atelier Éditorial',
    category: 'creative',
    summary: 'Asymmetric magazine-style split header with oversized name on left and right-aligned contact block.',
    summaryFr: 'En-tête asymétrique style éditorial avec nom marqué à gauche et coordonnées alignées à droite.',
    defaultAccent: 'indigo',
    defaultFont: 'fraunces',
    hasSidebar: false,
  },
  {
    id: 'cl_monolith',
    name: 'Monolith Dark Rail',
    nameFr: 'Monolithe Sombre',
    category: 'executive',
    summary: 'Deep navy-slate vertical rail with crisp white details paired with a bright, uncluttered letter sheet.',
    summaryFr: 'Colonne latérale bleu nuit profonde avec texte blanc et page de lettre lumineuse.',
    defaultAccent: 'cobalt',
    defaultFont: 'jakarta',
    hasSidebar: true,
  },
  {
    id: 'cl_oxford',
    name: 'Oxford Framed',
    nameFr: 'Cadre Oxford',
    category: 'classic',
    summary: 'Framed stationery page with thin outer border, centered monogram crest, and formal letter proportions.',
    summaryFr: 'Papier à en-tête encadré d’un filet fin, monogramme centré et proportions formelles.',
    defaultAccent: 'burgundy',
    defaultFont: 'garamond',
    hasSidebar: false,
  },
  {
    id: 'cl_cobalt_frame',
    name: 'Cobalt Spine',
    nameFr: 'Tranche Cobalt',
    category: 'modern',
    summary: 'Full-height solid vertical accent spine along the page edge with a tinted subject ribbon.',
    summaryFr: 'Bande verticale colorée sur toute la hauteur de page avec bandeau d’objet subtil.',
    defaultAccent: 'cobalt',
    defaultFont: 'lato',
    hasSidebar: false,
  },
  {
    id: 'cl_aurora',
    name: 'Aurora Soft Band',
    nameFr: 'Bandeau Doux Aurora',
    category: 'modern',
    summary: 'Softly tinted top header band with clean sans-serif hierarchy and airy paragraph rhythm.',
    summaryFr: 'Bandeau supérieur légèrement teinté avec hiérarchie moderne et paragraphes aérés.',
    defaultAccent: 'sky',
    defaultFont: 'jakarta',
    hasSidebar: false,
  },
  {
    id: 'cl_swiss_grid',
    name: 'Swiss Correspondence',
    nameFr: 'Grille Suisse',
    category: 'minimal',
    summary: 'Precision 2-column Swiss layout placing date and recipient in the left margin beside the letter body.',
    summaryFr: 'Grille suisse à deux colonnes plaçant la date et le destinataire dans la marge gauche.',
    defaultAccent: 'ink',
    defaultFont: 'helvetica',
    hasSidebar: true,
  },
  {
    id: 'cl_executive_slate',
    name: 'Executive Slate',
    nameFr: 'Direction Ardoise',
    category: 'executive',
    summary: 'Authoritative dark navy header block with crisp accent rule designed for leadership applications.',
    summaryFr: 'En-tête bleu marine statutaire souligné d’un filet d’accent pour les postes de direction.',
    defaultAccent: 'slate',
    defaultFont: 'notoserif',
    hasSidebar: false,
  },
  {
    id: 'cl_minimal_line',
    name: 'Nordic Minimal',
    nameFr: 'Minimaliste Nordique',
    category: 'minimal',
    summary: 'Pure typographic clarity with uppercase tracked sender line, hairline rule, and wide calm margins.',
    summaryFr: 'Clarté typographique pure avec en-tête espacé, filet discret et marges généreuses.',
    defaultAccent: 'ink',
    defaultFont: 'notosans',
    hasSidebar: false,
  },
  {
    id: 'cl_arch',
    name: 'Circulaire Arch',
    nameFr: 'Arche Circulaire',
    category: 'creative',
    summary: 'Curved arch sidebar accent with soft tinted panel and matching lower curve for standout presentation.',
    summaryFr: 'Colonne latérale ornée d’une arche courbée et rappel visuel en pied de page.',
    defaultAccent: 'cobalt',
    defaultFont: 'jakarta',
    hasSidebar: true,
  },
  {
    id: 'cl_chronicle',
    name: 'Chronicle Masthead',
    nameFr: 'En-tête Chronique',
    category: 'creative',
    summary: 'Bold double-rule editorial masthead with serif title and subtle accented opening letter styling.',
    summaryFr: 'En-tête éditorial à double filet épais, titre serif et élégante lettrine d’ouverture.',
    defaultAccent: 'espresso',
    defaultFont: 'georgia',
    hasSidebar: false,
  },
  {
    id: 'cl_horizon',
    name: 'Horizon Split',
    nameFr: 'Horizon Bicolore',
    category: 'modern',
    summary: 'Two-tone split header combining a solid accent identity block with a clean light contact block.',
    summaryFr: 'En-tête bicolore combinant bloc identité coloré et bloc coordonnées lumineux.',
    defaultAccent: 'teal',
    defaultFont: 'lato',
    hasSidebar: false,
  },
  {
    id: 'cl_veritas',
    name: 'Veritas Legal',
    nameFr: 'Juridique Veritas',
    category: 'classic',
    summary: 'Traditional corporate & legal format with right-aligned sender block and bold RE: subject rule.',
    summaryFr: 'Format juridique et institutionnel traditionnel avec expéditeur aligné à droite et objet souligné.',
    defaultAccent: 'ink',
    defaultFont: 'times',
    hasSidebar: false,
  },
  {
    id: 'cl_studio_badge',
    name: 'Studio Monogram',
    nameFr: 'Monogramme Studio',
    category: 'creative',
    summary: 'Distinctive initials monogram badge beside your name and role for modern design & business letters.',
    summaryFr: 'Badge monogramme à vos initiales aux côtés de votre nom pour un style moderne et mémorable.',
    defaultAccent: 'indigo',
    defaultFont: 'poppins',
    hasSidebar: false,
  },
  {
    id: 'cl_summit',
    name: 'Summit Brief',
    nameFr: 'Note Sommet',
    category: 'executive',
    summary: 'Structured correspondence card highlighting recipient, date, and subject in a crisp summary panel.',
    summaryFr: 'Encadré structuré mettant en valeur destinataire, date et objet en tête de lettre.',
    defaultAccent: 'pine',
    defaultFont: 'jakarta',
    hasSidebar: false,
  },
  {
    id: 'cl_metro',
    name: 'Metro Full Color',
    nameFr: 'Métro Couleur',
    category: 'modern',
    summary: 'Full-bleed solid accent sidebar with crisp white contact stack and high-contrast modern structure.',
    summaryFr: 'Colonne latérale pleine couleur avec coordonnées blanches et structure contemporaine.',
    defaultAccent: 'cobalt',
    defaultFont: 'jakarta',
    hasSidebar: true,
  },
  {
    id: 'cl_prestige',
    name: 'Prestige Letterhead',
    nameFr: 'Papier Prestige',
    category: 'executive',
    summary: 'Executive stationery with wide-spaced centered letterhead and a subtle matching footer contact bar.',
    summaryFr: 'Papier à en-tête de direction centré avec bandeau discret de coordonnées en pied de page.',
    defaultAccent: 'cobalt',
    defaultFont: 'garamond',
    hasSidebar: false,
  },
];

const LEGACY_MAP: Record<BuiltInTemplateId, CoverLetterTemplateId> = {
  circulaire: 'cl_arch',
  elegant: 'cl_monolith',
  moderne: 'cl_metro',
  swiss: 'cl_swiss_grid',
  editorial: 'cl_atelier',
  executive: 'cl_diplomat',
  technical: 'cl_minimal_line',
};

export function resolveCoverLetterTemplateId(
  id: CoverLetterTemplateId | BuiltInTemplateId | string | undefined
): CoverLetterTemplateId {
  if (!id) return 'cl_sovereign';
  if (COVER_LETTER_TEMPLATES.some((t) => t.id === id)) {
    return id as CoverLetterTemplateId;
  }
  if (id in LEGACY_MAP) {
    return LEGACY_MAP[id as BuiltInTemplateId];
  }
  return 'cl_sovereign';
}

export function getCoverLetterTemplateMeta(
  id: CoverLetterTemplateId | BuiltInTemplateId | string | undefined
): CoverLetterTemplateMeta {
  const resolved = resolveCoverLetterTemplateId(id);
  return (
    COVER_LETTER_TEMPLATES.find((t) => t.id === resolved) ||
    COVER_LETTER_TEMPLATES[0]
  );
}

export function buildSampleCoverLetterForTemplate(
  templateId: CoverLetterTemplateId,
  locale: UILocale,
  profileDefaults?: ProfileDefaults
): CoverLetterDocument {
  const meta = getCoverLetterTemplateMeta(templateId);
  const firstName = profileDefaults?.firstName?.trim() || (locale === 'fr' ? 'Camille' : 'Clara');
  const lastName = profileDefaults?.lastName?.trim() || (locale === 'fr' ? 'Laurent' : 'Lindholm');
  const role =
    profileDefaults?.role?.trim() ||
    (locale === 'fr' ? 'Responsable Opérations & Produit' : 'Operations & Product Lead');
  const city = profileDefaults?.city?.trim() || (locale === 'fr' ? 'Paris' : 'London');
  const today = new Date().toISOString().slice(0, 10);

  return {
    id: createId('ltr_prev'),
    title: locale === 'fr' ? meta.nameFr : meta.name,
    updatedAt: new Date().toISOString(),
    linkedCvId: '',
    linkedApplicationId: '',
    templateId,
    design: {
      accent: meta.defaultAccent,
      font: 'swiss',
      fontFamily: meta.defaultFont,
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
      firstName,
      lastName,
      role,
      useRoleAsTitle: false,
      email: profileDefaults?.email?.trim() || `${firstName.toLowerCase()}.${lastName.toLowerCase()}@email.com`,
      phone: profileDefaults?.phone?.trim() || (locale === 'fr' ? '+33 6 12 45 89 00' : '+44 7700 900421'),
      address: profileDefaults?.address?.trim() || (locale === 'fr' ? '24 Rue de Rivoli' : '42 King Street'),
      postalCode: profileDefaults?.postalCode?.trim() || (locale === 'fr' ? '75004' : 'WC2E 8JS'),
      city,
      photoUrl: profileDefaults?.photoUrl || PORTRAIT_ASSETS.designer,
    },
    recipient: {
      company: locale === 'fr' ? 'Atelier Horizon SAS' : 'Meridian Group Ltd',
      contactName: locale === 'fr' ? 'Thomas Mercier' : 'Sarah Mitchell',
      department: locale === 'fr' ? 'Direction des Ressources Humaines' : 'Talent Acquisition',
      address: locale === 'fr' ? '18 Avenue des Champs-Élysées' : '14 Bishopsgate',
      postalCode: locale === 'fr' ? '75008' : 'EC2N 4BQ',
      city,
    },
    date: today,
    city,
    subject:
      locale === 'fr'
        ? `Candidature au poste de ${role}`
        : `Application for ${role}`,
    greeting: locale === 'fr' ? 'Madame, Monsieur,' : 'Dear Sarah Mitchell,',
    body:
      locale === 'fr'
        ? "Je vous adresse ma candidature pour le poste proposé au sein de votre équipe. Fort(e) d'une expérience solide en coordination de projets, relation clients et amélioration continue, je souhaite mettre ma rigueur et mon sens des responsabilités au service de vos objectifs.\n\nAu cours de mes précédentes missions, j'ai piloté des initiatives transverses ayant permis d'améliorer la qualité de service et la fluidité des opérations au quotidien. Votre exigence professionnelle et la clarté de votre vision correspondent pleinement aux valeurs que je défends.\n\nJe serais ravi(e) de vous rencontrer lors d'un entretien afin de vous présenter plus en détail mon parcours et la valeur ajoutée que je peux apporter à votre organisation."
        : "I am writing to express my strong interest in joining your team. Over the past several years, I have focused on leading high-impact initiatives, improving daily workflows, and collaborating across teams to deliver dependable, measurable results.\n\nIn my recent work, I streamlined core operational processes, strengthened stakeholder communication, and mentored colleagues to maintain consistently high standards under tight deadlines. I admire your organization's reputation for excellence and would be proud to contribute my experience to your upcoming goals.\n\nThank you for your time and consideration. I would welcome the opportunity to speak with you about how my background aligns with your team's needs.",
    closing:
      locale === 'fr'
        ? "Je vous prie d'agréer, Madame, Monsieur, mes salutations distinguées,"
        : 'Sincerely,',
    signatureName: `${firstName} ${lastName}`.trim(),
    signatureImage: '',
  };
}
