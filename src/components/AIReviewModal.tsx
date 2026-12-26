import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  LayoutTemplate,
  Lightbulb,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Wrench,
  X,
} from 'lucide-react';
import { CoverLetterDocument, CVDocument, CVSectionKey, UILocale } from '../types/cv';
import {
  AIReviewResult,
  AITailorCVResult,
  reviewDocumentWithAI,
  tailorDocumentWithAI,
} from '../utils/aiClient';

interface AIReviewModalProps {
  initialTab?: 'review' | 'tailor';
  kind: 'cv' | 'letter';
  locale: UILocale;
  cvDoc: CVDocument;
  letterDoc: CoverLetterDocument;
  onClose: () => void;
  onApplyCvSummary: (summary: string) => void;
  onAddMissingSkill: (skillName: string) => void;
  onApplyLetterOpening: (opening: string) => void;
  onCreateTailoredLetter: (data: Record<string, unknown>, titleHint: string) => void;
  onJumpToSection?: (section: 'personal' | CVSectionKey) => void;
}

type AuditFilter = 'all' | 'skills' | 'formatting' | 'tailoring';

const SCORE_BAR_CLASSES = [
  'w-0',
  'w-[10%]',
  'w-[20%]',
  'w-[30%]',
  'w-[40%]',
  'w-[50%]',
  'w-[60%]',
  'w-[70%]',
  'w-[80%]',
  'w-[90%]',
  'w-full',
] as const;

function scoreWidthClass(score: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const idx = Math.round(clamped / 10);
  return SCORE_BAR_CLASSES[idx] ?? 'w-0';
}

