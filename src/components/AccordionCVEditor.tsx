import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileText,
  FileUp,
  Globe,
  GraduationCap,
  GripVertical,
  Heart,
  Layers,
  Loader2,
  MoreVertical,
  PenLine,
  Plus,
  QrCode,
  Sparkles,
  Star,
  Target,
  Trash2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { STRINGS } from '../data/i18n';
import {
  createId,
  getDefaultSectionLabel,
  OPTIONAL_PERSONAL_FIELD_KEYS,
  OPTIONAL_SECTION_KEYS,
  PORTRAIT_ASSETS,
} from '../data/presets';
import {
  CVDocument,
  CVSectionKey,
  OptionalSectionKey,
  PersonalOptionalFieldKey,
  UILocale,
} from '../types/cv';
import { CustomSelect } from './CustomSelect';
import { MonthYearPicker } from './MonthYearPicker';
import { SignatureModal } from './SignatureModal';
import { InlineAIActions } from './InlineAIActions';
import { SectionExplainer } from './SectionExplainer';
import { CVQrCodeBadge } from './CVQrCodeBadge';

const CITY_SUGGESTIONS = [
  'Paris',
  'Lyon',
  'Marseille',
  'Toulouse',
  'Bordeaux',
  'Lille',
  'Nantes',
  'Strasbourg',
  'London',
  'New York',
  'San Francisco',
  'Stockholm',
  'Zurich',
  'Geneva',
  'Brussels',
  'Berlin',
  'Amsterdam',
  'Montreal',
  'Toronto',
  'Madrid',
  'Milan',
  'Dublin',
];

const LANGUAGE_SUGGESTIONS = [
  'English',
  'French',
  'Spanish',
  'German',
  'Italian',
  'Portuguese',
  'Dutch',
  'Swedish',
  'Arabic',
  'Mandarin',
  'Japanese',
];

const LANGUAGE_LEVELS = {
  en: [
    'Native / Bilingual',
    'Fluent (C2)',
    'Advanced (C1)',
    'Upper Intermediate (B2)',
    'Intermediate (B1)',
    'Elementary (A2)',
    'Beginner (A1)',
  ],
  fr: [
    'Langue maternelle',
    'Bilingue / Courant (C2)',
    'Avancé (C1)',
    'Intermédiaire supérieur (B2)',
    'Intermédiaire (B1)',
    'Élémentaire (A2)',
    'Débutant (A1)',
  ],
};

const QUICK_SKILLS = {
  en: [
    'Project Management',
    'Communication',
    'Customer Service',
    'Data Analysis',
    'Microsoft Excel',
    'Leadership',
    'Teamwork',
    'Problem Solving',
    'Time Management',
    'First Aid & Safety',
    'Figma',
    'Python',
    'SQL',
  ],
  fr: [
    'Gestion de projet',
    'Communication',
    'Service client',
    'Analyse de données',
    'Microsoft Excel',
    'Leadership',
    "Travail d'équipe",
    'Résolution de problèmes',
    'Gestion du temps',
    'Premiers secours',
    'Figma',
    'Python',
    'SQL',
  ],
};

const QUICK_LANGUAGES = {
  en: [
    'English',
    'French',
    'Spanish',
    'Arabic',
    'German',
    'Portuguese',
    'Italian',
    'Mandarin',
    'Hindi',
    'Swahili',
  ],
  fr: [
    'Français',
    'Anglais',
    'Espagnol',
    'Arabe',
    'Allemand',
    'Portugais',
    'Italien',
    'Mandarin',
    'Hindi',
    'Swahili',
  ],
};

const QUICK_EXPERIENCES = {
  en: [
    'Operations Manager',
    'Customer Service Representative',
    'Police Officer',
    'Medical Doctor',
    'Registered Nurse',
    'Software Engineer',
    'Sales Associate',
    'Administrative Assistant',
    'Teacher',
    'Project Coordinator',
  ],
  fr: [
    'Responsable des opérations',
    'Chargé de clientèle',
    'Officier de police',
    'Médecin',
    'Infirmier / Infirmière',
    'Ingénieur logiciel',
    'Conseiller commercial',
    'Assistant administratif',
    'Enseignant',
    'Coordinateur de projet',
  ],
};

const QUICK_INTERNSHIPS = {
  en: [
    'Software Engineering Intern',
    'Clinical / Hospital Intern',
    'Marketing Intern',
    'Finance Intern',
    'Legal Intern',
    'Operations Intern',
  ],
  fr: [
    'Stagiaire ingénieur logiciel',
    'Stagiaire hospitalier',
    'Stagiaire marketing',
    'Stagiaire finance',
    'Stagiaire juridique',
    'Stagiaire opérations',
  ],
};

const QUICK_EDUCATION = {
  en: [
    "Bachelor's Degree",
    "Master's Degree",
    'High School Diploma',
    'Associate Degree',
    'Medical Degree (MD)',
    'Police Academy Diploma',
    'Vocational Certificate',
  ],
  fr: [
    'Licence / Bachelor',
    'Master',
    'Baccalauréat',
    'BTS / DUT',
    'Doctorat en médecine',
    "Diplôme d'école de police",
    'Certificat professionnel',
  ],
};

const QUICK_SUMMARIES: Record<UILocale, { label: string; text: string }[]> = {
  en: [
    {
      label: 'Experienced Professional',
      text: 'Results-driven professional with proven experience in daily operations, team collaboration, and delivering dependable outcomes under pressure. Committed to clear communication, reliability, and high standards.',
    },
    {
      label: 'Recent Graduate',
      text: 'Motivated graduate eager to apply academic training, analytical thinking, and strong work ethic in a dynamic team environment. Quick learner with solid communication and problem-solving skills.',
    },
    {
      label: 'Healthcare & Public Service',
      text: 'Dedicated and detail-oriented professional committed to safety, attentive service, and clear communication in fast-paced environments. Experienced in working collaboratively with multidisciplinary teams.',
    },
    {
      label: 'Technical & Operations',
      text: 'Structured problem-solver with hands-on experience streamlining workflows, troubleshooting issues, and maintaining accurate records. Focused on efficiency, quality, and measurable results.',
    },
  ],
  fr: [
    {
      label: 'Professionnel expérimenté',
      text: "Professionnel rigoureux doté d'une solide expérience en gestion opérationnelle, travail d'équipe et atteinte d'objectifs exigeants. Reconnu pour sa communication claire et sa fiabilité.",
    },
    {
      label: 'Jeune diplômé',
      text: "Jeune diplômé motivé souhaitant mettre sa formation, son esprit analytique et son dynamisme au service d'une équipe engagée. Grande capacité d'adaptation et d'apprentissage.",
    },
    {
      label: 'Santé & Service public',
      text: "Professionnel attentif et engagé, attaché à la sécurité, à la qualité de service et à l'accompagnement humain en environnement exigeant. Habitué au travail collaboratif.",
    },
    {
      label: 'Technique & Opérations',
      text: "Profil méthodique disposant d'une expérience concrète dans l'optimisation des processus, la résolution de problèmes techniques et le suivi rigoureux des activités.",
    },
  ],
};

const QUICK_SIMPLE_ENTRIES: Record<
  'courses' | 'extracurricular' | 'certifications' | 'achievements',
  Record<UILocale, string[]>
> = {
  courses: {
    en: [
      'Project Management Fundamentals',
      'Data Analytics Bootcamp',
      'First Aid & CPR Training',
      'Business Communication',
      'Excel for Business',
    ],
    fr: [
      'Fondamentaux de la gestion de projet',
      'Analyse de données',
      'Formation Premiers Secours',
      'Communication professionnelle',
      'Excel avancé',
    ],
  },
  certifications: {
    en: [
      'PMP Certification',
      'First Aid / CPR Certified',
      'AWS Cloud Practitioner',
      'Google Data Analytics',
      'Security License (SIA / Guard)',
      'CPR / BLS Healthcare Provider',
    ],
    fr: [
      'Certification PMP',
      'PSC1 / Premiers secours',
      'AWS Cloud Practitioner',
      'Google Data Analytics',
      'Carte professionnelle sécurité',
      'TOEIC / IELTS',
    ],
  },
  extracurricular: {
    en: [
      'Community Volunteering',
      'Student Association',
      'Youth Sports Coaching',
      'Charity Fundraising',
      'Local Mentoring',
    ],
    fr: [
      'Bénévolat associatif',
      'Association étudiante',
      'Encadrement sportif',
      'Collecte caritative',
      'Mentorat local',
    ],
  },
  achievements: {
    en: [
      'Employee of the Year',
      'Top Sales Performer',
      "Dean's List Honors",
      'Community Service Award',
      'Process Efficiency Award',
    ],
    fr: [
      "Employé de l'année",
      'Meilleur commercial',
      'Mention Très Bien',
      'Prix engagement citoyen',
      'Prix amélioration continue',
    ],
  },
};

const QUICK_INTERESTS = {
  en: ['Photography', 'Running', 'Reading', 'Travel', 'Design', 'Music', 'Volunteering'],
  fr: ['Photographie', 'Course à pied', 'Lecture', 'Voyages', 'Design', 'Musique', 'Bénévolat'],
};

const QUICK_QUALITIES = {
  en: ['Rigorous', 'Autonomous', 'Team spirit', 'Adaptable', 'Analytical', 'Creative'],
  fr: ['Rigoureux', 'Autonome', "Esprit d'équipe", 'Adaptable', 'Analytique', 'Créatif'],
};

interface AccordionCVEditorProps {
  doc: CVDocument;
  locale: UILocale;
  expandedSection: 'personal' | CVSectionKey | null;
  importingDocument?: boolean;
  onExpandSection: (section: 'personal' | CVSectionKey | null) => void;
  onChange: (updater: (prev: CVDocument) => CVDocument) => void;
  onImportCVFile: (file: File) => void;
  onOpenTemplateExtractor: () => void;
  onOpenLinkedinModal: () => void;
  onOpenAIDraft?: () => void;
  onOpenAIReview?: (tab: 'review' | 'tailor') => void;
  onNotify?: (msg: string, tone?: 'default' | 'error') => void;
}

