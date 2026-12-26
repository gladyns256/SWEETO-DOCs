import React, { useState } from 'react';
import { HelpCircle, Lightbulb, Loader2, Plus, Sparkles, X } from 'lucide-react';
import { UILocale } from '../types/cv';
import { AISectionGuideResult, getSectionGuideWithAI } from '../utils/aiClient';

const BUILTIN_SECTION_HELP: Record<string, { en: string; fr: string }> = {
  personal: {
    en: 'Add how employers can reach you: full name, job title, phone, email, and city.',
    fr: 'Ajoutez vos coordonnées pour être contacté : nom, poste visé, téléphone, e-mail et ville.',
  },
  summary: {
    en: 'Write 2–4 short sentences about who you are, your strongest skills, and what job you want.',
    fr: 'Écrivez 2 à 4 phrases simples sur votre parcours, vos points forts et le poste recherché.',
  },
  experience: {
    en: 'List your past jobs starting with the most recent. Explain what you did and any results.',
    fr: 'Indiquez vos emplois du plus récent au plus ancien, avec vos tâches et résultats clés.',
  },
  internships: {
    en: 'Include internships or practical training that show your real-world skills.',
    fr: 'Ajoutez vos stages ou formations pratiques qui montrent votre expérience de terrain.',
  },
  education: {
    en: 'List your school, degree, and dates—most recent first. Add honors if you have them.',
    fr: 'Renseignez vos diplômes, écoles et dates (du plus récent au plus ancien) et mentions.',
  },
  skills: {
    en: 'List the tools, software, and practical abilities that match the job you want.',
    fr: 'Indiquez les outils, logiciels et compétences pratiques utiles pour le poste visé.',
  },
  languages: {
    en: 'Add each language you speak and your level (e.g. Beginner, Intermediate, Fluent, Native).',
    fr: 'Listez les langues que vous parlez avec votre niveau (Débutant, Intermédiaire, Courant, Natif).',
  },
  interests: {
    en: 'Add 2–4 short hobbies that show personality or teamwork (optional).',
    fr: 'Ajoutez 2 à 4 loisirs qui reflètent votre personnalité ou esprit d’équipe (optionnel).',
  },
  qualities: {
    en: 'Highlight 3–5 soft skills like Teamwork, Reliability, or Communication.',
    fr: 'Mettez en avant 3 à 5 qualités humaines : Esprit d’équipe, Rigueur, Organisation…',
  },
  courses: {
    en: 'List workshops, online classes, or short trainings relevant to your role.',
    fr: 'Ajoutez les cours en ligne, ateliers ou formations courtes utiles pour ce poste.',
  },
  extracurricular: {
    en: 'Include volunteering, clubs, sports teams, or community leadership.',
    fr: 'Mentionnez le bénévolat, les clubs associatifs ou vos engagements personnels.',
  },
  certifications: {
    en: 'List official certificates or licenses (with year and issuer).',
    fr: 'Ajoutez vos certificats, licences ou habilitations officiels (année et organisme).',
  },
  achievements: {
    en: 'Share awards, milestones, or things you are proud of achieving.',
    fr: 'Indiquez vos prix, distinctions ou réussites dont vous êtes fier(ère).',
  },
  references: {
    en: 'Add a manager or teacher who can recommend you (always ask them first).',
    fr: 'Ajoutez un ancien responsable ou professeur pouvant vous recommander (avec son accord).',
  },
  signature: {
    en: 'Add your city, date, and drawn or typed signature to finalize your CV (optional).',
    fr: 'Ajoutez la ville, la date et votre signature manuscrite ou tapée (optionnel).',
  },
  footer: {
    en: 'Optional short line at the bottom of your CV (e.g. consent or availability).',
    fr: 'Courte mention facultative en bas de page (ex. disponibilité ou confidentialité).',
  },
  'letter-personal': {
    en: 'Your contact info shown at the top of the letter so the recruiter can reply easily.',
    fr: 'Vos coordonnées affichées en haut de la lettre pour que le recruteur puisse répondre.',
  },
  'letter-recipient': {
    en: 'Who you are writing to: company name, hiring manager (if known), and address.',
    fr: 'À qui s’adresse la lettre : entreprise, nom du recruteur (si connu) et adresse.',
  },
  'letter-content': {
    en: 'Say which job you want, why you fit well, and end with a polite invitation to talk.',
    fr: 'Indiquez le poste visé, pourquoi votre profil correspond, et proposez un échange.',
  },
};

