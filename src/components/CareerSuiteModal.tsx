import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Briefcase,
  Check,
  ExternalLink,
  Fingerprint,
  Globe,
  LayoutList,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import { readApiJson } from '../utils/fileUpload';
import {
  createTrackedJob,
  JobStage,
  TrackedJobApplication,
} from '../utils/jobTrackerStorage';

export type CareerSuiteTabId =
  | 'career-test'
  | 'job-search'
  | 'remote-job'
  | 'job-tracker'
  | 'interview-prep';

interface CareerSuiteModalProps {
  initialTab?: CareerSuiteTabId;
  locale: UILocale;
  defaultRole?: string;
  cvContextSummary?: string;
  trackedJobs: TrackedJobApplication[];
  onSaveTrackedJob: (job: TrackedJobApplication) => void;
  onUpdateTrackedJob: (id: string, patch: Partial<TrackedJobApplication>) => void;
  onDeleteTrackedJob: (id: string) => void;
  onStartCvForRole?: (roleTitle: string) => void;
  onClose: () => void;
  onNotify?: (message: string, tone?: 'neutral' | 'error') => void;
}

interface CareerTestReport {
  archetypeTitle: string;
  archetypeSummary: string;
  workStyleTraits: string[];
  recommendedRoles: {
    title: string;
    matchPercent: number;
    whyItFits: string;
    salaryRange: string;
    keySkills: string[];
    nextStep: string;
  }[];
}

interface LiveJobResult {
  id: string;
  title: string;
  company: string;
  location: string;
  workType: string;
  salary: string;
  snippet: string;
  applyUrl: string;
  tags: string[];
}

interface InterviewQuestionItem {
  id: string;
  category: string;
  difficulty: string;
  question: string;
  whyTheyAsk: string;
  keyPoints: string[];
  sampleOutline: string;
}

interface InterviewEvaluation {
  score: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
  strongerAnswer: string;
}

interface CareerQuestionDef {
  id: string;
  questionEn: string;
  questionFr: string;
  options: { en: string; fr: string }[];
}

const CAREER_QUESTIONS: CareerQuestionDef[] = [
  {
    id: 'energy',
    questionEn: 'Which kind of work gives you the most energy?',
    questionFr: 'Quel type de travail vous donne le plus d’énergie ?',
    options: [
      {
        en: 'Solving technical or analytical puzzles',
        fr: 'Résoudre des problèmes techniques ou analytiques',
      },
      {
        en: 'Designing visuals, content, or products',
        fr: 'Concevoir des visuels, contenus ou produits',
      },
      {
        en: 'Leading teams, organizing projects & operations',
        fr: 'Diriger des équipes, organiser projets et opérations',
      },
      {
        en: 'Helping, coaching, or advising people directly',
        fr: 'Aider, accompagner ou conseiller des personnes',
      },
    ],
  },
  {
    id: 'environment',
    questionEn: 'What work environment fits you best?',
    questionFr: 'Quel environnement de travail vous convient le mieux ?',
    options: [
      {
        en: 'Remote / flexible asynchronous team',
        fr: 'Télétravail / équipe flexible à distance',
      },
      {
        en: 'Fast-moving startup or tech company',
        fr: 'Startup dynamique ou entreprise tech',
      },
      {
        en: 'Structured corporate, bank, or institution',
        fr: 'Grande entreprise, banque ou institution structurée',
      },
      {
        en: 'Field work, clinic, studio, or hands-on site',
        fr: 'Terrain, clinique, studio ou environnement concret',
      },
    ],
  },
  {
    id: 'strength',
    questionEn: 'What do colleagues or friends ask you for help with most?',
    questionFr: 'Sur quoi vos collègues ou proches vous demandent-ils le plus d’aide ?',
    options: [
      {
        en: 'Numbers, spreadsheets, code, or systems',
        fr: 'Chiffres, tableurs, code ou systèmes',
      },
      {
        en: 'Writing clearly, pitching, or persuading',
        fr: 'Rédiger clairement, présenter ou convaincre',
      },
      {
        en: 'Bringing calm order to messy plans',
        fr: 'Mettre de l’ordre dans des projets complexes',
      },
      {
        en: 'Creative ideas, branding, or user experience',
        fr: 'Idées créatives, design ou expérience utilisateur',
      },
    ],
  },
  {
    id: 'priority',
    questionEn: 'What matters most in your next career step?',
    questionFr: 'Qu’est-ce qui compte le plus dans votre prochaine étape ?',
    options: [
      {
        en: 'High income growth & rapid advancement',
        fr: 'Forte évolution salariale et progression rapide',
      },
      {
        en: 'Work-life balance & remote freedom',
        fr: 'Équilibre vie pro/perso et liberté à distance',
      },
      {
        en: 'Job security & clear long-term stability',
        fr: 'Sécurité de l’emploi et stabilité durable',
      },
      {
        en: 'Meaningful social or human impact',
        fr: 'Impact social ou humain concret',
      },
    ],
  },
  {
    id: 'tools',
    questionEn: 'Which daily tools or activities sound most appealing?',
    questionFr: 'Quels outils ou activités du quotidien vous attirent le plus ?',
    options: [
      {
        en: 'Software, data dashboards, or automation',
        fr: 'Logiciels, tableaux de bord ou automatisation',
      },
      {
        en: 'Client calls, partnerships, or sales strategy',
        fr: 'Échanges clients, partenariats ou stratégie commerciale',
      },
      {
        en: 'Budgets, audits, contracts, or compliance',
        fr: 'Budgets, audits, contrats ou conformité',
      },
      {
        en: 'Design tools, storytelling, or marketing campaigns',
        fr: 'Outils de design, storytelling ou campagnes marketing',
      },
    ],
  },
  {
    id: 'pace',
    questionEn: 'How do you prefer to measure success at work?',
    questionFr: 'Comment préférez-vous mesurer votre réussite au travail ?',
    options: [
      {
        en: 'Shipping tangible features or finished deliverables',
        fr: 'Livrer des réalisations concrètes et mesurables',
      },
      {
        en: 'Hitting clear revenue, KPI, or growth targets',
        fr: 'Atteindre des objectifs de chiffre ou de croissance',
      },
      {
        en: 'Positive feedback from clients, students, or patients',
        fr: 'Retours positifs des clients, étudiants ou patients',
      },
      {
        en: 'Running flawless operations with zero bottlenecks',
        fr: 'Piloter des opérations fluides et bien organisées',
      },
    ],
  },
];

const STAGES: { id: JobStage; en: string; fr: string }[] = [
  { id: 'saved', en: 'Saved', fr: 'Enregistrée' },
  { id: 'applied', en: 'Applied', fr: 'Postulée' },
  { id: 'interview', en: 'Interview', fr: 'Entretien' },
  { id: 'offer', en: 'Offer', fr: 'Offre' },
  { id: 'rejected', en: 'Closed', fr: 'Clôturée' },
];

