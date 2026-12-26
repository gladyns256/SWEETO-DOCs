import React, { useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  AISkillsGeneratorResult,
  AISummaryOption,
  generateCVSkillsWithAI,
  generateCVSummaryWithAI,
} from '../utils/aiClient';

export type FreeCVToolTab = 'skills' | 'summary';

interface FreeCVToolsModalProps {
  initialTab: FreeCVToolTab;
  locale: UILocale;
  initialRole?: string;
  onClose: () => void;
  onAddSkillsToCv: (skills: string[]) => void;
  onApplySummaryToCv: (summary: string) => void;
}

export const FreeCVToolsModal: React.FC<FreeCVToolsModalProps> = ({
  initialTab,
  locale,
  initialRole = '',
  onClose,
  onAddSkillsToCv,
  onApplySummaryToCv,
}) => {
  const isFr = locale === 'fr';
  const [tab, setTab] = useState<FreeCVToolTab>(initialTab);

  // Skills Generator state
  const [skillRole, setSkillRole] = useState(initialRole);
  const [skillIndustry, setSkillIndustry] = useState('');
  const [skillLevel, setSkillLevel] = useState<'entry' | 'mid' | 'senior'>('mid');
  const [skillsLoading, setSkillsLoading] = useState(false);
  const [skillsError, setSkillsError] = useState<string | null>(null);
  const [skillsResult, setSkillsResult] = useState<AISkillsGeneratorResult | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [copiedSkills, setCopiedSkills] = useState(false);

  // Summary Generator state
  const [summaryRole, setSummaryRole] = useState(initialRole);
  const [summaryYears, setSummaryYears] = useState('');
  const [summaryStrengths, setSummaryStrengths] = useState('');
  const [summaryTone, setSummaryTone] = useState<
    'confident' | 'concise' | 'career-change' | 'student'
  >('confident');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryOptions, setSummaryOptions] = useState<AISummaryOption[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleGenerateSkills = async (e: React.FormEvent) => {
    e.preventDefault();
    setSkillsError(null);
    if (!skillRole.trim()) {
      setSkillsError(
        isFr
          ? 'Entrez un intitulé de poste (ex. Comptable, Développeur, Infirmier).'
          : 'Please enter a job title (e.g. Accountant, Software Engineer, Nurse).'
      );
      return;
    }
    setSkillsLoading(true);
    try {
      const result = await generateCVSkillsWithAI({
        role: skillRole.trim(),
        industry: skillIndustry.trim(),
        level: skillLevel,
        locale,
      });
      setSkillsResult(result);
      setSelectedSkills(result.hardSkills.slice(0, 5));
    } catch (err) {
      setSkillsError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de générer les compétences.'
          : 'Could not generate skills right now.'
      );
    } finally {
      setSkillsLoading(false);
    }
  };

  const toggleSkill = (name: string) => {
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleCopySkills = async () => {
    if (selectedSkills.length === 0) return;
    try {
      await navigator.clipboard.writeText(selectedSkills.join(', '));
      setCopiedSkills(true);
      setTimeout(() => setCopiedSkills(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleAddSelectedSkills = () => {
    if (selectedSkills.length === 0) return;
    onAddSkillsToCv(selectedSkills);
    onClose();
  };

  const handleGenerateSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    setSummaryError(null);
    if (!summaryRole.trim() && !summaryStrengths.trim()) {
      setSummaryError(
        isFr
          ? 'Indiquez votre poste visé ou vos principaux points forts.'
          : 'Please enter your target role or key strengths.'
      );
      return;
    }
    setSummaryLoading(true);
    try {
      const options = await generateCVSummaryWithAI({
        role: summaryRole.trim(),
        years: summaryYears.trim(),
        strengths: summaryStrengths.trim(),
        tone: summaryTone,
        locale,
      });
      setSummaryOptions(options);
    } catch (err) {
      setSummaryError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de générer un résumé.'
          : 'Could not generate CV summaries right now.'
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleCopySummary = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore
    }
  };

  const renderSkillGroup = (title: string, items: string[]) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-[#0F244D]">{title}</h4>
        <div className="flex flex-wrap gap-2">
          {items.map((item) => {
            const active = selectedSkills.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleSkill(item)}
                className={`px-3 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                {active ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3 text-slate-400" />}
                <span>{item}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Outils CV gratuits' : 'Free CV Tools'}
      className="fixed inset-0 z-50 bg-[#0B2351]/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-white rounded-xl border border-blue-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header with tool switcher */}
        <div className="px-5 py-3.5 border-b border-blue-100 bg-[#F5F8FF] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white border border-blue-100">
            <button
              type="button"
              onClick={() => setTab('skills')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'skills'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-[#0F244D]'
              }`}
            >
              {isFr ? 'Générateur de compétences' : 'CV skills generator'}
            </button>
            <button
              type="button"
              onClick={() => setTab('summary')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'summary'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-[#0F244D]'
              }`}
            >
              {isFr ? 'Générateur de profil CV' : 'CV summary generator'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-9 h-9 rounded-md border border-blue-100 bg-white text-slate-600 hover:text-blue-700 hover:bg-blue-50 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6">
          {tab === 'skills' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-[#0F244D]">
                  {isFr ? 'Générateur de compétences CV' : 'CV Skills Generator'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {isFr
                    ? 'Obtenez des compétences clés adaptées à votre métier, puis ajoutez-les en un clic à votre CV.'
                    : 'Get ATS-friendly skills tailored to your target role, then add your favorites straight into your CV.'}
                </p>
              </div>

              <form onSubmit={handleGenerateSkills} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isFr ? 'Poste visé' : 'Target job title'}
                    </label>
                    <input
                      type="text"
                      value={skillRole}
                      onChange={(e) => setSkillRole(e.target.value)}
                      placeholder={
                        isFr
                          ? 'Ex. Chef de projet, Comptable, Développeur...'
                          : 'e.g. Project Manager, Accountant, Nurse...'
                      }
                      className="w-full h-10 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isFr ? 'Secteur (facultatif)' : 'Industry (optional)'}
                    </label>
                    <input
                      type="text"
                      value={skillIndustry}
                      onChange={(e) => setSkillIndustry(e.target.value)}
                      placeholder={isFr ? 'Ex. Finance, Santé, Tech...' : 'e.g. Finance, Healthcare, Tech...'}
                      className="w-full h-10 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EEF4FF] w-fit">
                    {(
                      [
                        { id: 'entry', label: isFr ? 'Débutant' : 'Entry' },
                        { id: 'mid', label: isFr ? 'Intermédiaire' : 'Mid-level' },
                        { id: 'senior', label: isFr ? 'Senior' : 'Senior' },
                      ] as const
                    ).map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setSkillLevel(lvl.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          skillLevel === lvl.id
                            ? 'bg-white text-[#0F244D] shadow-sm'
                            : 'text-slate-600 hover:text-[#0F244D]'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={skillsLoading}
                    className="h-10 px-5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {skillsLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>
                      {skillsLoading
                        ? isFr
                          ? 'Génération...'
                          : 'Generating...'
                        : isFr
                        ? 'Générer des compétences'
                        : 'Generate skills'}
                    </span>
                  </button>
                </div>
              </form>

              {skillsError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                  {skillsError}
                </p>
              )}

              {skillsResult && (
                <div className="pt-4 border-t border-blue-100 space-y-5">
                  {renderSkillGroup(
                    isFr ? 'Compétences techniques / métiers' : 'Hard & core skills',
                    skillsResult.hardSkills
                  )}
                  {renderSkillGroup(
                    isFr ? 'Outils & logiciels' : 'Tools & software',
                    skillsResult.tools
                  )}
                  {renderSkillGroup(
                    isFr ? 'Qualités professionnelles' : 'Soft & workplace skills',
                    skillsResult.softSkills
                  )}

                  <div className="pt-4 border-t border-blue-100 flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs text-slate-600 tabular-nums">
                      {isFr
                        ? `${selectedSkills.length} sélectionnée(s)`
                        : `${selectedSkills.length} selected`}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={selectedSkills.length === 0}
                        onClick={handleCopySkills}
                        className="h-9 px-3.5 rounded-md border border-blue-200 bg-white hover:bg-blue-50 disabled:opacity-50 text-xs font-medium text-[#0F244D] inline-flex items-center gap-1.5"
                      >
                        {copiedSkills ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        <span>{copiedSkills ? (isFr ? 'Copié' : 'Copied') : isFr ? 'Copier' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={selectedSkills.length === 0}
                        onClick={handleAddSelectedSkills}
                        className="h-9 px-4 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Ajouter à mon CV' : 'Add to my CV'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-[#0F244D]">
                  {isFr ? 'Générateur de profil / résumé CV' : 'CV Summary Generator'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {isFr
                    ? 'Créez 3 accroches professionnelles claires pour l’en-tête de votre CV.'
                    : 'Generate 3 crisp, ready-to-use professional summaries for the top of your CV.'}
                </p>
              </div>

              <form onSubmit={handleGenerateSummary} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isFr ? 'Poste visé' : 'Target role'}
                    </label>
                    <input
                      type="text"
                      value={summaryRole}
                      onChange={(e) => setSummaryRole(e.target.value)}
                      placeholder={isFr ? 'Ex. Développeur Frontend' : 'e.g. Frontend Developer'}
                      className="w-full h-10 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {isFr ? 'Années d’expérience' : 'Years of experience'}
                    </label>
                    <input
                      type="text"
                      value={summaryYears}
                      onChange={(e) => setSummaryYears(e.target.value)}
                      placeholder={isFr ? 'Ex. 3 ans, Jeune diplômé...' : 'e.g. 4 years, Recent graduate...'}
                      className="w-full h-10 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isFr
                      ? 'Vos points forts, compétences ou réalisations clés'
                      : 'Key strengths, skills, or achievements'}
                  </label>
                  <textarea
                    rows={3}
                    value={summaryStrengths}
                    onChange={(e) => setSummaryStrengths(e.target.value)}
                    placeholder={
                      isFr
                        ? 'Ex. Relation client, gestion de budget, Excel, travail en équipe, bilingue français/anglais...'
                        : 'e.g. Customer support, team leadership, Excel, React, bilingual EN/FR...'
                    }
                    className="w-full px-3 py-2 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500 resize-y"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EEF4FF]">
                    {(
                      [
                        { id: 'confident', label: isFr ? 'Impact' : 'Confident' },
                        { id: 'concise', label: isFr ? 'Concis' : 'Concise' },
                        { id: 'career-change', label: isFr ? 'Reconversion' : 'Career change' },
                        { id: 'student', label: isFr ? 'Étudiant' : 'Student' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSummaryTone(opt.id)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                          summaryTone === opt.id
                            ? 'bg-white text-[#0F244D] shadow-sm'
                            : 'text-slate-600 hover:text-[#0F244D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={summaryLoading}
                    className="h-10 px-5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {summaryLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>
                      {summaryLoading
                        ? isFr
                          ? 'Génération...'
                          : 'Generating...'
                        : isFr
                        ? 'Générer 3 résumés'
                        : 'Generate 3 summaries'}
                    </span>
                  </button>
                </div>
              </form>

              {summaryError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                  {summaryError}
                </p>
              )}

              {summaryOptions.length > 0 && (
                <div className="pt-4 border-t border-blue-100 space-y-3">
                  {summaryOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-blue-100 bg-[#F5F8FF] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0F244D]">
                          0{idx + 1}. {opt.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopySummary(opt.text, idx)}
                            className="h-7 px-2.5 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-[11px] font-medium text-[#0F244D] inline-flex items-center gap-1"
                          >
                            {copiedIdx === idx ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-blue-600" />
                            )}
                            <span>
                              {copiedIdx === idx
                                ? isFr
                                  ? 'Copié'
                                  : 'Copied'
                                : isFr
                                ? 'Copier'
                                : 'Copy'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onApplySummaryToCv(opt.text);
                              onClose();
                            }}
                            className="h-7 px-3 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold"
                          >
                            {isFr ? 'Utiliser sur mon CV' : 'Use on my CV'}
                          </button>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 bg-white rounded-md border border-blue-100 p-3">
                        {opt.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