interface SectionExplainerProps {
  sectionKey: string;
  sectionLabel: string;
  role?: string;
  context?: string;
  locale: UILocale;
  onApplySuggestion?: (suggestion: string) => void;
  applyButtonLabel?: string;
  onError?: (msg: string) => void;
}

export const SectionExplainer: React.FC<SectionExplainerProps> = ({
  sectionKey,
  sectionLabel,
  role,
  context,
  locale,
  onApplySuggestion,
  applyButtonLabel,
  onError,
}) => {
  const isFr = locale === 'fr';
  const [loading, setLoading] = useState(false);
  const [guide, setGuide] = useState<AISectionGuideResult | null>(null);
  const [expanded, setExpanded] = useState(false);

  const staticDesc =
    BUILTIN_SECTION_HELP[sectionKey]?.[locale] ||
    (isFr
      ? `Ajoutez ici les informations importantes pour la rubrique « ${sectionLabel} ».`
      : `Add the key details that belong in your "${sectionLabel}" section.`);

  const handleLoadIdeas = async () => {
    if (loading) return;
    setLoading(true);
    setExpanded(true);
    try {
      const result = await getSectionGuideWithAI({
        sectionKey,
        sectionLabel,
        role,
        context,
        locale,
      });
      setGuide(result);
    } catch (err) {
      onError?.(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de charger les suggestions.'
          : 'Could not load suggestions.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-3 rounded-lg border border-blue-100 bg-[#F5F8FF] px-3 py-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <HelpCircle className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
          <p className="text-[11.5px] text-slate-600 leading-snug">
            {guide?.explanation || staticDesc}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleLoadIdeas}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-blue-200 hover:border-blue-400 hover:text-blue-700 text-[11px] font-semibold text-blue-700 transition-colors shrink-0 disabled:opacity-55"
        >
          {loading ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{isFr ? 'Idées...' : 'Ideas...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3 h-3" />
              <span>
                {guide
                  ? isFr
                    ? 'Autres idées'
                    : 'More ideas'
                  : isFr
                  ? 'Suggérer'
                  : 'Suggest ideas'}
              </span>
            </>
          )}
        </button>
      </div>

      {expanded && guide && (
        <div className="mt-2.5 pt-2.5 border-t border-blue-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0F244D]">
              <Lightbulb className="w-3 h-3 text-blue-600" />
              <span>
                {isFr ? 'Conseils et idées adaptés à votre profil' : 'Tips & tailored ideas'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label={isFr ? 'Masquer' : 'Hide'}
              className="text-slate-400 hover:text-slate-700 p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {guide.tips.length > 0 && (
            <ul className="space-y-1 text-[11px] text-slate-600 pl-4 list-disc">
              {guide.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          )}

          {guide.suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {guide.suggestions.map((sug, i) =>
                onApplySuggestion ? (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onApplySuggestion(sug)}
                    className="inline-flex items-start gap-1 text-left px-2 py-1 rounded-md border border-blue-200 bg-white hover:border-blue-500 hover:bg-blue-50/60 text-[11px] text-[#0F244D] transition-colors"
                  >
                    <Plus className="w-3 h-3 text-blue-600 shrink-0 mt-0.5" />
                    <span>{applyButtonLabel ? `${applyButtonLabel}: ${sug}` : sug}</span>
                  </button>
                ) : (
                  <span
                    key={i}
                    className="inline-block px-2 py-1 rounded-md border border-blue-100 bg-white text-[11px] text-slate-700"
                  >
                    {sug}
                  </span>
                )
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