const SOFT_INPUT =
  'w-full bg-[#F8FAFF] border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-sm text-[#092D64] placeholder:text-slate-400 hover:border-blue-300 focus:bg-white focus:border-[#2463EB] focus:outline-none focus:ring-4 focus:ring-[#2463EB]/10 transition-all';

const FIELD_LABEL = 'block text-[11.5px] font-bold text-[#1E3A5F] mb-1.5 tracking-tight';

const ADD_ENTRY_BTN =
  'inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-dashed border-blue-300 rounded-xl text-xs font-bold text-[#092D64] hover:border-[#2463EB] hover:bg-blue-50/70 hover:text-[#2463EB] transition-all';

const CHIP_ADD_BTN =
  'inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200/90 rounded-full text-xs font-semibold text-[#14233B] hover:border-[#2463EB] hover:text-[#2463EB] hover:bg-blue-50/70 shadow-2xs transition-all whitespace-nowrap';

const SUGGESTION_HINT = 'text-[11px] font-semibold text-slate-500 mb-2';

function getSectionIcon(key: 'personal' | CVSectionKey): React.ComponentType<{ className?: string }> {
  switch (key) {
    case 'personal':
      return User;
    case 'summary':
      return FileText;
    case 'experience':
    case 'internships':
      return Briefcase;
    case 'education':
    case 'courses':
      return GraduationCap;
    case 'skills':
      return Wrench;
    case 'languages':
      return Globe;
    case 'certifications':
    case 'achievements':
      return Award;
    case 'interests':
      return Heart;
    case 'qualities':
      return Star;
    case 'extracurricular':
      return BookOpen;
    default:
      return Layers;
  }
}

