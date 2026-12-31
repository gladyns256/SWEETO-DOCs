import { ALL_PROFESSION_TEMPLATES } from './professionTemplates';
import { COVER_LETTER_TEMPLATES } from './coverLetterTemplates';
import {
  isCoverLetterTemplateFree,
  isProfessionTemplateFree,
} from './templateAccess';
import { EditableDocBlock } from '../utils/documentEditor';

export type MarketplaceCategory =
  | 'cv'
  | 'business'
  | 'letters'
  | 'education'
  | 'productivity'
  | 'personal';

export type TemplateStyleTag = 'Modern' | 'Minimal' | 'Professional' | 'Creative';

export type TemplateEditorTarget =
  | 'cv-profession'
  | 'cover-letter'
  | 'smart-letter'
  | 'invoice'
  | 'word';

export interface MarketplaceTemplate {
  id: string;
  slug: string;
  titleEn: string;
  titleFr: string;
  descriptionEn: string;
  descriptionFr: string;
  category: MarketplaceCategory;
  language: 'FR & EN' | 'EN' | 'FR';
  format: 'Editable' | 'DOCX / PDF' | 'PDF';
  pageSize: 'A4' | 'US Letter';
  pageCount: number;
  style: TemplateStyleTag;
  pricing: 'free' | 'pro';
  featured: boolean;
  popularity: number;
  createdAt: string;
  accentHex: string;
  editorTarget: TemplateEditorTarget;
  /** Reference ID for profession CV or cover letter template */
  sourceRefId?: string;
  /** Pre-built Word document blocks for Education/Business/Productivity/Personal templates */
  wordSeedBlocks?: Omit<EditableDocBlock, 'id'>[];
  includedEn: string[];
  includedFr: string[];
}