const PRIMARY_PIPELINE_STAGES: { id: JobStage; en: string; fr: string; hintEn: string; hintFr: string }[] = [
  { id: 'saved', en: 'Saved', fr: 'Enregistrées', hintEn: 'To apply', hintFr: 'À envoyer' },
  { id: 'applied', en: 'Applied', fr: 'Postulées', hintEn: 'Sent out', hintFr: 'Envoyées' },
  { id: 'interview', en: 'Interviews', fr: 'Entretiens', hintEn: 'In progress', hintFr: 'En cours' },
  { id: 'offer', en: 'Offers', fr: 'Offres', hintEn: 'Final stage', hintFr: 'Décision' },
];

function safeExternalUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return '';
  }
  return '';
}

export const CareerSuiteModal: React.FC<CareerSuiteModalProps> = ({
  initialTab = 'career-test',
  locale,
  defaultRole = '',
  cvContextSummary = '',
  trackedJobs,
  onSaveTrackedJob,
  onUpdateTrackedJob,
  onDeleteTrackedJob,
  onStartCvForRole,
  onClose,
  onNotify,
}) => {
  const isFr = locale === 'fr';
  const [tab, setTab] = useState<CareerSuiteTabId>(initialTab);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Career Test state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [careerBackground, setCareerBackground] = useState(defaultRole);
  const [careerReport, setCareerReport] = useState<CareerTestReport | null>(null);

  // 2 & 3. Job Search & Remote Job state
  const [jobQuery, setJobQuery] = useState(defaultRole || '');
  const [jobLocation, setJobLocation] = useState('');
  const [jobLevel, setJobLevel] = useState<'any' | 'entry' | 'mid' | 'senior'>('any');
  const [remoteRegion, setRemoteRegion] = useState('Worldwide');
  const [jobResultsSummary, setJobResultsSummary] = useState('');
  const [jobResults, setJobResults] = useState<LiveJobResult[]>([]);
  const [jobSources, setJobSources] = useState<{ url: string; title: string }[]>([]);
  const [savedResultIds, setSavedResultIds] = useState<Set<string>>(new Set());

  // 4. Job Tracker state
  const [trackerFilter, setTrackerFilter] = useState<JobStage | 'all'>('all');
  const [trackerSearch, setTrackerSearch] = useState('');
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [newCompany, setNewCompany] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newSalary, setNewSalary] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newStage, setNewStage] = useState<JobStage>('applied');
  const [newNotes, setNewNotes] = useState('');

  // 5. Interview Prep state
  const [prepRole, setPrepRole] = useState(defaultRole || '');
  const [prepCompany, setPrepCompany] = useState('');
  const [prepType, setPrepType] = useState<'behavioral' | 'technical' | 'hr' | 'case'>('behavioral');
  const [prepSummary, setPrepSummary] = useState('');
  const [prepQuestions, setPrepQuestions] = useState<InterviewQuestionItem[]>([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<Record<string, InterviewEvaluation>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const tabs: {
    id: CareerSuiteTabId;
    label: string;
    shortLabel: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'career-test',
      label: isFr ? 'Test de carrière' : 'Career test',
      shortLabel: isFr ? 'Test' : 'Career test',
      subtitle: isFr
        ? '6 questions rapides pour révéler vos métiers compatibles.'
        : '6 quick questions to match your strengths with high-fit roles.',
      icon: Fingerprint,
    },
    {
      id: 'job-search',
      label: isFr ? 'Recherche d’emploi' : 'Job search',
      shortLabel: isFr ? 'Emplois' : 'Job search',
      subtitle: isFr
        ? 'Explorez de vraies offres en direct par poste et ville.'
        : 'Discover live job openings across the web by role and location.',
      icon: Briefcase,
    },
    {
      id: 'remote-job',
      label: isFr ? 'Emplois à distance' : 'Remote job',
      shortLabel: isFr ? 'Remote' : 'Remote',
      subtitle: isFr
        ? 'Trouvez des postes 100 % en télétravail par fuseau ou région.'
        : 'Find 100% remote openings filtered by region and level.',
      icon: Globe,
    },
    {
      id: 'job-tracker',
      label: isFr ? 'Suivi candidatures' : 'Job tracker',
      shortLabel: isFr ? 'Suivi' : 'Tracker',
      subtitle: isFr
        ? 'Suivez chaque candidature de l’envoi jusqu’à l’offre finale.'
        : 'Organize every application from saved role to final offer.',
      icon: LayoutList,
      count: trackedJobs.length,
    },
    {
      id: 'interview-prep',
      label: isFr ? 'Préparation entretien' : 'Interview prep',
      shortLabel: isFr ? 'Entretien' : 'Interview',
      subtitle: isFr
        ? 'Entraînez-vous sur des questions ciblées avec retour détaillé.'
        : 'Practice role-specific questions and receive instant coaching feedback.',
      icon: Video,
    },
  ];

  const activeTabMeta = tabs.find((t) => t.id === tab) || tabs[0];

  const switchTab = (next: CareerSuiteTabId) => {
    setTab(next);
    setError(null);
  };

  // Career Test submit
  const answeredCount = Object.keys(quizAnswers).length;
  const handleRunCareerTest = async () => {
    setError(null);
    if (answeredCount < 3) {
      setError(
        isFr
          ? 'Veuillez répondre à au moins 3 questions avant de lancer l’analyse.'
          : 'Please answer at least 3 questions before running your career match.'
      );
      return;
    }
    setBusy(true);
    try {
      const payloadAnswers = CAREER_QUESTIONS.filter((q) => quizAnswers[q.id]).map((q) => ({
        question: isFr ? q.questionFr : q.questionEn,
        answer: quizAnswers[q.id],
      }));
      const res = await fetch('/api/ai/career-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: payloadAnswers,
          currentRole: careerBackground,
          locale,
        }),
      });
      const data = await readApiJson(
        res,
        isFr ? 'Analyse carrière impossible.' : 'Career analysis failed.'
      );
      if (!res.ok || !data.report) {
        throw new Error(String(data.error || 'Career analysis failed.'));
      }
      setCareerReport(data.report as CareerTestReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Career analysis failed.');
    } finally {
      setBusy(false);
    }
  };

  // Live Job Search / Remote Job submit
  const handleRunJobSearch = async (remoteOnly: boolean, queryOverride?: string) => {
    const q = (queryOverride ?? jobQuery).trim();
    setError(null);
    if (!q) {
      setError(
        isFr
          ? 'Saisissez un intitulé de poste ou un mot-clé.'
          : 'Enter a job title or skill keyword to search.'
      );
      return;
    }
    if (queryOverride !== undefined) {
      setJobQuery(queryOverride);
    }
    setBusy(true);
    setJobResults([]);
    setJobSources([]);
    setJobResultsSummary('');
    try {
      const res = await fetch('/api/ai/job-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          location: remoteOnly ? remoteRegion : jobLocation,
          remoteOnly,
          experienceLevel: jobLevel === 'any' ? '' : jobLevel,
          locale,
        }),
      });
      const data = await readApiJson(
        res,
        isFr ? 'Recherche d’offres impossible.' : 'Job search failed.'
      );
      if (!res.ok) {
        throw new Error(String(data.error || 'Job search failed.'));
      }
      setJobResultsSummary(String(data.summary || ''));
      setJobResults(Array.isArray(data.jobs) ? (data.jobs as LiveJobResult[]) : []);
      setJobSources(
        Array.isArray(data.sources)
          ? (data.sources as { url: string; title: string }[])
          : []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Job search failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveLiveJob = (item: LiveJobResult) => {
    const tracked = createTrackedJob({
      company: item.company,
      role: item.title,
      location: item.location,
      workType: item.workType,
      salary: item.salary,
      url: item.applyUrl,
      stage: 'saved',
      notes: item.snippet,
    });
    onSaveTrackedJob(tracked);
    setSavedResultIds((prev) => new Set(prev).add(item.id));
    onNotify?.(
      isFr
        ? `« ${item.title} » ajouté au Suivi candidatures`
        : `Saved "${item.title}" to Job Tracker`
    );
  };

  const handleLaunchInterviewForRole = (role: string, company = '') => {
    setPrepRole(role);
    setPrepCompany(company);
    setTab('interview-prep');
    setError(null);
  };

  // Job Tracker add manual entry
  const handleAddManualJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.trim() || !newRole.trim()) return;
    const item = createTrackedJob({
      company: newCompany,
      role: newRole,
      location: newLocation,
      salary: newSalary,
      url: safeExternalUrl(newUrl),
      stage: newStage,
      notes: newNotes,
    });
    onSaveTrackedJob(item);
    setNewCompany('');
    setNewRole('');
    setNewLocation('');
    setNewSalary('');
    setNewUrl('');
    setNewNotes('');
    setAddFormOpen(false);
    onNotify?.(
      isFr ? 'Candidature ajoutée au suivi' : 'Application added to Job Tracker'
    );
  };

  const filteredTrackedJobs = useMemo(() => {
    const q = trackerSearch.trim().toLowerCase();
    return trackedJobs.filter((j) => {
      if (trackerFilter !== 'all' && j.stage !== trackerFilter) return false;
      if (!q) return true;
      return `${j.role} ${j.company} ${j.location} ${j.notes}`.toLowerCase().includes(q);
    });
  }, [trackedJobs, trackerFilter, trackerSearch]);

  const stageCounts = useMemo(() => {
    const map: Record<JobStage, number> = {
      saved: 0,
      applied: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };
    trackedJobs.forEach((j) => {
      map[j.stage] = (map[j.stage] || 0) + 1;
    });
    return map;
  }, [trackedJobs]);

  // Interview Prep handlers
  const handleGenerateInterviewQuestions = async (roleOverride?: string, companyOverride?: string) => {
    const targetRole = (roleOverride ?? prepRole).trim();
    const targetCompany = (companyOverride ?? prepCompany).trim();
    setError(null);
    if (!targetRole) {
      setError(
        isFr
          ? 'Indiquez le poste visé pour préparer vos questions.'
          : 'Enter a target job title to build your interview session.'
      );
      return;
    }
    if (roleOverride !== undefined) setPrepRole(roleOverride);
    if (companyOverride !== undefined) setPrepCompany(companyOverride);
    setBusy(true);
    setPrepQuestions([]);
    setActiveQuestionIdx(0);
    try {
      const res = await fetch('/api/ai/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          role: targetRole,
          company: targetCompany,
          interviewType: prepType,
          cvContext: cvContextSummary,
          locale,
        }),
      });
      const data = await readApiJson(
        res,
        isFr ? 'Impossible de préparer les questions.' : 'Could not generate questions.'
      );
      if (!res.ok || !data.prep) {
        throw new Error(String(data.error || 'Could not generate questions.'));
      }
      const prep = data.prep as {
        roleSummary?: string;
        questions?: InterviewQuestionItem[];
      };
      setPrepSummary(prep.roleSummary || '');
      setPrepQuestions(Array.isArray(prep.questions) ? prep.questions : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate questions.');
    } finally {
      setBusy(false);
    }
  };

  const handleEvaluatePracticeAnswer = async (item: InterviewQuestionItem) => {
    const answer = (practiceAnswers[item.id] || '').trim();
    setError(null);
    if (answer.length < 15) {
      setError(
        isFr
          ? 'Écrivez au moins une phrase complète pour recevoir un retour détaillé.'
          : 'Write at least a complete sentence to get structured coaching feedback.'
      );
      return;
    }
    setEvaluatingId(item.id);
    try {
      const res = await fetch('/api/ai/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'evaluate',
          role: prepRole,
          company: prepCompany,
          question: item.question,
          answer,
          locale,
        }),
      });
      const data = await readApiJson(
        res,
        isFr ? 'Évaluation indisponible.' : 'Could not evaluate answer.'
      );
      if (!res.ok || !data.evaluation) {
        throw new Error(String(data.error || 'Could not evaluate answer.'));
      }
      setEvaluations((prev) => ({
        ...prev,
        [item.id]: data.evaluation as InterviewEvaluation,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate answer.');
    } finally {
      setEvaluatingId(null);
    }
  };

  const activeQuestion = prepQuestions[activeQuestionIdx] ?? null;

  const quickSearchSuggestions =
    tab === 'remote-job'
      ? isFr
        ? ['Développeur Frontend', 'Support Client', 'Product Designer', 'Data Analyst']
        : ['Frontend Developer', 'Customer Support', 'Product Designer', 'Data Analyst']
      : isFr
      ? ['Comptable', 'Chef de projet', 'Développeur Full-Stack', 'Responsable Marketing']
      : ['Accountant', 'Project Manager', 'Software Engineer', 'Marketing Manager'];

  const quickInterviewRoles = isFr
    ? ['Chef de projet', 'Développeur Web', 'Analyste Financier', 'Chargé Marketing']
    : ['Project Manager', 'Software Engineer', 'Financial Analyst', 'Marketing Specialist'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Espace Carrière & Emploi' : 'Career & Job Studio'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-[#0B2351]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 md:p-6"
    >
      {/* Adaptive Shell: Full-viewport on phone, structured 2-column Workspace Canvas on tablet/desktop */}
      <div className="w-full h-[100dvh] sm:h-[min(90dvh,840px)] sm:max-w-6xl bg-white sm:rounded-2xl sm:border sm:border-blue-100 shadow-2xl flex flex-col md:flex-row overflow-hidden">
        {/* DESKTOP LEFT SIDEBAR RAIL (240px) */}
        <aside className="hidden md:flex md:w-60 shrink-0 flex-col justify-between bg-[#F5F8FF] border-r border-blue-100 p-4">
          <div className="space-y-5">
            <div className="px-2 pt-1">
              <div className="text-[11px] font-bold text-blue-600">
                SWEETO DOCs
              </div>
              <h2 className="font-serif text-lg font-bold tracking-tight text-[#0F244D] mt-0.5">
                {isFr ? 'Carrière & Emploi' : 'Career Studio'}
              </h2>
            </div>

            <nav
              aria-label={isFr ? 'Outils carrière' : 'Career tools'}
              className="space-y-1"
            >
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    className={`w-full min-h-[42px] px-3 py-2.5 rounded-lg text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-[#0F244D] hover:bg-blue-100/60 hover:text-blue-700'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-white' : 'text-blue-600'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Grounded Pipeline Footnote */}
          <div className="pt-4 border-t border-blue-100 px-2 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500">
              {isFr ? 'Votre activité' : 'Your pipeline'}
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#0F244D] tabular-nums">
              <span>{isFr ? 'Candidatures' : 'Tracked'}</span>
              <span className="font-mono text-blue-700">{trackedJobs.length}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 tabular-nums">
              <span>{isFr ? 'Entretiens' : 'Interviews'}</span>
              <span className="font-mono">{stageCounts.interview}</span>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN WORKSPACE VIEWPORT */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-white">
          {/* Top Contextual Header */}
          <header className="px-4 sm:px-6 py-3.5 border-b border-blue-100 bg-white flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#0F244D] truncate">
                  {activeTabMeta.label}
                </h3>
              </div>
              <p className="text-xs font-medium text-slate-500 truncate mt-0.5">
                {activeTabMeta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {tab === 'job-tracker' && (
                <button
                  type="button"
                  onClick={() => setAddFormOpen((v) => !v)}
                  className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Ajouter' : 'Add application'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={isFr ? 'Fermer' : 'Close'}
                className="w-10 h-10 rounded-lg border border-blue-100 bg-[#F5F8FF] text-slate-700 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* MOBILE & SMALL TABLET COMPACT TOOL SWITCHER */}
          <nav
            aria-label={isFr ? 'Navigation mobile carrière' : 'Mobile career navigation'}
            className="md:hidden px-3 py-2 border-b border-blue-100 bg-[#F5F8FF] flex items-center gap-1.5 overflow-x-auto shrink-0"
          >
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white border border-blue-100 text-[#0F244D]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.shortLabel}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-blue-100' : 'text-blue-700'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* SCROLLABLE MAIN CONTENT */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6 space-y-5">
            {error && (
              <div className="px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {/* ==================== TAB 1: CAREER TEST ==================== */}
            {tab === 'career-test' && (
              <div className="space-y-5">
                {!careerReport ? (
                  <>
                    <div className="rounded-xl border border-blue-100 bg-[#F8FAFF] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#0F244D]">
                            {isFr ? 'Progression du test' : 'Assessment progress'}
                          </span>
                          <span className="font-mono font-bold text-blue-700 tabular-nums">
                            {answeredCount}/6
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-blue-100 overflow-hidden">
                          <div
                            className={`h-full bg-blue-600 rounded-full transition-all duration-200 ${
                              ['w-0', 'w-1/6', 'w-2/6', 'w-3/6', 'w-4/6', 'w-5/6', 'w-full'][
                                Math.min(6, answeredCount)
                              ]
                            }`}
                          />
                        </div>
                        <p className="text-xs text-slate-600">
                          {isFr
                            ? 'Répondez à au moins 3 questions pour débloquer vos 4 métiers recommandés.'
                            : 'Answer at least 3 questions to unlock 4 tailored career paths and salary ranges.'}
                        </p>
                      </div>

                      <div className="w-full sm:w-64 shrink-0">
                        <label className="block text-[11px] font-bold text-[#0F244D] mb-1">
                          {isFr ? 'Métier ou études actuels' : 'Current role or field'}
                        </label>
                        <input
                          type="text"
                          value={careerBackground}
                          onChange={(e) => setCareerBackground(e.target.value)}
                          placeholder={isFr ? 'Ex. Marketing, Étudiant...' : 'e.g. Finance, Student...'}
                          className="w-full min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {CAREER_QUESTIONS.map((q, qIdx) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-blue-100 bg-white p-4 space-y-2.5"
                        >
                          <div className="text-sm sm:text-xs font-bold text-[#0F244D] leading-snug">
                            <span className="font-mono text-blue-600 mr-1.5 tabular-nums">
                              0{qIdx + 1}.
                            </span>
                            {isFr ? q.questionFr : q.questionEn}
                          </div>
                          <div className="space-y-1.5">
                            {q.options.map((opt) => {
                              const label = isFr ? opt.fr : opt.en;
                              const chosen = quizAnswers[q.id] === label;
                              return (
                                <button
                                  key={opt.en}
                                  type="button"
                                  onClick={() =>
                                    setQuizAnswers((prev) => ({ ...prev, [q.id]: label }))
                                  }
                                  className={`w-full min-h-[42px] px-3 py-2 rounded-lg border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                                    chosen
                                      ? 'bg-blue-600 border-blue-600 text-white'
                                      : 'bg-[#F8FAFF] border-blue-100 text-slate-800 hover:border-blue-300 hover:bg-blue-50/50'
                                  }`}
                                >
                                  <span>{label}</span>
                                  {chosen && <Check className="w-4 h-4 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy || answeredCount < 3}
                        onClick={handleRunCareerTest}
                        className="min-h-[44px] px-6 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm sm:text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Fingerprint className="w-4 h-4" />
                        )}
                        <span>
                          {busy
                            ? isFr
                              ? 'Analyse en cours...'
                              : 'Analyzing your profile...'
                            : isFr
                            ? 'Voir mes métiers compatibles'
                            : 'Get my career matches'}
                        </span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-5">
                    <div className="rounded-xl border border-blue-200 bg-[#F5F8FF] p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-blue-700">
                          {isFr ? 'Votre profil professionnel' : 'Your career profile'}
                        </div>
                        <h4 className="font-serif text-xl font-bold text-[#0F244D]">
                          {careerReport.archetypeTitle}
                        </h4>
                        <p className="text-sm font-medium text-slate-700 leading-relaxed max-w-2xl">
                          {careerReport.archetypeSummary}
                        </p>
                        <div className="pt-1.5 text-xs font-semibold text-slate-600">
                          {careerReport.workStyleTraits.join(' · ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCareerReport(null)}
                        className="min-h-[40px] px-4 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Refaire le test' : 'Retake test'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {careerReport.recommendedRoles.map((role) => (
                        <div
                          key={role.title}
                          className="rounded-xl border border-blue-100 bg-white p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex items-baseline justify-between gap-2">
                              <h5 className="text-base font-bold text-[#0F244D]">{role.title}</h5>
                              <span className="font-mono text-xs font-bold text-blue-700 tabular-nums shrink-0">
                                {role.matchPercent}% {isFr ? 'compatibilité' : 'match'}
                              </span>
                            </div>
                            <div className="text-xs font-mono font-semibold text-slate-500">
                              {role.salaryRange}
                            </div>
                            <p className="text-xs font-medium text-slate-700 leading-relaxed">
                              {role.whyItFits}
                            </p>
                            <div className="pt-1 text-xs font-semibold text-[#0F244D]">
                              {isFr ? 'Compétences clés : ' : 'Core skills: '}
                              <span className="font-medium text-slate-600">
                                {role.keySkills.join(', ')}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-blue-700">
                              {isFr ? 'Prochaine étape : ' : 'Next step: '}
                              {role.nextStep}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-blue-50 flex flex-wrap items-center gap-2">
                            {onStartCvForRole && (
                              <button
                                type="button"
                                onClick={() => onStartCvForRole(role.title)}
                                className="min-h-[38px] px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                              >
                                <span>
                                  {isFr ? 'Créer un CV pour ce poste' : 'Build CV for role'}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setJobQuery(role.title);
                                setTab('job-search');
                                void handleRunJobSearch(false, role.title);
                              }}
                              className="min-h-[38px] px-3.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-bold"
                            >
                              {isFr ? 'Voir les offres' : 'Find jobs'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 2 & 3: LIVE JOB SEARCH & REMOTE JOB ==================== */}
            {(tab === 'job-search' || tab === 'remote-job') && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleRunJobSearch(tab === 'remote-job');
                  }}
                  className="rounded-xl border border-blue-100 bg-[#F8FAFF] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.25fr_1fr_auto] gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#0F244D] mb-1">
                        {isFr ? 'Poste ou compétences' : 'Job title or skills'}
                      </label>
                      <input
                        type="text"
                        value={jobQuery}
                        onChange={(e) => setJobQuery(e.target.value)}
                        placeholder={
                          tab === 'remote-job'
                            ? isFr
                              ? 'Ex. Développeur React, Support Client'
                              : 'e.g. Frontend Developer, Customer Support'
                            : isFr
                            ? 'Ex. Comptable, Chef de projet'
                            : 'e.g. Accountant, Project Manager'
                        }
                        className="w-full min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    {tab === 'job-search' ? (
                      <div>
                        <label className="block text-[11px] font-bold text-[#0F244D] mb-1">
                          {isFr ? 'Ville ou pays' : 'City or country'}
                        </label>
                        <input
                          type="text"
                          value={jobLocation}
                          onChange={(e) => setJobLocation(e.target.value)}
                          placeholder={
                            isFr ? 'Ex. Paris, Abidjan, Londres' : 'e.g. London, New York, Lagos'
                          }
                          className="w-full min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-bold text-[#0F244D] mb-1">
                          {isFr ? 'Zone télétravail' : 'Remote region'}
                        </label>
                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
                          {['Worldwide', 'Europe', 'Americas', 'Africa'].map((region) => (
                            <button
                              key={region}
                              type="button"
                              onClick={() => setRemoteRegion(region)}
                              className={`min-h-[42px] px-3 rounded-lg text-xs font-bold border transition-colors ${
                                remoteRegion === region
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'bg-white border-blue-200 text-slate-700 hover:border-blue-400'
                              }`}
                            >
                              {region}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col justify-end sm:col-span-2 lg:col-span-1">
                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full lg:w-auto min-h-[42px] px-5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Search className="w-4 h-4" />
                        )}
                        <span>
                          {busy
                            ? isFr
                              ? 'Recherche...'
                              : 'Searching...'
                            : tab === 'remote-job'
                            ? isFr
                              ? 'Chercher en remote'
                              : 'Find remote jobs'
                            : isFr
                            ? 'Rechercher'
                            : 'Search jobs'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Experience Level Segmented Bar */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-blue-100">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">
                      {isFr ? 'Niveau :' : 'Level:'}
                    </span>
                    {(
                      [
                        { id: 'any', en: 'Any level', fr: 'Tous' },
                        { id: 'entry', en: 'Entry / Junior', fr: 'Junior' },
                        { id: 'mid', en: 'Mid-level', fr: 'Confirmé' },
                        { id: 'senior', en: 'Senior / Lead', fr: 'Senior' },
                      ] as const
                    ).map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setJobLevel(lvl.id)}
                        className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          jobLevel === lvl.id
                            ? 'bg-[#0F244D] text-white'
                            : 'bg-white border border-blue-100 text-slate-600 hover:text-blue-700'
                        }`}
                      >
                        {isFr ? lvl.fr : lvl.en}
                      </button>
                    ))}
                  </div>
                </form>

                {jobResultsSummary && (
                  <p className="text-xs font-semibold text-[#0F244D]">{jobResultsSummary}</p>
                )}

                {jobResults.length > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {jobResults.map((job) => {
                        const cleanUrl = safeExternalUrl(job.applyUrl);
                        const isSaved = savedResultIds.has(job.id);
                        return (
                          <div
                            key={job.id}
                            className="rounded-xl border border-blue-100 bg-white p-4 sm:p-5 flex flex-col justify-between gap-3.5"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h4 className="text-sm font-bold text-[#0F244D]">{job.title}</h4>
                                  <p className="text-xs font-semibold text-blue-700 mt-0.5">
                                    {job.company} · {job.location}
                                  </p>
                                </div>
                                <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                                  {job.workType}
                                </span>
                              </div>
                              {job.salary && (
                                <p className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                                  {job.salary}
                                </p>
                              )}
                              {job.snippet && (
                                <p className="text-xs font-medium text-slate-600 leading-relaxed">
                                  {job.snippet}
                                </p>
                              )}
                              {job.tags.length > 0 && (
                                <p className="text-[11px] font-medium text-slate-500 pt-0.5">
                                  {job.tags.join(' · ')}
                                </p>
                              )}
                            </div>

                            <div className="pt-3 border-t border-blue-50 flex flex-wrap items-center gap-2">
                              {cleanUrl && (
                                <a
                                  href={cleanUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[38px] px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                                >
                                  <span>{isFr ? 'Voir l’offre' : 'View opening'}</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                disabled={isSaved}
                                onClick={() => handleSaveLiveJob(job)}
                                className="min-h-[38px] px-3.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 disabled:opacity-60 text-[#0F244D] text-xs font-bold inline-flex items-center gap-1.5"
                              >
                                {isSaved ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <BookmarkPlus className="w-3.5 h-3.5 text-blue-600" />
                                )}
                                <span>
                                  {isSaved
                                    ? isFr
                                      ? 'Enregistrée'
                                      : 'Tracked'
                                    : isFr
                                    ? 'Suivre'
                                    : 'Save to tracker'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleLaunchInterviewForRole(job.title, job.company)
                                }
                                className="min-h-[38px] px-3 rounded-lg text-xs font-bold text-blue-700 hover:bg-blue-50"
                              >
                                {isFr ? 'Préparer entretien' : 'Prep interview'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {jobSources.length > 0 && (
                      <div className="pt-3 border-t border-blue-100 space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-500">
                          {isFr ? 'Sources web vérifiées :' : 'Verified web sources:'}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                          {jobSources.map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-700 hover:underline font-medium inline-flex items-center gap-1"
                            >
                              <span className="truncate max-w-[240px]">{src.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  !busy && (
                    <div className="rounded-xl border border-blue-100 bg-[#F8FAFF] px-5 py-10 text-center space-y-4">
                      <div className="w-11 h-11 rounded-xl bg-white border border-blue-100 text-blue-600 flex items-center justify-center mx-auto">
                        {tab === 'remote-job' ? (
                          <Globe className="w-5 h-5" />
                        ) : (
                          <Briefcase className="w-5 h-5" />
                        )}
                      </div>
                      <div className="space-y-1 max-w-md mx-auto">
                        <h4 className="text-sm font-bold text-[#0F244D]">
                          {tab === 'remote-job'
                            ? isFr
                              ? 'Prêt à explorer les postes à distance'
                              : 'Ready to search live remote roles'
                            : isFr
                            ? 'Prêt à explorer les offres en direct'
                            : 'Ready to search live openings'}
                        </h4>
                        <p className="text-xs font-medium text-slate-600 leading-relaxed">
                          {tab === 'remote-job'
                            ? isFr
                              ? 'Lancez une recherche ci-dessus ou essayez un métier populaire pour trouver des offres 100 % télétravail.'
                              : 'Run a search above or pick a role below to discover verified remote openings and track them in one click.'
                            : isFr
                            ? 'Indiquez un métier ci-dessus ou choisissez une suggestion rapide pour consulter les offres récentes.'
                            : 'Enter a job title above or tap a popular search below to find real openings with direct links.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        {quickSearchSuggestions.map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => void handleRunJobSearch(tab === 'remote-job', role)}
                            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50 text-xs font-semibold text-[#0F244D] transition-colors"
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            {/* ==================== TAB 4: JOB TRACKER ==================== */}
            {tab === 'job-tracker' && (
              <div className="space-y-5">
                {/* 4-Stage Pipeline Cards (2x2 on phone, 4x1 on desktop — acts as one-tap filter!) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {PRIMARY_PIPELINE_STAGES.map((st) => {
                    const active = trackerFilter === st.id;
                    const count = stageCounts[st.id];
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          setTrackerFilter((prev) => (prev === st.id ? 'all' : st.id))
                        }
                        className={`p-3.5 sm:p-4 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2 ${
                          active
                            ? 'bg-[#EEF4FF] border-blue-600'
                            : 'bg-white border-blue-100 hover:border-blue-300 hover:bg-[#F8FAFF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              active ? 'text-blue-700' : 'text-[#0F244D]'
                            }`}
                          >
                            {isFr ? st.fr : st.en}
                          </span>
                          <span className="text-[11px] font-medium text-slate-400">
                            {isFr ? st.hintFr : st.hintEn}
                          </span>
                        </div>
                        <div className="font-mono text-2xl font-bold tabular-nums text-[#0F244D]">
                          {count}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Search + View Filter + Mobile Add Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="relative flex-1 sm:max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={trackerSearch}
                      onChange={(e) => setTrackerSearch(e.target.value)}
                      placeholder={
                        isFr
                          ? 'Filtrer par entreprise ou poste...'
                          : 'Filter by company or role...'
                      }
                      className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-blue-100 bg-[#F8FAFF] focus:bg-white focus:border-blue-600 text-sm sm:text-xs font-medium text-slate-900 focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setTrackerFilter('all')}
                        className={`font-bold transition-colors ${
                          trackerFilter === 'all'
                            ? 'text-blue-700 underline underline-offset-4'
                            : 'text-slate-500 hover:text-[#0F244D]'
                        }`}
                      >
                        {isFr ? 'Toutes' : 'All'} ({trackedJobs.length})
                      </button>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setTrackerFilter((prev) => (prev === 'rejected' ? 'all' : 'rejected'))
                        }
                        className={`font-bold transition-colors ${
                          trackerFilter === 'rejected'
                            ? 'text-blue-700 underline underline-offset-4'
                            : 'text-slate-500 hover:text-[#0F244D]'
                        }`}
                      >
                        {isFr ? 'Clôturées' : 'Closed'} ({stageCounts.rejected})
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAddFormOpen((v) => !v)}
                      className="sm:hidden min-h-[40px] px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Ajouter' : 'Add'}</span>
                    </button>
                  </div>
                </div>

                {/* Add Application Form */}
                {addFormOpen && (
                  <form
                    onSubmit={handleAddManualJob}
                    className="rounded-xl border border-blue-200 bg-[#F5F8FF] p-4 sm:p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#0F244D]">
                        {isFr ? 'Nouvelle candidature' : 'Log a job application'}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setAddFormOpen(false)}
                        className="text-xs font-semibold text-slate-500 hover:text-[#0F244D]"
                      >
                        {isFr ? 'Fermer' : 'Close'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={newCompany}
                        onChange={(e) => setNewCompany(e.target.value)}
                        placeholder={isFr ? 'Entreprise *' : 'Company *'}
                        className="min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        required
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value)}
                        placeholder={isFr ? 'Intitulé du poste *' : 'Job title *'}
                        className="min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={newLocation}
                        onChange={(e) => setNewLocation(e.target.value)}
                        placeholder={isFr ? 'Lieu / Télétravail' : 'Location / Remote'}
                        className="min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        value={newSalary}
                        onChange={(e) => setNewSalary(e.target.value)}
                        placeholder={isFr ? 'Salaire (optionnel)' : 'Salary (optional)'}
                        className="min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="url"
                        value={newUrl}
                        onChange={(e) => setNewUrl(e.target.value)}
                        placeholder={
                          isFr ? 'Lien de l’offre (https://...)' : 'Job link (https://...)'
                        }
                        className="min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 sm:col-span-2"
                      />
                      <input
                        type="text"
                        value={newNotes}
                        onChange={(e) => setNewNotes(e.target.value)}
                        placeholder={
                          isFr
                            ? 'Notes rapides (contact, date de relance...)'
                            : 'Quick notes (recruiter name, follow-up date...)'
                        }
                        className="min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 sm:col-span-2"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {STAGES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setNewStage(st.id)}
                            className={`min-h-[34px] px-3 rounded-md text-xs font-bold transition-colors ${
                              newStage === st.id
                                ? 'bg-[#0F244D] text-white'
                                : 'bg-white border border-blue-100 text-slate-600 hover:border-blue-300'
                            }`}
                          >
                            {isFr ? st.fr : st.en}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAddFormOpen(false)}
                          className="flex-1 sm:flex-none min-h-[40px] px-4 rounded-lg border border-blue-200 bg-white text-xs font-bold text-slate-600 hover:text-[#0F244D]"
                        >
                          {isFr ? 'Annuler' : 'Cancel'}
                        </button>
                        <button
                          type="submit"
                          className="flex-1 sm:flex-none min-h-[40px] px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                        >
                          {isFr ? 'Enregistrer' : 'Save application'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Tracked Applications List or Actionable Empty State */}
                {filteredTrackedJobs.length > 0 ? (
                  <div className="space-y-3">
                    {filteredTrackedJobs.map((item) => {
                      const validUrl = safeExternalUrl(item.url);
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-blue-100 bg-white p-4 flex flex-col gap-3.5 hover:border-blue-200 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <h4 className="text-sm font-bold text-[#0F244D]">{item.role}</h4>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <span className="font-semibold text-blue-700">{item.company}</span>
                                {item.location && (
                                  <span className="text-slate-500">· {item.location}</span>
                                )}
                                {item.salary && (
                                  <span className="font-mono text-slate-600 tabular-nums">
                                    · {item.salary}
                                  </span>
                                )}
                              </div>
                              {item.notes && (
                                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                                  {item.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {validUrl && (
                                <a
                                  href={validUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={isFr ? 'Ouvrir l’offre' : 'Open job link'}
                                  className="w-9 h-9 rounded-lg border border-blue-100 bg-[#F8FAFF] hover:bg-blue-50 text-blue-600 flex items-center justify-center"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteTrackedJob(item.id)}
                                aria-label={isFr ? 'Supprimer' : 'Delete'}
                                className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-blue-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex flex-wrap items-center gap-1">
                              {STAGES.map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() =>
                                    onUpdateTrackedJob(item.id, {
                                      stage: st.id,
                                      updatedAt: new Date().toISOString(),
                                    })
                                  }
                                  className={`min-h-[32px] px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                                    item.stage === st.id
                                      ? st.id === 'offer'
                                        ? 'bg-emerald-600 text-white'
                                        : st.id === 'rejected'
                                        ? 'bg-slate-700 text-white'
                                        : 'bg-blue-600 text-white'
                                      : 'bg-[#F5F8FF] text-slate-600 hover:text-blue-700'
                                  }`}
                                >
                                  {isFr ? st.fr : st.en}
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3">
                              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                                {item.appliedDate}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleLaunchInterviewForRole(item.role, item.company)
                                }
                                className="min-h-[34px] px-3 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-bold whitespace-nowrap"
                              >
                                {isFr ? 'Préparer entretien' : 'Prep interview'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-blue-100 bg-[#F8FAFF] px-5 py-10 sm:py-12 text-center space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-white border border-blue-100 text-blue-600 flex items-center justify-center mx-auto">
                      <LayoutList className="w-5 h-5" />
                    </div>
                    <div className="space-y-1 max-w-md mx-auto">
                      <h4 className="text-base font-bold text-[#0F244D]">
                        {trackedJobs.length > 0
                          ? isFr
                            ? 'Aucune candidature dans ce filtre'
                            : 'No applications match this filter'
                          : isFr
                          ? 'Commencez à suivre vos candidatures'
                          : 'Start tracking your job applications'}
                      </h4>
                      <p className="text-xs font-medium text-slate-600 leading-relaxed">
                        {trackedJobs.length > 0
                          ? isFr
                            ? 'Essayez un autre filtre ou affichez toutes vos candidatures.'
                            : 'Switch back to All or clear your search to see your saved roles.'
                          : isFr
                          ? 'Enregistrez chaque poste visé, suivez les relances et lancez un entraînement d’entretien en un clic.'
                          : 'Keep every company, stage, salary note, and interview prep session organized in one place.'}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1 max-w-md mx-auto">
                      {trackedJobs.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setTrackerFilter('all');
                            setTrackerSearch('');
                          }}
                          className="min-h-[42px] px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                        >
                          {isFr ? 'Tout afficher' : 'Show all applications'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setAddFormOpen(true)}
                            className="min-h-[42px] px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-4 h-4" />
                            <span>
                              {isFr ? 'Ajouter une candidature' : 'Add your first application'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => switchTab('job-search')}
                            className="min-h-[42px] px-4 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#0F244D] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Search className="w-3.5 h-3.5 text-blue-600" />
                            <span>{isFr ? 'Chercher des offres' : 'Find live jobs'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 5: INTERVIEW PREP ==================== */}
            {tab === 'interview-prep' && (
              <div className="space-y-5">
                <div className="rounded-xl border border-blue-100 bg-[#F8FAFF] p-4 sm:p-5 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_auto] gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#0F244D] mb-1">
                        {isFr ? 'Poste visé *' : 'Target role *'}
                      </label>
                      <input
                        type="text"
                        value={prepRole}
                        onChange={(e) => setPrepRole(e.target.value)}
                        placeholder={isFr ? 'Ex. Analyste Financier' : 'e.g. Product Manager'}
                        className="w-full min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#0F244D] mb-1">
                        {isFr ? 'Entreprise (optionnel)' : 'Company (optional)'}
                      </label>
                      <input
                        type="text"
                        value={prepCompany}
                        onChange={(e) => setPrepCompany(e.target.value)}
                        placeholder={isFr ? 'Ex. Orange, BNP, Stripe' : 'e.g. Stripe, Deloitte'}
                        className="w-full min-h-[42px] px-3 rounded-lg border border-blue-200 bg-white text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="flex flex-col justify-end sm:col-span-2 lg:col-span-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGenerateInterviewQuestions()}
                        className="w-full lg:w-auto min-h-[42px] px-5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Video className="w-4 h-4" />
                        )}
                        <span>
                          {busy
                            ? isFr
                              ? 'Préparation...'
                              : 'Preparing...'
                            : isFr
                            ? 'Générer mes questions'
                            : 'Start session'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-blue-100">
                    {(
                      [
                        { id: 'behavioral', en: 'Behavioral (STAR)', fr: 'Comportemental' },
                        { id: 'technical', en: 'Technical / Role', fr: 'Technique / Métier' },
                        { id: 'hr', en: 'HR Screening', fr: 'Entretien RH' },
                        { id: 'case', en: 'Case Study', fr: 'Étude de cas' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPrepType(t.id)}
                        className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                          prepType === t.id
                            ? 'bg-[#0F244D] text-white'
                            : 'bg-white border border-blue-100 text-slate-600 hover:text-blue-700'
                        }`}
                      >
                        {isFr ? t.fr : t.en}
                      </button>
                    ))}
                  </div>
                </div>

                {prepQuestions.length > 0 && activeQuestion ? (
                  <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 items-start">
                    {/* Question Selector: Horizontal scroll on phone, stacked rail on desktop */}
                    <div className="flex lg:flex-col gap-2 lg:gap-0 overflow-x-auto lg:overflow-visible lg:rounded-xl lg:border lg:border-blue-100 bg-white lg:divide-y lg:divide-blue-50 pb-1 lg:pb-0">
                      {prepQuestions.map((q, idx) => {
                        const active = idx === activeQuestionIdx;
                        const done = Boolean(evaluations[q.id]);
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => setActiveQuestionIdx(idx)}
                            className={`min-w-[200px] lg:min-w-0 lg:w-full p-3 rounded-xl lg:rounded-none border lg:border-0 text-left transition-colors shrink-0 ${
                              active
                                ? 'bg-[#EEF4FF] border-blue-400'
                                : 'bg-white border-blue-100 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-blue-700">
                                Q{idx + 1} · {q.category}
                              </span>
                              {done && (
                                <span className="font-mono text-emerald-700 tabular-nums">
                                  {evaluations[q.id].score}/10
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-[#0F244D] line-clamp-2 mt-1">
                              {q.question}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Question Practice Desk */}
                    <div className="rounded-xl border border-blue-100 bg-white p-4 sm:p-5 space-y-4">
                      {prepSummary && (
                        <p className="text-xs font-medium text-slate-500">{prepSummary}</p>
                      )}

                      <div className="space-y-2">
                        <div className="text-xs font-bold text-blue-700">
                          {activeQuestion.category} · {activeQuestion.difficulty}
                        </div>
                        <h4 className="text-base font-extrabold text-[#0F244D] leading-snug">
                          {activeQuestion.question}
                        </h4>
                        <p className="text-xs font-medium text-slate-600 leading-relaxed">
                          <span className="font-bold text-[#0F244D]">
                            {isFr ? 'Pourquoi on la pose : ' : 'Why recruiters ask this: '}
                          </span>
                          {activeQuestion.whyTheyAsk}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#F8FAFF] border border-blue-100 p-3.5 space-y-1.5">
                        <div className="text-xs font-bold text-[#0F244D]">
                          {isFr ? 'Points clés à aborder' : 'Key points to cover'}
                        </div>
                        <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                          {activeQuestion.keyPoints.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Practice Answer Box */}
                      <div className="space-y-2.5">
                        <label className="block text-xs font-bold text-[#0F244D]">
                          {isFr ? 'Votre réponse d’entraînement' : 'Practice your answer'}
                        </label>
                        <textarea
                          rows={4}
                          value={practiceAnswers[activeQuestion.id] || ''}
                          onChange={(e) =>
                            setPracticeAnswers((prev) => ({
                              ...prev,
                              [activeQuestion.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            isFr
                              ? 'Rédigez comment vous répondriez à l’oral (Situation, Action, Résultat)...'
                              : 'Write how you would answer out loud (Situation, Action, Result)...'
                          }
                          className="w-full p-3 rounded-lg border border-blue-200 text-sm sm:text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <span className="text-[11px] font-medium text-slate-500">
                            {isFr ? 'Piste : ' : 'Sample angle: '}
                            {activeQuestion.sampleOutline}
                          </span>
                          <button
                            type="button"
                            disabled={evaluatingId === activeQuestion.id}
                            onClick={() => void handleEvaluatePracticeAnswer(activeQuestion)}
                            className="min-h-[42px] px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                          >
                            {evaluatingId === activeQuestion.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isFr ? 'Évaluer ma réponse' : 'Get coach feedback'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {evaluations[activeQuestion.id] && (
                        <div className="rounded-xl border border-blue-200 bg-[#F5F8FF] p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0F244D]">
                              {evaluations[activeQuestion.id].verdict}
                            </span>
                            <span className="font-mono text-sm font-extrabold text-blue-700 tabular-nums">
                              {evaluations[activeQuestion.id].score}/10
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <div className="font-bold text-emerald-700 mb-1">
                                {isFr ? 'Points forts' : 'Strengths'}
                              </div>
                              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                                {evaluations[activeQuestion.id].strengths.map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <div className="font-bold text-amber-700 mb-1">
                                {isFr ? 'À améliorer' : 'How to tighten'}
                              </div>
                              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                                {evaluations[activeQuestion.id].improvements.map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                          <div className="pt-2 border-t border-blue-100">
                            <div className="text-xs font-bold text-[#0F244D] mb-1">
                              {isFr ? 'Version améliorée suggérée' : 'Polished example answer'}
                            </div>
                            <p className="text-xs font-medium text-slate-700 leading-relaxed">
                              {evaluations[activeQuestion.id].strongerAnswer}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  !busy && (
                    <div className="rounded-xl border border-blue-100 bg-[#F8FAFF] px-5 py-10 text-center space-y-4">
                      <div className="w-11 h-11 rounded-xl bg-white border border-blue-100 text-blue-600 flex items-center justify-center mx-auto">
                        <Video className="w-5 h-5" />
                      </div>
                      <div className="space-y-1 max-w-md mx-auto">
                        <h4 className="text-sm font-bold text-[#0F244D]">
                          {isFr
                            ? 'Simulateur d’entretien personnalisé'
                            : 'Practice with role-tailored interview coaching'}
                        </h4>
                        <p className="text-xs font-medium text-slate-600 leading-relaxed">
                          {isFr
                            ? 'Saisissez un poste ci-dessus ou choisissez un exemple ci-dessous pour générer 6 questions réalistes.'
                            : 'Enter any target role above or tap a role below to generate 6 realistic questions with instant feedback.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        {quickInterviewRoles.map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => void handleGenerateInterviewQuestions(role, '')}
                            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50 text-xs font-semibold text-[#0F244D] transition-colors"
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