export const AccordionCVEditor: React.FC<AccordionCVEditorProps> = ({
  doc,
  locale,
  expandedSection,
  importingDocument = false,
  onExpandSection,
  onChange,
  onImportCVFile,
  onOpenTemplateExtractor,
  onOpenLinkedinModal,
  onOpenAIDraft,
  onOpenAIReview,
  onNotify,
}) => {
  const s = STRINGS[locale];
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [renamingKey, setRenamingKey] = useState<CVSectionKey | null>(null);
  const [draggedKey, setDraggedKey] = useState<CVSectionKey | null>(null);
  const [dragOverKey, setDragOverKey] = useState<CVSectionKey | null>(null);
  const [interestDraft, setInterestDraft] = useState('');
  const [qualityDraft, setQualityDraft] = useState('');
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const prevExpandedRef = useRef<'personal' | CVSectionKey | null>(expandedSection);

  useLayoutEffect(() => {
    const prev = prevExpandedRef.current;
    prevExpandedRef.current = expandedSection;

    if (!expandedSection || expandedSection === prev) return;

    const container = scrollContainerRef.current;
    const target = sectionRefs.current[expandedSection];
    if (!container || !target) return;

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const nextScrollTop = Math.max(
      0,
      container.scrollTop + (targetRect.top - containerRect.top) - 16
    );
    container.scrollTop = nextScrollTop;

    const updatedRect = target.getBoundingClientRect();
    if (updatedRect.top < 56 || updatedRect.top > window.innerHeight - 120) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + updatedRect.top - 72),
        behavior: 'auto',
      });
    }
  }, [expandedSection]);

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
          design: {
            ...prev.design,
            photoShape: prev.design.photoShape === 'hidden' ? 'rounded' : prev.design.photoShape,
          },
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addOptionalPersonalField = (key: PersonalOptionalFieldKey) => {
    onChange((prev) => {
      if (prev.personal.enabledOptionalFields.includes(key)) return prev;
      return {
        ...prev,
        personal: {
          ...prev.personal,
          enabledOptionalFields: [...prev.personal.enabledOptionalFields, key],
        },
      };
    });
  };

  const removeOptionalPersonalField = (key: PersonalOptionalFieldKey) => {
    onChange((prev) => ({
      ...prev,
      personal: {
        ...prev.personal,
        [key]: '',
        enabledOptionalFields: prev.personal.enabledOptionalFields.filter((k) => k !== key),
      },
    }));
  };

  const addCustomPersonalField = () => {
    onChange((prev) => ({
      ...prev,
      personal: {
        ...prev.personal,
        customFields: [
          ...prev.personal.customFields,
          { id: createId('cpf'), label: '', value: '' },
        ],
      },
    }));
  };

  const addOptionalSection = (key: OptionalSectionKey) => {
    onChange((prev) => {
      if (prev.activeSections.includes(key)) return prev;
      return {
        ...prev,
        activeSections: [...prev.activeSections, key],
      };
    });
    onExpandSection(key);
  };

  const addCustomSection = () => {
    const id = createId('custom') as `custom_${string}`;
    onChange((prev) => ({
      ...prev,
      activeSections: [...prev.activeSections, id],
      customSections: [
        ...prev.customSections,
        {
          id,
          title: s.customSection,
          items: [{ id: createId('ci'), title: '', subtitle: '', date: '', description: '' }],
        },
      ],
    }));
    onExpandSection(id);
    setRenamingKey(id);
  };

  const moveSection = (key: CVSectionKey, delta: -1 | 1) => {
    onChange((prev) => {
      const idx = prev.activeSections.indexOf(key);
      const nextIdx = idx + delta;
      if (idx === -1 || nextIdx < 0 || nextIdx >= prev.activeSections.length) return prev;
      const next = [...prev.activeSections];
      const [moved] = next.splice(idx, 1);
      next.splice(nextIdx, 0, moved);
      return { ...prev, activeSections: next };
    });
  };

  const removeSection = (key: CVSectionKey) => {
    onChange((prev) => ({
      ...prev,
      activeSections: prev.activeSections.filter((k) => k !== key),
      customSections: key.startsWith('custom_')
        ? prev.customSections.filter((c) => c.id !== key)
        : prev.customSections,
    }));
    if (expandedSection === key) onExpandSection(null);
    setOpenMenuKey(null);
  };

  const handleDropOnSection = (targetKey: CVSectionKey) => {
    if (!draggedKey || draggedKey === targetKey) {
      setDraggedKey(null);
      setDragOverKey(null);
      return;
    }
    onChange((prev) => {
      const order = [...prev.activeSections];
      const fromIdx = order.indexOf(draggedKey);
      const toIdx = order.indexOf(targetKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = order.splice(fromIdx, 1);
      order.splice(toIdx, 0, moved);
      return { ...prev, activeSections: order };
    });
    setDraggedKey(null);
    setDragOverKey(null);
  };

  const getSectionCount = (key: CVSectionKey): number => {
    switch (key) {
      case 'summary':
        return doc.summary.trim() ? 1 : 0;
      case 'education':
        return doc.education.length;
      case 'experience':
        return doc.experience.length;
      case 'skills':
        return doc.skills.length;
      case 'languages':
        return doc.languages.length;
      case 'interests':
        return doc.interests.length;
      case 'courses':
        return doc.courses.length;
      case 'internships':
        return doc.internships.length;
      case 'extracurricular':
        return doc.extracurricular.length;
      case 'references':
        return doc.references.length;
      case 'qualities':
        return doc.qualities.length;
      case 'certifications':
        return doc.certifications.length;
      case 'achievements':
        return doc.achievements.length;
      case 'signature':
        return doc.signature.typedName || doc.signature.drawnDataUrl ? 1 : 0;
      case 'footer':
        return doc.footerText.trim() ? 1 : 0;
      default: {
        const custom = doc.customSections.find((c) => c.id === key);
        return custom ? custom.items.length : 0;
      }
    }
  };

  const renderExperienceList = (field: 'experience' | 'internships') => {
    const items = doc[field];
    return (
      <div className="space-y-6 pt-2">
        {items.map((exp, idx) => (
          <div key={exp.id} className={idx > 0 ? 'pt-5 border-t border-zinc-200' : ''}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-zinc-500 font-mono tabular-nums">
                {String(idx + 1).padStart(2, '0')}. {exp.role || exp.company || s.addEntry}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    [field]: prev[field].filter((i) => i.id !== exp.id),
                  }))
                }
                className="p-1 text-zinc-400 hover:text-rose-700 transition-colors"
                title={s.delete}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={FIELD_LABEL}>{locale === 'fr' ? 'Poste' : 'Job title'}</label>
                <input
                  type="text"
                  value={exp.role}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((i) =>
                        i.id === exp.id ? { ...i, role: e.target.value } : i
                      ),
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div>
                <label className={FIELD_LABEL}>{locale === 'fr' ? 'Employeur' : 'Employer'}</label>
                <input
                  type="text"
                  value={exp.company}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((i) =>
                        i.id === exp.id ? { ...i, company: e.target.value } : i
                      ),
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div>
                <label className={FIELD_LABEL}>{locale === 'fr' ? 'Ville' : 'City'}</label>
                <input
                  type="text"
                  list="cv-cities-list"
                  value={exp.location}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((i) =>
                        i.id === exp.id ? { ...i, location: e.target.value } : i
                      ),
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={FIELD_LABEL}>{locale === 'fr' ? 'Date de début' : 'Start date'}</label>
                  <MonthYearPicker
                    value={exp.startDate}
                    locale={locale}
                    onChange={(val) =>
                      onChange((prev) => ({
                        ...prev,
                        [field]: prev[field].map((i) =>
                          i.id === exp.id ? { ...i, startDate: val } : i
                        ),
                      }))
                    }
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-zinc-600">
                      {locale === 'fr' ? 'Date de fin' : 'End date'}
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={exp.current}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            [field]: prev[field].map((i) =>
                              i.id === exp.id ? { ...i, current: e.target.checked } : i
                            ),
                          }))
                        }
                        className="rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
                      />
                      <span>{s.currentlyHere}</span>
                    </label>
                  </div>
                  <MonthYearPicker
                    value={exp.endDate}
                    locale={locale}
                    disabled={exp.current}
                    onChange={(val) =>
                      onChange((prev) => ({
                        ...prev,
                        [field]: prev[field].map((i) =>
                          i.id === exp.id ? { ...i, endDate: val } : i
                        ),
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className={FIELD_LABEL}>
                  {locale === 'fr' ? 'Description du poste' : 'Role description'}
                </label>
                <InlineAIActions
                  fieldType="experience"
                  text={exp.description || ''}
                  context={`Role: ${exp.role || ''}\nCompany: ${exp.company || ''}\nLocation: ${exp.location || ''}\nHighlights: ${exp.highlights.filter(Boolean).join('; ')}`}
                  locale={locale}
                  onApply={(nextText) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((item) =>
                        item.id === exp.id ? { ...item, description: nextText } : item
                      ),
                    }))
                  }
                  onError={(msg) => onNotify?.(msg, 'error')}
                />
              </div>
              <textarea
                rows={3}
                value={exp.description || ''}
                placeholder={
                  locale === 'fr'
                    ? 'Résumé de vos responsabilités pour ce poste...'
                    : 'Overview paragraph for this role...'
                }
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    [field]: prev[field].map((item) =>
                      item.id === exp.id ? { ...item, description: e.target.value } : item
                    ),
                  }))
                }
                className={`${SOFT_INPUT} text-xs resize-y`}
              />
            </div>

            <div className="mt-3 space-y-2">
              <label className={FIELD_LABEL}>
                {locale === 'fr' ? 'Points clés et réalisations' : 'Bullet highlights'}
              </label>
              {exp.highlights.map((bullet, bIdx) => (
                <div key={bIdx} className="flex items-start gap-2">
                  <textarea
                    rows={2}
                    value={bullet}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        [field]: prev[field].map((item) => {
                          if (item.id !== exp.id) return item;
                          const highlights = [...item.highlights];
                          highlights[bIdx] = e.target.value;
                          return { ...item, highlights };
                        }),
                      }))
                    }
                    className={`${SOFT_INPUT} text-xs resize-y`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        [field]: prev[field].map((item) =>
                          item.id === exp.id
                            ? {
                                ...item,
                                highlights: item.highlights.filter((_, idx2) => idx2 !== bIdx),
                              }
                            : item
                        ),
                      }))
                    }
                    className="p-2 text-zinc-400 hover:text-rose-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    [field]: prev[field].map((item) =>
                      item.id === exp.id
                        ? { ...item, highlights: [...item.highlights, ''] }
                        : item
                    ),
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{s.addBullet}</span>
              </button>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() =>
            onChange((prev) => ({
              ...prev,
              [field]: [
                ...prev[field],
                {
                  id: createId(field),
                  role: '',
                  company: '',
                  location: '',
                  startDate: '',
                  endDate: '',
                  current: false,
                  description: '',
                  highlights: [''],
                },
              ],
            }))
          }
          className={ADD_ENTRY_BTN}
        >
          <Plus className="w-3.5 h-3.5 text-blue-600" />
          <span>{s.addEntry}</span>
        </button>

        {(() => {
          const roleSuggestions = (
            field === 'internships' ? QUICK_INTERNSHIPS[locale] : QUICK_EXPERIENCES[locale]
          ).filter((label) => !items.some((e) => e.role.toLowerCase() === label.toLowerCase()));
          if (roleSuggestions.length === 0) return null;
          return (
            <div className="pt-1">
              <p className={SUGGESTION_HINT}>
                {locale === 'fr'
                  ? 'Suggestions rapides (optionnel — ou saisissez librement)'
                  : 'Quick suggestions (optional — or enter your own)'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {roleSuggestions.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        [field]: [
                          ...prev[field],
                          {
                            id: createId(field),
                            role: label,
                            company: '',
                            location: '',
                            startDate: '',
                            endDate: '',
                            current: false,
                            description: '',
                            highlights: [''],
                          },
                        ],
                      }))
                    }
                    className={CHIP_ADD_BTN}
                  >
                    <Plus className="w-3 h-3 text-blue-500" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    );
  };

  const renderSimpleEntryList = (
    field: 'courses' | 'extracurricular' | 'certifications' | 'achievements'
  ) => {
    const items = doc[field];
    return (
      <div className="space-y-5 pt-2">
        {items.map((item, idx) => (
          <div key={item.id} className={idx > 0 ? 'pt-4 border-t border-zinc-200' : ''}>
            <div className="flex justify-between items-center mb-2.5">
              <span className="text-xs font-medium text-zinc-500 font-mono tabular-nums">
                {String(idx + 1).padStart(2, '0')}. {item.title || s.addEntry}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    [field]: prev[field].filter((x) => x.id !== item.id),
                  }))
                }
                className="p-1 text-zinc-400 hover:text-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={FIELD_LABEL}>{locale === 'fr' ? 'Titre' : 'Title'}</label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((x) =>
                        x.id === item.id ? { ...x, title: e.target.value } : x
                      ),
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div>
                <label className={FIELD_LABEL}>
                  {locale === 'fr' ? 'Organisme / Lieu' : 'Institution / Subtitle'}
                </label>
                <input
                  type="text"
                  value={item.subtitle}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((x) =>
                        x.id === item.id ? { ...x, subtitle: e.target.value } : x
                      ),
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
              <div>
                <label className={FIELD_LABEL}>Date</label>
                <MonthYearPicker
                  value={item.date}
                  locale={locale}
                  onChange={(val) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((x) =>
                        x.id === item.id ? { ...x, date: val } : x
                      ),
                    }))
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <label className={FIELD_LABEL}>Description</label>
                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [field]: prev[field].map((x) =>
                        x.id === item.id ? { ...x, description: e.target.value } : x
                      ),
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange((prev) => ({
              ...prev,
              [field]: [
                ...prev[field],
                { id: createId(field), title: '', subtitle: '', date: '', description: '' },
              ],
            }))
          }
          className={ADD_ENTRY_BTN}
        >
          <Plus className="w-3.5 h-3.5 text-blue-600" />
          <span>{s.addEntry}</span>
        </button>

        {(() => {
          const suggestions = QUICK_SIMPLE_ENTRIES[field][locale].filter(
            (label) => !items.some((x) => x.title.toLowerCase() === label.toLowerCase())
          );
          if (suggestions.length === 0) return null;
          return (
            <div className="pt-1">
              <p className={SUGGESTION_HINT}>
                {locale === 'fr'
                  ? 'Suggestions rapides (optionnel — ou saisissez librement)'
                  : 'Quick suggestions (optional — or enter your own)'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        [field]: [
                          ...prev[field],
                          { id: createId(field), title: label, subtitle: '', date: '', description: '' },
                        ],
                      }))
                    }
                    className={CHIP_ADD_BTN}
                  >
                    <Plus className="w-3 h-3 text-blue-500" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    );
  };

  const renderSectionContent = (key: CVSectionKey) => {
    if (key === 'summary') {
      return (
        <div className="pt-2 space-y-3">
          <InlineAIActions
            fieldType="summary"
            text={doc.summary}
            context={`Name: ${doc.personal.firstName} ${doc.personal.lastName}\nTarget role: ${doc.personal.role}\nExperience: ${doc.experience.map((e) => `${e.role} at ${e.company}`).join(', ')}\nSkills: ${doc.skills.map((sk) => sk.name).filter(Boolean).join(', ')}`}
            locale={locale}
            onApply={(nextText) => onChange((prev) => ({ ...prev, summary: nextText }))}
            onError={(msg) => onNotify?.(msg, 'error')}
          />
          <textarea
            rows={5}
            value={doc.summary}
            onChange={(e) => onChange((prev) => ({ ...prev, summary: e.target.value }))}
            placeholder={
              locale === 'fr'
                ? 'Présentez brièvement votre parcours, vos points forts et votre objectif professionnel...'
                : 'Briefly introduce your background, core strengths, and career goals...'
            }
            className={`${SOFT_INPUT} leading-relaxed resize-y`}
          />
          <div className="text-[11px] text-slate-400 font-mono tabular-nums text-right">
            {doc.summary.trim() ? doc.summary.trim().split(/\s+/).length : 0}{' '}
            {locale === 'fr' ? 'mots' : 'words'}
          </div>
          <div>
            <p className={SUGGESTION_HINT}>
              {locale === 'fr'
                ? 'Exemples de profil (optionnel — vous pouvez modifier ou rédiger librement)'
                : 'Profile starters (optional — edit freely or write your own)'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SUMMARIES[locale].map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, summary: starter.text }))}
                  className={CHIP_ADD_BTN}
                >
                  <Plus className="w-3 h-3 text-blue-500" />
                  <span>{starter.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (key === 'education') {
      return (
        <div className="space-y-6 pt-2">
          {doc.education.map((edu, idx) => (
            <div key={edu.id} className={idx > 0 ? 'pt-5 border-t border-zinc-200' : ''}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-zinc-500 font-mono tabular-nums">
                  {String(idx + 1).padStart(2, '0')}. {edu.degree || edu.institution || s.addEntry}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      education: prev.education.filter((i) => i.id !== edu.id),
                    }))
                  }
                  className="p-1 text-zinc-400 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className={FIELD_LABEL}>
                    {locale === 'fr' ? 'Diplôme / Formation' : 'Degree'}
                  </label>
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        education: prev.education.map((i) =>
                          i.id === edu.id ? { ...i, degree: e.target.value } : i
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>
                    {locale === 'fr' ? 'Établissement' : 'School / University'}
                  </label>
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        education: prev.education.map((i) =>
                          i.id === edu.id ? { ...i, institution: e.target.value } : i
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{locale === 'fr' ? 'Ville' : 'City'}</label>
                  <input
                    type="text"
                    list="cv-cities-list"
                    value={edu.location}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        education: prev.education.map((i) =>
                          i.id === edu.id ? { ...i, location: e.target.value } : i
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{locale === 'fr' ? 'Date de début' : 'Start date'}</label>
                  <MonthYearPicker
                    value={edu.startDate}
                    locale={locale}
                    onChange={(val) =>
                      onChange((prev) => ({
                        ...prev,
                        education: prev.education.map((i) =>
                          i.id === edu.id ? { ...i, startDate: val } : i
                        ),
                      }))
                    }
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-zinc-600">
                      {locale === 'fr' ? 'Date de fin' : 'End date'}
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(edu.current)}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            education: prev.education.map((i) =>
                              i.id === edu.id ? { ...i, current: e.target.checked } : i
                            ),
                          }))
                        }
                        className="rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
                      />
                      <span>{locale === 'fr' ? 'En cours' : 'Ongoing'}</span>
                    </label>
                  </div>
                  <MonthYearPicker
                    value={edu.endDate}
                    locale={locale}
                    disabled={Boolean(edu.current)}
                    onChange={(val) =>
                      onChange((prev) => ({
                        ...prev,
                        education: prev.education.map((i) =>
                          i.id === edu.id ? { ...i, endDate: val } : i
                        ),
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={FIELD_LABEL}>
                    {locale === 'fr' ? 'Description / Mention' : 'Notes & honors'}
                  </label>
                  <textarea
                    rows={2}
                    value={edu.notes}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        education: prev.education.map((i) =>
                          i.id === edu.id ? { ...i, notes: e.target.value } : i
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                education: [
                  ...prev.education,
                  {
                    id: createId('edu'),
                    degree: '',
                    institution: '',
                    location: '',
                    startDate: '',
                    endDate: '',
                    honors: '',
                    notes: '',
                  },
                ],
              }))
            }
            className={ADD_ENTRY_BTN}
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>{s.addEntry}</span>
          </button>

          {(() => {
            const eduSuggestions = QUICK_EDUCATION[locale].filter(
              (label) => !doc.education.some((e) => e.degree.toLowerCase() === label.toLowerCase())
            );
            if (eduSuggestions.length === 0) return null;
            return (
              <div className="pt-1">
                <p className={SUGGESTION_HINT}>
                  {locale === 'fr'
                    ? 'Suggestions rapides (optionnel — ou saisissez librement)'
                    : 'Quick suggestions (optional — or enter your own)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {eduSuggestions.map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          education: [
                            ...prev.education,
                            {
                              id: createId('edu'),
                              degree: label,
                              institution: '',
                              location: '',
                              startDate: '',
                              endDate: '',
                              honors: '',
                              notes: '',
                            },
                          ],
                        }))
                      }
                      className={CHIP_ADD_BTN}
                    >
                      <Plus className="w-3 h-3 text-blue-500" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      );
    }

    if (key === 'experience' || key === 'internships') {
      return renderExperienceList(key);
    }

    if (key === 'skills') {
      return (
        <div className="space-y-3 pt-2">
          {doc.skills.map((skill) => (
            <div key={skill.id} className="grid grid-cols-[1fr_140px_auto] gap-2 items-center">
              <input
                type="text"
                value={skill.name}
                placeholder={locale === 'fr' ? 'Compétence' : 'Skill'}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    skills: prev.skills.map((sk) =>
                      sk.id === skill.id ? { ...sk, name: e.target.value } : sk
                    ),
                  }))
                }
                className={SOFT_INPUT}
              />
              <CustomSelect
                ariaLabel={locale === 'fr' ? 'Niveau' : 'Level'}
                value={skill.level}
                align="right"
                placeholder={locale === 'fr' ? 'Niveau' : 'Level'}
                onChange={(val) =>
                  onChange((prev) => ({
                    ...prev,
                    skills: prev.skills.map((sk) =>
                      sk.id === skill.id ? { ...sk, level: val } : sk
                    ),
                  }))
                }
                options={[
                  { value: '', label: locale === 'fr' ? 'Niveau' : 'Level' },
                  { value: 'Beginner', label: locale === 'fr' ? 'Débutant' : 'Beginner' },
                  { value: 'Intermediate', label: locale === 'fr' ? 'Intermédiaire' : 'Intermediate' },
                  { value: 'Proficient', label: locale === 'fr' ? 'Confirmé' : 'Proficient' },
                  { value: 'Advanced', label: locale === 'fr' ? 'Avancé' : 'Advanced' },
                  { value: 'Expert', label: 'Expert' },
                ]}
              />
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    skills: prev.skills.filter((sk) => sk.id !== skill.id),
                  }))
                }
                className="p-2 text-zinc-400 hover:text-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                skills: [...prev.skills, { id: createId('sk'), name: '', category: '', level: 'Advanced' }],
              }))
            }
            className={ADD_ENTRY_BTN}
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>{s.addEntry}</span>
          </button>

          {(() => {
            const skillSuggestions = QUICK_SKILLS[locale].filter(
              (label) => !doc.skills.some((sk) => sk.name.toLowerCase() === label.toLowerCase())
            );
            if (skillSuggestions.length === 0) return null;
            return (
              <div className="pt-1">
                <p className={SUGGESTION_HINT}>
                  {locale === 'fr'
                    ? 'Suggestions rapides (optionnel — ou saisissez librement)'
                    : 'Quick suggestions (optional — or enter your own)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {skillSuggestions.map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          skills: [
                            ...prev.skills,
                            { id: createId('sk'), name: label, category: '', level: 'Advanced' },
                          ],
                        }))
                      }
                      className={CHIP_ADD_BTN}
                    >
                      <Plus className="w-3 h-3 text-blue-500" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      );
    }

    if (key === 'languages') {
      return (
        <div className="space-y-3 pt-2">
          {doc.languages.map((lang) => (
            <div key={lang.id} className="grid grid-cols-[1fr_165px_auto] gap-2 items-center">
              <input
                type="text"
                list="cv-languages-list"
                value={lang.name}
                placeholder={locale === 'fr' ? 'Langue' : 'Language'}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    languages: prev.languages.map((l) =>
                      l.id === lang.id ? { ...l, name: e.target.value } : l
                    ),
                  }))
                }
                className={SOFT_INPUT}
              />
              <CustomSelect
                ariaLabel={locale === 'fr' ? 'Niveau' : 'Proficiency'}
                value={lang.level}
                align="right"
                placeholder={locale === 'fr' ? 'Niveau' : 'Proficiency'}
                onChange={(val) =>
                  onChange((prev) => ({
                    ...prev,
                    languages: prev.languages.map((l) =>
                      l.id === lang.id ? { ...l, level: val } : l
                    ),
                  }))
                }
                options={[
                  { value: '', label: locale === 'fr' ? 'Niveau' : 'Proficiency' },
                  ...(lang.level && !LANGUAGE_LEVELS[locale].includes(lang.level)
                    ? [{ value: lang.level, label: lang.level }]
                    : []),
                  ...LANGUAGE_LEVELS[locale].map((lvl) => ({ value: lvl, label: lvl })),
                ]}
              />
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    languages: prev.languages.filter((l) => l.id !== lang.id),
                  }))
                }
                className="p-2 text-zinc-400 hover:text-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                languages: [
                  ...prev.languages,
                  { id: createId('lang'), name: '', level: LANGUAGE_LEVELS[locale][1] },
                ],
              }))
            }
            className={ADD_ENTRY_BTN}
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>{s.addEntry}</span>
          </button>

          {(() => {
            const langSuggestions = QUICK_LANGUAGES[locale].filter(
              (label) => !doc.languages.some((l) => l.name.toLowerCase() === label.toLowerCase())
            );
            if (langSuggestions.length === 0) return null;
            return (
              <div className="pt-1">
                <p className={SUGGESTION_HINT}>
                  {locale === 'fr'
                    ? 'Suggestions rapides (optionnel — ou saisissez librement)'
                    : 'Quick suggestions (optional — or enter your own)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {langSuggestions.map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          languages: [
                            ...prev.languages,
                            { id: createId('lang'), name: label, level: LANGUAGE_LEVELS[locale][1] },
                          ],
                        }))
                      }
                      className={CHIP_ADD_BTN}
                    >
                      <Plus className="w-3 h-3 text-blue-500" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      );
    }

    if (key === 'interests' || key === 'qualities') {
      const list = doc[key];
      const draft = key === 'interests' ? interestDraft : qualityDraft;
      const setDraft = key === 'interests' ? setInterestDraft : setQualityDraft;
      const suggestions = key === 'interests' ? QUICK_INTERESTS[locale] : QUICK_QUALITIES[locale];

      const commitDraft = () => {
        const clean = draft.trim();
        if (!clean) return;
        onChange((prev) => ({
          ...prev,
          [key]: [...prev[key], clean],
        }));
        setDraft('');
      };

      return (
        <div className="space-y-3 pt-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitDraft();
                }
              }}
              placeholder={
                key === 'interests'
                  ? locale === 'fr'
                    ? 'ex. Photographie, Escalade...'
                    : 'e.g. Photography, Sailing...'
                  : locale === 'fr'
                  ? 'ex. Rigueur, Esprit analytique...'
                  : 'e.g. Analytical thinking, Adaptability...'
              }
              className={SOFT_INPUT}
            />
            <button
              type="button"
              onClick={commitDraft}
              className="px-3.5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              {locale === 'fr' ? 'Ajouter' : 'Add'}
            </button>
          </div>
          {(() => {
            const remaining = suggestions.filter(
              (item) => !list.some((existing) => existing.toLowerCase() === item.toLowerCase())
            );
            if (remaining.length === 0) return null;
            return (
              <div>
                <p className={SUGGESTION_HINT}>
                  {locale === 'fr'
                    ? 'Suggestions rapides (optionnel — ou saisissez librement)'
                    : 'Quick suggestions (optional — or enter your own)'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {remaining.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          [key]: [...prev[key], item],
                        }))
                      }
                      className={CHIP_ADD_BTN}
                    >
                      <Plus className="w-3 h-3 text-blue-500" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
          {list.length > 0 && (
            <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-md">
              {list.map((val, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 text-sm text-zinc-800">
                  <span>{val}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        [key]: prev[key].filter((_, idx2) => idx2 !== i),
                      }))
                    }
                    className="p-1 text-zinc-400 hover:text-rose-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (
      key === 'courses' ||
      key === 'extracurricular' ||
      key === 'certifications' ||
      key === 'achievements'
    ) {
      return renderSimpleEntryList(key);
    }

    if (key === 'references') {
      return (
        <div className="space-y-5 pt-2">
          {doc.references.map((ref, idx) => (
            <div key={ref.id} className={idx > 0 ? 'pt-4 border-t border-zinc-200' : ''}>
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-xs font-medium text-zinc-500 font-mono tabular-nums">
                  {String(idx + 1).padStart(2, '0')}. {ref.name || s.addEntry}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      references: prev.references.filter((r) => r.id !== ref.id),
                    }))
                  }
                  className="p-1 text-zinc-400 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={FIELD_LABEL}>{locale === 'fr' ? 'Nom' : 'Contact name'}</label>
                  <input
                    type="text"
                    value={ref.name}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        references: prev.references.map((r) =>
                          r.id === ref.id ? { ...r, name: e.target.value } : r
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>
                    {locale === 'fr' ? 'Entreprise / Poste' : 'Company & role'}
                  </label>
                  <input
                    type="text"
                    value={ref.organization}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        references: prev.references.map((r) =>
                          r.id === ref.id ? { ...r, organization: e.target.value } : r
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{s.emailAddress}</label>
                  <input
                    type="email"
                    value={ref.email}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        references: prev.references.map((r) =>
                          r.id === ref.id ? { ...r, email: e.target.value } : r
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{s.phoneNumber}</label>
                  <input
                    type="text"
                    value={ref.phone}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        references: prev.references.map((r) =>
                          r.id === ref.id ? { ...r, phone: e.target.value } : r
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                references: [
                  ...prev.references,
                  { id: createId('ref'), name: '', organization: '', phone: '', email: '' },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-200 rounded-md text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{s.addEntry}</span>
          </button>
        </div>
      );
    }

    if (key === 'signature') {
      return (
        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={FIELD_LABEL}>{s.signatureCity}</label>
              <input
                type="text"
                list="cv-cities-list"
                value={doc.signature.city}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    signature: { ...prev.signature, city: e.target.value },
                  }))
                }
                className={SOFT_INPUT}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-zinc-600">{s.signatureDate}</label>
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date().toISOString().slice(0, 10);
                    onChange((prev) => ({
                      ...prev,
                      signature: { ...prev.signature, date: today },
                    }));
                  }}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  {locale === 'fr' ? "Aujourd'hui" : 'Today'}
                </button>
              </div>
              <input
                type="date"
                value={doc.signature.date}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    signature: { ...prev.signature, date: e.target.value },
                  }))
                }
                className={SOFT_INPUT}
              />
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-zinc-600">Signature</span>
                {(doc.signature.drawnDataUrl ||
                  doc.signature.uploadedDataUrl ||
                  doc.signature.typedName) && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        signature: {
                          ...prev.signature,
                          typedName: '',
                          drawnDataUrl: '',
                          uploadedDataUrl: '',
                        },
                      }))
                    }
                    className="text-[11px] font-medium text-rose-700 hover:underline"
                  >
                    {s.signatureClear}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSignatureModalOpen(true)}
                className="w-full h-28 bg-[#F3F3F5] hover:bg-[#EAEAEF] border border-transparent hover:border-zinc-300 rounded-md flex items-center justify-center transition-colors p-3"
              >
                {doc.signature.uploadedDataUrl ? (
                  <img
                    src={doc.signature.uploadedDataUrl}
                    alt="Signature"
                    className="max-h-20 object-contain"
                  />
                ) : doc.signature.drawnDataUrl ? (
                  <img
                    src={doc.signature.drawnDataUrl}
                    alt="Signature"
                    className="max-h-20 object-contain"
                  />
                ) : doc.signature.typedName ? (
                  <span
                    className={`${
                      doc.signature.fontStyle === 'script'
                        ? 'sig-font-script text-3xl'
                        : doc.signature.fontStyle === 'editorial'
                        ? 'sig-font-editorial text-xl uppercase'
                        : 'sig-font-serif text-2xl'
                    } ${
                      doc.signature.inkColor === 'cobalt'
                        ? 'text-blue-700'
                        : doc.signature.inkColor === 'crimson'
                        ? 'text-red-600'
                        : 'text-zinc-900'
                    }`}
                  >
                    {doc.signature.typedName}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-xs text-zinc-500">
                    <PenLine className="w-4 h-4" />
                    <span>
                      {locale === 'fr'
                        ? 'Dessiner, taper ou importer une signature'
                        : 'Draw, type, or upload signature'}
                    </span>
                  </span>
                )}
              </button>
            </div>
          </div>
          {signatureModalOpen && (
            <SignatureModal
              signature={doc.signature}
              locale={locale}
              onClose={() => setSignatureModalOpen(false)}
              onConfirm={(nextSig) =>
                onChange((prev) => ({ ...prev, signature: nextSig }))
              }
            />
          )}
        </div>
      );
    }

    if (key === 'footer') {
      return (
        <div className="pt-2">
          <input
            type="text"
            value={doc.footerText}
            onChange={(e) => onChange((prev) => ({ ...prev, footerText: e.target.value }))}
            placeholder={s.footerPlaceholder}
            className={SOFT_INPUT}
          />
        </div>
      );
    }

    if (key.startsWith('custom_')) {
      const sec = doc.customSections.find((c) => c.id === key);
      if (!sec) return null;
      return (
        <div className="space-y-5 pt-2">
          {sec.items.map((item, idx) => (
            <div key={item.id} className={idx > 0 ? 'pt-4 border-t border-zinc-200' : ''}>
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-xs font-medium text-zinc-500 font-mono tabular-nums">
                  {String(idx + 1).padStart(2, '0')}. {item.title || s.addEntry}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      customSections: prev.customSections.map((cs) =>
                        cs.id === sec.id
                          ? { ...cs, items: cs.items.filter((x) => x.id !== item.id) }
                          : cs
                      ),
                    }))
                  }
                  className="p-1 text-zinc-400 hover:text-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className={FIELD_LABEL}>{locale === 'fr' ? 'Titre' : 'Title'}</label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        customSections: prev.customSections.map((cs) =>
                          cs.id === sec.id
                            ? {
                                ...cs,
                                items: cs.items.map((x) =>
                                  x.id === item.id ? { ...x, title: e.target.value } : x
                                ),
                              }
                            : cs
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>{locale === 'fr' ? 'Sous-titre' : 'Subtitle'}</label>
                  <input
                    type="text"
                    value={item.subtitle}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        customSections: prev.customSections.map((cs) =>
                          cs.id === sec.id
                            ? {
                                ...cs,
                                items: cs.items.map((x) =>
                                  x.id === item.id ? { ...x, subtitle: e.target.value } : x
                                ),
                              }
                            : cs
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
                <div>
                  <label className={FIELD_LABEL}>Date</label>
                  <MonthYearPicker
                    value={item.date}
                    locale={locale}
                    onChange={(val) =>
                      onChange((prev) => ({
                        ...prev,
                        customSections: prev.customSections.map((cs) =>
                          cs.id === sec.id
                            ? {
                                ...cs,
                                items: cs.items.map((x) =>
                                  x.id === item.id ? { ...x, date: val } : x
                                ),
                              }
                            : cs
                        ),
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={FIELD_LABEL}>Description</label>
                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        customSections: prev.customSections.map((cs) =>
                          cs.id === sec.id
                            ? {
                                ...cs,
                                items: cs.items.map((x) =>
                                  x.id === item.id ? { ...x, description: e.target.value } : x
                                ),
                              }
                            : cs
                        ),
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                customSections: prev.customSections.map((cs) =>
                  cs.id === sec.id
                    ? {
                        ...cs,
                        items: [
                          ...cs.items,
                          { id: createId('ci'), title: '', subtitle: '', date: '', description: '' },
                        ],
                      }
                    : cs
                ),
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-200 rounded-md text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{s.addEntry}</span>
          </button>
        </div>
      );
    }

    return null;
  };

  const personalExpanded = expandedSection === 'personal';
  const remainingOptionalFields = OPTIONAL_PERSONAL_FIELD_KEYS.filter(
    (k) => !doc.personal.enabledOptionalFields.includes(k)
  );
  const remainingOptionalSections = OPTIONAL_SECTION_KEYS.filter(
    (k) => !doc.activeSections.includes(k)
  );

  // Live CV completeness meter for motivating, executive editor UX
  const cvReadiness = useMemo(() => {
    const checks = [
      Boolean(doc.personal.firstName.trim() || doc.personal.lastName.trim()),
      Boolean(doc.personal.role.trim()),
      Boolean(doc.personal.email.trim() || doc.personal.phone.trim()),
      Boolean(doc.summary.trim().length > 20),
      doc.experience.some((e) => e.role.trim() || e.company.trim()),
      doc.education.some((e) => e.degree.trim() || e.institution.trim()),
      doc.skills.some((sk) => sk.name.trim()),
      doc.languages.some((lg) => lg.name.trim()) || Boolean(doc.personal.photoUrl),
    ];
    const filled = checks.filter(Boolean).length;
    const pct = Math.round((filled / checks.length) * 100);
    return { filled, total: checks.length, pct };
  }, [doc]);

  const personalHasData = Boolean(
    doc.personal.firstName.trim() || doc.personal.lastName.trim() || doc.personal.email.trim()
  );

  return (
    <div
      ref={scrollContainerRef}
      className="bg-[#F5F7FB] h-full overflow-y-auto [overflow-anchor:none]"
    >
      <div className="max-w-[700px] mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5 pb-24 space-y-4">
        <input
          id="editor-cv-file-upload"
          type="file"
          accept=".pdf,.docx,.txt,.md,.json,image/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,application/json"
          disabled={importingDocument}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportCVFile(file);
            e.target.value = '';
          }}
          className="sr-only"
        />

        {/* Executive CV Studio Hero Card: Live Readiness Meter + AI & Import Actions */}
        <div className="rounded-2xl bg-gradient-to-br from-[#092D64] via-[#0E397E] to-[#1D4ED8] text-white p-4 sm:p-5 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-sky-200">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{locale === 'fr' ? 'Studio CV · Édition en direct' : 'CV Studio · Live Editor'}</span>
              </div>
              <h2 className="font-serif text-base sm:text-lg font-extrabold tracking-tight truncate">
                {[doc.personal.firstName, doc.personal.lastName].filter(Boolean).join(' ') ||
                  (locale === 'fr' ? 'Construisez un CV qui se démarque' : 'Craft a standout CV')}
              </h2>
            </div>

            {/* Readiness Progress Pill */}
            <div className="bg-white/12 border border-white/20 rounded-xl px-3 py-1.5 min-w-[140px]">
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                <span className="text-blue-100">
                  {locale === 'fr' ? 'Score profil' : 'CV strength'}
                </span>
                <span className="font-mono font-extrabold text-emerald-300">
                  {cvReadiness.pct}%
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  style={{ width: `${Math.max(8, cvReadiness.pct)}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-sky-300 to-emerald-400 transition-all duration-300"
                />
              </div>
            </div>
          </div>

          {/* Primary AI & Import Action Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {onOpenAIDraft && (
              <button
                type="button"
                onClick={onOpenAIDraft}
                className="h-8 px-3.5 rounded-full bg-white hover:bg-blue-50 text-[#092D64] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#2463EB]" />
                <span>{locale === 'fr' ? 'Rédiger avec l’IA' : 'Write with AI'}</span>
              </button>
            )}
            {onOpenAIReview && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAIReview('review')}
                  className="h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <ClipboardCheck className="w-3.5 h-3.5 text-sky-200" />
                  <span>{locale === 'fr' ? 'Audit ATS' : 'ATS Check'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAIReview('tailor')}
                  className="h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Target className="w-3.5 h-3.5 text-sky-200" />
                  <span>{locale === 'fr' ? 'Adapter offre' : 'Tailor to job'}</span>
                </button>
              </>
            )}

            <div className="w-full pt-2 mt-0.5 border-t border-white/15 grid grid-cols-3 gap-2">
              <label
                htmlFor="editor-cv-file-upload"
                className={`h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  importingDocument ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                {importingDocument ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-200 shrink-0" />
                ) : (
                  <FileUp className="w-3.5 h-3.5 text-sky-200 shrink-0" />
                )}
                <span className="truncate">
                  {importingDocument
                    ? locale === 'fr'
                      ? 'Lecture...'
                      : 'Reading...'
                    : s.importExistingCv}
                </span>
              </label>
              <button
                type="button"
                onClick={onOpenTemplateExtractor}
                className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-sky-200 shrink-0" />
                <span className="truncate">{s.extractTemplate}</span>
              </button>
              <button
                type="button"
                onClick={onOpenLinkedinModal}
                className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span className="font-extrabold text-xs text-sky-200 leading-none shrink-0">in</span>
                <span className="truncate">{s.importLinkedin}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Quick-Jump Section Pills */}
        <div className="sticky top-0 z-10 -mx-3.5 sm:-mx-6 px-3.5 sm:px-6 py-2 bg-[#F5F7FB]/95 backdrop-blur-md border-b border-slate-200/70">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => onExpandSection('personal')}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                personalExpanded
                  ? 'bg-[#092D64] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-[#14233B] hover:border-[#2463EB]'
              }`}
            >
              <User className={`w-3.5 h-3.5 ${personalExpanded ? 'text-sky-300' : 'text-[#2463EB]'}`} />
              <span>{s.personalInfo}</span>
              {personalHasData && (
                <CheckCircle2
                  className={`w-3 h-3 ${personalExpanded ? 'text-emerald-300' : 'text-emerald-500'}`}
                />
              )}
            </button>
            {doc.activeSections.map((sectionKey) => {
              const active = expandedSection === sectionKey;
              const count = getSectionCount(sectionKey);
              const Icon = getSectionIcon(sectionKey);
              return (
                <button
                  key={sectionKey}
                  type="button"
                  onClick={() => onExpandSection(sectionKey)}
                  className={`h-8 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? 'bg-[#092D64] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-[#14233B] hover:border-[#2463EB]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-300' : 'text-[#2463EB]'}`} />
                  <span>{getDefaultSectionLabel(sectionKey, locale, doc)}</span>
                  {count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        active ? 'bg-white/20 text-white' : 'bg-blue-50 text-[#2463EB]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 1: Personal Information Elevated Card */}
        <section
          ref={(el) => {
            sectionRefs.current['personal'] = el;
          }}
          className={`rounded-2xl bg-white border transition-all p-4 sm:p-5 ${
            personalExpanded
              ? 'border-[#2463EB]/60 shadow-md ring-2 ring-[#2463EB]/10'
              : 'border-slate-200/90 shadow-xs hover:border-blue-300'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onExpandSection(personalExpanded ? null : 'personal')}
              className="flex items-center gap-3 text-left min-w-0 flex-1 group"
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  personalExpanded
                    ? 'bg-[#092D64] text-white'
                    : 'bg-[#EEF3FA] text-[#2463EB] group-hover:bg-[#2463EB] group-hover:text-white'
                }`}
              >
                <User className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[15px] font-extrabold text-[#092D64] group-hover:text-[#2463EB] transition-colors truncate">
                  {s.personalInfo}
                </div>
                {!personalExpanded && (
                  <div className="text-[11px] text-slate-500 truncate">
                    {[doc.personal.firstName, doc.personal.lastName, doc.personal.role]
                      .filter(Boolean)
                      .join(' · ') || (locale === 'fr' ? 'Nom, photo, coordonnées' : 'Name, photo, contact details')}
                  </div>
                )}
              </div>
            </button>
            <div className="flex items-center gap-1.5 relative">
              <button
                type="button"
                onClick={() =>
                  setOpenMenuKey(openMenuKey === 'personal' ? null : 'personal')
                }
                aria-label={locale === 'fr' ? 'Options des informations personnelles' : 'Personal information options'}
                className="w-8 h-8 flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-[#092D64] hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onExpandSection(personalExpanded ? null : 'personal')}
                aria-label={
                  personalExpanded
                    ? locale === 'fr'
                      ? 'Réduire la rubrique'
                      : 'Collapse section'
                    : locale === 'fr'
                    ? 'Déplier la rubrique'
                    : 'Expand section'
                }
                className={`w-8 h-8 flex items-center justify-center rounded-xl border transition-colors ${
                  personalExpanded
                    ? 'border-[#2463EB]/30 bg-blue-50 text-[#2463EB]'
                    : 'border-slate-200 text-slate-600 hover:text-[#092D64] hover:border-blue-300'
                }`}
              >
                {personalExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {openMenuKey === 'personal' && (
                <div className="absolute right-0 top-9 z-20 w-48 bg-white border border-zinc-200 rounded-md shadow-md py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, photoUrl: PORTRAIT_ASSETS.designer },
                        design: { ...prev.design, photoShape: 'rounded' },
                      }));
                      setOpenMenuKey(null);
                    }}
                    className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50"
                  >
                    {locale === 'fr' ? 'Portrait exemple A' : 'Use sample portrait A'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, photoUrl: PORTRAIT_ASSETS.engineer },
                        design: { ...prev.design, photoShape: 'square' },
                      }));
                      setOpenMenuKey(null);
                    }}
                    className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50"
                  >
                    {locale === 'fr' ? 'Portrait exemple B' : 'Use sample portrait B'}
                  </button>
                  {doc.personal.photoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange((prev) => ({
                          ...prev,
                          personal: { ...prev.personal, photoUrl: '' },
                        }));
                        setOpenMenuKey(null);
                      }}
                      className="w-full text-left px-3 py-2 text-rose-700 hover:bg-rose-50"
                    >
                      {s.removePhoto}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {personalExpanded && (
            <div className="mt-5 space-y-4">
              <SectionExplainer
                sectionKey="personal"
                sectionLabel={s.personalInfo}
                role={doc.personal.role}
                locale={locale}
                onError={(msg) => onNotify?.(msg, 'error')}
              />
              {/* Top Row: Photo Dropzone + First/Last Name + Desired Role */}
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Photo Upload Box */}
                <div className="shrink-0">
                  <span className={FIELD_LABEL}>{s.photo}</span>
                  <input
                    id="editor-photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                  <div className="relative w-[114px] h-[114px] rounded-2xl bg-[#F8FAFF] border-2 border-dashed border-blue-200 hover:border-[#2463EB] overflow-hidden group shadow-xs transition-all">
                    {doc.personal.photoUrl ? (
                      <>
                        <img
                          src={doc.personal.photoUrl}
                          alt="Profile"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-zinc-900/55 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5">
                          <label
                            htmlFor="editor-photo-upload"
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
                        htmlFor="editor-photo-upload"
                        className="w-full h-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                        aria-label={s.photo}
                      >
                        <Camera className="w-6 h-6 stroke-[1.6]" />
                      </label>
                    )}
                  </div>
                </div>

                {/* Right Fields beside Photo */}
                <div className="flex-1 space-y-3.5 min-w-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="field-firstname" className={FIELD_LABEL}>
                        {s.firstName}
                      </label>
                      <input
                        id="field-firstname"
                        type="text"
                        value={doc.personal.firstName}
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
                      <label htmlFor="field-lastname" className={FIELD_LABEL}>
                        {s.lastName}
                      </label>
                      <input
                        id="field-lastname"
                        type="text"
                        value={doc.personal.lastName}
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
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="field-role" className="text-xs font-medium text-zinc-600">
                        {s.desiredJobTitle}
                      </label>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={doc.personal.useRoleAsTitle}
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              useRoleAsTitle: !prev.personal.useRoleAsTitle,
                            },
                          }))
                        }
                        className="inline-flex items-center gap-2 text-[11px] text-zinc-500 hover:text-zinc-800 whitespace-nowrap shrink-0"
                      >
                        <span
                          className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                            doc.personal.useRoleAsTitle ? 'bg-blue-600' : 'bg-zinc-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                              doc.personal.useRoleAsTitle ? 'translate-x-3.5' : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                        <span>{s.makeCvTitle}</span>
                      </button>
                    </div>
                    <input
                      id="field-role"
                      type="text"
                      value={doc.personal.role}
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

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="field-email" className={FIELD_LABEL}>
                    {s.emailAddress}
                  </label>
                  <input
                    id="field-email"
                    type="email"
                    value={doc.personal.email}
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
                  <label htmlFor="field-phone" className={FIELD_LABEL}>
                    {s.phoneNumber}
                  </label>
                  <input
                    id="field-phone"
                    type="text"
                    value={doc.personal.phone}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        personal: { ...prev.personal, phone: e.target.value },
                      }))
                    }
                    className={SOFT_INPUT}
                  />
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label htmlFor="field-address" className={FIELD_LABEL}>
                  {s.address}
                </label>
                <input
                  id="field-address"
                  type="text"
                  value={doc.personal.address}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      personal: { ...prev.personal, address: e.target.value },
                    }))
                  }
                  className={SOFT_INPUT}
                />
              </div>

              {/* Postal Code & City */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="field-postal" className={FIELD_LABEL}>
                    {s.postalCode}
                  </label>
                  <input
                    id="field-postal"
                    type="text"
                    value={doc.personal.postalCode}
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
                  <label htmlFor="field-city" className={FIELD_LABEL}>
                    {s.city}
                  </label>
                  <input
                    id="field-city"
                    type="text"
                    list="cv-cities-list"
                    value={doc.personal.city}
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

              {/* QR Code Generator for Online Portfolio / LinkedIn */}
              <div className="rounded-lg border border-blue-100 bg-[#F8FAFF] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-[#0F244D]">
                      {locale === 'fr'
                        ? 'Code QR (Portfolio ou LinkedIn)'
                        : 'QR Code (Portfolio or LinkedIn)'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {doc.personal.linkedin.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              qrCodeUrl: prev.personal.linkedin.trim(),
                              qrCodeLabel: 'LinkedIn',
                            },
                          }))
                        }
                        className="px-2 py-0.5 rounded-md border border-blue-200 bg-white text-[11px] font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                      >
                        {locale === 'fr' ? 'Utiliser LinkedIn' : 'Use LinkedIn'}
                      </button>
                    )}
                    {doc.personal.website.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              qrCodeUrl: prev.personal.website.trim(),
                              qrCodeLabel: 'Portfolio',
                            },
                          }))
                        }
                        className="px-2 py-0.5 rounded-md border border-blue-200 bg-white text-[11px] font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                      >
                        {locale === 'fr' ? 'Utiliser mon site' : 'Use Website'}
                      </button>
                    )}
                    {(doc.personal.qrCodeUrl || '').trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              qrCodeUrl: '',
                              qrCodeLabel: '',
                            },
                          }))
                        }
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-500 hover:text-rose-700 transition-colors"
                      >
                        {locale === 'fr' ? 'Retirer' : 'Clear'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start gap-3.5">
                  <div className="flex-1 w-full space-y-2.5">
                    <div>
                      <label htmlFor="field-qr-url" className={FIELD_LABEL}>
                        {locale === 'fr'
                          ? 'Lien du portfolio ou profil LinkedIn'
                          : 'Portfolio or LinkedIn URL'}
                      </label>
                      <input
                        id="field-qr-url"
                        type="url"
                        value={doc.personal.qrCodeUrl || ''}
                        placeholder="https://linkedin.com/in/your-name"
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              qrCodeUrl: e.target.value,
                            },
                          }))
                        }
                        className={SOFT_INPUT}
                      />
                    </div>
                    <div>
                      <label htmlFor="field-qr-label" className={FIELD_LABEL}>
                        {locale === 'fr'
                          ? 'Légende courte sous le QR (optionnel)'
                          : 'Short caption below QR (optional)'}
                      </label>
                      <input
                        id="field-qr-label"
                        type="text"
                        value={doc.personal.qrCodeLabel || ''}
                        placeholder={
                          locale === 'fr'
                            ? 'ex. Portfolio, LinkedIn, GitHub'
                            : 'e.g. Portfolio, LinkedIn, GitHub'
                        }
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              qrCodeLabel: e.target.value,
                            },
                          }))
                        }
                        className={SOFT_INPUT}
                      />
                    </div>
                  </div>

                  {(doc.personal.qrCodeUrl || '').trim() ? (
                    <div className="pt-1 sm:pt-5 shrink-0">
                      <CVQrCodeBadge
                        url={doc.personal.qrCodeUrl}
                        label={doc.personal.qrCodeLabel}
                        size="md"
                        align="center"
                      />
                    </div>
                  ) : (
                    <div className="hidden sm:flex flex-col items-center justify-center w-[88px] h-[88px] mt-5 rounded-md border border-dashed border-blue-200 bg-white text-slate-400 shrink-0">
                      <QrCode className="w-6 h-6 opacity-50" />
                      <span className="mt-1 text-[10px] text-center px-1">
                        {locale === 'fr' ? 'Aperçu QR' : 'QR Preview'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Optional Personal Fields */}
              {doc.personal.enabledOptionalFields.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  {doc.personal.enabledOptionalFields.map((fieldKey) => (
                    <div key={fieldKey}>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor={`opt-${fieldKey}`}
                          className="text-xs font-medium text-zinc-600"
                        >
                          {s.optionalPersonalFields[fieldKey]}
                        </label>
                        <button
                          type="button"
                          onClick={() => removeOptionalPersonalField(fieldKey)}
                          className="text-zinc-400 hover:text-rose-700 transition-colors"
                          title={s.delete}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {fieldKey === 'dateOfBirth' ? (
                        <input
                          id={`opt-${fieldKey}`}
                          type="date"
                          value={doc.personal.dateOfBirth}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, dateOfBirth: e.target.value },
                            }))
                          }
                          className={SOFT_INPUT}
                        />
                      ) : fieldKey === 'drivingLicense' ? (
                        <CustomSelect
                          id={`opt-${fieldKey}`}
                          ariaLabel={locale === 'fr' ? 'Permis de conduire' : 'Driving license'}
                          value={doc.personal.drivingLicense}
                          placeholder={locale === 'fr' ? 'Choisir' : 'Select'}
                          onChange={(val) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, drivingLicense: val },
                            }))
                          }
                          options={[
                            { value: '', label: locale === 'fr' ? 'Choisir' : 'Select' },
                            { value: 'Category B', label: locale === 'fr' ? 'Permis B' : 'Category B (Car)' },
                            { value: 'Category A & B', label: locale === 'fr' ? 'Permis A & B' : 'Category A & B' },
                            { value: 'Category A', label: locale === 'fr' ? 'Permis A' : 'Category A (Motorcycle)' },
                            {
                              value: 'Category C / CDL Class A',
                              label: locale === 'fr' ? 'Permis C / Poids Lourd (CDL)' : 'Category C / CDL Class A',
                            },
                            {
                              value: 'Category D (Passenger)',
                              label: locale === 'fr' ? 'Permis D (Transport en commun)' : 'Category D (Passenger / Bus)',
                            },
                            {
                              value: 'EVOC / Emergency Vehicle',
                              label: locale === 'fr' ? 'Conduite d’urgence (EVOC / B)' : 'EVOC / Emergency Vehicle',
                            },
                          ]}
                        />
                      ) : fieldKey === 'maritalStatus' ? (
                        <CustomSelect
                          id={`opt-${fieldKey}`}
                          ariaLabel={locale === 'fr' ? 'État civil' : 'Marital status'}
                          value={doc.personal.maritalStatus}
                          placeholder={locale === 'fr' ? 'Choisir' : 'Select'}
                          onChange={(val) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, maritalStatus: val },
                            }))
                          }
                          options={[
                            { value: '', label: locale === 'fr' ? 'Choisir' : 'Select' },
                            {
                              value: locale === 'fr' ? 'Célibataire' : 'Single',
                              label: locale === 'fr' ? 'Célibataire' : 'Single',
                            },
                            {
                              value: locale === 'fr' ? 'Marié(e)' : 'Married',
                              label: locale === 'fr' ? 'Marié(e)' : 'Married',
                            },
                            {
                              value: locale === 'fr' ? 'Pacsé(e)' : 'Partnered',
                              label: locale === 'fr' ? 'Pacsé(e)' : 'Partnered',
                            },
                          ]}
                        />
                      ) : fieldKey === 'gender' ? (
                        <CustomSelect
                          id={`opt-${fieldKey}`}
                          ariaLabel={locale === 'fr' ? 'Genre' : 'Gender'}
                          value={doc.personal.gender}
                          placeholder={locale === 'fr' ? 'Choisir' : 'Select'}
                          onChange={(val) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, gender: val },
                            }))
                          }
                          options={[
                            { value: '', label: locale === 'fr' ? 'Choisir' : 'Select' },
                            {
                              value: locale === 'fr' ? 'Femme' : 'Female',
                              label: locale === 'fr' ? 'Femme' : 'Female',
                            },
                            {
                              value: locale === 'fr' ? 'Homme' : 'Male',
                              label: locale === 'fr' ? 'Homme' : 'Male',
                            },
                            {
                              value: locale === 'fr' ? 'Non-binaire' : 'Non-binary',
                              label: locale === 'fr' ? 'Non-binaire' : 'Non-binary',
                            },
                          ]}
                        />
                      ) : (
                        <input
                          id={`opt-${fieldKey}`}
                          type="text"
                          list={fieldKey === 'placeOfBirth' ? 'cv-cities-list' : undefined}
                          value={doc.personal[fieldKey] || ''}
                          placeholder={
                            fieldKey === 'licenseNumber'
                              ? locale === 'fr'
                                ? 'ex. RPPS / Barreau / POST / ATPL'
                                : 'e.g. MD-48291, RN, Bar No., POST, PE'
                              : fieldKey === 'securityClearance'
                              ? locale === 'fr'
                                ? 'ex. Secret Défense / Habilitation'
                                : 'e.g. Secret / Enhanced DBS / Cleared'
                              : fieldKey === 'availability'
                              ? locale === 'fr'
                                ? 'ex. Immédiate / Préavis 1 mois'
                                : 'e.g. Immediate / 30 days notice'
                              : undefined
                          }
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: { ...prev.personal, [fieldKey]: e.target.value },
                            }))
                          }
                          className={SOFT_INPUT}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Active Custom Personal Fields */}
              {doc.personal.customFields.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {doc.personal.customFields.map((cf) => (
                    <div
                      key={cf.id}
                      className="grid grid-cols-[1fr_1fr_auto] gap-2.5 items-end"
                    >
                      <div>
                        <label className={FIELD_LABEL}>{s.customFieldLabel}</label>
                        <input
                          type="text"
                          value={cf.label}
                          placeholder="GitHub"
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: {
                                ...prev.personal,
                                customFields: prev.personal.customFields.map((item) =>
                                  item.id === cf.id ? { ...item, label: e.target.value } : item
                                ),
                              },
                            }))
                          }
                          className={SOFT_INPUT}
                        />
                      </div>
                      <div>
                        <label className={FIELD_LABEL}>{s.customFieldValue}</label>
                        <input
                          type="text"
                          value={cf.value}
                          placeholder="github.com/username"
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              personal: {
                                ...prev.personal,
                                customFields: prev.personal.customFields.map((item) =>
                                  item.id === cf.id ? { ...item, value: e.target.value } : item
                                ),
                              },
                            }))
                          }
                          className={SOFT_INPUT}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            personal: {
                              ...prev.personal,
                              customFields: prev.personal.customFields.filter(
                                (item) => item.id !== cf.id
                              ),
                            },
                          }))
                        }
                        className="p-2.5 text-zinc-400 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Optional Personal Detail Adder Buttons */}
              <div className="pt-2 flex flex-wrap gap-2">
                {remainingOptionalFields.map((fieldKey) => (
                  <button
                    key={fieldKey}
                    type="button"
                    onClick={() => addOptionalPersonalField(fieldKey)}
                    className={CHIP_ADD_BTN}
                  >
                    <Plus className="w-3 h-3 text-zinc-500" />
                    <span>{s.optionalPersonalFields[fieldKey]}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={addCustomPersonalField}
                  className={CHIP_ADD_BTN}
                >
                  <Plus className="w-3 h-3 text-zinc-500" />
                  <span>{s.customField}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Draggable Collapsible Core & Added Section Cards */}
        <div className="space-y-3">
          {doc.activeSections.map((sectionKey, index) => {
            const isExpanded = expandedSection === sectionKey;
            const label = getDefaultSectionLabel(sectionKey, locale, doc);
            const count = getSectionCount(sectionKey);
            const isDragTarget = dragOverKey === sectionKey && draggedKey !== sectionKey;
            const SectionIcon = getSectionIcon(sectionKey);

            return (
              <section
                key={sectionKey}
                ref={(el) => {
                  sectionRefs.current[sectionKey] = el;
                }}
                draggable
                onDragStart={() => setDraggedKey(sectionKey)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverKey(sectionKey);
                }}
                onDragLeave={() => setDragOverKey(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnSection(sectionKey);
                }}
                onDragEnd={() => {
                  setDraggedKey(null);
                  setDragOverKey(null);
                }}
                className={`rounded-2xl bg-white border p-4 sm:p-5 transition-all ${
                  isDragTarget
                    ? 'border-[#2463EB] bg-blue-50/40 ring-2 ring-[#2463EB]/25'
                    : isExpanded
                    ? 'border-[#2463EB]/60 shadow-md ring-2 ring-[#2463EB]/10'
                    : 'border-slate-200/90 shadow-xs hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0"
                      title={locale === 'fr' ? 'Glisser pour réorganiser' : 'Drag to reorder'}
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>

                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isExpanded
                          ? 'bg-[#092D64] text-white'
                          : 'bg-[#EEF3FA] text-[#2463EB]'
                      }`}
                    >
                      <SectionIcon className="w-4 h-4" />
                    </span>

                    {renamingKey === sectionKey ? (
                      <input
                        type="text"
                        autoFocus
                        value={label}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (sectionKey.startsWith('custom_')) {
                            onChange((prev) => ({
                              ...prev,
                              customSections: prev.customSections.map((cs) =>
                                cs.id === sectionKey ? { ...cs, title: val } : cs
                              ),
                            }));
                          } else {
                            onChange((prev) => ({
                              ...prev,
                              sectionLabels: { ...prev.sectionLabels, [sectionKey]: val },
                            }));
                          }
                        }}
                        onBlur={() => setRenamingKey(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') setRenamingKey(null);
                        }}
                        className="bg-[#F8FAFF] border border-[#2463EB] rounded-lg px-2.5 py-1 text-sm font-bold text-[#092D64] focus:outline-none max-w-xs w-full"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => onExpandSection(isExpanded ? null : sectionKey)}
                        className="text-left min-w-0 flex-1 flex items-center gap-2 group"
                      >
                        <span
                          className={`text-[15px] truncate transition-colors ${
                            isExpanded
                              ? 'font-extrabold text-[#092D64]'
                              : 'font-bold text-[#14233B] group-hover:text-[#2463EB]'
                          }`}
                        >
                          {label}
                        </span>
                        {count > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#2463EB] text-[10.5px] font-mono font-bold tabular-nums shrink-0">
                            {count}
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 relative shrink-0">
                    {isExpanded && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuKey(openMenuKey === sectionKey ? null : sectionKey)
                        }
                        aria-label={locale === 'fr' ? 'Options de la rubrique' : 'Section options'}
                        className="w-8 h-8 flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-[#092D64] hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onExpandSection(isExpanded ? null : sectionKey)}
                      aria-label={isExpanded ? 'Collapse section' : `Expand ${label}`}
                      className={`w-8 h-8 flex items-center justify-center rounded-xl border transition-colors ${
                        isExpanded
                          ? 'border-[#2463EB]/30 bg-blue-50 text-[#2463EB]'
                          : 'border-slate-200 text-slate-500 hover:text-[#092D64] hover:border-blue-300'
                      }`}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                    </button>

                    {openMenuKey === sectionKey && (
                      <div className="absolute right-0 top-9 z-20 w-44 bg-white border border-zinc-200 rounded-md shadow-md py-1 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingKey(sectionKey);
                            setOpenMenuKey(null);
                          }}
                          className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50"
                        >
                          {s.renameSection}
                        </button>
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => {
                            moveSection(sectionKey, -1);
                            setOpenMenuKey(null);
                          }}
                          className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                        >
                          {s.moveUp}
                        </button>
                        <button
                          type="button"
                          disabled={index === doc.activeSections.length - 1}
                          onClick={() => {
                            moveSection(sectionKey, 1);
                            setOpenMenuKey(null);
                          }}
                          className="w-full text-left px-3 py-2 text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                        >
                          {s.moveDown}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(sectionKey)}
                          className="w-full text-left px-3 py-2 text-rose-700 hover:bg-rose-50"
                        >
                          {s.removeSection}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <SectionExplainer
                      sectionKey={sectionKey}
                      sectionLabel={label}
                      role={doc.personal.role}
                      context={`Name: ${doc.personal.firstName} ${doc.personal.lastName}\nSummary: ${doc.summary}\nSkills: ${doc.skills.map((sk) => sk.name).filter(Boolean).join(', ')}`}
                      locale={locale}
                      onError={(msg) => onNotify?.(msg, 'error')}
                      onApplySuggestion={
                        sectionKey === 'summary'
                          ? (sug) =>
                              onChange((prev) => ({
                                ...prev,
                                summary: prev.summary.trim()
                                  ? `${prev.summary.trim()} ${sug}`
                                  : sug,
                              }))
                          : sectionKey === 'skills'
                          ? (sug) =>
                              onChange((prev) =>
                                prev.skills.some(
                                  (sk) => sk.name.trim().toLowerCase() === sug.trim().toLowerCase()
                                )
                                  ? prev
                                  : {
                                      ...prev,
                                      skills: [
                                        ...prev.skills,
                                        { id: createId('sk'), name: sug, category: '', level: 'Intermediate' },
                                      ],
                                    }
                              )
                          : sectionKey === 'languages'
                          ? (sug) =>
                              onChange((prev) =>
                                prev.languages.some(
                                  (l) => l.name.trim().toLowerCase() === sug.trim().toLowerCase()
                                )
                                  ? prev
                                  : {
                                      ...prev,
                                      languages: [
                                        ...prev.languages,
                                        { id: createId('lg'), name: sug, level: locale === 'fr' ? 'Intermédiaire' : 'Intermediate' },
                                      ],
                                    }
                              )
                          : sectionKey === 'interests'
                          ? (sug) =>
                              onChange((prev) =>
                                prev.interests.some((i) => i.trim().toLowerCase() === sug.trim().toLowerCase())
                                  ? prev
                                  : { ...prev, interests: [...prev.interests, sug] }
                              )
                          : sectionKey === 'qualities'
                          ? (sug) =>
                              onChange((prev) =>
                                prev.qualities.some((q) => q.trim().toLowerCase() === sug.trim().toLowerCase())
                                  ? prev
                                  : { ...prev, qualities: [...prev.qualities, sug] }
                              )
                          : sectionKey === 'certifications' ||
                            sectionKey === 'achievements' ||
                            sectionKey === 'courses' ||
                            sectionKey === 'extracurricular'
                          ? (sug) =>
                              onChange((prev) => ({
                                ...prev,
                                [sectionKey]: [
                                  ...prev[sectionKey],
                                  { id: createId(sectionKey), title: sug, subtitle: '', date: '', description: '' },
                                ],
                              }))
                          : undefined
                      }
                    />
                    {renderSectionContent(sectionKey)}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Addable Extra Sections Tray Card */}
        <div className="rounded-2xl bg-white/80 border border-dashed border-slate-300 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#092D64]">
              {locale === 'fr' ? 'Ajouter une rubrique' : 'Add more sections'}
            </span>
            <span className="text-[11px] text-slate-500">
              {locale === 'fr' ? 'Optionnel · 1 clic' : 'Optional · 1 tap'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {remainingOptionalSections.map((secKey) => (
              <button
                key={secKey}
                type="button"
                onClick={() => addOptionalSection(secKey)}
                className={CHIP_ADD_BTN}
              >
                <Plus className="w-3 h-3 text-[#2463EB]" />
                <span>{s.optionalSections[secKey]}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={addCustomSection}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EEF3FA] border border-blue-200 rounded-full text-xs font-bold text-[#092D64] hover:bg-[#092D64] hover:text-white transition-all whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              <span>{s.customSection}</span>
            </button>
          </div>
        </div>

        {/* Native Datalists for Instant City & Language Selection */}
        <datalist id="cv-cities-list">
          {CITY_SUGGESTIONS.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
        <datalist id="cv-languages-list">
          {LANGUAGE_SUGGESTIONS.map((lang) => (
            <option key={lang} value={lang} />
          ))}
        </datalist>
      </div>
    </div>
  );
};