const CURATED_NON_CV_TEMPLATES: MarketplaceTemplate[] = [
  // BUSINESS
  {
    id: 'tpl_biz_invoice_pro',
    slug: 'business-invoice-fcfa',
    titleEn: 'Business Invoice (Facture Pro)',
    titleFr: 'Facture Professionnelle (FCFA / Multi-devises)',
    descriptionEn:
      'Clean commercial invoice with automatic line totals, configurable TVA/tax, discount, logo branding, PAID stamp, and WhatsApp-ready PDF.',
    descriptionFr:
      'Facture commerciale propre avec calcul automatique, TVA configurable, remise, logo, tampon PAYÉ et PDF prêt pour WhatsApp.',
    category: 'business',
    language: 'FR & EN',
    format: 'PDF',
    pageSize: 'A4',
    pageCount: 1,
    style: 'Professional',
    pricing: 'free',
    featured: true,
    popularity: 99,
    createdAt: '2026-12-20',
    accentHex: '#092D64',
    editorTarget: 'invoice',
    includedEn: ['Auto-calculating line items', 'TVA & discount toggles', 'Wave / MoMo / Card note', 'Signature & PAID stamp'],
    includedFr: ['Calcul automatique des lignes', 'TVA et remise configurables', 'Note Wave / Orange / MoMo', 'Signature et tampon PAYÉ'],
  },
  {
    id: 'tpl_biz_proposal',
    slug: 'business-proposal-executive',
    titleEn: 'Executive Business Proposal',
    titleFr: 'Proposition Commerciale & Devis Projet',
    descriptionEn:
      'Structured client proposal with executive summary, scope of work, project timeline, deliverables, pricing table, and approval signature.',
    descriptionFr:
      'Proposition commerciale structurée avec synthèse, périmètre, calendrier, livrables, budget estimatif et bloc de validation.',
    category: 'business',
    language: 'FR & EN',
    format: 'DOCX / PDF',
    pageSize: 'A4',
    pageCount: 2,
    style: 'Modern',
    pricing: 'free',
    featured: true,
    popularity: 94,
    createdAt: '2026-12-24',
    accentHex: '#2463EB',
    editorTarget: 'word',
    wordSeedBlocks: [
      { type: 'heading', text: 'Executive Summary / Synthèse du Projet', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Prepared for [Client Name] by [Your Company]. This proposal outlines our recommended strategy, deliverables, timeline, and investment to achieve your objectives.', align: 'left' },
      { type: 'heading', text: 'Scope of Work & Deliverables', bold: true, align: 'left' },
      { type: 'bullet', text: 'Phase 1 — Discovery & Requirements Audit (Week 1)', align: 'left' },
      { type: 'bullet', text: 'Phase 2 — Design, Implementation & Quality Review (Weeks 2–3)', align: 'left' },
      { type: 'bullet', text: 'Phase 3 — Delivery, Training & Post-Launch Support (Week 4)', align: 'left' },
      { type: 'heading', text: 'Investment & Payment Terms', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Total Estimated Investment: [Amount FCFA / EUR / USD]. Terms: 40% upon kickoff, 60% upon final acceptance.', align: 'left' },
      { type: 'divider', text: '', align: 'left' },
      { type: 'paragraph', text: 'Approved by: ________________________   Date: ____ / ____ / 2026', align: 'left' },
    ],
    includedEn: ['Executive summary block', '3-phase scope & deliverables', 'Budget & payment terms', 'Client sign-off block'],
    includedFr: ['Synthèse exécutive', 'Périmètre en 3 phases', 'Budget & conditions de paiement', 'Bloc de signature client'],
  },
  {
    id: 'tpl_biz_service_contract',
    slug: 'service-agreement-contract',
    titleEn: 'Service Agreement Contract',
    titleFr: 'Contrat de Prestation de Services',
    descriptionEn:
      'Clear freelance or agency service contract covering scope, fees, confidentiality, IP ownership, and termination clauses (review with local counsel).',
    descriptionFr:
      'Contrat clair de prestation de services (missions, honoraires, confidentialité, propriété intellectuelle et résiliation).',
    category: 'business',
    language: 'FR & EN',
    format: 'DOCX / PDF',
    pageSize: 'A4',
    pageCount: 2,
    style: 'Professional',
    pricing: 'pro',
    featured: false,
    popularity: 88,
    createdAt: '2026-12-26',
    accentHex: '#0F244D',
    editorTarget: 'word',
    wordSeedBlocks: [
      { type: 'heading', text: '1. Parties to the Agreement', bold: true, align: 'left' },
      { type: 'paragraph', text: 'This Service Agreement is entered into on [Date] between [Service Provider Name] ("Provider") and [Client Company / Name] ("Client").', align: 'left' },
      { type: 'heading', text: '2. Scope of Services', bold: true, align: 'left' },
      { type: 'paragraph', text: 'The Provider agrees to perform the following services with professional diligence: [Describe services and deliverables].', align: 'left' },
      { type: 'heading', text: '3. Compensation & Payment Schedule', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Client agrees to pay [Amount & Currency] payable via [Wave / Bank Transfer / Mobile Money] within [15] days of invoice.', align: 'left' },
      { type: 'heading', text: '4. Confidentiality & Signatures', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Both parties agree to maintain confidentiality over proprietary information shared during the engagement. Note: Have legal agreements reviewed for your local jurisdiction.', align: 'left' },
    ],
    includedEn: ['Parties & effective date', 'Scope & deliverables clause', 'Fee & payment terms', 'Confidentiality & signature'],
    includedFr: ['Identification des parties', 'Objet & livrables', 'Modalités financières', 'Confidentialité & signatures'],
  },
  // EDUCATION
  {
    id: 'tpl_edu_apa_paper',
    slug: 'apa-academic-research-paper',
    titleEn: 'APA Academic Research Paper',
    titleFr: 'Mémoire / Rapport Académique (Format APA)',
    descriptionEn:
      'Clean university research paper layout with title block, abstract, structured methodology, results, discussion, and APA references list.',
    descriptionFr:
      'Mise en page universitaire structurée avec résumé (Abstract), introduction, méthodologie, résultats, discussion et bibliographie APA.',
    category: 'education',
    language: 'FR & EN',
    format: 'DOCX / PDF',
    pageSize: 'A4',
    pageCount: 3,
    style: 'Minimal',
    pricing: 'free',
    featured: true,
    popularity: 92,
    createdAt: '2026-12-27',
    accentHex: '#1E293B',
    editorTarget: 'word',
    wordSeedBlocks: [
      { type: 'subheading', text: '[Student Full Name] · [University / Department] · [Course & Date]', bold: false, align: 'center' },
      { type: 'heading', text: 'Abstract', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Write a concise 150–250 word overview of your research question, methodology, key findings, and main conclusion.', align: 'left' },
      { type: 'heading', text: '1. Introduction', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Present the background context, problem statement, and objectives of your study with relevant literature citations.', align: 'left' },
      { type: 'heading', text: '2. Methodology & Findings', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Describe your participants, instruments, data collection approach, and primary analytical findings clearly.', align: 'left' },
      { type: 'heading', text: 'References', bold: true, align: 'left' },
      { type: 'bullet', text: 'Author, A. A. (2025). Title of work. Publisher / Journal Name.', align: 'left' },
    ],
    includedEn: ['Title & institution header', 'Abstract section', 'Methodology & results', 'APA references section'],
    includedFr: ['En-tête universitaire', 'Résumé (Abstract)', 'Méthodologie & résultats', 'Bibliographie APA'],
  },
  {
    id: 'tpl_edu_internship_report',
    slug: 'student-internship-report',
    titleEn: 'Student Internship Report',
    titleFr: 'Rapport de Stage Académique',
    descriptionEn:
      'Ready-to-fill internship report template covering acknowledgments, company presentation, assigned missions, skills gained, and conclusion.',
    descriptionFr:
      'Modèle complet de rapport de stage : remerciements, présentation de l’entreprise, missions réalisées, acquis et conclusion.',
    category: 'education',
    language: 'FR & EN',
    format: 'DOCX / PDF',
    pageSize: 'A4',
    pageCount: 3,
    style: 'Professional',
    pricing: 'free',
    featured: false,
    popularity: 89,
    createdAt: '2026-12-27',
    accentHex: '#2463EB',
    editorTarget: 'word',
    wordSeedBlocks: [
      { type: 'heading', text: 'Remerciements / Acknowledgments', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Je tiens à remercier mon maître de stage [Nom], toute l’équipe de [Entreprise] ainsi que mon encadrant pédagogique pour leur accompagnement.', align: 'left' },
      { type: 'heading', text: '1. Présentation de l’organisme d’accueil', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Décrivez le secteur d’activité, l’historique, l’organisation et les services principaux de l’entreprise.', align: 'left' },
      { type: 'heading', text: '2. Missions réalisées & Résultats', bold: true, align: 'left' },
      { type: 'bullet', text: 'Mission 1 : [Décrivez l’objectif, les outils utilisés et le résultat obtenu].', align: 'left' },
      { type: 'bullet', text: 'Mission 2 : [Décrivez votre contribution concrète].', align: 'left' },
      { type: 'heading', text: '3. Bilan & Perspectives', bold: true, align: 'left' },
      { type: 'paragraph', text: 'Résumez les compétences techniques et humaines acquises durant ce stage et son impact sur votre projet professionnel.', align: 'left' },
    ],
    includedEn: ['Acknowledgments page', 'Host organization overview', 'Missions & achievements', 'Skills & career takeaway'],
    includedFr: ['Page de remerciements', 'Présentation de l’entreprise', 'Missions & résultats', 'Bilan des compétences'],
  },
  // PRODUCTIVITY
  {
    id: 'tpl_prod_meeting_notes',
    slug: 'executive-meeting-minutes',
    titleEn: 'Meeting Notes & Action Items',
    titleFr: 'Compte-Rendu de Réunion & Plan d’Action',
    descriptionEn:
      'Crisp structured meeting minutes with attendees, agenda topics, key decisions, owners, and due dates.',
    descriptionFr:
      'Compte-rendu structuré avec participants, ordre du jour, décisions clés, responsables et échéances.',
    category: 'productivity',
    language: 'FR & EN',
    format: 'DOCX / PDF',
    pageSize: 'A4',
    pageCount: 1,
    style: 'Minimal',
    pricing: 'free',
    featured: false,
    popularity: 86,
    createdAt: '2026-12-28',
    accentHex: '#047857',
    editorTarget: 'word',
    wordSeedBlocks: [
      { type: 'subheading', text: 'Date: [DD/MM/2026]  ·  Location / Link: [Room / Meet]  ·  Facilitator: [Name]', bold: false, align: 'left' },
      { type: 'heading', text: 'Attendees', bold: true, align: 'left' },
      { type: 'paragraph', text: '[List present participants and absent members].', align: 'left' },
      { type: 'heading', text: 'Key Discussion & Decisions', bold: true, align: 'left' },
      { type: 'bullet', text: 'Decision 1 — [Summary of agreement]', align: 'left' },
      { type: 'bullet', text: 'Decision 2 — [Summary of agreement]', align: 'left' },
      { type: 'heading', text: 'Action Items & Deadlines', bold: true, align: 'left' },
      { type: 'bullet', text: '[Owner Name] — [Task description] — Due: [Date]', align: 'left' },
      { type: 'bullet', text: '[Owner Name] — [Task description] — Due: [Date]', align: 'left' },
    ],
    includedEn: ['Date & attendees header', 'Decisions summary', 'Action items with owners', 'Instant DOCX/PDF export'],
    includedFr: ['Date & liste des participants', 'Synthèse des décisions', 'Plan d’action & échéances', 'Export DOCX / PDF instantané'],
  },
  // LETTERS & PERSONAL
  {
    id: 'tpl_let_visa_cover',
    slug: 'official-visa-letter-studio',
    titleEn: 'Official Visa & Embassy Letter',
    titleFr: 'Lettre Officielle de Demande de Visa',
    descriptionEn:
      'Embassy-ready bilingual letter template for tourist, business, or study visa applications with travel dates, sponsorship, and formal closing.',
    descriptionFr:
      'Modèle officiel prêt pour ambassade/consulat (visa tourisme, affaires ou études) avec dates de séjour, prise en charge et formule protocolaire.',
    category: 'letters',
    language: 'FR & EN',
    format: 'Editable',
    pageSize: 'A4',
    pageCount: 1,
    style: 'Professional',
    pricing: 'free',
    featured: true,
    popularity: 96,
    createdAt: '2026-12-25',
    accentHex: '#092D64',
    editorTarget: 'smart-letter',
    includedEn: ['Guided sender/embassy form', 'AI formal tone polish', 'FR ↔ EN translation', 'E-signature + PDF/DOCX'],
    includedFr: ['Formulaire guidé expéditeur/ambassade', 'Correction de ton IA', 'Traduction FR ↔ EN', 'Signature + PDF/DOCX'],
  },
  {
    id: 'tpl_pers_attestation_honneur',
    slug: 'sworn-declaration-attestation',
    titleEn: 'Sworn Declaration (Attestation sur l’honneur)',
    titleFr: 'Attestation sur l’Honneur Officielle',
    descriptionEn:
      'Standard administrative declaration template ready for housing, banking, school, or embassy paperwork with city, date, and signature.',
    descriptionFr:
      'Modèle administratif standard pour démarches de logement, banque, école ou ambassade avec ville, date et signature.',
    category: 'personal',
    language: 'FR & EN',
    format: 'Editable',
    pageSize: 'A4',
    pageCount: 1,
    style: 'Minimal',
    pricing: 'free',
    featured: false,
    popularity: 91,
    createdAt: '2026-12-26',
    accentHex: '#1E293B',
    editorTarget: 'smart-letter',
    includedEn: ['Identity & address block', 'Formal legal wording', 'City, date & signature', 'Print-ready A4 PDF'],
    includedFr: ['Bloc identité & adresse', 'Formule juridique standard', 'Fait à, date & signature', 'PDF A4 prêt à imprimer'],
  },
];

/**
 * Unified catalog combining curated multi-category templates + all profession CV templates + cover letters.
 */
export function buildMarketplaceTemplates(): MarketplaceTemplate[] {
  const cvTemplates: MarketplaceTemplate[] = ALL_PROFESSION_TEMPLATES.map((preset, idx) => {
    const isFree = isProfessionTemplateFree(preset.id);
    const styleMap: Record<string, TemplateStyleTag> = {
      swiss: 'Minimal',
      editorial: 'Minimal',
      executive: 'Professional',
      moderne: 'Modern',
      circulaire: 'Modern',
      elegant: 'Creative',
      technical: 'Modern',
    };
    return {
      id: `tpl_cv_${preset.id}`,
      slug: `cv-${preset.id.replace(/_/g, '-')}`,
      titleEn: `${preset.name} CV`,
      titleFr: `CV ${preset.nameFr}`,
      descriptionEn: preset.requirementsSummary || `Tailored ${preset.name} resume template with ATS-ready structure and matching fields.`,
      descriptionFr: preset.requirementsSummaryFr || `Modèle de CV ${preset.nameFr} prêt ATS avec rubriques métiers adaptées.`,
      category: 'cv',
      language: 'FR & EN',
      format: 'Editable',
      pageSize: 'A4',
      pageCount: 1,
      style: styleMap[preset.layout] || 'Professional',
      pricing: isFree ? 'free' : 'pro',
      featured: idx < 4,
      popularity: Math.max(50, 98 - idx),
      createdAt: '2026-12-15',
      accentHex: '#2463EB',
      editorTarget: 'cv-profession',
      sourceRefId: preset.id,
      includedEn: [
        'ATS-structured profession sections',
        'Live A4 & US Letter preview',
        'AI bullet & summary polish',
        'Vector PDF & Word (.docx) export',
      ],
      includedFr: [
        'Rubriques métiers structurées ATS',
        'Aperçu en direct A4 & US Letter',
        'Amélioration IA des expériences',
        'Export PDF vectoriel & Word (.docx)',
      ],
    };
  });

  const letterTemplates: MarketplaceTemplate[] = COVER_LETTER_TEMPLATES.slice(0, 10).map(
    (tpl, idx) => {
      const isFree = isCoverLetterTemplateFree(tpl.id);
      return {
        id: `tpl_ltr_${tpl.id}`,
        slug: `letter-${tpl.id.replace(/_/g, '-')}`,
        titleEn: `${tpl.name} Cover Letter`,
        titleFr: `Lettre de Motivation ${tpl.nameFr}`,
        descriptionEn: tpl.summary,
        descriptionFr: tpl.summaryFr,
        category: 'letters',
        language: 'FR & EN',
        format: 'Editable',
        pageSize: 'A4',
        pageCount: 1,
        style: idx % 3 === 0 ? 'Professional' : idx % 3 === 1 ? 'Modern' : 'Minimal',
        pricing: isFree ? 'free' : 'pro',
        featured: idx < 2,
        popularity: 85 - idx,
        createdAt: '2026-12-18',
        accentHex: '#092D64',
        editorTarget: 'cover-letter',
        sourceRefId: tpl.id,
        includedEn: ['Matching letterhead typography', 'Sender & recipient blocks', 'AI rewrite & tone adjust', 'PDF & DOCX export'],
        includedFr: ['En-tête assorti au CV', 'Blocs expéditeur & destinataire', 'Correction IA du ton', 'Export PDF & DOCX'],
      };
    }
  );

  return [...CURATED_NON_CV_TEMPLATES, ...cvTemplates, ...letterTemplates];
}

export const ALL_MARKETPLACE_TEMPLATES: MarketplaceTemplate[] = buildMarketplaceTemplates();

export function findMarketplaceTemplateBySlug(slug: string): MarketplaceTemplate | undefined {
  const clean = (slug || '').trim().toLowerCase();
  return ALL_MARKETPLACE_TEMPLATES.find((t) => t.slug.toLowerCase() === clean);
}

const FAVORITES_KEY = 'sweeto_template_favorites_v1';

export function loadFavoriteTemplateSlugs(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteTemplateSlug(current: string[], slug: string): string[] {
  const exists = current.includes(slug);
  const next = exists ? current.filter((s) => s !== slug) : [...current, slug];
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