export const AIReviewModal: React.FC<AIReviewModalProps> = ({
  initialTab = 'review',
  kind,
  locale,
  cvDoc,
  letterDoc,
  onClose,
  onApplyCvSummary,
  onAddMissingSkill,
  onApplyLetterOpening,
  onCreateTailoredLetter,
  onJumpToSection,
}) => {
  const isFr = locale === 'fr';
  const [tab, setTab] = useState<'review' | 'tailor'>(initialTab);
  const [auditFilter, setAuditFilter] = useState<AuditFilter>('all');
  const [reviewing, setReviewing] = useState(false);
  const [review, setReview] = useState<AIReviewResult | null>(null);
  const [appliedSummary, setAppliedSummary] = useState(false);

  const [jobDesc, setJobDesc] = useState('');
  const [tailoringCv, setTailoringCv] = useState(false);
  const [tailoringLetter, setTailoringLetter] = useState(false);
  const [tailorResult, setTailorResult] = useState<AITailorCVResult | null>(null);
  const [addedSkills, setAddedSkills] = useState<string[]>([]);
  const [appliedTailoredSummary, setAppliedTailoredSummary] = useState(false);

  const [error, setError] = useState('');
  const autoStartedRef = useRef(false);

  const existingSkillKeys = useMemo(() => {
    const set = new Set<string>();
    cvDoc.skills.forEach((s) => {
      const normalized = s.name.trim().toLowerCase();
      if (normalized) set.add(normalized);
    });
    addedSkills.forEach((s) => {
      const normalized = s.trim().toLowerCase();
      if (normalized) set.add(normalized);
    });
    return set;
  }, [cvDoc.skills, addedSkills]);

  const cvFormattingSnapshot = useMemo(() => {
    if (kind !== 'cv') return null;
    const allText = [
      cvDoc.summary,
      ...cvDoc.experience.flatMap((e) => [e.role, e.company, e.description, ...e.highlights]),
      ...cvDoc.education.flatMap((e) => [e.degree, e.institution, e.notes]),
      ...cvDoc.skills.map((s) => s.name),
    ]
      .join(' ')
      .trim();
    const wordCount = allText ? allText.split(/\s+/).length : 0;
    const bulletCount = cvDoc.experience.reduce(
      (sum, exp) => sum + exp.highlights.filter((h) => h.trim().length > 0).length,
      0
    );
    return {
      paperSize: cvDoc.design.paperSize.toUpperCase(),
      density: cvDoc.design.density,
      wordCount,
      bulletCount,
      skillCount: cvDoc.skills.length,
    };
  }, [kind, cvDoc]);

  const runReview = useCallback(async () => {
    setError('');
    setReviewing(true);
    setAppliedSummary(false);
    try {
      const result = await reviewDocumentWithAI({
        kind,
        cvDoc,
        letterDoc,
        locale,
      });
      setReview(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible d’analyser ce document.'
          : 'Could not check your document.'
      );
    } finally {
      setReviewing(false);
    }
  }, [kind, cvDoc, letterDoc, locale, isFr]);

  // Automatically start the CV/Letter analysis as soon as the modal opens on the Review tab
  useEffect(() => {
    if (tab === 'review' && !review && !reviewing && !autoStartedRef.current) {
      autoStartedRef.current = true;
      void runReview();
    }
  }, [tab, review, reviewing, runReview]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleAddSkill = (skillName: string) => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    if (existingSkillKeys.has(trimmed.toLowerCase())) return;
    onAddMissingSkill(trimmed);
    setAddedSkills((prev) => [...prev, trimmed]);
  };

  const handleAddAllSkills = (skills: string[]) => {
    skills.forEach((sk) => {
      const trimmed = sk.trim();
      if (trimmed && !existingSkillKeys.has(trimmed.toLowerCase())) {
        onAddMissingSkill(trimmed);
      }
    });
    setAddedSkills((prev) => [
      ...prev,
      ...skills.map((s) => s.trim()).filter((s) => Boolean(s)),
    ]);
  };

  const runTailorCv = async () => {
    setError('');
    if (jobDesc.trim().length < 20) {
      setError(
        isFr
          ? 'Collez quelques lignes de l’offre d’emploi.'
          : 'Please paste a few lines from the job post first.'
      );
      return;
    }
    setTailoringCv(true);
    setAppliedTailoredSummary(false);
    try {
      const res = await tailorDocumentWithAI({
        mode: 'cv',
        cvDoc,
        jobDescription: jobDesc.trim(),
        locale,
      });
      if (res.mode === 'cv') {
        setTailorResult(res.tailored);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible d’analyser cette offre.'
          : 'Could not compare with this job post.'
      );
    } finally {
      setTailoringCv(false);
    }
  };

  const runDraftTailoredLetter = async () => {
    setError('');
    if (jobDesc.trim().length < 20) {
      setError(
        isFr
          ? 'Collez quelques lignes de l’offre d’emploi.'
          : 'Please paste a few lines from the job post first.'
      );
      return;
    }
    setTailoringLetter(true);
    try {
      const res = await tailorDocumentWithAI({
        mode: 'letter',
        cvDoc,
        jobDescription: jobDesc.trim(),
        locale,
      });
      if (res.mode === 'letter') {
        onCreateTailoredLetter(
          res.letter,
          tailorResult?.company ||
            tailorResult?.jobTitle ||
            (isFr ? 'Lettre adaptée' : 'Tailored Cover Letter')
        );
        onClose();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de créer la lettre.'
          : 'Could not draft the tailored cover letter.'
      );
    } finally {
      setTailoringLetter(false);
    }
  };

  const scoreTone = (score: number) => {
    if (score >= 80) {
      return {
        text: 'text-emerald-700',
        bg: 'bg-emerald-50 border-emerald-200',
        bar: 'bg-emerald-500',
      };
    }
    if (score >= 55) {
      return {
        text: 'text-blue-700',
        bg: 'bg-blue-50 border-blue-200',
        bar: 'bg-blue-600',
      };
    }
    return {
      text: 'text-amber-700',
      bg: 'bg-amber-50 border-amber-200',
      bar: 'bg-amber-500',
    };
  };

  const severityLabel = (sev: 'high' | 'medium' | 'tip') => {
    if (sev === 'high') {
      return {
        label: isFr ? 'Prioritaire' : 'Important',
        cls: 'text-rose-700 bg-rose-50 border-rose-200',
      };
    }
    if (sev === 'medium') {
      return {
        label: isFr ? 'À améliorer' : 'Improve',
        cls: 'text-amber-700 bg-amber-50 border-amber-200',
      };
    }
    return {
      label: isFr ? 'Astuce' : 'Tip',
      cls: 'text-blue-700 bg-blue-50 border-blue-200',
    };
  };

  const skillCategoryLabel = (cat: 'technical' | 'tool' | 'soft') => {
    if (cat === 'technical') return isFr ? 'Technique' : 'Technical';
    if (cat === 'tool') return isFr ? 'Outil' : 'Tool';
    return isFr ? 'Soft skill' : 'Soft skill';
  };

  const mapSectionTarget = (sec: string): ('personal' | CVSectionKey) | null => {
    if (
      sec === 'personal' ||
      sec === 'summary' ||
      sec === 'experience' ||
      sec === 'education' ||
      sec === 'skills' ||
      sec === 'languages'
    ) {
      return sec;
    }
    return null;
  };

  const missingSkills = review?.missingSkills ?? [];
  const formattingIssues = review?.formattingIssues ?? [];
  const tailoringSuggestions = review?.tailoringSuggestions ?? [];
  const unaddedMissingSkills = missingSkills.filter(
    (s) => !existingSkillKeys.has(s.name.trim().toLowerCase())
  );

  const skillsScore = review?.skillsScore ?? review?.score ?? 0;
  const formattingScore = review?.formattingScore ?? review?.score ?? 0;
  const tailoringScore = review?.tailoringScore ?? review?.score ?? 0;

  const docTitle =
    kind === 'letter'
      ? letterDoc.title || (isFr ? 'Lettre de motivation' : 'Cover Letter')
      : cvDoc.title ||
        [cvDoc.personal.firstName, cvDoc.personal.lastName].filter(Boolean).join(' ') ||
        (isFr ? 'CV actuel' : 'Current CV');

  const showSkills = auditFilter === 'all' || auditFilter === 'skills';
  const showFormatting = auditFilter === 'all' || auditFilter === 'formatting';
  const showTailoring = auditFilter === 'all' || auditFilter === 'tailoring';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F244D]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isFr ? 'Analyse IA du CV et adaptation' : 'AI CV Review & Job Tailoring'}
        className="w-full h-[100dvh] sm:h-[min(90dvh,840px)] sm:max-w-5xl bg-white rounded-none sm:rounded-2xl border-0 sm:border border-blue-100 shadow-2xl overflow-hidden flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Desktop Left Sidebar Rail */}
        <aside className="hidden md:flex md:w-[260px] lg:w-[276px] shrink-0 flex-col border-r border-blue-100 bg-[#F8FAFF] p-5 justify-between gap-5 overflow-y-auto">
          <div className="space-y-5">
            <div className="flex items-start gap-2.5">
              <span className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  {isFr ? 'Audit IA' : 'AI Review'}
                </p>
                <p className="text-sm font-bold text-[#0F244D] truncate">{docTitle}</p>
              </div>
            </div>

            {/* Primary Mode Navigation */}
            <nav className="space-y-1" aria-label={isFr ? 'Modes d’analyse' : 'Review modes'}>
              <button
                type="button"
                onClick={() => {
                  setTab('review');
                  setAuditFilter('all');
                  setError('');
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  tab === 'review' && auditFilter === 'all'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-[#0F244D] hover:bg-blue-100/60'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {isFr ? 'Vue d’ensemble' : 'Full CV Audit'}
                  </span>
                </span>
                {review && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      tab === 'review' && auditFilter === 'all'
                        ? 'text-blue-100'
                        : 'text-blue-700'
                    }`}
                  >
                    {Math.max(0, Math.min(100, review.score))}
                  </span>
                )}
              </button>

              {kind === 'cv' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('review');
                      setAuditFilter('skills');
                      setError('');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                      tab === 'review' && auditFilter === 'skills'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-blue-100/60 hover:text-[#0F244D]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Wrench className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {isFr ? 'Compétences manquantes' : 'Missing skills'}
                      </span>
                    </span>
                    {review && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          tab === 'review' && auditFilter === 'skills'
                            ? 'text-blue-100'
                            : 'text-slate-500'
                        }`}
                      >
                        {missingSkills.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTab('review');
                      setAuditFilter('formatting');
                      setError('');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                      tab === 'review' && auditFilter === 'formatting'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-blue-100/60 hover:text-[#0F244D]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <LayoutTemplate className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {isFr ? 'Mise en page & ATS' : 'Formatting & ATS'}
                      </span>
                    </span>
                    {review && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          tab === 'review' && auditFilter === 'formatting'
                            ? 'text-blue-100'
                            : 'text-slate-500'
                        }`}
                      >
                        {formattingIssues.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTab('review');
                      setAuditFilter('tailoring');
                      setError('');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                      tab === 'review' && auditFilter === 'tailoring'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-blue-100/60 hover:text-[#0F244D]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Lightbulb className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {isFr ? 'Conseils ciblage' : 'Tailoring tips'}
                      </span>
                    </span>
                    {review && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          tab === 'review' && auditFilter === 'tailoring'
                            ? 'text-blue-100'
                            : 'text-slate-500'
                        }`}
                      >
                        {tailoringSuggestions.length}
                      </span>
                    )}
                  </button>
                </>
              )}

              <div className="pt-2 mt-2 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => {
                    setTab('tailor');
                    setError('');
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    tab === 'tailor'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-[#0F244D] hover:bg-blue-100/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Target className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {isFr ? 'Adapter à une offre' : 'Match a Job Post'}
                    </span>
                  </span>
                  {tailorResult && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        tab === 'tailor' ? 'text-blue-100' : 'text-blue-700'
                      }`}
                    >
                      {Math.max(0, Math.min(100, tailorResult.matchScore))}%
                    </span>
                  )}
                </button>
              </div>
            </nav>

            {/* Live Sub-Score Breakdown */}
            {review && kind === 'cv' && (
              <div className="rounded-xl border border-blue-100 bg-white p-3.5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isFr ? 'Scores détaillés' : 'Diagnostic breakdown'}
                </p>
                {[
                  {
                    label: isFr ? 'Compétences' : 'Skills coverage',
                    val: skillsScore,
                  },
                  {
                    label: isFr ? 'Mise en page / ATS' : 'Formatting & ATS',
                    val: formattingScore,
                  },
                  {
                    label: isFr ? 'Ciblage poste' : 'Job tailoring',
                    val: tailoringScore,
                  },
                ].map((metric) => {
                  const tone = scoreTone(metric.val);
                  return (
                    <div key={metric.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{metric.label}</span>
                        <span className={`font-mono font-bold tabular-nums ${tone.text}`}>
                          {Math.max(0, Math.min(100, metric.val))}/100
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${tone.bar} ${scoreWidthClass(
                            metric.val
                          )}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Re-analyze Footer Button */}
          <div className="pt-3 border-t border-blue-100 space-y-2">
            <button
              type="button"
              disabled={reviewing}
              onClick={() => {
                setTab('review');
                void runReview();
              }}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-xs font-semibold text-blue-700 disabled:opacity-60 transition-colors"
            >
              {reviewing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>
                {reviewing
                  ? isFr
                    ? 'Analyse en cours...'
                    : 'Analyzing CV...'
                  : isFr
                  ? 'Relancer l’analyse'
                  : 'Re-analyze document'}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white">
          {/* Top Contextual Header */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-blue-100 bg-white flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#0F244D] truncate">
                {tab === 'tailor'
                  ? isFr
                    ? 'Adapter mon CV à une offre'
                    : 'Tailor CV to a Job Post'
                  : kind === 'letter'
                  ? isFr
                    ? 'Analyse IA de votre lettre'
                    : 'AI Cover Letter Review'
                  : isFr
                  ? 'Analyse IA complète du CV'
                  : 'AI CV Review & Diagnostics'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {tab === 'tailor'
                  ? isFr
                    ? 'Collez une annonce pour voir votre taux de compatibilité et les mots-clés manquants.'
                    : 'Paste a job description for match scoring, missing skills, and tailored copy.'
                  : isFr
                  ? 'Compétences manquantes, mise en page ATS et conseils de ciblage en un clic.'
                  : 'Missing skills, formatting & ATS checks, and role tailoring suggestions.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {tab === 'review' && (
                <button
                  type="button"
                  disabled={reviewing}
                  onClick={() => void runReview()}
                  className="md:hidden h-10 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-[#F8FAFF] text-xs font-semibold text-blue-700 disabled:opacity-60"
                >
                  {reviewing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden xs:inline">{isFr ? 'Relancer' : 'Re-check'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={isFr ? 'Fermer' : 'Close'}
                className="w-10 h-10 rounded-lg border border-blue-100 flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-[#0F244D] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Compact Mobile Mode Switcher */}
          <div className="md:hidden px-4 py-2 border-b border-blue-100 bg-[#F8FAFF] flex items-center gap-1.5 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setTab('review');
                setAuditFilter('all');
                setError('');
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'review' && auditFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-blue-100 text-[#0F244D]'
              }`}
            >
              {isFr ? 'Audit' : 'Overview'}
            </button>
            {kind === 'cv' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setTab('review');
                    setAuditFilter('skills');
                    setError('');
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    tab === 'review' && auditFilter === 'skills'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-blue-100 text-slate-700'
                  }`}
                >
                  {isFr ? 'Compétences' : 'Skills'}
                  {review ? ` (${missingSkills.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('review');
                    setAuditFilter('formatting');
                    setError('');
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    tab === 'review' && auditFilter === 'formatting'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-blue-100 text-slate-700'
                  }`}
                >
                  {isFr ? 'Format' : 'Formatting'}
                  {review ? ` (${formattingIssues.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('review');
                    setAuditFilter('tailoring');
                    setError('');
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    tab === 'review' && auditFilter === 'tailoring'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-blue-100 text-slate-700'
                  }`}
                >
                  {isFr ? 'Ciblage' : 'Tailoring'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setTab('tailor');
                setError('');
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === 'tailor'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-blue-100 text-[#0F244D]'
              }`}
            >
              {isFr ? 'Offre d’emploi' : 'Match Job'}
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {error && (
              <div className="flex items-start justify-between gap-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                <span>{error}</span>
                {tab === 'review' && (
                  <button
                    type="button"
                    onClick={() => void runReview()}
                    className="font-semibold underline shrink-0"
                  >
                    {isFr ? 'Réessayer' : 'Retry'}
                  </button>
                )}
              </div>
            )}

            {/* REVIEW TAB */}
            {tab === 'review' && (
              <>
                {reviewing && !review && (
                  <div className="rounded-2xl border border-blue-100 bg-[#F8FAFF] p-6 sm:p-8 space-y-5">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#0F244D]">
                          {isFr
                            ? 'Analyse approfondie de votre document...'
                            : 'Analyzing your current CV...'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {isFr
                            ? 'Détection des compétences manquantes, vérification ATS et recommandations de ciblage.'
                            : 'Auditing missing skills, formatting & ATS readability, and job tailoring opportunities.'}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        isFr ? 'Compétences manquantes' : 'Scanning missing skills',
                        isFr ? 'Mise en page & ATS' : 'Checking formatting & ATS',
                        isFr ? 'Conseils de ciblage' : 'Preparing tailoring tips',
                      ].map((stepLabel) => (
                        <div
                          key={stepLabel}
                          className="rounded-xl border border-blue-100 bg-white px-3.5 py-3 flex items-center gap-2 text-xs font-medium text-slate-600"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-pulse shrink-0" />
                          <span>{stepLabel}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!reviewing && !review && (
                  <div className="rounded-2xl border border-blue-100 bg-[#F8FAFF] p-6 sm:p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-[#0F244D]">
                      {isFr
                        ? 'Prêt à analyser votre document en détail.'
                        : 'Ready to audit your CV for missing skills, formatting, and job tailoring.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void runReview()}
                      className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isFr ? 'Lancer l’analyse' : 'Run AI Review'}</span>
                    </button>
                  </div>
                )}

                {review && (
                  <div className="space-y-6">
                    {/* Executive Scorecard */}
                    <div className="rounded-2xl border border-blue-100 bg-[#F8FAFF] p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                            {isFr ? 'Diagnostic global' : 'Overall CV Readiness'}
                          </p>
                          <p className="text-sm sm:text-base font-bold text-[#0F244D] leading-snug">
                            {review.headline}
                          </p>
                        </div>
                        <div
                          className={`self-start sm:self-center px-3.5 py-2 rounded-xl border text-xl font-bold tabular-nums shrink-0 ${
                            scoreTone(review.score).bg
                          } ${scoreTone(review.score).text}`}
                        >
                          {Math.max(0, Math.min(100, review.score))}
                          <span className="text-xs font-semibold opacity-75">/100</span>
                        </div>
                      </div>

                      {kind === 'cv' && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setAuditFilter((prev) => (prev === 'skills' ? 'all' : 'skills'))
                            }
                            className={`text-left rounded-xl border p-3 transition-colors ${
                              auditFilter === 'skills'
                                ? 'border-blue-500 bg-blue-50/70'
                                : 'border-blue-100 bg-white hover:border-blue-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-600">
                                {isFr ? 'Compétences' : 'Missing skills'}
                              </span>
                              <span
                                className={`text-xs font-bold tabular-nums ${
                                  scoreTone(skillsScore).text
                                }`}
                              >
                                {Math.max(0, Math.min(100, skillsScore))}%
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-bold text-[#0F244D] tabular-nums">
                              {missingSkills.length}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                {isFr ? 'suggérées' : 'to add'}
                              </span>
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setAuditFilter((prev) =>
                                prev === 'formatting' ? 'all' : 'formatting'
                              )
                            }
                            className={`text-left rounded-xl border p-3 transition-colors ${
                              auditFilter === 'formatting'
                                ? 'border-blue-500 bg-blue-50/70'
                                : 'border-blue-100 bg-white hover:border-blue-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-600">
                                {isFr ? 'Mise en page & ATS' : 'Formatting & ATS'}
                              </span>
                              <span
                                className={`text-xs font-bold tabular-nums ${
                                  scoreTone(formattingScore).text
                                }`}
                              >
                                {Math.max(0, Math.min(100, formattingScore))}%
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-bold text-[#0F244D] tabular-nums">
                              {formattingIssues.length}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                {isFr ? 'vérifications' : 'checks'}
                              </span>
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setAuditFilter((prev) =>
                                prev === 'tailoring' ? 'all' : 'tailoring'
                              )
                            }
                            className={`text-left rounded-xl border p-3 transition-colors ${
                              auditFilter === 'tailoring'
                                ? 'border-blue-500 bg-blue-50/70'
                                : 'border-blue-100 bg-white hover:border-blue-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-600">
                                {isFr ? 'Ciblage emploi' : 'Job tailoring'}
                              </span>
                              <span
                                className={`text-xs font-bold tabular-nums ${
                                  scoreTone(tailoringScore).text
                                }`}
                              >
                                {Math.max(0, Math.min(100, tailoringScore))}%
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-bold text-[#0F244D] tabular-nums">
                              {tailoringSuggestions.length}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                {isFr ? 'actions' : 'suggestions'}
                              </span>
                            </p>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 1. MISSING SKILLS SECTION */}
                    {kind === 'cv' && showSkills && missingSkills.length > 0 && (
                      <section className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-[#0F244D] flex items-center gap-2">
                              <Wrench className="w-4 h-4 text-blue-600" />
                              <span>
                                {isFr
                                  ? 'Compétences manquantes recommandées'
                                  : 'Missing High-Impact Skills'}
                              </span>
                            </h3>
                            <p className="text-xs text-slate-500">
                              {isFr
                                ? 'Ajoutez en un clic les compétences que les recruteurs attendent pour votre profil.'
                                : 'Click any skill you genuinely have to add it directly to your CV.'}
                            </p>
                          </div>
                          {unaddedMissingSkills.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleAddAllSkills(unaddedMissingSkills.map((s) => s.name))
                              }
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-[#F8FAFF] hover:bg-blue-50 text-xs font-semibold text-blue-700 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {isFr
                                  ? `Tout ajouter (${unaddedMissingSkills.length})`
                                  : `Add all (${unaddedMissingSkills.length})`}
                              </span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {missingSkills.map((skill) => {
                            const added = existingSkillKeys.has(skill.name.trim().toLowerCase());
                            return (
                              <div
                                key={skill.name}
                                className="rounded-xl border border-blue-100 bg-white p-3.5 flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-[#0F244D]">
                                      {skill.name}
                                    </span>
                                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                      {skillCategoryLabel(skill.category)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {skill.reason}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={added}
                                  onClick={() => handleAddSkill(skill.name)}
                                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors ${
                                    added
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                      : 'border-blue-200 bg-[#F8FAFF] text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600'
                                  }`}
                                >
                                  {added ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>{isFr ? 'Ajouté' : 'Added'}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>{isFr ? 'Ajouter' : 'Add'}</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {/* 2. FORMATTING & ATS ISSUES SECTION */}
                    {showFormatting && (
                      <section className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-[#0F244D] flex items-center gap-2">
                              <LayoutTemplate className="w-4 h-4 text-blue-600" />
                              <span>
                                {isFr
                                  ? 'Mise en page, lisibilité & ATS'
                                  : 'Formatting & ATS Issues'}
                              </span>
                            </h3>
                            {cvFormattingSnapshot && (
                              <p className="text-xs text-slate-500 tabular-nums">
                                {isFr
                                  ? `Format ${cvFormattingSnapshot.paperSize} · ${cvFormattingSnapshot.wordCount} mots · ${cvFormattingSnapshot.bulletCount} puces d’expérience · ${cvFormattingSnapshot.skillCount} compétences`
                                  : `${cvFormattingSnapshot.paperSize} page · ${cvFormattingSnapshot.wordCount} words · ${cvFormattingSnapshot.bulletCount} experience bullets · ${cvFormattingSnapshot.skillCount} skills`}
                              </p>
                            )}
                          </div>
                        </div>

                        {formattingIssues.length > 0 ? (
                          <div className="space-y-2.5">
                            {formattingIssues.map((item) => {
                              const sev = severityLabel(item.severity);
                              const target = kind === 'cv' ? mapSectionTarget(item.section) : null;
                              return (
                                <div
                                  key={item.id}
                                  className="p-4 rounded-xl border border-blue-100 bg-white space-y-2"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      {item.severity === 'tip' ? (
                                        <Lightbulb className="w-4 h-4 text-blue-600 shrink-0" />
                                      ) : (
                                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                      )}
                                      <span className="text-xs sm:text-sm font-bold text-[#0F244D]">
                                        {item.title}
                                      </span>
                                    </div>
                                    <span
                                      className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${sev.cls}`}
                                    >
                                      {sev.label}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.explanation}
                                  </p>
                                  <div className="rounded-lg bg-[#F8FAFF] border border-blue-100 px-3 py-2 text-xs text-[#0F244D] leading-relaxed">
                                    <span className="font-bold text-blue-700">
                                      {isFr ? 'Correction : ' : 'Fix: '}
                                    </span>
                                    {item.fix}
                                  </div>
                                  {target && onJumpToSection && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onJumpToSection(target);
                                        onClose();
                                      }}
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline pt-0.5"
                                    >
                                      <span>
                                        {isFr ? 'Corriger dans cette section' : 'Jump to section'}
                                      </span>
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 flex items-center gap-2.5 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>
                              {isFr
                                ? 'Aucun problème majeur de mise en page détecté.'
                                : 'No major formatting issues detected.'}
                            </span>
                          </div>
                        )}
                      </section>
                    )}

                    {/* 3. JOB TAILORING SUGGESTIONS SECTION */}
                    {showTailoring && (
                      <section className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-[#0F244D] flex items-center gap-2">
                              <Target className="w-4 h-4 text-blue-600" />
                              <span>
                                {isFr
                                  ? 'Suggestions de ciblage pour vos candidatures'
                                  : 'Job Tailoring Suggestions'}
                              </span>
                            </h3>
                            <p className="text-xs text-slate-500">
                              {isFr
                                ? 'Optimisez votre positionnement et vos mots-clés pour passer les filtres recruteurs.'
                                : 'Sharpen your role positioning, measurable results, and ATS keywords.'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setTab('tailor')}
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                          >
                            <Target className="w-3.5 h-3.5" />
                            <span>
                              {isFr ? 'Comparer à une offre précise' : 'Match a specific job ad'}
                            </span>
                          </button>
                        </div>

                        {tailoringSuggestions.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {tailoringSuggestions.map((item) => (
                              <div
                                key={item.id}
                                className="rounded-xl border border-blue-100 bg-white p-4 space-y-2.5 flex flex-col justify-between"
                              >
                                <div className="space-y-1.5">
                                  <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700">
                                    {item.targetAngle}
                                  </p>
                                  <h4 className="text-xs sm:text-sm font-bold text-[#0F244D]">
                                    {item.title}
                                  </h4>
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.action}
                                  </p>
                                </div>
                                {item.keywords.length > 0 && (
                                  <div className="pt-2 border-t border-blue-50 flex flex-wrap gap-1.5">
                                    {item.keywords.map((kw) => {
                                      const added = existingSkillKeys.has(kw.trim().toLowerCase());
                                      return kind === 'cv' ? (
                                        <button
                                          key={kw}
                                          type="button"
                                          disabled={added}
                                          onClick={() => handleAddSkill(kw)}
                                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                                            added
                                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                              : 'border-blue-200 bg-[#F8FAFF] text-[#0F244D] hover:border-blue-500 hover:text-blue-700'
                                          }`}
                                        >
                                          {added ? (
                                            <CheckCircle2 className="w-3 h-3" />
                                          ) : (
                                            <Plus className="w-3 h-3" />
                                          )}
                                          <span>{kw}</span>
                                        </button>
                                      ) : (
                                        <span
                                          key={kw}
                                          className="px-2 py-0.5 rounded-md border border-blue-100 bg-[#F8FAFF] text-[11px] font-medium text-[#0F244D]"
                                        >
                                          {kw}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {review.suggestedSummary?.trim() && (
                          <div className="p-4 sm:p-5 rounded-2xl border border-blue-200 bg-[#F8FAFF] space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs sm:text-sm font-bold text-[#0F244D]">
                                {kind === 'letter'
                                  ? isFr
                                    ? 'Introduction améliorée proposée'
                                    : 'Suggested Stronger Opening Paragraph'
                                  : isFr
                                  ? 'Profil résumé amélioré (prêt à appliquer)'
                                  : 'Suggested Tailored Profile Summary'}
                              </p>
                              <button
                                type="button"
                                disabled={appliedSummary}
                                onClick={() => {
                                  if (kind === 'letter') {
                                    onApplyLetterOpening(review.suggestedSummary);
                                  } else {
                                    onApplyCvSummary(review.suggestedSummary);
                                  }
                                  setAppliedSummary(true);
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:bg-emerald-600 transition-colors"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {appliedSummary
                                    ? isFr
                                      ? 'Appliqué au document'
                                      : 'Applied to document'
                                    : isFr
                                    ? 'Appliquer ce résumé'
                                    : 'Apply to CV'}
                                </span>
                              </button>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                              {review.suggestedSummary}
                            </p>
                          </div>
                        )}
                      </section>
                    )}

                    {/* 4. STRENGTHS & ADDITIONAL CONTENT IMPROVEMENTS (on Overview) */}
                    {auditFilter === 'all' &&
                      (review.strengths.length > 0 || review.issues.length > 0) && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-blue-100">
                          {review.strengths.length > 0 && (
                            <div className="rounded-xl border border-blue-100 bg-white p-4 space-y-2.5">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                                {isFr ? 'Points forts actuels' : 'What Already Works Well'}
                              </h3>
                              <div className="space-y-2">
                                {review.strengths.map((st, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    <span>{st}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {review.issues.length > 0 && (
                            <div className="rounded-xl border border-blue-100 bg-white p-4 space-y-2.5">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F244D]">
                                {isFr ? 'Priorités de contenu' : 'Top Content Priorities'}
                              </h3>
                              <div className="space-y-2.5">
                                {review.issues.map((issue) => {
                                  const sev = severityLabel(issue.severity);
                                  const target =
                                    kind === 'cv' ? mapSectionTarget(issue.section) : null;
                                  return (
                                    <div
                                      key={issue.id}
                                      className="pb-2.5 border-b last:border-b-0 last:pb-0 border-slate-100 space-y-1"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-[#0F244D]">
                                          {issue.title}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold shrink-0 ${sev.cls}`}
                                        >
                                          {sev.label}
                                        </span>
                                      </div>
                                      <p className="text-xs text-slate-600 leading-relaxed">
                                        {issue.explanation}
                                      </p>
                                      <p className="text-xs text-blue-700 font-medium leading-relaxed">
                                        → {issue.suggestion}
                                      </p>
                                      {target && onJumpToSection && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onJumpToSection(target);
                                            onClose();
                                          }}
                                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                                        >
                                          <span>
                                            {isFr ? 'Ouvrir cette section' : 'Go to section'}
                                          </span>
                                          <ArrowRight className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                  </div>
                )}
              </>
            )}

            {/* TAILOR TO JOB POST TAB */}
            {tab === 'tailor' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-blue-100 bg-[#F8FAFF] p-4 sm:p-5 space-y-3">
                  <label className="block text-xs font-bold text-[#0F244D]">
                    {isFr
                      ? 'Collez l’offre d’emploi cible ici'
                      : 'Paste the target job description here'}
                  </label>
                  <textarea
                    rows={6}
                    value={jobDesc}
                    onChange={(e) => setJobDesc(e.target.value)}
                    placeholder={
                      isFr
                        ? 'Collez l’intitulé du poste, les missions et les compétences demandées dans l’annonce...'
                        : 'Paste the job title, key responsibilities, and required skills from the job posting...'
                    }
                    className="w-full bg-white border border-blue-200 rounded-xl px-3.5 py-3 text-sm text-[#0F244D] placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 resize-y"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={tailoringCv || tailoringLetter}
                      onClick={() => void runTailorCv()}
                      className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60 transition-colors"
                    >
                      {tailoringCv ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Target className="w-4 h-4" />
                      )}
                      <span>
                        {tailoringCv
                          ? isFr
                            ? 'Comparaison en cours...'
                            : 'Matching your CV...'
                          : isFr
                          ? 'Analyser et adapter mon CV'
                          : 'Match & Tailor My CV'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={tailoringCv || tailoringLetter}
                      onClick={() => void runDraftTailoredLetter()}
                      className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-semibold disabled:opacity-60 transition-colors"
                    >
                      {tailoringLetter ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Mail className="w-4 h-4" />
                      )}
                      <span>
                        {isFr ? 'Créer la lettre assortie' : 'Draft matching cover letter'}
                      </span>
                    </button>
                  </div>
                </div>

                {tailorResult && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl border border-blue-100 bg-[#F8FAFF]">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500">
                          {tailorResult.company || (isFr ? 'Offre analysée' : 'Analyzed Job')}
                        </p>
                        <p className="text-base font-bold text-[#0F244D]">
                          {tailorResult.jobTitle || (isFr ? 'Poste ciblé' : 'Target Role')}
                        </p>
                      </div>
                      <span
                        className={`px-3.5 py-2 rounded-xl border text-lg font-bold tabular-nums ${
                          scoreTone(tailorResult.matchScore).bg
                        } ${scoreTone(tailorResult.matchScore).text}`}
                      >
                        {Math.max(0, Math.min(100, tailorResult.matchScore))}%{' '}
                        <span className="text-xs font-semibold">
                          {isFr ? 'compatibilité' : 'match'}
                        </span>
                      </span>
                    </div>

                    {tailorResult.missingSkills.length > 0 && (
                      <div className="rounded-xl border border-blue-100 bg-white p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#0F244D]">
                            {isFr
                              ? 'Compétences de l’offre absentes de votre CV'
                              : 'Missing Skills From This Job Post'}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleAddAllSkills(tailorResult.missingSkills)}
                            className="text-xs font-semibold text-blue-600 hover:underline"
                          >
                            {isFr ? 'Tout ajouter' : 'Add all'}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {tailorResult.missingSkills.map((sk) => {
                            const added = existingSkillKeys.has(sk.trim().toLowerCase());
                            return (
                              <button
                                key={sk}
                                type="button"
                                disabled={added}
                                onClick={() => handleAddSkill(sk)}
                                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                                  added
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-blue-200 bg-[#F8FAFF] text-[#0F244D] hover:border-blue-600 hover:text-blue-700'
                                }`}
                              >
                                {added ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : (
                                  <Plus className="w-3.5 h-3.5" />
                                )}
                                <span>{sk}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {tailorResult.summary && (
                      <div className="p-4 sm:p-5 rounded-xl border border-blue-200 bg-white space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs sm:text-sm font-bold text-[#0F244D]">
                            {isFr ? 'Profil adapté pour ce poste' : 'Tailored Profile Summary'}
                          </p>
                          <button
                            type="button"
                            disabled={appliedTailoredSummary}
                            onClick={() => {
                              onApplyCvSummary(tailorResult.summary);
                              setAppliedTailoredSummary(true);
                            }}
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:bg-emerald-600 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {appliedTailoredSummary
                                ? isFr
                                  ? 'Appliqué au CV'
                                  : 'Applied to CV'
                                : isFr
                                ? 'Appliquer à mon CV'
                                : 'Apply to CV'}
                            </span>
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {tailorResult.summary}
                        </p>
                      </div>
                    )}

                    {tailorResult.tips.length > 0 && (
                      <div className="rounded-xl border border-blue-100 bg-white p-4 space-y-2.5">
                        <p className="text-xs font-bold text-[#0F244D]">
                          {isFr ? 'Ajustements recommandés' : 'Recommended Tailoring Tweaks'}
                        </p>
                        {tailorResult.tips.map((tip, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed"
                          >
                            <Lightbulb className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                            <span>{tip}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
